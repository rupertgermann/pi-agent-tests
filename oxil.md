# Running Mistral 5 Nano 95B with OXIL and Pi

## Apple M2 Max · 20 December 2026

**Use `pi-mistral5` on this Mac.** It runs Pi against
[Mistral 5 Nano 95B-A7B](https://huggingface.co/oxil-engine/NemoChonk-Nano-95B-A7B-OXIL-Q3-MTP)
served by [OXIL](https://github.com/zach0028/oxil), a Rust and Metal
inference engine for Apple Silicon. Choose `low`, `high` (default) or `max`
reasoning. The model always reasons, so there is no Off level.

The first [smoke tests](#first-measurements) decoded at **53 to 57 tokens/s**.
They confirm that the setup works. They are not a benchmark comparable to
the [Qwen4 tables](llama.cpp.md#qwen4-throughput).

### Start a local session

```bash
pi-mistral5                    # Thinking High, 524k context
pi-mistral5 --thinking low
pi-mistral5 --thinking max -c  # continue the last session
oxil stop                      # free the memory when done
```

The launcher at `~/.local/bin/pi-mistral5` starts the OXIL server on
`127.0.0.1:8081` if it is not running, waits for `/health`, checks the
loaded model and starts Pi. Loading the weights takes two to three minutes,
so the server **keeps running after Pi exits**. That differs from
[`pi-qwen4`](llama.cpp.md#start-a-local-session), which stops its server.
Port 8080, OXIL's default, belongs to Docker Desktop on this Mac.

The launcher, Pi profile and weights live outside this repository. Running
plain `pi` still uses `openai/gpt-6.1-sol`.

### OXIL installed configuration

| Component | Setting |
| --- | --- |
| Hardware | Apple M2 Max, 12 CPU cores, 38 GPU cores, 96 GB unified memory, macOS 14.8.9 |
| Runtime | [OXIL v0.1.10](https://github.com/zach0028/oxil/releases/tag/v0.1.10) built from source at `1141909`, Rust 1.100.1, Xcode 16.2 |
| Binaries | `~/.local/bin/oxil` and `~/.local/bin/oxil-server`, deployment target macOS 14.0 |
| MLX | Homebrew `mlx` 0.32.5 at `/opt/homebrew/opt/mlx` |
| Model | Mistral 5 Nano 95B-A7B, OXIL Q3 with the MTP head, text only |
| Weights | `~/models/NemoChonk-Nano-95B-A7B-OXIL-Q3-MTP/`, five safetensors shards (44.17 GiB) |
| Pi provider | `oxil` in `~/.pi/agent/models.json`, OpenAI completions at `http://127.0.0.1:8081/v1` |
| Limits | 524,288-token context in Pi (the server advertises 1,048,576), 32,768 output tokens |
| GPU and cache | Metal 3 (`decode_backend: direct-metal3`), TQ4 KV cache, 12 GiB SSD cache cap |
| OXIL settings | `~/.config/oxil/config.json` with `port: 8081` and the model directory, all else default |

### Why a source build

The [thread that prompted this test](https://x.com/bebuu_ai/status/2134598668565254527)
installs OXIL with `brew install zach0028/oxil/oxil`. That prebuilt
`oxil-server` did not start here:

- It is built for **macOS 15.0**. This Mac runs 14.8.9.
- It links against **mlx 0.33.0**. Homebrew installed 0.32.5 on macOS 14,
  and `dyld` stopped on a missing `quantized_matmul` symbol.

Building the same tag locally fixed both problems.

```bash
brew install mlx
git clone --depth 1 --branch v0.1.10 https://github.com/zach0028/oxil.git
cd oxil
MACOSX_DEPLOYMENT_TARGET=14.0 cargo build --release --bin oxil --bin oxil-server
install -m 755 target/release/oxil target/release/oxil-server ~/.local/bin/
oxil doctor
oxil config set port 8081
oxil models pull mistral5-q3
oxil start
```

`oxil start` reports a startup timeout while the model is still loading.
The server continues in the background. Poll `/health` or run `oxil status`.

Rebuild after `brew upgrade mlx`, because the binary checks that the
runtime `libmlx` matches the version it was compiled against.

**Metal 4 is unavailable on macOS 14.** OXIL advertises Direct Metal 4,
which needs macOS 26. On this Mac the engine falls back to Metal 3, so the
numbers below do not measure the Metal 4 path.

**The project is very young.** The repository was eight days old on the
test date. Before installing, the source was scanned for network targets,
process spawning and persistence, with nothing unusual found. That is not
a full audit.

### Launcher and Pi profile

`~/.local/bin/pi-mistral5`:

```bash
#!/bin/bash
# Run Pi against Mistral 5 Nano 95B on the local OXIL server (starts it if needed, leaves it running).
set -euo pipefail
model=NemoChonk-Nano-95B-A7B-OXIL-Q3-MTP
url=http://127.0.0.1:8081

case "${1:-}" in
  -h|--help)
    echo "pi-mistral5 [Pi-Optionen] [Prompt]"
    echo "Standard: Thinking High (low|high|max). Server beenden: oxil stop. Weitere Optionen: pi --help"
    exit 0 ;;
esac
command -v pi >/dev/null && command -v oxil >/dev/null || { echo "Pi oder oxil fehlt." >&2; exit 1; }

health() { curl -q --noproxy '*' -fs --max-time 2 "$url/health"; }
if ! health >/dev/null; then
  echo "Starte OXIL mit Mistral 5 Nano 95B (Laden dauert ca. 2-3 Minuten) …" >&2
  # `oxil start` gives up waiting before the 44 GiB load finishes; the server keeps loading.
  oxil --port 8081 start >/dev/null 2>&1 || true
  until health >/dev/null; do
    if ! pgrep -x oxil-server >/dev/null || (( SECONDS > 600 )); then
      echo "OXIL-Server konnte nicht starten (siehe: oxil logs)." >&2
      exit 1
    fi
    sleep 2
  done
fi
if [[ $(health | jq -r .loaded_model) != "$model" ]]; then
  echo "OXIL hat nicht $model geladen (oxil models use … && oxil restart)." >&2
  exit 1
fi
exec pi --offline --provider oxil --model "$model" --thinking high "$@"
```

`providers.oxil` in `~/.pi/agent/models.json`:

```json
{
  "baseUrl": "http://127.0.0.1:8081/v1",
  "api": "openai-completions",
  "apiKey": "oxil",
  "models": [{
    "id": "NemoChonk-Nano-95B-A7B-OXIL-Q3-MTP",
    "name": "Mistral 5 Nano 95B · OXIL Q3 (M2 Max)",
    "contextWindow": 524288,
    "maxTokens": 32768,
    "input": ["text"],
    "reasoning": true,
    "thinkingLevelMap": {
      "off": null, "minimal": null, "low": "low",
      "medium": null, "high": "high", "max": "max"
    },
    "compat": {
      "supportsStore": false,
      "supportsDeveloperRole": false,
      "supportsReasoningEffort": true,
      "supportsStrictMode": false,
      "supportsUsageInStreaming": true,
      "maxTokensField": "max_tokens"
    }
  }]
}
```

The server listens only on loopback and does not check the key, so
`apiKey` is a placeholder. Pi sends the mapped level as `reasoning_effort`.
OXIL accepts `low`, `high` and `max` for Mistral 5 and treats `off` as
`low`, which is why the profile hides Off. The streaming endpoint returns
reasoning as `reasoning_content` and tool calls in the OpenAI format.

### City Explorer output limits

The [City Explorer comparison](README.md#city-explorer) on December 21
used Pi 1.10.0 and the model above. The initial isolated Pi profile set
`contextWindow` to 65,536 and `maxTokens` to 32,768. Low produced both
files. Harbor High and Original Max each used all 32,768 tokens in the
first response without completing a write.

OXIL v0.1.10 also caps each Mistral 5 chat response in
[`mistral5_routes.rs`](https://github.com/zach0028/oxil/blob/1141909/crates/oxil-server/src/mistral5_routes.rs#L522).
For the High and Max tests, a separate local build of commit `1141909`
changed only the upper bound in the OpenAI chat handler.

```diff
-    let max_tokens = req.effective_max_tokens().clamp(1, 32_768);
+    let max_tokens = req.effective_max_tokens().clamp(1, 65_536);
```

The test server listened on `127.0.0.1:18087` with its own SSD cache.
The isolated Pi profile used `contextWindow: 131072` and `maxTokens: 65536`.
The installed server, launcher and regular Pi profile kept their defaults.
Each request used the original prompts and the model's native effort
setting. Pi can reduce the output allowance as the context fills up.

Both server builds exited with `SIGSEGV` during shutdown. The macOS crash
reports point to `oxil_metal_m5_slot_destroy`. Both failures came after the
requests had finished. The recorded token counts match OXIL telemetry.

### First measurements

All requests ran on the warmed-up server on 20 December 2026. The server
log reported a **142.1 s** warm-up after start.

#### OXIL smoke tests

| Request | Client | Thinking | Result | Prompt tokens | Output tokens |
| --- | --- | --- | --- | ---: | ---: |
| One German sentence with `17 × 23` | `oxil ask` | Server default | Correct, 18.1 s to first token, 57.1 tokens/s | 40 | 77 |
| Palindrome function | `/v1/messages` | Server default | Correct code | 41 | 253 |
| `ls` through a `bash` tool | `/v1/chat/completions`, streaming | Server default | Tool call `ls -la` | 77 | 80 |
| `Reply with PI_OK`, tools disabled | `pi-mistral5 -p` | High | `PI_OK` in 19.8 s | — | — |
| Write and run FizzBuzz | `pi-mistral5 -p` | Low | Correct file and output in 19.9 s | — | — |

The Pi times are wall-clock times for the whole command, including Pi's
system prompt and, for FizzBuzz, the model requests around both tool calls.

#### OXIL server statistics

`oxil stats` summarizes the most recent requests.

| Snapshot | Requests | Median time to first token | Longest time to first token | Median decode speed | Fastest decode speed |
| --- | ---: | ---: | ---: | ---: | ---: |
| After the two direct prompts | 2 | 9.2 s | 18.0 s | 53.9 tokens/s | 56.5 tokens/s |
| After the Pi smoke tests | 7 | 12.4 s | 181.8 s | 52.7 tokens/s | 64.1 tokens/s |

One of the seven requests waited **181.8 s** for its first token. Which
request that was has not been identified.

The thread reports 61 tokens/s for the same checkpoint on an M1 Max with
64 GB. That is a different machine, and the OXIL README does not state
which macOS version or Metal path produced the number.

### Solar System in Pi

Mistral 5 Nano built the
[Solar System demo](solar-system/solar-system--pi--mistral-5-nano-95b.html)
from the [original solar prompt](PROMPTS.md#solar-system) in **771.4 s**
with Thinking High. Pi finished its checks and final reply **893.7 s**
after the prompt (14 min 54 s). The interactive `pi-mistral5` session
started at 19:51 UTC and received the prompt at 21:07:30. Pi's session log
gives the following timeline. Each duration runs from the previous step
and includes waiting for the first token.

| Step | Finished (UTC) | Duration | New input | Cache reads | Output |
| --- | --- | ---: | ---: | ---: | ---: |
| First reply and `ls -la` | 21:11:38 | 247.9 s | 2,275 | 1,024 | 85 |
| Reasoning and writing the HTML file | 21:20:22 | 523.5 s | 175 | 3,299 | 22,029 |
| Self-check with a Python script | 21:22:08 | 106.5 s | 22,049 | 3,474 | 248 |
| Final reply | 21:22:24 | 15.9 s | 265 | 25,523 | 508 |

- **The first step was almost all waiting.** `oxil stats` reported 243.6 s
  to the first token for one request. The server had been idle for 76 minutes.
- **Half of the long step was reasoning.** The log holds 37,440 characters
  of reasoning next to a 36,978-byte file. Pi counts both as output, which
  gives 42.1 tokens/s over the whole step.
- **The self-check paid for the file again.** Pi logged 22,049 new input
  tokens for it, so the output of the previous step did not come from the cache.
- **The result is one write.** It matches the demo file byte for byte, with
  no follow-up edits. The model then checked for a single script block and
  external URLs.

The demo opens offline without console errors and animates all eight
planets. Pause and resume also worked in the offline Chrome check
from the benchmark report.

**The Mac was short on memory during the run.** At 21:20 UTC, 64.4 GB of
the 65.5 GB swap space were in use. `oxil-server` itself had a 1.4 GB
footprint, which does not include the 44 GiB of weights. The largest
processes were `sd-server`, the Docker VM, WindowServer and PhpStorm.
That may explain the long waits for the first token. It has not been
verified.

### Voxel Pagoda Garden in Pi

Mistral 5 Nano built the
[Voxel Pagoda Garden](voxel-pagoda-garden/voxel-pagoda-garden--pi--mistral-5-nano-95b--oxil-high.html)
from the [original garden prompt](PROMPTS.md#sakura-sanctuary) with
Thinking High. A new `pi-mistral5` session started at 21:38 UTC and
received the prompt at 21:39:46. The HTML was finished after **930.7 s**
(15 min 31 s) and Pi's final reply came after **1,107.3 s** (18 min 27 s).
The boundaries follow [the Qwen4 log analysis](llama.cpp.md#reading-the-pi-logs).

| Phase | Finished (UTC) | Duration | New input | Cache reads | Output |
| --- | --- | ---: | ---: | ---: | ---: |
| Two planning replies with shell checks | 21:44:02 | 255.3 s | 2,702 | 4,371 | 4,276 |
| Reasoning and writing the HTML file | 21:53:40 | 578.7 s | 4,096 | 3,726 | 22,962 |
| One-line CSS fix | 21:55:17 | 96.7 s | 22,984 | 7,822 | 220 |
| Chrome checks, opening Chrome and final reply | 21:58:14 | 176.6 s | 7,367 | 378,066 | 3,882 |

#### Mistral 5 Nano garden totals

| Garden run totals | To finished HTML | Through Pi's final reply |
| --- | ---: | ---: |
| Elapsed (s) | 930.7 | 1,107.3 |
| New input tokens | 29,782 | 37,149 |
| Output tokens | 27,458 | 31,340 |
| Tokens read from cache | 15,919 | 393,985 |
| Output tokens per elapsed second | 29.5 | 28.3 |
| HTML size (kB) | 31.4 | 31.4 |

- **The garden took 3.6 times as long as local Qwen4 High** (257.5 s) and
  produced a file 1.8 times the size. Qwen4 ran on llama.cpp with an
  8,192-token response limit, so the runs differ in more than the model.
- **The model fixed its own typo.** The write contained
  `rgba(117,  sixty, 80, .12)`. The next step replaced `sixty` with `96`.
  Replaying the write and that edit reproduces the file byte for byte.
- **The write was paid for again, as in the solar run.** The step after
  the write logged 22,984 new input tokens.
- **The model checked its work without seeing it.** It took a headless
  Chrome screenshot and tried to read the PNG. The Pi profile is text-only,
  so it analyzed the image with Python instead: color counts, a bounding
  box and an ASCII rendering. Then it opened the file in Chrome.

A separate headless Chrome check at 1440 × 900 found no page errors. The
loading overlay cleared, the petals animate, the Dusk button switches the
lighting, and dragging and scrolling move the camera. The scene shows a
five-tier pagoda on a floating island with two cherry trees, a pine, a
golden maple, bamboo, a torii gate, a koi pond and four stone lanterns.
It loads Three.js r160 from jsDelivr and needs internet access.

The Mac was still short on memory. At 21:50 UTC, 62.5 GB of 63.5 GB swap
space were in use.

### Voxel Pagoda Garden 10x in Pi

At 22:47:59 UTC the same session got a second prompt,
[“make it 10 times better!!”](PROMPTS.md#voxel-pagoda-garden-10x). Mistral
5 Nano rewrote the garden in place as the
[10x version](voxel-pagoda-garden/voxel-pagoda-garden-10x--pi--mistral-5-nano-95b--oxil-high.html).
The last file change came after **1,422.4 s** (23 min 42 s) and Pi's final
reply after **1,496.5 s** (24 min 57 s).

| 10x phase | Finished (UTC) | Duration | New input | Cache reads | Output |
| --- | --- | ---: | ---: | ---: | ---: |
| Reasoning, plan and backup of the first version | 22:56:05 | 485.6 s | 9 | 38,483 | 8,410 |
| Rewriting the HTML file | 23:02:01 | 356.7 s | 8,414 | 38,492 | 14,613 |
| Chrome checks and four edits | 23:11:41 | 580.1 s | 30,273 | 1,354,902 | 7,996 |
| Last check, opening Chrome and final reply | 23:12:56 | 74.1 s | 2,815 | 313,937 | 1,050 |

#### Mistral 5 Nano 10x totals

| 10x run totals | To last file change | Through Pi's final reply |
| --- | ---: | ---: |
| Elapsed (s) | 1,422.4 | 1,496.5 |
| New input tokens | 38,696 | 41,511 |
| Output tokens | 31,019 | 32,069 |
| Tokens read from cache | 1,431,877 | 1,745,814 |
| Output tokens per elapsed second | 21.8 | 21.4 |
| HTML size (kB) | 39.2 | 39.2 |

#### Mistral 5 Nano garden before and after

| Garden detail | First version | 10x version |
| --- | ---: | ---: |
| Static cubes | 9,608 | 11,914 |
| Cherry trees | 2 | 3 |
| Stone lanterns | 4 | 6 |
| Falling petals | 110 | 160 |
| Koi | 3 | 3 |
| Butterflies | 0 | 8 |
| Fireflies at dusk | 0 | 60 |
| HTML size (kB) | 31.4 | 39.2 |

- **The scene grew by a quarter, with more life in it.** The 10x version
  has 1.24 times the static cubes. The koi now swim. New are an arched
  bridge, a waterfall off the island, a bench, butterflies, fireflies,
  bloom post-processing, a cube counter and the keys D, O and R.
- **The second round needed 1.5 times as long to reach its final file.** The model
  spent 485.6 s before its first tool call and 580.1 s on checking.
  It made 26 model requests, and the growing context was read from
  cache each time.
- **A false alarm cost several steps.** The first screenshot looked washed
  out. The model switched bloom off, then found that the screenshot had
  caught the loading overlay mid-fade, and switched bloom back on. One
  edit failed and succeeded on the retry.
- **A test hook stayed in the file.** `?dusk` and `?orbit` in the URL start
  the scene in dusk mode or with auto orbit. The model added them to take
  its dusk screenshot.

Qwen4 35B got the same two prompts afterwards. See the
[comparison of both models](README.md#mistral-5-nano-and-qwen4-with-a-10x-follow-up).

Both counts of static cubes are the same on every load. The first version
got a one-line counter in a scratch copy and the 10x version shows its
count on the page. A headless Chrome check at 1440 × 900 found no page
errors, and the buttons, dragging and scrolling work as in the first
version.

### Not yet tested

- Long sessions and large contexts, including the 524k window.
- Thinking Max.
- Continuous batching, vision and the SSD session cache.
- The same prompt on an idle Mac, to separate OXIL's speed from memory pressure.
