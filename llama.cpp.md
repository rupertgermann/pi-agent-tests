# Running Qwen with llama.cpp and Pi

## Apple M2 Max · 13 December 2026

**Use `pi-qwen4` on this Mac.** With Pi's sampling settings, multi-token
prediction (MTP) with three draft tokens raised median Qwen4 generation
speed from 51.5 to **73.9 tokens/s** across four tasks, a **43.4%** gain.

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

Each column used the same four prompts against the local chat completions
endpoint after warm-up. Values are **generated tokens per second** from
`timings.predicted_per_second`. They exclude startup, prompt processing and
Pi tool execution. Each response generated 128 tokens with seed 541,
prompt caching disabled and thinking off.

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

| Pi mode | Temperature | Top P | Top K | Min P | Presence penalty | Repeat penalty |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Off (benchmarked) | 0.7 | 0.80 | 20 | 0 | 1.5 | 1 |
| High | 1.0 | 0.95 | 20 | 0 | 0 | 1 |

An earlier temperature-zero run used only the first three tasks. Median
throughput was **52.8** tokens/s without MTP, **79.4** with MTP 2 and
**85.8** with MTP 3.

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


