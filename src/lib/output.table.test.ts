import assert from 'node:assert/strict';
import test from 'node:test';
import { formatTable } from './output.js';

test('formatTable renders 0 and false instead of blank cells', () => {
  const output = formatTable(
    [{ name: 'a', count: 0, flag: false }],
    [
      { key: 'name', label: 'Name' },
      { key: 'count', label: 'Count' },
      { key: 'flag', label: 'Flag' },
    ]
  );
  const [row] = output.split('\n').slice(2);
  assert.equal(row, 'a     0      false');
});

test('formatTable keeps null, undefined, and missing values blank', () => {
  const output = formatTable(
    [{ a: null, b: undefined, c: 'text' }],
    [
      { key: 'a', label: 'A' },
      { key: 'b', label: 'B' },
      { key: 'c', label: 'C' },
      { key: 'missing', label: 'M' },
    ]
  );
  const [row] = output.split('\n').slice(2);
  assert.equal(row, '      text   ');
});

test('formatTable widens columns for 0 and false values', () => {
  const output = formatTable(
    [{ n: 0, f: false }],
    [
      { key: 'n', label: 'N' },
      { key: 'f', label: 'F' },
    ]
  );
  const [header, separator, row] = output.split('\n');
  assert.equal(header.trimEnd(), 'N  F');
  assert.equal(separator, '─  ─────');
  assert.equal(row, '0  false');
});
