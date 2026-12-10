# Venice CLI

> Privacy-first AI from the command line. No browser. No tracking. Just you and the model.

[![npm version](https://badge.fury.io/js/veniceai-cli.svg)](https://www.npmjs.com/package/veniceai-cli)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

The official command-line interface for [Venice AI](https://venice.ai). Chat with AI models, generate images, convert text to speech, transcribe audio, and more—all from your terminal.

## Installation

```bash
npm install -g veniceai-cli
```

Or use without installing:

```bash
npx veniceai-cli chat 'Hello, world!'
```

## Updates

The CLI never checks for updates on its own. To see whether a newer release
is available, run:

```bash
venice update --check
```

This sends one request, without credentials, to registry.npmjs.org and prints
the installed and latest versions. Add `-f json` for machine-readable output.
To upgrade, run `npm install -g veniceai-cli@latest`.

## Quick Start

1. **Get your API key** from [Venice AI Settings](https://venice.ai/settings/api)

2. **Configure the CLI**:
   ```bash
   venice config set api_key
   ```

   The CLI prompts for the key without displaying it and saves it to
   `~/.venice/config.json`, which only your user account can read. To set the
   key and your default models in one go, run `venice config init` instead.
   For non-interactive use, pipe the key over standard input with
   `venice config set api_key --stdin`.

   Alternatively, set an environment variable, which takes precedence over the
   config file:
   ```bash
   export VENICE_API_KEY=YOUR_API_KEY
   ```

   A key exported in your shell is visible to every process started from that
   shell. Prefer the config file for everyday use; in CI and other headless
   environments, scope the variable to the step that needs it.

3. **Start chatting**:
   ```bash
   venice chat "What is the meaning of life?"
   ```

## Use with coding agents

Coding agents such as Claude Code, Codex, Cursor and OpenCode can drive the CLI directly. Each media job is one command that waits for the result, saves it, and prints JSON.

1. Install the CLI (Node.js 22.12 or later), or run a pinned version with `npx -y veniceai-cli@<version>`:

   ```bash
   npm i -g veniceai-cli
   ```

2. Put your key in the agent's environment. Media commands never prompt, so they run unattended:

   ```bash
   export VENICE_API_KEY=your-api-key
   ```

3. Run one command per result, with `--wait -o` for video and music, and an explicit `-f json` (piped output otherwise defaults to `raw`, or to the `output_format` config key when it is set):

   ```bash
   venice video generate "A lighthouse at dusk" -m veo3.1-fast-text-to-video \
     --wait -o lighthouse.mp4 --max-usd 2 -f json
   venice music generate "Calm piano loop" -m elevenlabs-music -d 60 --wait -o piano.mp3 -f json
   venice image "A product shot on a white background" -o product.png -f json
   venice tts "Welcome back" -o welcome.mp3 --json
   ```

What an agent can rely on:

- A successful command prints one JSON object on stdout with the saved file's path, size and type. Video and music results also include the model, the queue ID and the quoted price (`quote_usd`).
- A failed command exits non-zero. With `-f json`, its error is one line of JSON on stderr with the message, the API's status and code, and `credits_refunded`, `suggested_prompt` or `recommended_model` when Venice sends them. Usage errors, such as an unknown or missing option, are reported before the command runs and stay plain text.
- `--max-usd` refuses a video or music job before anything is charged when its quote is higher or can't be fetched.
- A result from a deprecated model includes a `warnings` field that names the replacement.
- `venice video models -f json` and `venice music models --format json` list each model's constraints and options, which the CLI also checks before it sends a job.

## Features

- 🤖 **Chat** with state-of-the-art AI models
- 🧪 **Responses API** (alpha) for one-shot, stateless requests
- 🔐 **End-to-End Encryption (E2EE)** for maximum privacy
- 🛡️ **TEE Attestation** report checks before sending to TEE models
- 🔍 **Web Search** with AI-powered synthesis
- 📄 **Document Parsing** without model inference
- 🌐 **Standalone Web Search & Scraping** for structured retrieval
- 🖼️ **Image Generation** from text prompts
- 🔊 **Text-to-Speech** with 35+ voices across languages
- 🎤 **Speech-to-Text** transcription with timestamps
- 🎵 **Music & Sound Effects Generation** with asynchronous job handling
- 🎬 **Video Generation** (text/image-to-video, quotes, transcription, upscaling, live models)
- 📐 **Embeddings** generation
- 🔧 **Function Calling** with built-in tools
- 🎭 **Character Personas** for fun interactions
- 💾 **Conversation History** with continue mode
- 📊 **Usage Tracking** for token monitoring
- ⛓️ **Crypto RPC** for Ethereum, Base, Solana, and more
- 🐚 **Shell Completions** for bash, zsh, fish

## Commands

### Chat

```bash
# Basic chat
venice chat "Explain quantum computing in simple terms"

# Use a specific model
venice chat -m deepseek-v3.2 "Solve this step by step: 15% of 340"

# With a system prompt
venice chat -s "You are a helpful coding assistant" "Write a fizzbuzz in Python"

# Use a character from the Venice API catalog
venice chat -c alan-watts "What is the nature of reality?"

# Continue the previous conversation
venice chat --continue "What about the next step?"

# With function calling
venice chat -t calculator,weather "What's 25 * 4.5?"

# JSON output for scripting
venice chat -f json "List 3 colors" | jq '.content'

# Request JSON object output (no schema)
venice chat --json "extract the fields as JSON"

# Structured JSON matching a schema file
venice chat --json-schema schema.json "extract the fields"

# Control reasoning effort on models that advertise it
venice chat --reasoning-effort high "solve this"

# xAI native search (web + X/Twitter) on supported Grok models
venice chat --x-search "what is trending about venice ai"

# Improve prompt-cache affinity across related requests
venice chat --prompt-cache-key session-123 "continue with cached prefix"

# Attach images, files, audio, or video (repeatable; local path or URL)
venice chat --image photo.jpg "what is in this picture?"
venice chat --file report.pdf "summarize the findings"
venice chat --audio clip.wav "transcribe and answer"
venice chat --video https://example.com/clip.mp4 "describe this clip"

# Use piped context plus an instruction
cat error.log | venice chat "find the root cause"

# Disable streaming
venice chat --no-stream "Quick question"

# E2EE chat (required for model IDs containing "e2ee"; the catalog must advertise E2EE)
venice chat -m e2ee-qwen3-6-35b-a3b "This message is end-to-end encrypted"

# TEE mode without E2EE (Venice's proxy can read the prompt; announced on stderr)
venice chat -m e2ee-qwen3-6-35b-a3b --no-e2ee "This message is not end-to-end encrypted"

# Show TEE attestation details
venice chat -m e2ee-qwen3-6-35b-a3b --tee-verify "Show the attestation details"

# Quiet mode - E2EE without status messages (looks like normal chat)
venice chat -m e2ee-qwen3-6-35b-a3b -q "This is encrypted but looks like normal chat"
```

**Options:**

| Option | Description |
|--------|-------------|
| `-m, --model <model>` | Model to use (default: deepseek-v4-1-flash-1017-uncensored) |
| `-s, --system <prompt>` | System prompt |
| `-c, --character <slug>` | Character slug from the Venice API catalog |
| `-t, --tools <tools>` | Comma-separated list of built-in tools; an unknown name is an error |
| `--interactive-tools` | Approve each tool call |
| `--continue` | Continue last conversation (local history only; not covered by TEE/E2EE guarantees) |
| `--no-stream` | Disable streaming output |
| `--web-search` | Enable web search for current information |
| `--x-search` | Enable xAI native search (web + X/Twitter) on supported Grok models |
| `--json` | Request JSON object output without a schema |
| `--json-schema <file>` | Request structured JSON matching a schema file |
| `--reasoning-effort <level>` | Reasoning effort (`none`, `minimal`, `low`, `medium`, `high`, `xhigh`, `max`) |
| `--prompt-cache-key <key>` | Route requests for better prompt-cache affinity |
| `--prompt-cache-retention <mode>` | Prompt cache retention (`default`, `extended`, `24h`) |
| `--temperature <number>` | Sampling temperature (0-2) |
| `--top-p <number>` | Nucleus sampling probability mass (0-1) |
| `--max-tokens <integer>` | Maximum completion tokens, including reasoning tokens (sent as `max_completion_tokens`) |
| `--stop <sequence>` | Stop generating at this sequence (repeatable, up to 4) |
| `--image <path>` | Attach an image file or URL (repeatable) |
| `--file <path>` | Attach a document or source file (repeatable) |
| `--audio <path>` | Attach an audio file or URL (repeatable) |
| `--video <path>` | Attach a video file or URL (repeatable) |
| `--no-thinking` | Disable reasoning on reasoning models |
| `--strip-thinking` | Strip thinking blocks from response |
| `--no-venice-prompt` | Disable Venice system prompts |
| `--search-results-in-stream` | Include search results in stream |
| `--e2ee` | Require E2EE (implied by model IDs containing `e2ee`; also used when the catalog advertises E2EE) |
| `--no-e2ee` | Disable E2EE; private models fall back to TEE mode, where Venice's proxy can read the prompt (announced on stderr) |
| `--tee-verify` | Show TEE attestation details |
| `-q, --quiet` | Hide E2EE/TEE status messages (show only response; a `--no-e2ee` downgrade is still announced) |
| `-f, --format <format>` | Output format (pretty\|json\|markdown\|raw) |

Schema files are limited to 1 MiB, 1000 objects and arrays, 64 levels of
nesting, and 1000 values per enum. They are compiled locally with strict JSON
Schema validation before a completion request is sent. Draft 7, 2019-09, and
2020-12 schemas are supported, including local `$ref` references and standard
formats. Invalid schemas and unsupported keywords are rejected.

Structured output, reasoning effort, and X search are fail-closed features:
the selected model must be present in the model catalog and explicitly
advertise the corresponding capability. They are unavailable when the catalog
cannot be fetched. E2EE does not support structured output, reasoning effort,
prompt-cache key/retention options, or `--stop`, because stop sequences would
be sent unencrypted.

### Responses API (alpha)

`venice responses` sends one request to Venice's OpenAI-compatible Responses
API. The endpoint is in alpha, stores nothing between requests, and does not
support E2EE models, so model IDs containing `e2ee` are refused. Use
`venice chat` for conversations, tools and E2EE.

```bash
# One-shot request with the default chat model
venice responses "Explain the CAP theorem in two sentences"

# Choose a model and control sampling and reasoning
venice responses -m zai-org-glm-5-1 --reasoning-effort high --max-output-tokens 2000 "solve this"

# Attach images (repeatable; local path or URL)
venice responses --image photo.jpg "what is in this picture?"

# Use piped context plus an instruction
cat error.log | venice responses "find the root cause"

# Full response object, including output items and usage
venice responses -f json "List 3 colors"
```

**Options:**

| Option | Description |
|--------|-------------|
| `-m, --model <model>` | Model to use (default: deepseek-v4-1-flash-1017-uncensored) |
| `--max-output-tokens <n>` | Maximum number of tokens to generate |
| `--temperature <n>` | Sampling temperature (0-2) |
| `--top-p <n>` | Nucleus sampling (0-1) |
| `--reasoning-effort <level>` | Reasoning effort (`none`, `minimal`, `low`, `medium`, `high`, `xhigh`, `max`) |
| `--image <path>` | Attach an image file or URL (repeatable) |
| `-f, --format <format>` | Output format (pretty\|json\|raw) |

Pretty and raw output print only the response text. A response that stopped
early (for example at `--max-output-tokens`) is printed with a warning on
stderr.

### Web Search

```bash
# Search with AI synthesis
venice search "Latest developments in fusion energy"

# Limit results
venice search -n 10 "Best practices for TypeScript"

# Include citations in response
venice search --citations "Latest AI news"

# Enable deep web scraping
venice search --scrape "Company research on Anthropic"

# Return structured results directly (no model inference)
venice search --raw -f json "Latest Venice API models"

# Pick the raw search provider: exa (default), brave or google
venice search --raw --provider brave "Latest Venice API models"
```

`--provider` needs `--raw`. `--model`, `--citations` and `--scrape` configure AI synthesis, so they cannot be combined with `--raw`.

### Document Parsing

Extract text from PDF, DOCX, PPTX, XLSX, and plain text files (up to 25 MB):

```bash
# Print extracted text
venice parse report.pdf

# Download a document over https, then parse it
venice parse https://example.com/whitepaper.pdf

# Save extracted text
venice parse report.pdf -o report.txt

# Include the extracted text and token count as JSON
venice parse report.pdf -f json
```

Parsing runs in memory on Venice infrastructure with zero data retention and does not invoke a model.

A document URL is downloaded by the CLI, not by Venice, then uploaded like a
local file. The CLI only downloads over https from public addresses (never
`localhost`, private networks or cloud metadata addresses), follows at most 5
redirects, and accepts PDF, Word, Office, EPUB and `text/*` responses.

### Web Scraping

```bash
# Convert a public page to Markdown
venice scrape https://docs.venice.ai/llms.txt

# Save the Markdown or return the full structured response
venice scrape https://example.com/article -o article.md
venice scrape https://example.com/article -f json
```

### Image Generation

```bash
# Generate an image
venice image "A serene mountain lake at sunset"

# Save to a file
venice image -o sunset.png "A serene mountain lake at sunset"

# Custom dimensions
venice image -w 1024 -h 768 "Landscape photograph"

# Aspect ratio and resolution-tier sizing
venice image -m nano-banana-pro -a 16:9 --resolution 2K --quality medium "Canal at sunset"

# Prompt and style controls
venice image --negative "clouds, rain" --seed 123 --style "3D Model" "A sunny city square"

# Guide the style with one or more references (optional strength: 0.1-1)
venice image --style-reference "https://example.com/style.png::0.75" "A woodland cabin"

# Local style references are sent inline (up to 8 MB each)
venice image --style-reference moodboard.jpg "A woodland cabin"

# Rewrite the prompt, allow web search, and skip prompt-optimization thinking
venice image --enhance-prompt --web-search --no-prompt-thinking "This week's skyline"

# Choose the image file format (png, jpeg, webp)
venice image --image-format webp "A lighthouse at dawn"

# Use a specific model
venice image -m flux-1-dev "Artistic portrait"

# Apply a style preset
venice image --style Cinematic "A gondola at sunset"
```

### Image Editing

```bash
# Edit a local image
venice image-edit photo.jpg "Remove the cars in the background" -o edited.png

# Enhance the prompt using the input image
venice image-edit portrait.jpg "Turn this into an illustration" \
  --enhance-prompt -o illustrated.png

# Set the output resolution tier and file format
venice image-edit photo.jpg "Make it golden hour" \
  --resolution 2K --image-format jpeg -o golden.jpg

# Edit with layered images; the first is the base image
venice image-multi-edit base.jpg overlay.png \
  --prompt "Blend the overlay into the scene" -o composited.png

# Multi-edit also accepts --resolution, --quality, and --image-format
venice image-multi-edit base.jpg overlay.png --prompt "Blend them" \
  --resolution 4K --quality high --image-format webp

# Remove a background and save a transparent PNG
venice image-bg-remove product.jpg -o cutout.png

# List available style presets
venice image-styles
venice image-styles --format json
```

`image-multi-edit` takes up to 16 images. Each model sets its own limit, which
`venice models show <model>` lists as `maxInputImages`; without one, the limit
is 3 (1 when `combineImages` is `no`). Some models charge for each input image
beyond those their base price includes, listed as `inputImages` under Pricing.

Image sizing is model-specific. Use `--width` and `--height` together for
pixel-based models, `--aspect-ratio` for ratio-based models, and add
`--resolution` for models with resolution tiers such as `1K`, `1.5K`, `2K`, or
`4K`; supported tiers vary by model. These sizing modes cannot be mixed.

`--image-format` sets the image file format on `image`, `image-edit`, and
`image-multi-edit` (`-f, --format` still selects pretty or JSON output). Without
`-o`, the saved file gets the matching extension. As with `venice tts`, a
conflicting `-o` extension is replaced, so `-o out.png --image-format webp`
saves `out.webp`.

Run `venice image --help` for all generation controls, including CFG scale,
steps, LoRA strength, watermark, safe-mode, and EXIF metadata flags.

With `-f json`, `image`, `image-edit`, `image-multi-edit`, `image-bg-remove`
and `upscale` save the image to `-o` or a default name and print its path, size
and type, so a large image never floods an agent's context. Pass `--base64` to
print the image as base64 JSON instead of saving it; it can't be combined with
`-o`. Default names use the extension of the format Venice actually returned,
and images up to 80 MB are kept.

### Image Upscaling

```bash
# Upscale an image
venice upscale photo.jpg -o photo_upscaled.jpg

# 4x upscale
venice upscale photo.jpg -s 4 -o photo_4x.jpg

# Let the upscaler invent more detail (0-0.02)
venice upscale photo.jpg --creativity 0.02 -o photo_detailed.jpg
```

### Text-to-Speech

```bash
# Generate speech
venice tts "Hello, world!"

# Custom voice and output
venice tts -v bf_emma -o greeting.mp3 "Good morning, everyone!"

# Adjust generation and request sentence-by-sentence streaming
venice tts --speed 1.2 --temperature 0.8 --streaming "Hello, world!"

# Browse live, model-specific voice catalogs
venice voices
venice voices --model tts-chatterbox-hd

# Clone a voice, then synthesize with its temporary handle
venice voice clone reference.wav -m tts-chatterbox-hd
venice tts -m tts-chatterbox-hd -v vv_... "Hello from a cloned voice"

# From stdin
echo "Text to speak" | venice tts -o output.mp3

# Print the saved file's path, size and type as JSON (--format is the audio format)
venice tts --json -o greeting.mp3 "Good morning"
```

### Transcription (Speech-to-Text)

```bash
# Transcribe audio
venice transcribe recording.mp3

# With word/segment timestamps
venice transcribe -t recording.mp3

# Use a specific model (Whisper or Parakeet)
venice transcribe -m openai/whisper-large-v3 interview.wav

# With language hint
venice transcribe -l es spanish_audio.mp3

# JSON output
venice transcribe -f json interview.wav

# Ask the API for a plain-text transcript (no timestamps)
venice transcribe --response-format text interview.wav
```

**Available STT Models:**
- `nvidia/parakeet-tdt-0.6b-v3` (default, fast)
- `openai/whisper-large-v3`

### Video Generation

Venice supports AI video generation using state-of-the-art models. Video generation is asynchronous (queue-based).

```bash
# Generate a video, wait for it and save it, in one command
venice video generate "A cat playing with a ball in slow motion" --wait -o cat.mp4

# Refuse the job, before anything is charged, if it would cost more than $2
venice video generate "A cat playing with a ball in slow motion" --wait -o cat.mp4 --max-usd 2

# Or queue the job and check on it later
venice video generate "A cat playing with a ball in slow motion"

# Use a specific model
venice video generate -m veo3.1-fast-text-to-video "Cinematic sunset over mountains"

# Image-to-video with reference image
venice video generate -m wan-2.6-image-to-video -i photo.jpg "The scene comes alive"

# Set duration and aspect ratio
venice video generate -d 10s -a 16:9 "A peaceful forest scene"

# Transitions take a start and an end frame, as files or URLs
venice video generate -m pixverse-v5.6-transition -i https://example.com/first.png --end-image last.png "Morph between them"

# Video-to-video, edit and motion-control models take a source video
venice video generate -m wan-2-7-video-to-video --video clip.mp4 "Make it a watercolor painting"

# Reference images, videos and audio (each repeatable)
venice video generate -m seedance-2-0-reference-to-video-basic \
  --reference-image hero.png --reference-video moves.mp4 --reference-audio voice.wav "The hero dances"

# Typed references and elements take JSON, inline or from a file
venice video generate -m wan-2-7-reference-to-video \
  --image-reference '{"image": "alice.png", "name": "Alice", "audio": "alice.mp3"}' "Alice says hello"
venice video generate -m kling-o3-pro-reference-to-video \
  --element '{"frontal_image": "front.png", "reference_images": ["side.png"]}' "@Element1 walks into the room"

# Camera moves from one photo
venice video generate -m minimax-h3-max-multi-angle -i statue.jpg --camera-trajectory orbit.json "Orbit the statue"

# Check status of a video job
venice video status <queue_id> -m wan-2.6-text-to-video

# Wait for completion (polls every 5s, times out after 10 minutes)
venice video status -w <queue_id> -m <model>

# Set a custom wait timeout in seconds (at most 86400)
venice video status -w <queue_id> -m <model> --timeout 900

# Download completed video
venice video retrieve <queue_id> -m wan-2.6-text-to-video -o my_video.mp4

# Delete media after download, or clean it up later
venice video retrieve <queue_id> -m wan-2.6-text-to-video --complete
venice video complete <queue_id> -m wan-2.6-text-to-video

# Download from the download_url printed when the job was queued
venice video retrieve <queue_id> -m <model> --url '<download_url>'

# Estimate price before queueing
venice video quote -m veo3.1-fast-text-to-video -d 8s -a 16:9 "sunset"

# Transcribe a video's speech, from a local file or a public URL
venice video transcribe interview.mp4
venice video transcribe https://example.com/clip.webm -f json

# Upscale a local file or public URL (2x or 4x)
venice video upscale clip.mp4 --factor 2 -o clip_2x.mp4
venice video upscale https://example.com/clip.mp4 --factor 4 --no-wait

# List current video models from the API
venice video models
```

When Venice marks a model as deprecated, the CLI says so and names the replacement: in a `warnings` field of the JSON result for `video generate`, `music generate`, the image commands and `tts --json`, and otherwise on stderr after the command.

`venice video models` loads the live catalog from `GET /models?type=video`, and with `-f json` each model includes its constraints: aspect ratios, durations, resolutions and which inputs it takes. If that request fails, the CLI prints a short fallback list and says so.

Without `-d`, `video generate` and `video quote` use the first duration the model lists in `GET /models?type=video`. Without `-a`, they use `16:9` when the model lists it, unless the model lists `auto` or `adaptive` first, which fit the ratio to your inputs. Otherwise they use the model's first listed ratio. Values the model doesn't list are rejected before anything is queued. If the catalog can't be read, the CLI sends only the options you set.

Every media flag takes a local file, which is sent inline, or a public http(s) URL. Local images must be PNG, JPEG or WebP (up to 20 MB), source videos MP4, MOV or WebM (200 MB), reference videos MP4 or MOV (50 MB), and audio WAV or MP3 (15 MB). `--image-reference`, `--video-reference`, `--element` and `--camera-trajectory` take JSON, inline or as the path of a JSON file, and the files or URLs inside follow the same rules. Before anything is queued, the CLI refuses combinations Venice rejects: reference audio needs a reference image or video, a camera trajectory needs `-i`, and it says when the model can't take a source video, an audio input, a voice per reference, or a change to its audio. With `--wait` the quote includes the length of local reference videos, and `video quote --reference-video` does the same.

`video generate --wait` quotes the job, queues it, waits for it and saves the video to `-o`. Without `-o` it saves to `output.mp4`, or to `output-1.mp4` and so on when that file exists, so it never replaces an earlier video. With `-f json` it prints one object with the file path, size, model, queue ID and quoted price (`quote_usd`). It exits 1 with Venice's error when the job fails. When the wait times out or the download fails, the error says how to carry on with `video status` or `video retrieve`. `--timeout` works as it does for `video status`, and `--complete` deletes the video from Venice once it's saved. `--max-usd` quotes the job first, with or without `--wait`, and refuses it before anything is charged when the quote is higher or can't be fetched.

`video status --wait` exits 1 when the job fails, ends in a status the CLI does not recognise, or is still running when the timeout expires. `video retrieve` exits 2 while the job is still processing, so a script can retry later, and 1 when no video will come.

Some models return a `download_url` in the queue response and never return the file from `/video/retrieve`. `video generate --wait` downloads from that link when it needs to. Without `--wait`, `video generate` and `video upscale --no-wait` print the link, and `-f json` includes it. Venice returns it only once and it expires within 24 hours, so save it and download with `video retrieve --url`.

`video transcribe` sends the video to Venice's speech-to-text endpoint, which accepts MP4 and WebM video (and the audio formats `venice transcribe` takes) up to 200 MB, so no ffmpeg is needed. A URL is downloaded to a temporary file first and removed afterwards. Other containers, such as MOV, need converting to MP4 first. It takes the same `-m`, `-l`, `-t` and `--response-format` options as `venice transcribe`. Local MP4, MOV, and WebM files can be upscaled as data URLs within the existing size limit.

### Music & Sound Effects

Generate songs, instrumental tracks, and sound effects with Venice's asynchronous audio pipeline.

```bash
# List current models and their capabilities
venice music models

# Get a price quote
venice music quote -m elevenlabs-music -d 60

# Generate a track, wait for it and save it, in one command
venice music generate -m elevenlabs-music -d 60 --instrumental --wait -o lofi.mp3 \
  "Lofi beat on a rainy night"

# Queue instrumental music
venice music generate -m elevenlabs-music -d 60 --instrumental \
  "Lofi beat on a rainy night"

# Generate a song using lyrics from a file
venice music generate -m minimax-music-v26 --lyrics lyrics.txt \
  "A folk song about the sea"

# Let the model write the lyrics, loop a sound effect, or pick a voice and speed
venice music generate -m minimax-music-v25 --lyrics-optimizer "A sea shanty about debugging"
venice music generate -m elevenlabs-sound-effects-v2 --loop "Rain on a tin roof"
venice music generate -m elevenlabs-tts-multilingual-v2 --voice Aria --speed 1.1 "Welcome back"

# Check once, or poll until complete (polls every 5s, times out after 10 minutes)
venice music status <queue_id> -m elevenlabs-music
venice music status <queue_id> -m elevenlabs-music --wait
# Set a custom wait timeout in seconds (at most 86400)
venice music status <queue_id> -m elevenlabs-music --wait --timeout 900

# Download the finished audio
venice music retrieve <queue_id> -m elevenlabs-music -o song.mp3
```

`retrieve` removes the remote media after a successful local write. Pass `--keep`
to retain it, or use `venice music complete <queue_id> -m <model>` to clean it
up later. Optional generation fields are model-specific; inspect
`venice music models --format json` before using lyrics, duration, or
instrumental mode. `music status --wait` and `music retrieve` use the same exit
codes as their video counterparts.

`music generate --wait` quotes the job, queues it, waits for it and saves the
track to `-o`. Without `-o` it saves to `generated-audio` with the extension for
its format, or to `generated-audio-1` and so on when that file exists, so it
never replaces an earlier track. Like `retrieve`, it removes the remote copy
once the file is saved unless you pass `--keep`. With `-f json` it prints one
object with the file path, size, model, queue ID and quoted price, and it fails
the same way `video generate --wait` does. `--max-usd` refuses the job before anything is charged when the
quote is higher or can't be fetched. For models priced per character, the quote
counts the prompt's characters.

`--lyrics`, `--lyrics-optimizer`, `--loop`, `--instrumental`, `--voice` and
`--speed` are checked against the model's entry in `venice music models --format
json` before anything is queued, and a model that needs lyrics is refused
without them. `--voice` takes a name from the model's list, or a custom
voice ID (such as an ElevenLabs voice ID) where the model accepts one.
`--lyrics-optimizer` writes the lyrics from the prompt, so it can't be combined
with `--lyrics`.

### TEE Attestation

Venice supports Trusted Execution Environment (TEE) attestation for models running in secure enclaves. The attestation report comes from Venice's API. The CLI checks it for internal consistency: the requested model, the echo of a fresh client nonce, the server's own verdict, debug mode, and the binding between the enclave signing key and the quote's REPORTDATA. The CLI does not yet verify the Intel TDX quote signature or the enclave measurements client-side, so a passing check rests on the server's report (see [#43](https://github.com/veniceai/venice-cli/issues/43)).

```bash
# Fetch and display the server's attestation report for a model
venice tee attestation tee-qwen3-5-122b-a10b

# With verbose TDX quote details
venice tee attestation --verbose tee-qwen3-5-122b-a10b

# Check the attestation report against the E2EE policy
venice tee verify tee-qwen3-5-122b-a10b

# Show a response signature (requires the completion ID of a previous request)
venice tee signature e2ee-qwen3-6-35b-a3b <completion-id>

# Check the signature against an enclave signing address you trust, the exact
# request that was sent and the exact reply text you received
venice tee signature e2ee-qwen3-6-35b-a3b <completion-id> --verify-signer 0x123... \
  --expect-request request.json --expect-content reply.txt

# Or compare with their SHA-256 digests
venice tee signature e2ee-qwen3-6-35b-a3b <completion-id> --verify-signer 0x123... \
  --expect-request-sha256 <sha256> --expect-sha256 <sha256>
```

**TEE Commands:**

| Command | Description |
|---------|-------------|
| `attestation <model>` | Fetch and display the server's TEE attestation report |
| `verify <model>` | Check the server's attestation report against the E2EE policy (internal consistency only) |
| `signature <model> <id>` | Fetch a TEE response signature and check its signer with `--verify-signer`, the reply with `--expect-content` or `--expect-sha256`, and the request with `--expect-request` or `--expect-request-sha256` |

`tee signature` exits non-zero when the response is for a different request ID or when any requested check fails. `--expect-content` and `--expect-sha256` require `--verify-signer` with an enclave signing address you trust. The CLI does not take the signer from the server's attestation, because it does not yet verify the attestation's quote signature, so a pass is only as trustworthy as the address you give it. With `--verify-signer` alone, the CLI checks only who signed the text, not what the text says.

`--expect-content` and `--expect-request` compare the files byte for byte with what the signature covers, so a trailing newline counts. The request ID in the response is not signed, so only the signed request hash ties a signature to your request. When the signed text is a request and response hash pair, the check fails unless `--expect-request` or `--expect-request-sha256` matches the request half as well. When the signature covers only the reply, a pass is marked as reply only.

### Models

```bash
# List all models
venice models

# Filter by type
venice models -t image
venice models -t music

# Show only privacy-preserving models
venice models --privacy

# Show TEE-attestable models
venice models --tee

# Show E2EE-capable models
venice models --e2ee

# Search models
venice models -s llama

# Show one model's capabilities, constraints and pricing (any type, case-insensitive)
venice models show zai-org-glm-5-1
venice models show wan-2.6-text-to-video -t video

# Full catalog entry as JSON
venice models show zai-org-glm-5-1 -f json

# Which model each trait (default, fastest, ...) selects; text unless -t is given
venice models traits
venice models traits -t image

# Which Venice model each compatible name (such as an OpenAI model ID) maps to
venice models compat
```

### Embeddings

```bash
# Generate embeddings
venice embeddings "Text to embed"

# Save to file
venice embeddings -o vectors.json "Text to embed"

# From stdin
echo "Text to embed" | venice embeddings

# Ask for base64-encoded float32 vectors (smaller JSON)
venice embeddings --encoding-format base64 -o vectors.json "Text to embed"
```

### Crypto RPC

Venice proxies JSON-RPC to supported blockchain nodes with the same API key. Listing networks is public and does not require a key.

```bash
# List supported network slugs (no API key required)
venice rpc networks

# Call a JSON-RPC method
venice rpc ethereum-mainnet eth_blockNumber
venice rpc base-mainnet eth_getBalance 0xYourAddress latest

# JSON object/array/number params are parsed; everything else stays a string
venice rpc ethereum-mainnet eth_call '{"to":"0x...","data":"0x..."}' latest

# Batch up to 100 JSON-RPC objects from a file
venice rpc ethereum-mainnet --batch reqs.json

# Machine-readable output
venice rpc ethereum-mainnet eth_chainId -f json
```

Pretty mode prints the JSON-RPC result and, when present, `X-Venice-RPC-Credits` / cost headers. JSON-RPC `error` responses exit non-zero.

Each call sends a fresh `Idempotency-Key` and reuses it on automatic retries, so a retried request gets the cached response instead of being charged again. To retry safely across separate runs, pass the same `--idempotency-key` with the same request; Venice caches keys for 24 hours and rejects a reused key with a different body.

**Options:**

| Option | Description |
|--------|-------------|
| `--batch <file>` | JSON array of JSON-RPC 2.0 objects (max 100) |
| `--idempotency-key <key>` | Key for cross-invocation retries (`[A-Za-z0-9_-]`, 1-255 chars) |
| `-f, --format <format>` | Output format (pretty\|json) |

### Configuration

```bash
# Interactive setup
venice config init

# Show current config
venice config show

# Set the API key using a hidden prompt
venice config set api_key

# Or read the API key from standard input
printf '%s' "$VENICE_API_KEY" | venice config set api_key --stdin

# Set non-secret values
venice config set default_model deepseek-v4-1-flash-1017-uncensored
venice config set default_voice af_sky

# Get a value
venice config get default_model

# Remove a value
venice config unset default_model

# Show config file path
venice config path
```

**Available config keys:**

| Key | Description |
|-----|-------------|
| `api_key` | Your Venice API key |
| `default_model` | Default chat model |
| `default_image_model` | Default image generation model |
| `default_voice` | Default TTS voice |
| `output_format` | Output format when `-f` is not given, including for piped output: `pretty`, `json`, `markdown` or `raw` |
| `no_color` | Disable colored output |
| `show_usage` | Show token usage after requests |

On POSIX systems, the CLI restricts the config directory to `0700` and the
config file to `0600`. Windows does not implement equivalent POSIX permission
bits, so protection there depends on the user profile's inherited ACLs.

### Conversation History

Remote attachments are downloaded by the CLI before the request rather than fetched by the API server. Local files, data URLs, and downloads are MIME-checked, must be non-empty, use per-type size limits and download timeouts, and share a 100 MiB combined attachment limit.

`--continue` replays **local** history from `~/.venice/history.json`. Attachment bytes and source URLs are not retained there; history stores only the message text and generic attachment markers (including a safe filename summary for files). It is not covered by TEE or E2EE enclave guarantees. E2EE and TEE transcripts are not written to history, and `--continue` refuses to mix encrypted and plaintext sessions.

```bash
# List recent conversations
venice history list

# Show a specific conversation
venice history show

# Clear all history
venice history clear

# Export history
venice history export history.json
```

### Billing and Account Usage

These commands query Venice account-wide billing data, including usage from
other clients:

```bash
# Current USD and DIEM balances
venice billing balance

# Billed usage from the replacement usage-history endpoint
venice billing usage --days 7

# Billed usage for an exact UTC range (start inclusive, end exclusive)
venice billing usage --start 2026-10-01T00:00:00Z --end 2026-11-01T00:00:00Z

# The same usage as one CSV document
venice billing usage --days 30 -f csv > usage.csv

# Aggregated usage by date, model, and API key
venice billing analytics --lookback 30d

# Aggregated usage for a date range (YYYY-MM-DD)
venice billing analytics --start 2026-10-01 --end 2026-10-31
```

`--start`/`--end` replace `--days` or `--lookback`; they cannot be combined.
`billing usage` fetches every page up to 100 pages, so use `--page-size 1000`
or a shorter range for long histories.

### API Keys

Key management requires an admin API key. New keys default to the narrower
`INFERENCE` type; the secret returned by `create` is only available once.

```bash
# List key metadata (never includes key secrets)
venice keys list

# Show one key's metadata, limits and usage (never includes the key secret)
venice keys show <key-id>

# Create a bounded inference key
venice keys create --name ci --usd-limit 25 --limit-period month --output ./ci.key

# Show limits for the current key
venice keys rate-limits

# Show the last 50 rate limits the account exceeded (experimental)
venice keys rate-limit-logs

# Delete by key ID (interactive confirmation)
venice keys delete <key-id>
```

Use `--force` for intentional non-interactive deletion. `keys create` never
prints the secret in pretty or JSON output. It requires `--output` and creates
that file with mode `0600` without following symlinks or overwriting a file.

### Local Usage Statistics

The legacy `venice usage` command reports only token logs recorded locally by
this CLI. Use `venice billing usage` for billed account-wide usage.

```bash
# Show last 7 days
venice usage

# Show today only
venice usage --today

# Show this month
venice usage --month

# Custom range
venice usage -d 30
```

### Characters

```bash
# List characters from the Venice API catalog
venice characters

# Search the catalog
venice characters --search philosophy

# Filter and sort (--tag, --category and --model are repeatable)
venice characters --tag philosophy --no-adult --sort highestRating --order desc

# Show details (and the first page of reviews when available)
venice characters show alan-watts

# Page through reviews
venice characters reviews alan-watts --page 2 --page-size 20

# Chat as a catalog character — sends character_slug, not a local system prompt
venice chat -c alan-watts "What is the nature of reality?"
```

`-c` / `--character` takes an API slug from `venice characters` (for example `alan-watts`), not a locally hardcoded persona.

### Voices

```bash
# List available TTS voices
venice voices
```

### Shell Completions

```bash
# Bash: add this line to ~/.bashrc
eval "$(venice completions bash)"

# Zsh: add this line to ~/.zshrc after compinit runs (or after your framework, such as Oh My Zsh, loads)
eval "$(venice completions zsh)"

# Zsh, faster startup: save the script as _venice in a directory on $fpath instead,
# and add `fpath=(~/.zfunc $fpath)` to ~/.zshrc before compinit runs
mkdir -p ~/.zfunc && venice completions zsh > ~/.zfunc/_venice

# Fish
venice completions fish > ~/.config/fish/completions/venice.fish
```

The scripts are generated from the commands and options of the installed CLI. Regenerate saved scripts after upgrading.

## Built-in Tools

The CLI includes several built-in tools for function calling:

| Tool | Description |
|------|-------------|
| `calculator` | Mathematical calculations |
| `weather` | Weather information (simulated) |
| `datetime` | Current date and time |
| `random` | Random number/choice generation |
| `base64` | Base64 encoding/decoding |
| `hash` | Hash generation (md5, sha256, etc.) |

```bash
# Use tools
venice chat -t calculator "What's the square root of 144?"
venice chat -t datetime "What day is it today?"

# Interactive tool approval
venice chat --interactive-tools -t calculator "Calculate 15% tip on $85"
```

Only tools named by `--tools` are permitted to execute. The model may make
sequential tool calls for up to 10 rounds; the command stops with an error if
that limit is exceeded.

## Output Formats

| Format | Description | Use Case |
|--------|-------------|----------|
| `pretty` | Colored, formatted (default) | Interactive use |
| `json` | Machine-readable JSON | Scripting, piping |
| `markdown` | Markdown formatted | Documentation |
| `raw` | Plain text, no decoration | Pipes, simple output |

Each command's `--help` lists the formats it supports. An unknown `--format` value is an error. Commands without a separate `markdown` or `raw` form print their `pretty` output for those values.

With `-f json`, or with `output_format` set to `json`, stdout carries only results, and an error is one line of JSON on stderr with the message, the API's status and code, and any next-step fields Venice sends (see [Use with coding agents](#use-with-coding-agents)).

When output is piped or redirected and no `--format` is given, the CLI turns off colors and spinners and selects `raw`. Commands that print a single result, such as `chat`, `search`, `transcribe`, and `parse`, then print only that result; most other commands print the same text as `pretty`. Use `-f json` when a script needs to parse the output.

To change the default, set `output_format`, for example `venice config set output_format json`. Commands with an output `--format` use it whenever that option is not given, on a terminal or in a pipe, and an explicit `--format` still wins. `tts`, whose `--format` is the audio format, prints JSON only with `--json`.

```bash
# Explicit format
venice chat -f json "List items" | jq '.'

# Raw output is selected automatically when piped
venice chat "Generate code" | pbcopy
```

Model replies, other text from the Venice API, and your saved history are printed with terminal escape sequences, control characters, and bidirectional text controls removed; tabs and newlines are kept. This applies to piped output too, because a pipe can still end at a terminal (`| tee`, `| less`). Output redirected to a regular file with `> file` or `-o file` keeps the exact text. JSON output writes those characters as `\uXXXX` escapes instead, so it parses to the same values.

## Privacy

Venice CLI is designed with privacy in mind:

- **End-to-End Encryption (E2EE)**: Messages are encrypted client-side to the enclave key named in the server's attestation report, which the CLI checks for consistency but cannot yet verify independently (see [TEE Attestation](#tee-attestation))
- **TEE Attestation**: Check the server's attestation report for consistency before sending data; the Intel TDX quote signature and enclave measurements are not yet verified client-side
- **No browser tracking**: Terminal interactions don't expose browser metadata
- **No telemetry**: The CLI sends no analytics or usage data and never checks for updates in the background. It connects only to the Venice API, to attachment URLs you give it, to download links the API returns, and to registry.npmjs.org when you run `venice update --check`
- **User-Agent**: Requests to the Venice API send `User-Agent: veniceai-cli/<version>`, which names the CLI and its version and nothing about you or your machine. When an agent skill names itself with `VENICE_SKILL` or `--skill <name>`, it is added as `skill/<name>`. Downloads from attachment URLs and from links the API returns don't send it
- **Local configuration**: API key stored locally with restricted permissions
- **Open source**: The code is public, so you can read exactly what the CLI sends to the API
- **Privacy-preserving models**: Use `venice models --privacy` to find models with no data retention

### E2EE Models

E2EE is the strongest privacy mode the CLI offers. The CLI uses it when the model catalog advertises E2EE support (`supportsE2EE`). A model ID that contains `e2ee`, or the `--e2ee` flag, requires E2EE: if the catalog does not advertise it for that model, the CLI exits without sending the prompt. `--no-e2ee` turns E2EE off and falls back to TEE mode, and the CLI says so on stderr, even with `-q`. With E2EE on:

1. The CLI fetches the server's attestation report and checks it (see [TEE Attestation](#tee-attestation))
2. An ephemeral key pair is generated for the session
3. All messages are encrypted client-side using ECDH + AES-GCM to the enclave key named in the attestation report
4. Responses are decrypted client-side as they stream. If a chunk is not encrypted or fails to decrypt, or the stream ends without a finish reason, output stops and the command exits with an error. "Response decrypted end-to-end" appears only after a complete reply

```bash
# List E2EE-capable models
venice models --e2ee

# Chat with E2EE
venice chat -m <e2ee-capable-model> "Your private message here"

# TEE mode without E2EE: Venice's proxy can read the prompt
venice chat -m <e2ee-capable-model> --no-e2ee "Not end-to-end encrypted"
```

**Note:** E2EE mode disables tools and web search to maintain end-to-end encryption. Multimodal attachments (`--image`, `--file`, `--audio`, `--video`) are not supported with E2EE or TEE models.

### TEE Models

TEE (Trusted Execution Environment) models run in secure enclaves, according to the server's attestation report. For models with TEE support, the CLI fetches that report and refuses to send the prompt if it fails the checks described in [TEE Attestation](#tee-attestation). TEE mode does not encrypt the prompt end to end: Venice's API proxy can read it, and the attestation is not bound to the request.

```bash
# List TEE-capable models
venice models --tee

# Chat in TEE mode (the attestation report is checked first)
venice chat -m <tee-capable-model> "Hello from the command line"
```

## Environment Variables

| Variable | Description |
|----------|-------------|
| `VENICE_API_KEY` | API key (overrides config file) |
| `VENICE_SKILL` | Name of the agent skill running the CLI, added to the User-Agent as `skill/<name>` (same as `--skill`) |
| `NO_COLOR` | Disable colored output |

## Requirements

- Node.js 22.12 or later
- A Venice AI API key

## Development

```bash
# Clone the repo
git clone https://github.com/veniceai/venice-cli.git
cd venice-cli

# Install dependencies
npm install

# Build
npm run build

# Run locally
npm run dev -- chat "Hello"
```

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines.

## Security

To report a vulnerability, follow [SECURITY.md](SECURITY.md). Please don't
open a public issue.

## License

MIT © Venice AI

---

Made with ❤️ for privacy-conscious developers.
