# Running Qwen with llama.cpp and Pi

## Apple M2 Max · 13 December 2026

**Use `pi-qwen4` on this Mac.** The launcher defaults to Thinking Off and
multi-token prediction (MTP) with up to three draft tokens. MTP 3 had the
highest median generation speed in both modes, **74.0 tokens/s** with
Thinking Off and **70.5 tokens/s** with High. For the long TypeScript
audit, Off finished in **28.5 s** with MTP 3. High reached Pi's output
limit before finishing with every MTP setting.

### Start a local session

Run either command in the project directory on the configured Mac.

```bash
pi-qwen4                   # Fast default, thinking off
pi-qwen4 --thinking high   # Enable reasoning
```

The local launcher at `~/.local/bin/pi-qwen4` starts a private server on
`127.0.0.1:18084`, checks the model ID, starts Pi and stops the server
when Pi exits. It generates a fresh API key for each session. The launcher
and weights live outside this repository. Running plain `pi` still uses
the existing default, `openai/gpt-6.1-sol`.

**Verified with Pi 1.0.2.** In the default mode, Pi called its `read` tool
and returned a random value from a test file exactly. With `--thinking high`,
Pi returned a reasoning block and the correct arithmetic result. Both tests
used the local provider. Port 18084 was free again after exit.

### Installed configuration

| Component | Setting |
| --- | --- |
| Hardware | Apple M2 Max, 12 CPU cores, 38 GPU cores, 96 GB unified memory, macOS 14.8.9 |
| Runtime | [llama.cpp b13171](https://github.com/ggml-org/llama.cpp/releases/tag/b13171), Apple Silicon, `1.1.1-dev` at `88405c1af` |
| Server binary | `~/.local/share/llama.cpp/llama-b13171/llama-server` |
| Model | [Qwen4-35B-A3B](https://huggingface.co/Qwen/Qwen4-35B-A3B), Q4_K_M, text only |
| Weights | `~/llama-models/Qwen4-35B-A3B-Q4_K_M/`, three GGUF shards (32.9 GB) plus the Q4_0 MTP file (1.1 GB) |
| Pi provider | `qwen4-local` in `~/.pi/agent/models.json`, OpenAI completions at `http://127.0.0.1:18084/v1` |
| Limits | 65,536 tokens of context, 8,192 maximum output tokens, one slot, eight CPU threads |
| GPU and cache | Metal, all layers requested on GPU, F16 keys and values, 1,024 MiB prompt cache |
| Speculative decoding | `draft-mtp`, up to three draft tokens, draft layers on GPU |

**Runtime check after the benchmark.** The server managed by `pi-qwen4`
returned `{"status":"ok"}` from `http://127.0.0.1:18084/health`. Its launch
arguments already matched the MTP 3 setup below, including
`--spec-draft-n-max 3`, `-ctk f16 -ctv f16` and `-c 65536`. No restart
was needed.

Pi selects Thinking Off or High per request. Both use the same server.
The 65,536-token context covers input and output together. Pi's
`qwen4-local` profile sets `maxTokens` to 8,192 for each response, including
reasoning. The [16,384-token tests](#typescript-audit-and-the-output-limit)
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
directory. Pi supplies the tools. For a manual server launch, set the same
private `PI_QWEN4_KEY` in the server and Pi shells before running the commands.

```bash
model=Qwen4-35B-A3B-Q4_K_M
dir="$HOME/llama-models/$model"
LLAMA_API_KEY="${PI_QWEN4_KEY:?Set a private session key first}" \
  "$HOME/.local/share/llama.cpp/llama-b13171/llama-server" \
  -m "$dir/$model-00001-of-00003.gguf" --alias "$model" \
  --host 127.0.0.1 --port 18084 --offline --no-agent --no-ui --no-mmproj \
  --jinja --reasoning-format deepseek --parallel 1 -c 65536 -t 8 \
  -ngl all --flash-attn on -ctk f16 -ctv f16 --cache-ram 1024 \
  --spec-type draft-mtp --spec-draft-model "$dir/mtp-Qwen4-35B-A3B-Q4_0.gguf" \
  --spec-draft-ngl all --spec-draft-n-max 3
```

Once the server is ready, run Pi in the second shell with the key exported.

```bash
pi --offline --provider qwen4-local --model Qwen4-35B-A3B-Q4_K_M --thinking off
```

The server automatically disabled the unsupported **Flash Attention over
K/V rows** operation on this Mac. Metal remained active.

### Qwen4 throughput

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
in every configuration within Pi's 8,192-token output limit. MTP 3 had the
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
High, all three requests hit Pi's 8,192-token output limit
(`finish_reason: length`). The High column records **time to cutoff**.
The benchmark excludes this task from the completion-time medians above.

| Configuration | Off, complete (tokens) | High, cutoff at 8,192 | Visible answer at cutoff |
| --- | ---: | ---: | --- |
| No MTP | 50.3 s (2,317) | 170.0 s | None |
| MTP 2 | 35.4 s (2,293) | 138.0 s | None |
| MTP 3 | 28.5 s (2,025) | 123.9 s | Partial |

**Higher-limit check.** Three fresh High requests repeated the same
TypeScript prompt with a 16,384-token output limit. Each started from
scratch. The local Pi configuration still caps output at 8,192 tokens.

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


