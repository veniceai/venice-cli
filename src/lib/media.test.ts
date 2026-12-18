import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import {
  closeSync,
  constants,
  lstatSync,
  mkdtempSync,
  openSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { brotliCompressSync } from 'node:zlib';
import { downloadToBuffer, writeResponseToFile } from './media.js';

test('writeResponseToFile preserves destinations and removes temp files for empty bodies', async () => {
  const tempDir = mkdtempSync(join(tmpdir(), 'venice-media-empty-'));
  const outputPath = join(tempDir, 'video.mp4');
  const existingBytes = Buffer.from('existing-video');
  const cases = [
    {
      name: 'declared',
      response: () => new Response(null, {
        headers: {
          'Content-Type': 'video/mp4',
          'Content-Length': '0',
        },
      }),
    },
    {
      name: 'chunked',
      response: () => new Response(new ReadableStream<Uint8Array>({
        start(controller) {
          controller.close();
        },
      }), {
        headers: { 'Content-Type': 'video/mp4' },
      }),
    },
  ];

  try {
    for (const testCase of cases) {
      writeFileSync(outputPath, existingBytes);

      await assert.rejects(
        writeResponseToFile(testCase.response(), outputPath, {
          maxBytes: 1024,
          expectedContentTypePrefixes: ['video/'],
        }),
        /Download response was empty/,
        testCase.name
      );

      assert.equal(readFileSync(outputPath).equals(existingBytes), true, testCase.name);
      assert.deepEqual(readdirSync(tempDir), ['video.mp4'], testCase.name);
    }
  } finally {
    rmSync(tempDir, { recursive: true, force: true });
  }
});

test(
  'writeResponseToFile streams into a pipe in place',
  { skip: process.platform === 'win32' },
  async () => {
    const tempDir = mkdtempSync(join(tmpdir(), 'venice-media-pipe-'));
    const fifo = join(tempDir, 'song.mp3');

    try {
      execFileSync('mkfifo', [fifo]);
      const reader = openSync(fifo, constants.O_RDONLY | constants.O_NONBLOCK);
      try {
        const result = await writeResponseToFile(
          new Response('ID3-audio', { headers: { 'Content-Type': 'audio/mpeg' } }),
          fifo,
          { maxBytes: 1024, expectedContentTypePrefixes: ['audio/'] }
        );

        assert.equal(result.bytesWritten, 9);
        assert.equal(readFileSync(reader, 'utf8'), 'ID3-audio');
      } finally {
        closeSync(reader);
      }

      assert.equal(lstatSync(fifo).isFIFO(), true);
      assert.deepEqual(readdirSync(tempDir), ['song.mp3']);
    } finally {
      rmSync(tempDir, { recursive: true, force: true });
    }
  }
);

async function withDownloadServer(
  handler: (request: IncomingMessage, response: ServerResponse) => void,
  run: (origin: string, requests: IncomingMessage[]) => Promise<void>
): Promise<void> {
  const requests: IncomingMessage[] = [];
  const server = createServer((request, response) => {
    requests.push(request);
    handler(request, response);
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    await run(`http://127.0.0.1:${(server.address() as AddressInfo).port}`, requests);
  } finally {
    server.closeAllConnections();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

test('downloadToBuffer asks http://127.0.0.1 for identity encoding and refuses compressed bodies', async () => {
  const body = Buffer.from('plain attachment bytes');
  await withDownloadServer((request, response) => {
    if (request.url === '/brotli') {
      response.writeHead(200, { 'Content-Type': 'text/plain', 'Content-Encoding': 'br' });
      response.end(brotliCompressSync(body));
      return;
    }
    response.writeHead(200, { 'Content-Type': 'Image/PNG; charset=binary' });
    response.end(body);
  }, async (origin, requests) => {
    const downloaded = await downloadToBuffer(`${origin}/plain`, { maxBytes: 1024 });
    assert.deepEqual(downloaded, { buffer: body, contentType: 'image/png' });
    assert.equal(requests[0].headers['accept-encoding'], 'identity');

    await assert.rejects(
      downloadToBuffer(`${origin}/brotli`, { maxBytes: 1024 }),
      /server sent br-encoded content/
    );
    assert.equal(requests[1].headers['accept-encoding'], 'identity');
  });
});

test('downloadToBuffer follows up to 5 redirects and no more', async () => {
  await withDownloadServer((request, response) => {
    const match = /^\/hop\/(\d+)$/.exec(request.url ?? '');
    const remaining = match ? Number(match[1]) : 0;
    if (remaining > 0) {
      // A relative Location must resolve against the current URL.
      response.writeHead(remaining % 2 ? 302 : 307, { Location: `${remaining - 1}` });
      response.end();
      return;
    }
    response.writeHead(200, { 'Content-Type': 'application/pdf' });
    response.end('%PDF');
  }, async (origin, requests) => {
    const downloaded = await downloadToBuffer(`${origin}/hop/5`, { maxBytes: 1024 });
    assert.equal(downloaded.buffer.toString(), '%PDF');
    assert.equal(requests.length, 6);
    assert.ok(requests.every((request) => request.headers['accept-encoding'] === 'identity'));

    requests.length = 0;
    await assert.rejects(
      downloadToBuffer(`${origin}/hop/6`, { maxBytes: 1024 }),
      /more than 5 redirects/
    );
    assert.equal(requests.length, 6);
  });
});

test('downloadToBuffer enforces maxBytes on declared and streamed sizes', async () => {
  await withDownloadServer((request, response) => {
    if (request.url === '/declared') {
      response.writeHead(200, { 'Content-Length': '11' });
      response.end(Buffer.alloc(11));
      return;
    }
    // Chunked, with no Content-Length to check up front.
    response.writeHead(200);
    const size = request.url === '/streamed-over' ? 11 : 10;
    response.write(Buffer.alloc(6));
    response.end(Buffer.alloc(size - 6));
  }, async (origin) => {
    const exact = await downloadToBuffer(`${origin}/streamed-exact`, { maxBytes: 10 });
    assert.equal(exact.buffer.length, 10);
    assert.equal(exact.contentType, 'application/octet-stream');

    await assert.rejects(
      downloadToBuffer(`${origin}/declared`, { maxBytes: 10 }),
      /Refusing to download/
    );
    await assert.rejects(
      downloadToBuffer(`${origin}/streamed-over`, { maxBytes: 10 }),
      /Download exceeded limit/
    );
  });
});

test('downloadToBuffer times out while waiting for headers or the body', async () => {
  await withDownloadServer((request, response) => {
    if (request.url === '/stalled-body') {
      response.writeHead(200, { 'Content-Type': 'image/png' });
      response.write(Buffer.alloc(4));
    }
    // Otherwise never answer.
  }, async (origin) => {
    for (const path of ['/stalled-headers', '/stalled-body']) {
      await assert.rejects(
        downloadToBuffer(`${origin}${path}`, { maxBytes: 1024, timeoutMs: 100 }),
        /Download timed out after 1 seconds/,
        path
      );
    }
  });
});

test('downloadToBuffer reports HTTP errors and refuses redirects to other protocols', async () => {
  await withDownloadServer((request, response) => {
    if (request.url === '/file') {
      response.writeHead(302, { Location: 'file:///etc/passwd' });
      response.end();
      return;
    }
    response.writeHead(404, 'Not Found');
    response.end();
  }, async (origin) => {
    await assert.rejects(downloadToBuffer(`${origin}/missing`, { maxBytes: 1024 }), /Download failed: 404 Not Found/);
    await assert.rejects(downloadToBuffer(`${origin}/file`, { maxBytes: 1024 }), /unsupported URL protocol file:/);
  });
});
