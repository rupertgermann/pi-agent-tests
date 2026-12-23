# Muse Glimmer 1.5 30B INT4 in Pi

23 December 2026 · MacBook Pro M2 Max · 38 GPU cores · 96 GB · macOS 26.7.5

[Open the interactive report](https://rupertgermann.github.io/pi-agent-tests/#glimmer)

**Qwen4 finished first in 23 of 24 Pi text comparisons and all six Voxel
Pagoda Garden pairs.** Four of the six Glimmer originals rendered a colored
pagoda and garden. Two more needed repairs.
The [side-by-side gallery](voxel-pagoda-garden/glimmer-splash-m2-max/README.md)
shows the original results, the initial framing and the two separate fixes.

The comparison stopped after the paired runs. Both models worked with
65,536 and 131,072 tokens configured. The near-full-window retrieval test
was interrupted. The model comparison did not run again in reverse order.
The times below describe short inputs at each configured limit. They cannot
establish which window is faster on long conversations.

## Run Glimmer on this Mac

```bash
pi-glimmer
pi-glimmer --ctx-size 64k
pi-glimmer --ctx-size 128k --thinking high
pi-glimmer --ctx-size 128k -c
```

The default is **128k with Low**. The second command selects 64k. The last
one resumes the most recent Glimmer session in the current folder. Pi
recalled a test marker after switching from 64k to 128k with `-c`. Both
profiles read a file in interactive Pi, showed live speed and released the
port on exit. The six Glimmer launches took 26–28 seconds each before the
user message. The first calibration took 116 seconds including startup.

The launcher at `~/.local/bin/pi-glimmer` uses its own Pi directory at
`~/AI/splash-lab/glimmer/pi-agent`. It starts a single-request,
text-only Splash server on loopback with a temporary key. Both profiles
share the same weights. The ports are 18201 for 65,536 tokens and 18202
for 131,072. The output cap is 32,768 tokens per response, subject to the
space left in the window. Up to 8,192 tokens can go to reasoning.
Glimmer supports Low, Medium, High and XHigh. Its template maps Off to
Low, so the Pi profile also sets the reasoning budget to zero for Off.

## Pi time for four complete answers

| Context | Thinking | Glimmer time (s) | Qwen4 time (s) | Glimmer output | Qwen4 output | Glimmer (tok/s) | Qwen4 (tok/s) |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 64k | Off | 67.3 | 32.1 | 3,873 | 3,916 | 57.6 | 122.1 |
| 64k | Low | 118.1 | 109.5 | 5,630 | 12,872 | 47.7 | 117.6 |
| 64k | High | 291.5 | 176.0 | 13,405 | 20,412 | 46.0 | 116.0 |
| 128k | Off | 80.1 | 32.1 | 3,392 | 4,018 | 42.4 | 125.1 |
| 128k | Low | 95.8 | 70.7 | 3,992 | 7,847 | 41.7 | 111.0 |
| 128k | High | 256.5 | 180.2 | 12,264 | 21,649 | 47.8 | 120.1 |

Across 24 answers per model, Glimmer took 15 min 9 s for 42,556 tokens
and Qwen4 took 10 min 1 s for 70,714. Only the 64k Low TypeScript audit
finished sooner on Glimmer, at 49.4 s against 52.8 s. The rates above
divide output including reasoning by elapsed time, including prompt processing.
The models use different tokenizers and generated different answers.

Each row covers one run each of JavaScript date grouping, a German
explanation of Git merge and rebase, a Python queue and the 160-row
TypeScript audit. Both models used the same direct-answer system prompt
with tools disabled, their own Pi sampling presets and a 32,768-token
output limit. All [48 answers](docs/benchmarks/muse-glimmer-pi.csv)
finished normally. Code from 36 responses parsed and the 12 Git answers
mentioned both operations. Functional checks were incomplete, so the
comparison makes no claim about overall correctness.

## Splash API decode speed

| Thinking | Glimmer 64k (tok/s) | Qwen4 64k (tok/s) | Glimmer 128k (tok/s) | Qwen4 128k (tok/s) |
| --- | ---: | ---: | ---: | ---: |
| Off | 66.3 | 127.3 | 60.0 | 136.0 |
| Low | 40.5 | 138.7 | 37.7 | 136.4 |
| High | 49.8 | 114.5 | 47.3 | 120.3 |

The [160 API requests](docs/benchmarks/muse-glimmer-api.csv) include 144
fixed-length generations of 128 tokens. Each cell gives the median of
four task medians, with three runs per task. Splash reports decode speed
excluding prompt processing. Both models used seed 541, top-k 20 and no
prompt reuse. Off used temperature 0.7, top-p 0.8 and presence penalty
1.5. Low and High used 1.0, 0.95 and zero. Qwen4 ran first, then Glimmer.
Each model ran at 64k before 128k.

The other 16 requests let each Off answer finish, with an 8,192-token
limit. At 64k the four answers took 67.1 s on Glimmer and 36.1 s on
Qwen4. At 128k they took 72.9 s and 33.8 s. In the December 22
baseline, Qwen4 on Splash at 64k
reached 138.7, 139.3 and 116.2 tok/s for Off, Low and High. Its four
complete Off answers took 41.9 s.

## Voxel Pagoda Garden

| Context | Thinking | Glimmer HTML (s) | Qwen4 HTML (s) | Glimmer final (s) | Qwen4 final (s) | Glimmer output | Qwen4 output |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 64k | Off | 115.8 | 84.5 | 124.6 | 95.9 | 5,693 | 13,903 |
| 64k | Low | 114.9 | 97.4 | 125.5 | 111.5 | 5,711 | 10,354 |
| 64k | High | 347.6 | 185.4 | 418.2 | 197.3 | 14,415 | 20,625 |
| 128k | Off | 127.3 | 73.7 | 140.5 | 82.5 | 7,256 | 10,802 |
| 128k | Low | 151.0 | 65.7 | 161.5 | 73.3 | 8,708 | 8,487 |
| 128k | High | 312.3 | 185.5 | 322.2 | 193.1 | 13,668 | 17,783 |

Across all six runs, Glimmer generated 55,451 tokens in 21 min 33 s and
Qwen4 generated 81,954 in 12 min 34 s. At 64k, Glimmer Low finished just
0.9 s after Off and produced a visible garden. Off rendered black blocks.
At 128k, High lost almost all geometry. Chrome reported no errors in either
case. The four usable Glimmer scenes all start too close to the tower.

The [47 calls](voxel-pagoda-garden/glimmer-splash-m2-max/turns.csv) show
why the final reply sometimes took much longer than the last write.
On 64k High, the next Glimmer call reused only 1,888 of 15,922 input
tokens and spent 54.4 s processing the prompt. On 128k High it reused
14,720 of 14,772 and took 0.52 s. A single run per setting cannot isolate
the effect of the configured window. The December 22 Qwen4 runs at 64k
on Splash took 52.4 s with Off and 173.8 s with High.

Each run used the [original prompt](PROMPTS.md#sakura-sanctuary), an empty
directory, and the same Pi tools and Chrome harness as the earlier comparison.
Glimmer ran through `pi-glimmer`. Qwen4 used Pi with a private copy of its
Splash profile and a running server. Timing starts at the user message
after startup. HTML time ends at the last successful file change. Final
time includes tool calls and the final reply. Output includes reasoning.
The [run data](voxel-pagoda-garden/glimmer-splash-m2-max/garden.csv) includes
tool sequences and the original file hashes.

## Which DFlash-2 assistant to use

**Keep the BF16 assistant with the INT4 target.** It led on Low and High
in both orders. Across 72 equal-length responses per assistant it decoded
6.5% faster. Splash reserved 1.71 GB for either assistant's weights.

| Assistant checkpoint | Off (tok/s) | Low (tok/s) | High (tok/s) | Aggregate decode (tok/s) | Drafts accepted | File size |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| BF16 | 61.6 | 43.7 | 55.1 | 46.61 | 39.46% | 5.54 GB |
| INT4 | 59.7 | 41.2 | 49.2 | 43.78 | 38.24% | 1.75 GB |

The [144 requests](docs/benchmarks/muse-glimmer-dflash.csv) ran at 64k in
BF16, INT4, INT4, BF16 order. Each server ran three rounds of four prompts
at three thinking levels with Glimmer's Pi sampling settings. Each response
contained 128 tokens. Each level shows the median of four task medians.
The aggregate divides the 127 token intervals per response by total decode
time across all responses. Acceptance divides accepted draft tokens by all
proposed draft tokens.

## Versions and files

- Pi 1.10.0 and [Splash 1.9.1-m1](https://github.com/paperniuk/splash/releases/tag/1.9.1-m1)
  used Metal, INT8 KV, automatic verification width and no disk prompt
  cache. Splash calibrated Neural Engine prefill for Glimmer.
- [Meta's INT4 GGUF](https://huggingface.co/meta-models/Muse-Glimmer-1.5-30B-GGUF/tree/916bf4e6737f6e99751310a7d4c569f21da516aa)
  stores the trained INT4 weights in `Muse-Glimmer-1.5-30B-INT4-Q4_K.gguf`.
  The selected [BF16 assistant](https://huggingface.co/meta-models/Muse-Glimmer-1.5-30B-assistant/tree/f8417c127ef82fd30337acd210ea2a89c9f9f65c)
  and the [INT4 assistant](https://huggingface.co/meta-models/Muse-Glimmer-1.5-30B-INT4-assistant/tree/1966a87abdb368b106ae19d1382667ecf6d0b928)
  both use DFlash-2. All three SHA-256 checks passed. The local manifest
  is `~/AI/splash-lab/glimmer/weights.sha256`.
- Qwen4 used the existing Qwen4-35B-A3B Q4_K_M shards, automatic PLE
  streaming and [Inco's DFlash-2 assistant](https://huggingface.co/incoai/Qwen4-35B-A3B-DFlash2/tree/c5a9152602aa9af9165e518f1df3aa09688217fe).
