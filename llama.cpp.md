# Running Qwen with llama.cpp and Pi

## Apple M2 Max · 13 December 2026

**Use `pi-qwen4` on this Mac.** The launcher defaults to Thinking Off and
multi-token prediction (MTP) with up to three draft tokens. MTP 3 had the
highest median generation speed in both modes, **74.0 tokens/s** with
Thinking Off and **70.5 tokens/s** with High. For the long TypeScript
audit, Off finished in **28.5 s** with MTP 3. High reached the original
8,192-token output limit with every MTP setting. The [current limits](#output-and-reasoning-budgets)
give High more room to finish the answer.

### Start a local session

Run one of these commands in the project directory on the configured Mac.

```bash
pi-qwen4                              # 64k, Thinking Off
pi-qwen4 --ctx-size 128k              # 128k, Thinking Off
pi-qwen4 --ctx-size 256k              # 256k, Thinking Off
pi-qwen4 --ctx-size 256k --thinking high
```

Use `--thinking high` with any size. To change the context window, exit
the current Pi session and start a new one. Only one launcher can use
port 18084 at a time. Larger windows need more memory for the KV cache.
The window covers the entire conversation, tools and response together.
All three profiles allow up to **32,768 output tokens per response**.
Thinking High can spend up to **8,192 of those tokens** on reasoning.

| Launcher option | Tokens | Pi model ID and server alias |
| --- | ---: | --- |
| `--ctx-size 64k` (default) | 65,536 | `Qwen4-35B-A3B-Q4_K_M` |
| `--ctx-size 128k` | 131,072 | `Qwen4-35B-A3B-Q4_K_M-128k` |
| `--ctx-size 256k` | 262,144 | `Qwen4-35B-A3B-Q4_K_M-256k` |

The local launcher at `~/.local/bin/pi-qwen4` starts a private server on
`127.0.0.1:18084` with a fresh API key. It checks the selected Pi profile's
`contextWindow` before loading the weights, waits for `/health`, verifies
the alias at `/v1/models` and starts Pi. Exiting Pi stops the server.
The three profiles share one set of GGUF files. The launcher, profiles
and weights live outside this repository. Running plain `pi` still uses
`openai/gpt-6.1-sol`.

See [what each parameter does](#launcher-and-server-parameters) or
[start the server manually](#start-the-qwen4-server-with-128k-context).

**Context check.** On a separate local test port (18085), each size
answered a short prompt. The server's `n_ctx_slot` and Pi's
`contextUsage.contextWindow` matched the table after each request.
The 256k run used Thinking High. These checks cover allocation and a
short exchange. They did not fill the context windows.

**Verified with Pi 1.0.2.** In the default mode, Pi called its `read` tool
and returned a random value from a test file exactly. With `--thinking high`,
Pi returned a reasoning block and the correct arithmetic result. Both tests
used the local provider. Port 18084 was free again after exit.

### Output and reasoning budgets

The context window limits the conversation as a whole. Pi also limits
each model response, including reasoning, visible text and tool calls.
Both limits apply on every request.

| Pi mode | Total output limit | Reasoning budget | Room for the answer and tool calls |
| --- | ---: | ---: | --- |
| `--thinking off` (default) | 32,768 | Disabled | Up to 32,768 tokens |
| `--thinking high` | 32,768 | 8,192 | About 24,576 tokens if reasoning uses its full budget, more if it finishes early |

These figures assume enough free context. Pi 1.0.2 subtracts the estimated
input and a 4,096-token safety margin from the context window. If less
than 32,768 tokens remain, Pi reduces the requested output limit.

At the reasoning limit, llama.cpp closes the thinking block so the model
can continue with an answer or a tool call. Reaching the **total** output
limit can still trigger
`Response was truncated before completion.` even with free context.

The settings live in all three `qwen4-local` profiles in
`~/.pi/agent/models.json`. Pi sends `max_tokens: 32768` for a fresh
conversation and adds `reasoning_budget_tokens: 8192` only for High.
The [manual server command](#start-the-qwen4-server-with-128k-context)
uses the same budgets when you connect through Pi.

If Pi was already running when you changed the profiles, exit it and
resume the last session in the same project directory. For example,
to continue with 128k context and Thinking High, run

```bash
pi-qwen4 --ctx-size 128k --thinking high -c
```

**Verified with Pi 1.0.2 on port 18085.** All three profiles sent
`max_tokens: 32768`. The 128k and 256k High requests also sent
`reasoning_budget_tokens: 8192`. The 64k Off request omitted it.
With 128k and High, the [160-row TypeScript audit](#typescript-audit-and-the-output-limit)
finished with **10,933 output tokens** and `stopReason: "stop"`.
The response included a visible answer and a code block.

### Installed configuration

| Component | Setting |
| --- | --- |
| Hardware | Apple M2 Max, 12 CPU cores, 38 GPU cores, 96 GB unified memory, macOS 14.8.9 |
| Runtime | [llama.cpp b13171](https://github.com/ggml-org/llama.cpp/releases/tag/b13171), Apple Silicon, `1.1.1-dev` at `88405c1af` |
| Server binary | `~/.local/share/llama.cpp/llama-b13171/llama-server` |
| Model | [Qwen4-35B-A3B](https://huggingface.co/Qwen/Qwen4-35B-A3B), Q4_K_M, text only |
| Weights | `~/llama-models/Qwen4-35B-A3B-Q4_K_M/`, three GGUF shards (32.9 GB) plus the Q4_0 MTP file (1.1 GB) |
| Pi provider | `qwen4-local` in `~/.pi/agent/models.json`, OpenAI completions at `http://127.0.0.1:18084/v1` |
| Limits | 64k (default), 128k or 256k context, 32,768 output tokens including up to 8,192 for reasoning in High, one slot, eight CPU threads |
| GPU and cache | Metal, all layers requested on GPU, F16 keys and values, 1,024 MiB prompt cache |
| Speculative decoding | `draft-mtp`, up to three draft tokens, draft layers on GPU |

**Runtime check after the benchmark.** The server managed by `pi-qwen4`
returned `{"status":"ok"}` from `http://127.0.0.1:18084/health`. Its launch
arguments already matched the MTP 3 benchmark settings, including
`--spec-draft-n-max 3`, `-ctk f16 -ctv f16` and `-c 65536`. No restart
was needed. The server automatically disabled the unsupported **Flash
Attention over K/V rows** operation on this Mac. Metal remained active.

Pi selects Thinking Off or High per request. Both use the same server.
The [16,384-token tests](#typescript-audit-and-the-output-limit)
overrode the request limit only for those three API calls.

[Stable v1.1.1](https://github.com/ggml-org/llama.cpp/releases/tag/v1.1.1)
added Qwen4 support. The separate b13171 build includes subsequent fixes for
[Qwen4 MTP](https://github.com/ggml-org/llama.cpp/pull/33778),
[fused QKV](https://github.com/ggml-org/llama.cpp/pull/33853) and
[Metal buffer sizing](https://github.com/ggml-org/llama.cpp/pull/33887).
The existing Homebrew build b10964 (0.4.1) and standalone `llama` b11046
(0.4.1-dev) remain installed.

The download used [ggml-org's pinned GGUF revision](https://huggingface.co/ggml-org/Qwen4-35B-A3B-GGUF/tree/3491e7cd686ae33d406931faf76db98fc6cb9c06).
After switching VPNs, the two large transfers ran at about 112 and 108 MB/s.
SHA-256 checks passed for all three shards, the MTP file and the llama.cpp archive.
The launcher points `-m` at the first shard and keeps all three in the same
directory. Pi supplies the tools.

### Launcher and server parameters

#### `pi-qwen4` and Pi

| Parameter | What it does | Why this setting |
| --- | --- | --- |
| `--ctx-size 64k`, `128k` or `256k` | Selects the server window and the matching Pi model ID. Also accepts `65536`, `131072`, `262144`, uppercase `K` and the `--ctx-size=128k` form. | Keeps Pi's context accounting and automatic compaction aligned with the server. The 64k default preserves the original memory footprint. |
| `-h`, `--help` | Prints launcher usage and exits before loading the model. | Check the available sizes quickly. Use `pi --help` for Pi's full option list. |
| `--` | Ends option parsing. Following arguments go to Pi as prompt text or file arguments. | Lets a prompt start with a flag such as `--ctx-size`. |
| `-c`, `--continue` | Pi resumes the previous session. | The launcher leaves Pi's shortcut intact. For example, `pi-qwen4 --ctx-size 128k -c` resumes with a 128k server. |
| `--offline` | Pi skips startup network operations. | Keeps startup local while allowing requests to the loopback server. |
| `--provider qwen4-local` | Selects the OpenAI-compatible provider in `~/.pi/agent/models.json`. | Routes requests to `http://127.0.0.1:18084/v1` and loads the Qwen sampling settings. |
| `--model <id>` | Selects the model ID from the size table. | Pi reads the correct context limit and sends the alias the server advertises. |
| `--thinking off` or `--thinking high` | Sets Qwen's chat-template thinking mode and selects the corresponding sampling settings. | Off is the faster default in the local tests. High enables reasoning, which shares the response budget. |
| `PI_QWEN4_KEY` | Supplies Pi with the server's session key through the provider's `apiKey` entry. | Both processes use the same random key without storing it in the profile. |
| `PI_CODING_AGENT_DIR` | Overrides Pi's configuration directory, normally `~/.pi/agent`. | The launcher checks the same `models.json` that Pi will read. |

Other Pi arguments pass through unchanged. The launcher handles the
provider and model selection, so leave those two options to it.

#### `llama-server`

| Parameter | What it does | Why this setting |
| --- | --- | --- |
| `-m <first shard>` | Loads the split Q4_K_M model, starting at `00001-of-00003.gguf`. | llama.cpp finds the other two shards in the same directory. |
| `--alias <id>` | Sets the model name exposed by the API. | Each context size has a matching Pi profile for the same weights. |
| `--host 127.0.0.1` | Binds to IPv4 loopback. | Only clients on this Mac need access. |
| `--port 18084` | Sets the HTTP listener port. | Matches the Pi provider URL and launcher health checks. |
| `LLAMA_API_KEY` | Sets the API key for authenticated requests. | The launcher generates a new key with `openssl rand -hex 32` for each session to limit access by other local clients. |
| `--offline` | Uses local model files and disables remote downloads. | All GGUF shards and the MTP module are already on disk. |
| `--no-agent` | Keeps the server's built-in agent tools and CORS proxy disabled. | Pi supplies and runs the tools. |
| `--no-ui` | Disables the built-in Llama Chat web app. | Pi only needs the API. |
| `--no-mmproj` | Skips automatic loading of a multimodal projector. | This profile accepts text only. |
| `--jinja` | Renders messages and tool definitions with the model's Jinja chat template. | Qwen uses that template for tool calls and the thinking switch. |
| `--reasoning-format deepseek` | Separates reasoning into `message.reasoning_content`. | Pi can display reasoning separately from the answer in High mode. |
| `--parallel 1` | Creates one request slot. | A single Pi session can use the full window. |
| `--ctx-size N` (server shorthand `-c`) | Sets the context in tokens at startup. | The launcher expands the selected size into an exact token count instead of using the model's larger native window. |
| `-t 8` | Uses eight CPU threads for generation. Prompt processing inherits this count. | Matches the M2 Max's eight performance cores and the benchmark configuration. |
| `-ngl all` | Requests GPU offload for every model layer. | Uses the M2 Max's Metal GPU for the main model. |
| `--flash-attn on` | Requests Flash Attention where supported. | Reduces intermediate memory use during attention. This build skips the unsupported K/V row operation on this Mac. |
| `-ctk f16` | Stores attention keys in half precision. | Keeps the benchmark's key precision and avoids quantizing the keys. |
| `-ctv f16` | Stores attention values in half precision. | Keeps the same precision for values. Both F16 caches use more memory than Q8_0. |
| `--cache-ram 1024` | Limits the RAM prompt cache to 1,024 MiB. | Bounds memory for reusing previous prompts. The active context has its own KV cache. |
| `--spec-type draft-mtp` | Enables speculative decoding with multi-token prediction. | The main model can verify several proposed tokens in one pass. |
| `--spec-draft-model <file>` | Loads `mtp-Qwen4-35B-A3B-Q4_0.gguf`. | This companion module proposes tokens for the Qwen4 model. |
| `--spec-draft-ngl all` | Requests GPU offload for all draft layers. | Keeps drafting on Metal alongside the main model. |
| `--spec-draft-n-max 3` | Proposes up to three tokens per draft step. | Three gave the [highest median generation speed](#generation-speed-over-128-tokens) among the tested settings in both modes. |

#### Pi model profiles

In `~/.pi/agent/models.json`, `providers.qwen4-local` uses
`baseUrl: "http://127.0.0.1:18084/v1"` and `api: "openai-completions"`
to send requests to llama.cpp's Chat Completions endpoint.
`apiKey: "$PI_QWEN4_KEY"` reads the launcher's temporary key.

The three entries in `models` differ only in `id` (the API alias),
`name` (the display label) and `contextWindow`. Keep the other settings
in sync when tuning them.

| Setting | What it does | Why this setting |
| --- | --- | --- |
| `contextWindow` | Gives Pi the total token budget for the selected model. | Must match the server's slot size so Pi can decide when to compact the conversation. |
| `maxTokens: 32768` | Caps total output per model call, including reasoning and tool calls. | Gives long answers and code generation four times the original output budget. |
| `samplingParamsByThinkingLevel.high.reasoning_budget_tokens: 8192` | Sends a separate reasoning limit to llama.cpp when High is selected. | Limits reasoning to one quarter of a full response so the model has room to answer or call a tool. |
| `input: ["text"]` | Declares the supported input type. | Matches the server's text-only configuration. |
| `reasoning: true`, `thinkingLevelMap` | Advertises reasoning and maps Off and High to Qwen's two modes. Other levels are disabled. | Pi offers the modes configured for this model. |
| `compat.thinkingFormat: "qwen-chat-template"`, `supportsReasoningEffort: false` | Pi sets `enable_thinking` and `preserve_thinking: true` in `chat_template_kwargs`. | Qwen's template uses a boolean switch for reasoning. Pi also asks it to retain earlier reasoning when rendering the conversation. |
| `compat.maxTokensField: "max_tokens"` | Names the output limit in the HTTP request. | Matches the local Chat Completions endpoint. |
| `compat.supportsStore: false`, `supportsDeveloperRole: false`, `supportsStrictMode: false` | Omits the store flag, uses the system role for instructions and omits strict tool schema mode. | Keeps requests compatible with the local chat template and tool parser. |

The [sampling table](#thinking-off-and-high) lists the exact values.
`samplingParams` sets the common defaults. High adds the reasoning budget
and Off overrides three sampling values through `samplingParamsByThinkingLevel.off`.

| Sampling parameter | What it does | Why this setting |
| --- | --- | --- |
| `temperature` | Scales how strongly sampling favors likely tokens. | Off uses 0.7 for more predictable output. High uses 1.0 to retain the model's original distribution before filtering. |
| `top_p` | Keeps the most likely tokens up to a cumulative probability threshold. | Off uses 0.80 for a narrower choice. High allows 0.95 for more variety. |
| `top_k` | Limits the candidate pool to the 20 most likely tokens. | Filters the long tail in both modes. |
| `min_p` | Filters candidates relative to the most likely token. | Zero leaves this extra filter disabled alongside top-p and top-k. |
| `presence_penalty` | Penalizes tokens that have already appeared. | Off uses 1.5 to discourage repetition. High leaves this penalty at zero. |
| `repeat_penalty` | Applies a multiplicative repetition penalty. | 1.0 is neutral, avoiding a second penalty on top of the presence setting. |

### Start the Qwen4 server with 128k context

For normal use, run `pi-qwen4 --ctx-size 128k`. The manual equivalent
below is useful for watching the startup log or connecting a separate
client. Exit any running `pi-qwen4` session to free port 18084.

Generate a private key once with `openssl rand -hex 32`. Paste it at the
`Session key` prompt in both terminals. Start the server in the first one.

```bash
printf 'Session key: '
read -rs PI_QWEN4_KEY
echo
model=Qwen4-35B-A3B-Q4_K_M
dir="$HOME/llama-models/$model"
LLAMA_API_KEY="${PI_QWEN4_KEY:?Set a private session key first}" \
  "$HOME/.local/share/llama.cpp/llama-b13171/llama-server" \
  -m "$dir/$model-00001-of-00003.gguf" --alias "$model-128k" \
  --host 127.0.0.1 --port 18084 --offline --no-agent --no-ui --no-mmproj \
  --jinja --reasoning-format deepseek --ctx-size 131072 --parallel 1 -t 8 \
  -ngl all --flash-attn on -ctk f16 -ctv f16 --cache-ram 1024 \
  --spec-type draft-mtp --spec-draft-model "$dir/mtp-Qwen4-35B-A3B-Q4_0.gguf" \
  --spec-draft-ngl all --spec-draft-n-max 3
```

Check the startup log for `n_ctx_slot = 131072`. Leave the server running
while you work and stop it with Ctrl+C when finished.

Start Pi in a second terminal with the matching 128k profile.

```bash
printf 'Session key: '
read -rs PI_QWEN4_KEY
echo
export PI_QWEN4_KEY
pi --offline --provider qwen4-local --model Qwen4-35B-A3B-Q4_K_M-128k --thinking off
```

For a manual **256k** start, use `--ctx-size 262144` and change the
`-128k` suffix to `-256k` in both `--alias` and Pi's `--model`.

### Qwen4 throughput

These benchmarks predate the [current budgets](#output-and-reasoning-budgets).
They used the original 8,192-token response limit unless another limit is
given, with no separate reasoning cap.

#### Thinking Off and High

The benchmark sent the same four prompts directly to a warmed-up local
`/v1/chat/completions` endpoint. It used seed 541, disabled prompt reuse
and read both sampling profiles from Pi's `qwen4-local` provider. Switching
to High changes the sampling settings as well as enabling reasoning.

| Pi mode | Temperature | Top P | Top K | Min P | Presence penalty | Repeat penalty |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Off | 0.7 | 0.80 | 20 | 0 | 1.5 | 1 |
| High | 1.0 | 0.95 | 20 | 0 | 0 | 1 |

The main comparison retained 48 measurements, one for each combination
of four tasks, three MTP settings, two thinking modes and two output limits
(128 and 8,192 tokens). The benchmark discarded runs that overlapped with
detected activity on Pi's local server.

- **Generation speed** uses `timings.predicted_per_second` for exactly
  128 generated tokens, including any reasoning. It excludes prompt processing.
- **Response time** runs from sending the request to receiving and decoding
  the response. It includes prompt processing, reasoning and the final text.
  Server startup, Pi's system prompt and tool calls are outside the measurement.

#### Generation speed over 128 tokens

The table shows generated tokens per second. With High, MTP 3 led on all
four tasks and raised the median by **40.6%** over the baseline without MTP.
Only the Python task had started returning visible answer text by token 128
in High mode. The other three were still generating reasoning.

| Task | Thinking | No MTP | MTP 2 | MTP 3 |
| --- | --- | ---: | ---: | ---: |
| JavaScript | Off | 49.6 | 69.6 | 78.9 |
| Git in German | Off | 49.6 | 54.3 | 53.5 |
| Python | Off | 50.0 | 72.8 | 78.4 |
| TypeScript | Off | 48.5 | 61.4 | 69.5 |
| **Median** | **Off** | **49.6** | **65.5** | **74.0** |
| JavaScript | High | 51.3 | 74.7 | 85.9 |
| Git in German | High | 50.4 | 58.2 | 61.3 |
| Python | High | 49.1 | 70.1 | 79.4 |
| TypeScript | High | 49.9 | 59.4 | 61.6 |
| **Median** | **High** | **50.2** | **64.8** | **70.5** |

#### Time to a complete answer

Each cell gives elapsed seconds and the number of generated tokens in
parentheses, including reasoning. A complete response required both
`finish_reason: stop` and visible answer text. These three tasks finished
in every configuration within the original 8,192-token output limit. MTP 3 had the
lowest median time in both modes, **7.6 s** with Off and **17.7 s** with High.

| Task | Thinking | No MTP | MTP 2 | MTP 3 |
| --- | --- | ---: | ---: | ---: |
| JavaScript | Off | 14.6 s (704) | 8.3 s (594) | 7.6 s (594) |
| JavaScript | High | 25.0 s (1,264) | 24.0 s (1,736) | 17.7 s (1,357) |
| Git in German | Off | 20.1 s (980) | 25.1 s (1,445) | 25.1 s (1,354) |
| Git in German | High | 66.4 s (3,300) | 82.1 s (4,792) | 60.9 s (3,577) |
| Python | Off | 9.1 s (439) | 6.1 s (439) | 5.7 s (439) |
| Python | High | 8.8 s (441) | 5.9 s (441) | 5.3 s (441) |

Answer length varied even with the same seed. For example, with MTP 3 the
German explanation took 25.1 s with Off and 60.9 s with High. The Python
answers were almost the same length and finished within 0.4 s of each
other. The benchmark did not score answer quality.

#### TypeScript audit and the output limit

The 160-row audit finished with Thinking Off in every configuration. With
High, all three requests hit the original 8,192-token output limit
(`finish_reason: length`). The High column records **time to cutoff**.
The benchmark excludes this task from the completion-time medians above.

| Configuration | Off, complete (tokens) | High, cutoff at 8,192 | Visible answer at cutoff |
| --- | ---: | ---: | --- |
| No MTP | 50.3 s (2,317) | 170.0 s | None |
| MTP 2 | 35.4 s (2,293) | 138.0 s | None |
| MTP 3 | 28.5 s (2,025) | 123.9 s | Partial |

**Higher-limit check.** Three fresh High requests repeated the same
TypeScript prompt with a 16,384-token output limit. Each started from
scratch. The local Pi profiles still used 8,192 tokens at the time.

| Configuration | Elapsed | Generated tokens | Tokens/s | Result |
| --- | ---: | ---: | ---: | --- |
| No MTP | 340.5 s | 16,384 | 48.4 | Cut off with a partial answer |
| MTP 2 | 260.2 s | 16,384 | 63.6 | Cut off before visible answer text |
| MTP 3 | 157.8 s | 10,831 | 69.7 | Complete |

<details>
<summary>Prompts and request settings</summary>

Each request contained one user message. The client set `cache_prompt` to
`false` and `chat_template_kwargs.enable_thinking` to `false` for Off or
`true` for High. MTP 2 and MTP 3 used the same Q4_0 draft model with
`--spec-draft-n-max` set to 2 or 3. The baseline omitted the draft model
and all speculative decoding flags.

1. **JavaScript** — Write a single JavaScript function that groups an array of objects by date, returning a Map. Include 3 examples. Show only code.
2. **Git in German** — Erkläre die Unterschiede zwischen Merge und Rebase in Git. Verwende ein ausführliches Beispiel mit zwei Branches.
3. **Python** — Implement a small Python class representing a FIFO queue using two stacks. Use type hints. Include three focused tests. Code only.
4. **TypeScript** — Check the following table for numeric gaps or duplicated entries. Explain how to audit it automatically using TypeScript, and provide working code.

The TypeScript prompt ended with 160 newline-separated rows, one per line
after the question. Row `i` was `ID {i}: index {2*i}` for `i` from 0 to 159.

</details>

#### Earlier measurements with Thinking Off

In the first 128-token run, MTP 3 increased median generation speed by
**43.4%** across the four tasks. The table shows generated tokens per second.

| Task | Input tokens | No MTP | MTP 2 | MTP 3 |
| --- | ---: | ---: | ---: | ---: |
| JavaScript grouping by date | 50 | 51.5 | 69.9 | 81.0 |
| Explain Git merge and rebase in German | 48 | 51.6 | 60.7 | 56.2 |
| Python queue with tests | 48 | 51.5 | 76.8 | 78.8 |
| TypeScript audit of a 160-row table | 1,803 | 50.2 | 65.3 | 68.9 |
| **Median** | | **51.5** | **67.6** | **73.9** |

MTP 3 won both short coding tasks and the longer table audit. MTP 2 was
faster on the German explanation. The median gain applies to these tasks.
Throughput at the full 65,536-token context remains untested.

An earlier temperature-zero run used only the first three tasks. Median
throughput was **52.8** tokens/s without MTP, **79.4** with MTP 2 and
**85.8** with MTP 3.

### Voxel Pagoda Garden in Pi

Pi built [three gardens](README.md#voxel-pagoda-garden) with the local
`Qwen4-35B-A3B-Q4_K_M` model on December 13. Off and High started separate
sessions with the [same prompt](PROMPTS.md#voxel-pagoda-garden). Ultra was
a [follow-up](PROMPTS.md#voxel-pagoda-garden-ultra) in the High session.
Each row represents one request from the user, including all model calls
and tool executions up to the stated endpoint.

#### From prompt to finished HTML

| Version | Elapsed | New input | Output | Total excluding cache | Cache reads | Output tokens/s | HTML bytes |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Off | 67.567 s | 3,921 | 4,541 | 8,462 | 0 | 67.2 | 15,654 |
| High | 257.544 s | 4,073 | 17,068 | 21,141 | 104,284 | 66.3 | 17,570 |
| Ultra (High) | 256.672 s | 95 | 16,420 | 16,515 | 120,824 | 64.0 | 25,961 |

High took **3.8 times as long as Off** at a similar output rate. Its first
response hit the 8,192-token limit after 147.8 seconds. Pi rejected the
incomplete `write` call, then wrote the HTML in four chunks and fixed a
lantern coordinate. The measurements include the failed attempt. Ultra
used four chunks on its first attempt.

#### From prompt through Pi's final reply

These cumulative figures include opening Chrome and generating the final reply.

| Version | Elapsed | New input | Output | Total excluding cache | Cache reads |
| --- | ---: | ---: | ---: | ---: | ---: |
| Off | 73.540 s | 3,971 | 4,846 | 8,817 | 17,011 |
| High | 265.711 s | 4,126 | 17,526 | 21,652 | 146,654 |
| Ultra (High) | 267.835 s | 123 | 16,998 | 17,121 | 197,213 |

#### Reading the Pi logs

- **Time** starts at each user message's `message.timestamp` (Off 17:10:41,
  High 17:45:14, Ultra 18:34:56 UTC). This excludes session startup and
  the pause before Ultra. The first table ends at the
  successful tool result for Off's write, High's final edit or Ultra's last
  append and syntax check. The second ends at the log entry's `timestamp`
  for Pi's completed reply.
- **Token totals** sum `usage.input` and `usage.output` across assistant messages.
  Output includes reasoning and tool calls. The logs give no separate
  reasoning count. The cache column sums `usage.cacheRead` in tokens, so the
  same context can count many times. Ultra's first call reused 21,646 tokens
  from High, which explains the small amount of new input.
- **Output tokens/s** divides generated tokens by elapsed wall time,
  including prompt processing and tools. The [128-token benchmark](#generation-speed-over-128-tokens)
  measures decoding alone.

### Qwen3.8 build and cache comparison

Both builds ran `llama-bench` on the same cached
`Qwen3.8-27B-UD-IQ3_XXS.gguf` with Metal, eight threads, Flash Attention
enabled and no MTP. The Q4_K_M weights and MTP file from the earlier
experiments were missing from the cache. The older 11–16 tokens/s figures
below came from different configurations.

| Mean tokens/s | Runs | Homebrew b10964 | b13171 |
| --- | ---: | ---: | ---: |
| Process a 512-token prompt, F16 | 3 | 167.0 | 170.0 |
| Generate 64 tokens, F16 | 3 | 16.2 | 17.9 |
| Generate 128 tokens, F16, reversed build order | 4 | 16.9 | 17.7 |
| Generate 64 tokens after 4,096 tokens, F16 | 3 | 16.3 | 16.8 |
| Generate 64 tokens after 4,096 tokens, Q8_0 | 3 | 14.6 | 15.3 |

The newer build improved the 128-token generation rate by **4.4%**.
F16 was faster than Q8_0 at 4,096 tokens on both builds. That cache
comparison used Qwen3.8. The Qwen4 runs above all used F16.

---

## Earlier Qwen3.8-27B-GGUF recipes and measurements

### Georgi Gerganov @ggerganov

#### Simple
```bash
llama serve -hf ggml-org/Qwen3.8-27B-GGUF --spec-type draft-mtp
```

#### Advanced
```bash
llama serve \
  -hf ggml-org/Qwen3.8-27B-GGUF \
  --spec-default \
  --spec-type draft-mtp \
  --reasoning-preserve --agent
```

#### 32 GB VRAM (e.g. RTX 5090)
```bash

llama serve \
  -hf  ggml-org/Qwen3.8-27B-GGUF:Q4_K_M \
  -hfd ggml-org/Qwen3.8-27B-GGUF:Q4_0 \
  --spec-default \
  --spec-type draft-mtp \
  --ctx-size 196608 \
  --cache-type-k q8_0 \
  --cache-type-v q8_0 \
  --reasoning-preserve --fit off --agent
```

#### DGX Spark
```bash
llama serve \
 -hf  ggml-org/Qwen3.8-27B-GGUF:Q4_K_M \
 -hfd ggml-org/Qwen3.8-27B-GGUF:Q4_0 \
 --spec-default \
 --spec-type draft-mtp \
 --reasoning-preserve --agent
```

#### Limit reasoning length
```bash
... \
--reasoning-budget 4096 \
--reasoning-budget-message "... I am thinking for too -- let me gather more info about the task."
```

adjust to your needs



### Sebastian @Danmoreng

#### 16 GB RTX 5080 Laptop
```bash
llama serve \
  -hf unsloth/Qwen3.8-27B-GGUF \
  -hff Qwen3.8-27B-UD-IQ3_XXS.gguf \
  --no-mmproj -c 65536 \
  -ctk q8_0 -ctv q8_0 \
  -b 1024 -np 1 \
  --spec-default --spec-type draft-mtp \
  --reasoning-preserve --fit off --agent
```

~60 t/s.

---


### Solar system prompt and local runs

write a solar system simulation that i can run in my browser. single html file. no dependencies.


#### Run 1 · Q8_0 cache

```bash
llama serve \
  --models-dir ~/llama-models \
  --no-models-autoload \
  --models-max 1 \
  --jinja \
  --host 127.0.0.1 \
  --port 8080 \
  -ngl 999 \
  --ctx-size 128000 \
  --parallel 1 \
  --cache-type-k q8_0 \
  --cache-type-v q8_0 \
  -hfd ggml-org/Qwen3.8-27B-GGUF:Q4_0 \
  --spec-default \
  --spec-type draft-mtp \
  --reasoning-preserve \
  --fit off
```


--> 11 tokens/s


---

#### Run 2 · F16 cache, two draft tokens

```bash
llama serve \
  --models-dir ~/llama-models \
  --no-models-autoload \
  --models-max 1 \
  --jinja \
  --host 127.0.0.1 \
  --port 8080 \
  -ngl 999 \
  --flash-attn on \
  --ctx-size 131072 \
  --parallel 1 \
  --no-mmproj \
  --cache-type-k f16 \
  --cache-type-v f16 \
  -hfd ggml-org/Qwen3.8-27B-GGUF:Q4_0 \
  --spec-default \
  --spec-type draft-mtp \
  --spec-draft-n-max 2 \
  --reasoning-budget 2048 \
  --fit off

```
--> 16 tokens/s


#### Run 3 · F16 cache, three draft tokens

```bash
llama serve \
  --models-dir "$HOME/llama-models" \
  --no-models-autoload \
  --models-max 1 \
  --jinja \
  --host 127.0.0.1 \
  --port 8080 \
  -ngl all \
  --spec-draft-ngl all \
  --flash-attn on \
  --ctx-size 131072 \
  --parallel 1 \
  --no-mmproj \
  --cache-type-k f16 \
  --cache-type-v f16 \
  -hfd ggml-org/Qwen3.8-27B-GGUF:Q4_0 \
  --spec-default \
  --spec-type draft-mtp \
  --spec-draft-n-max 3 \
  --reasoning on \
  --reasoning-budget 1024 \
  --no-reasoning-preserve \
  --fit off

```
--> 13 tokens/s


