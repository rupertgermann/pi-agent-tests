# pi-agent-tests

**[Open the interactive benchmark report](https://rupertgermann.github.io/pi-agent-tests/)**
to compare demos side by side, explore performance metrics and read the original prompts.
The [Pages workflow](.github/workflows/pages.yml) rebuilds the report on each
push to `main`. See [how to add a result](#updating-the-report).

## Mistral 5 Nano on OXIL

[Open the demos and results](https://rupertgermann.github.io/pi-agent-tests/#oxil) ·
[Run logs and setup](oxil.md) · [Compare both gardens with Qwen4](#mistral-5-nano-and-qwen4-with-a-10x-follow-up)

Pi ran Mistral 5 Nano 95B-A7B Q3 locally on an Apple M2 Max with Thinking High
on December 20, 2026. Time and output tokens cover each prompt through the
last file change. The final reply time includes Pi’s subsequent checks.

| Test | Prompt | Chrome result | Time to HTML | Output tokens | Final reply |
| --- | --- | --- | ---: | ---: | ---: |
| [Solar System](solar-system/solar-system--pi--mistral-5-nano-95b.html) | [Single HTML file](PROMPTS.md#solar-system) | Eight planets orbit offline. Pause and resume work. | 771.4 s | 22,114 | 893.7 s |
| [Voxel Pagoda Garden](voxel-pagoda-garden/voxel-pagoda-garden--pi--mistral-5-nano-95b--oxil-high.html) | [Build a garden](PROMPTS.md#sakura-sanctuary) | Dusk, orbit and zoom work. The scene has 9,608 static cubes. | 930.7 s | 27,458 | 1,107.3 s |
| [Garden 10x](voxel-pagoda-garden/voxel-pagoda-garden-10x--pi--mistral-5-nano-95b--oxil-high.html) | [Improve the garden](PROMPTS.md#voxel-pagoda-garden-10x) | Dusk, orbit and zoom work. The scene has 11,914 static cubes and animated koi. | 1,422.4 s | 31,019 | 1,496.5 s |

“10x” was the follow-up request in the same session. It replaced the first
garden in place. Both versions are preserved here for comparison.

## Browser demos

Browser demos made with the [Pi coding agent](https://pi.dev/)
([source](https://github.com/earendil-works/pi/tree/main/packages/coding-agent))
and [LM Studio](https://lmstudio.ai). Each project has its own folder.
Most attributed runs follow the filename pattern
`demo--agent--model.html`. Garden variants add the thinking level or
provider before `.html`. For a direct LM Studio run, the app
takes the agent's place.

| Demo | Agent or app | Model | Provider | Session start (UTC) |
| --- | --- | --- | --- | --- |
| [Solar System · top-down](solar-system/solar-system--pi--qwen3.8-27b.html) | Pi | Qwen 3.8 27B Q4_K_M | `llama.cpp` | 2026-08-18 21:54 |
| [Solar System 2 · orbit camera](solar-system/solar-system2--lm-studio--qwen3.8-27b.html) | LM Studio | Qwen 3.8 27B Q4_K_M | Local | 2026-08-18 15:39 |
| [City Explorer](city-explorer/city-explorer--pi--qwen3.8-27b.html) | Pi | Qwen 3.8 27B | Hetzner | 2026-08-23 11:51 |
| [AFTERGLOW · 3D Breakout](breakout/breakout--pi--gpt-6.1-sol.html) | Pi | `gpt-6.1-sol` | OpenAI | 2026-10-03 13:33 |
| [Sakura Sanctuary](sakura-sanctuary/sakura-sanctuary--pi--gpt-6.1-sol.html) | Pi | `gpt-6.1-sol` | OpenAI | 2026-10-04 12:40 |
| [Voxel Pagoda Garden · Thinking Off](voxel-pagoda-garden/voxel-pagoda-garden--pi--qwen4-35b-a3b--thinking-off.html) | Pi | `Qwen4-35B-A3B-Q4_K_M` | Local llama.cpp (`qwen4-local`) | 2026-12-13 16:58 |
| [Voxel Pagoda Garden · Thinking High](voxel-pagoda-garden/voxel-pagoda-garden--pi--qwen4-35b-a3b--thinking-high.html) | Pi | `Qwen4-35B-A3B-Q4_K_M` | Local llama.cpp (`qwen4-local`) | 2026-12-13 17:43 |
| [Voxel Pagoda Garden Ultra · Thinking High](voxel-pagoda-garden/voxel-pagoda-garden-ultra--pi--qwen4-35b-a3b--thinking-high.html) | Pi | `Qwen4-35B-A3B-Q4_K_M` | Local llama.cpp (`qwen4-local`) | 2026-12-13 17:43 |
| [GLM 5.3 Flash · Low](voxel-pagoda-garden/voxel-pagoda-garden--pi--glm-5.3-flash--hetzner-low-repaired.html) | Pi + Codex | GLM 5.3 Flash | Hetzner | 2026-12-14 16:42 |
| [Qwen4 · High](voxel-pagoda-garden/voxel-pagoda-garden--pi--qwen4-35b-a3b--hetzner.html) | Pi | Qwen4 35B A3B FP8 | Hetzner | 2026-12-14 16:47 |
| [GLM 5.3 · Low](voxel-pagoda-garden/voxel-pagoda-garden--pi--glm-5.3--hetzner-low-repaired.html) | Pi + Codex | GLM 5.3 | Hetzner | 2026-12-14 16:47 |
| [Kolibri 1 · High](voxel-pagoda-garden/voxel-pagoda-garden--pi--kolibri-1--hetzner.html) | Pi | Kolibri 1 | Hetzner | 2026-12-14 16:48 |
| [GLM 5.3 Flash · Max](voxel-pagoda-garden/voxel-pagoda-garden--pi--glm-5.3-flash--hetzner-max-65k.html) | Pi | GLM 5.3 Flash | Hetzner | 2026-12-14 17:06 |
| [Solar System · Mistral 5 Nano](solar-system/solar-system--pi--mistral-5-nano-95b.html) | Pi | Mistral 5 Nano 95B-A7B OXIL Q3 | Local OXIL (`oxil`) | 2026-12-20 19:51 |
| [Voxel Pagoda Garden · Mistral 5 Nano High](voxel-pagoda-garden/voxel-pagoda-garden--pi--mistral-5-nano-95b--oxil-high.html) | Pi | Mistral 5 Nano 95B-A7B OXIL Q3 | Local OXIL (`oxil`) | 2026-12-20 21:38 |
| [Voxel Pagoda Garden 10x · Mistral 5 Nano High](voxel-pagoda-garden/voxel-pagoda-garden-10x--pi--mistral-5-nano-95b--oxil-high.html) | Pi | Mistral 5 Nano 95B-A7B OXIL Q3 | Local OXIL (`oxil`) | 2026-12-20 21:38 |
| [Voxel Pagoda Garden · Qwen4 High 128k](voxel-pagoda-garden/voxel-pagoda-garden--pi--qwen4-35b-a3b--thinking-high-128k.html) | Pi | `Qwen4-35B-A3B-Q4_K_M` | Local llama.cpp (`qwen4-local`) | 2026-12-20 23:17 |
| [Voxel Pagoda Garden 10x · Qwen4 High 128k](voxel-pagoda-garden/voxel-pagoda-garden-10x--pi--qwen4-35b-a3b--thinking-high-128k.html) | Pi | `Qwen4-35B-A3B-Q4_K_M` | Local llama.cpp (`qwen4-local`) | 2026-12-20 23:17 |

The solar demos and Sakura Sanctuary work offline. City Explorer and
the Voxel Pagoda gardens load Three.js from a CDN. AFTERGLOW needs a
[local server](breakout/README.md).

### Local Qwen4 runs with 128k context

Pi ran these three demos with Thinking High on December 13, 2026.
Replaying the logged writes and edits reproduces all 13 files byte for byte,
including the 11 files in `space-shooter/`.

| Demo | Agent or app | Model | Provider | Session start (UTC) | Pi time | Output tokens | Elapsed |
| --- | --- | --- | --- | --- | ---: | ---: | ---: |
| [Solar System Simulation](solar-system/solar-system.html) | Pi | `Qwen4-35B-A3B-Q4_K_M-128k` | Local llama.cpp (`qwen4-local`) | 2026-12-13 20:11 | 71.8 s | 5,702 | 71.8 s |
| [Neon Breakout](breakout/breakout.html) | Pi | `Qwen4-35B-A3B-Q4_K_M-128k` | Local llama.cpp (`qwen4-local`) | 2026-12-13 20:03 | 106.4 s | 8,619 | 249.8 s |
| [Octopus Invaders](space-shooter/index.html) | Pi | `Qwen4-35B-A3B-Q4_K_M-128k` | Local llama.cpp (`qwen4-local`) | 2026-12-13 19:34 | 481.7 s | 32,853 | 1,421.5 s |

Elapsed time runs from the first request to the last successful file change.
Pi time excludes the gaps between a response ending and the next user message.
Output tokens include reasoning and tool calls through that last change.

- **Solar System** took one write.
- **Neon Breakout** took 74.545 s through the first reply and 31.843 s
  from the sound request to the audio edit.
- **Octopus Invaders** reached the 8,192-token limit after 149.819 s.
  Pi took another 326.054 s after `continue` and 5.819 s to fix a
  `depthX` error reported in the browser.

## Application benchmarks

### Qwen4 35B · Crochet Diagram Maker V9

**One of five book inputs reached preview in each V9 run. Neither preview
matched the book.** The short ring passed in both runs. The short row failed
both times. The app used the same chart-plan-v6 tool, execution checks and
correction budget as its OpenAI path. Every request stayed on this Mac.

| Pattern | V9 text calls | Text elapsed | Text result | V9 vision calls | Vision elapsed | Image sent | Vision result |
| --- | ---: | ---: | --- | ---: | ---: | --- | --- |
| Loop Daisy | 3 | 19.038 s | Foundation quote misplaced | 3 | 18.031 s | No | 8 of 9 single crochets |
| Small Sunflower | 3 | 16.631 s | Invalid round 4 target | 3 | 17.544 s | No | 17 instead of 16 posts in round 2 |
| Mexican Edging | 3 | 53.050 s | Invalid repeat width | 3 | 31.606 s | No | Invalid row 3 target |
| Four-Petal Flower | 3 | 17.594 s | Round 1 count conflict | 3 | 20.190 s | No | Foundation mismatch |
| Clover Leaf Edging | 2 | 15.329 s | Incorrect preview, 142 symbols | 3 | 20.665 s | Yes | Incorrect preview, 143 symbols |
| Control · five chains, four single crochets | 3 | 15.536 s | 8 instead of 4 stitches | 3 | 11.889 s | No | Missing space |
| Control · four-chain ring, twelve single crochets | 3 | 9.912 s | Correct, 19 symbols | 3 | 11.551 s | Yes | Correct, 19 symbols |

The text run used the app generation module. The vision run went through
Create Chart in an isolated Electron build. Both used the same seven inputs,
Qwen4-35B-A3B-Q4_K_M, llama.cpp b13171, 65,536 context tokens, MTP 3,
thinking off, temperature 0, up to 8,192 output tokens and two extra
requests per input. The image run loaded the matching
[Q8_0 projector](https://huggingface.co/ggml-org/Qwen4-35B-A3B-GGUF/tree/3491e7cd686ae33d406931faf76db98fc6cb9c06).
Only a validated plan with request budget left reached independent review.
The model received the generated drawing and the executed graph. The book
reference stayed outside the model input.

### Qwen4 35B · Generation and review totals

| Run | Inputs | Requests | Elapsed | Image reviews | Book previews | Correct book charts | Correct controls |
| --- | ---: | ---: | ---: | ---: | --- | --- | --- |
| V8 local chart-plan-v3 | 7 | 15 | 188.106 s | 0 | 0/5 | 0/5 | 1/2 |
| V9 shared protocol, text | 7 | 20 | 147.090 s | 0 | 1/5 | 0/5 | 1/2 |
| V9 shared protocol, vision | 7 | 21 | 131.476 s | 2 | 1/5 | 0/5 | 1/2 |

The four clover groups all point to the same parent stitch in both drawings.
Qwen reported no issue. Two additional review-only calls replayed the exact
vision requests with a 1,024 image-token minimum. Both returned the same verdict
(7.777 seconds for the edging and 4.383 seconds for the ring). They are excluded
from generation totals. All 43 V9 requests returned HTTP 200. No OpenAI calls
or fees were incurred. Each generation ran once per mode, so timing differences
cannot be attributed to vision alone.

### Qwen4 35B · V9 GPU reruns

On 21 December 2026 two isolated model-only runs used the same seven inputs,
temperature 0, the Q8_0 projector and a maximum of three requests per input.
llama.cpp used all GPU layers, 32,768 context tokens, no repacking, no MTP
and thinking disabled. The UI test allowed 150 seconds per input.
A used the first source outline. B added structured starting chains, clearer join
instructions and checks on starting chains and stationary repeats with chain returns.
Numbers show A → B. Vision only runs when a draft executes with budget left.

| Pattern | Completed calls | Seconds | PNG reviews | Result A → B |
| --- | ---: | ---: | ---: | --- |
| C01 Short row | 3 → 2 | 40.7 → 19.2 | 0 → 1 | Invalid address → Correct, 9 symbols |
| C02 Ring | 2 → 2 | 16.7 → 18.0 | 1 → 1 | Correct, 19 symbols → Correct, 19 symbols |
| F03 Loop Daisy | 3 → 3 | 52.9 → 38.9 | 0 → 1 | Invalid join → 229 symbols, 3 incorrect targets |
| F02 Small Sunflower | 2 → 3 | 36.8 → 45.7 | 1 → 1 | Starting chain missing → 110 symbols, 12 shifted arches |
| F34 Four-Petal Flower | 3 → 3 | 40.8 → 36.6 | 1 → 0 | Petals stacked on one post → Invalid join |
| T48 Clover Leaf Edging | 3 → 3 | 75.8 → 97.7 | 0 → 0 | Source mismatch → Post 11 of 10 |
| T22 Mexican Edging | 1 → 3 | 150.0 → 69.0 | 0 → 0 | Timed out → Wrong count per target |

Run A matched 0/5 book patterns and 1/2 controls. B matched 0/5 and 2/2. F02 and F03 passed image review in B despite incorrect targets. Automatic routing solved these two locally in separate UI runs. No extrapolation to the other book patterns is warranted.

A recorded 17 completed requests including 3 image reviews in 413.6 seconds. B recorded 19 completed requests including 4 image reviews in 325.1 seconds. No OpenAI calls or charges.

### Qwen4 35B · Installed V9 vision check

On 21 December 2026 a separate llama.cpp session replayed the C02 ring
review with the original PNG and graph under heavy memory pressure. The
model was Qwen4-35B-A3B-Q4_K_M with the Q8_0 projector, 16,384 context
tokens, 18 GPU layers and repacking disabled. Both calls were local.

| Image review | Client limit | Result | Server time | Cached prompt tokens |
| --- | ---: | --- | ---: | ---: |
| Ring, first attempt | 600 s | Client timeout | Incomplete | — |
| Ring, same input | 920 s | No issue reported | 91.226 s | 1,830 of 1,834 |

The retry reused nearly all of the prompt. It confirms the image path,
but its latency cannot predict a fresh run. The two calls are separate
from the generation benchmark above. The new local compiler also produced
seven of 200 book previews and both controls without model requests.
Those previews do not count as Qwen completions.

A separate model-only attempt with the revised prompt reached the 150 s
test limit on C01 (the short row) before receiving a plan. The automatic
path completed the same text locally in 88 ms from click to preview.
The model-only attempt is inconclusive for prompt quality.

### Qwen4 35B · Crochet Diagram Maker V8 baseline

On 20 December 2026 the app produced **0 of 5 book charts** and **1 of 2 short controls**
with local Qwen4. The table shows the last validation step for rejected plans.
All 15 local requests returned HTTP 200. No cloud API calls were made.

| Pattern | Sample | Requests | Elapsed | Chart result |
| --- | --- | ---: | ---: | --- |
| Loop Daisy | Book | 2 | 34.943 s | Rejected at foundation |
| Small Sunflower | Book | 2 | 25.085 s | Rejected at round 4, insertion points |
| Mexican Edging | Book | 2 | 37.594 s | Rejected at row 2, insertion points |
| Four-Petal Flower | Book | 3 | 28.188 s | Rejected at foundation |
| Clover Leaf Edging | Book | 2 | 31.905 s | Rejected at row 2, insertion points |
| Five chains, four single crochets | Control | 3 | 22.341 s | Rejected at foundation |
| Four-chain ring, twelve single crochets | Control | 1 | 8.050 s | Preview, 12 single crochets into ring, no questions |

The app called llama.cpp directly through its local compatible provider
using the [Pi test setup](llama.cpp.md) with Qwen4-35B-A3B-Q4_K_M,
build b13171, 65,536 context tokens, MTP 3, thinking off, temperature 0
and an 8,192-token output limit. Model-only mode used the unchanged
local chart-plan-v3 protocol with up to two corrections. Each input ran
once. Times include retries and app validation, excluding server startup.
The five book inputs took 157.715 seconds in total. Only the ring reached
preview. The app records 19 symbols including the chains and joins.
This measures the local translation path separately from replaying stored
charts through the layout solver. A single run cannot isolate model
quality from the protocol and validation checks.

## Updating the report

Commit the source files and merge them into `main`. The report picks up the
following inputs without a manual gallery or workflow edit.

- **Demos** · Add a standalone HTML file in the project's folder.
  Use `demo--agent--model.html` for
  automatic labels. An entry in the README demo table can supply a display
  name, model, provider and session date. New or changed demos get a Chrome
  screenshot. A folder with an `index.html` also works. The builder embeds
  tracked CSS and classic scripts linked directly by relative paths. Bundle
  module imports and other assets into the HTML for offline use.
- **Images** · Put PNG, JPEG, WebP or GIF results in `results/` or
  `benchmarks/` to include them in the comparison view.
- **Benchmarks** · Use a Markdown table under a heading in a root Markdown
  file or under `benchmarks/` or `results/`. Those directories also accept
  CSV files with a header row and JSON arrays of records. New tables appear
  under **Metrics**. The existing charts use named tables in `llama.cpp.md`.
  Keep their headings, column names and row labels when updating values.
  If a required chart source is missing, the build fails and the last
  working report stays online.
- **Prompts** · Add a heading and a fenced `text` block in [PROMPTS.md](PROMPTS.md).

Pull requests build and test the report without publishing. On `main`, a
successful build publishes the self-contained report and its [social preview image](report/og.jpg).
Use **Download report**
in its footer for the latest offline copy. The checked-in [report.html](report.html)
provides the layout, original snapshot, archived demos, libraries and reusable
previews. The workflow never writes generated files back to the branch.

To reproduce the build locally, use Node.js 24 and Google Chrome. The builder
reads working copies of files listed by Git, so stage new files first.

```sh
npm ci --prefix breakout --ignore-scripts
npm ci --prefix report --ignore-scripts
npm run build --prefix report
npm test --prefix report
# Open report/_site/index.html in a browser.
```

## How the artifacts were made

See the [original project prompts](PROMPTS.md) for each demo, including
the Breakout games and solar simulations.

The tables above credit the runs that produced the current demos. To verify a
Pi attribution, find the session by its UTC start time in
`~/.pi/agent/sessions/` and check the provider and model on the turns that
wrote the code. A session can start with a different model. LM Studio stores
its own generation records in `~/.cache/lm-studio/conversations/`.

- **Solar System** — An earlier Pi run at 21:41 UTC used
  `unsloth/Qwen3.8-27B-GGUF:IQ3_XXS`. The next run rewrote the file with
  `ggml-org/Qwen3.8-27B-GGUF:Q4_K_M`, adjusted the Moon's size and separated
  the orbital math from rendering. Its final write matches `4a0b67a`.
  Pi logged the provider as `llama.cpp`. The log doesn't identify the app
  serving the model.
- **Solar System · Mistral 5 Nano** — The December 20 session started at
  19:51 UTC and received the prompt at 21:07. Its single write matches the
  demo file byte for byte. Pi logged the provider as `oxil`. See
  [the OXIL notes](oxil.md#solar-system-in-pi) for the timeline.
- **Solar System 2** — The HTML and simulation code in the saved LM Studio
  conversation match `b280058`. The generation record identifies
  `qwen/qwen3.8-27b`. The project owner's note in the City Explorer session
  confirms the local Q4_K_M quantization.
- **City Explorer** — Pi used Hetzner's `Qwen3.8-27B` across tickets #1–#5.
  Replaying the successful edits after the first write reproduces `a8d4a05`.
- **AFTERGLOW** — Pi used `gpt-6.1-sol` for both versions. Replaying the
  October 2 session's write and edit in another project directory reproduces
  the 2D game in `44e4462` byte for byte. On October 3, Pi wrote the Three.js
  entry point, game modules and Blender model generator for the 3D rewrite
  in `45f5968`.
- **Sakura Sanctuary** — Pi built the first garden (`ed3c3f4`) and added
  waterfalls, lantern nights and camera tours (`003ae5b`) in the same run.
- **Voxel Pagoda Garden** — The first two versions shared a path on December 13.
  The 16:58 UTC session's successful write preserved the entire Thinking Off
  file. Replaying the 17:43 UTC session's write, three appends and final edit
  reproduces the Thinking High file. Both copies match the logs byte for byte.
- **Voxel Pagoda Garden · Mistral 5 Nano** — The December 20 session at
  21:38 UTC wrote the file once and corrected one CSS color with an edit.
  Replaying both reproduces the demo byte for byte. Pi logged the provider
  as `oxil`.
- **Voxel Pagoda Garden 10x · Mistral 5 Nano** — At 22:47 UTC, a
  [follow-up request](PROMPTS.md#voxel-pagoda-garden-10x) continued that
  session. Pi rewrote the file in one write and changed it with four
  edits. Replaying them reproduces the 10x demo byte for byte.
- **Voxel Pagoda Garden and 10x · Qwen4 High 128k** — The December 20
  session at 23:17 UTC ran `pi-qwen4 --ctx-size 128k --thinking high` with
  both prompts queued. The first write reproduces the first garden. The
  second write and one edit reproduce the 10x demo byte for byte.
- **Voxel Pagoda Garden Ultra** — At 18:34 UTC, a [follow-up request](PROMPTS.md#voxel-pagoda-garden-ultra)
  in the 17:43 session asked for a separate, more detailed scene. Pi kept
  Thinking High enabled. Its write and three appends reproduce the Ultra
  file byte for byte.

The [space-shooter test draft](space-shooter.test.mjs) matches a Pi write
using Hetzner's `Qwen3.8-27B` on August 30, 2026.

## Comparing the solar demos

The table compares three of the four solar demos. Qwen 3.8, [Qwen4](#local-qwen4-runs-with-128k-context)
and [Mistral 5 Nano](oxil.md#solar-system-in-pi) received the same Pi prompt
for one dependency-free HTML file. The LM Studio prompt left the format open.
[The local serving notes](llama.cpp.md) cover llama.cpp settings and throughput.

| | [Top-down](solar-system/solar-system--pi--qwen3.8-27b.html) | [Orbit camera](solar-system/solar-system2--lm-studio--qwen3.8-27b.html) | [Mistral 5 Nano](solar-system/solar-system--pi--mistral-5-nano-95b.html) |
| --- | --- | --- | --- |
| View | fixed top-down, pseudo-3D | rotatable 3D (yaw/pitch, perspective projection) | fixed top-down, flat 2D, drag to pan, wheel zoom 0.55–5× |
| Orbits | Keplerian, eccentric, J2000 phases → real positions for today | circular, hardcoded phases, compressed radii | circular, compressed radii, illustrative speeds (angular speed ∝ radius^-0.7) |
| Time | log-scale slider 0.1–1000 days/s, reset-to-today | linear slider 0–365 days/s, sim starts at "Year 1, day 0" | linear "time warp" slider 0.1–4×, pause, no calendar date |
| Body info | click → info panel | hover → tooltip | click a planet or the planet index → detail panel, tracking mode |
| Detail | 3 moons, ~420 asteroids, fit-view + number-key focus | 1 moon (Earth's), ~700 asteroids, click-to-follow only | 1 moon (Earth's), 105 asteroids, Saturn's ring, keyboard shortcuts |
| Style | layered (`scale` / `ephemeris` / app), modern JS | flat ES5-ish script, `var` throughout | one flat script, modern JS, Canvas 2D with inline SVG icons |

---

## Solar System · top-down

A top-down, pseudo-3D Solar System in one HTML file — Canvas 2D, zero
dependencies, ~665 lines.

### Run it

```bash
open solar-system/solar-system--pi--qwen3.8-27b.html
# or just double-click it
```

No build step, no server, works offline. Same for the [orbit-camera demo](solar-system/solar-system2--lm-studio--qwen3.8-27b.html).

### Features

- **Real orbital mechanics** — planets follow Keplerian orbits (solved via
  Newton iteration) with real semi-major axes, eccentricities, and periods.
  Phases use the J2000 epoch (mean longitude + longitude of perihelion), so
  the simulation starts with the planets **where they actually are today**.
- **All 8 planets + Sun**, with relative sizes, gas-giant bands, Saturn's
  rings, and display-only moons (Earth's Moon; Jupiter's Io, Europa, Ganymede).
- **Asteroid belt** — ~420 rocks on circular orbits, periods from Kepler's
  third law.
- **Camera** — drag to pan, scroll/pinch to zoom, click a planet to follow it
  as it orbits.
- **Time controls** — log-scale speed slider (0.1 days/s → 1000 days/s),
  pause/resume, reset to today.
- **Toggles** — orbit lines, labels, asteroid belt.
- **Info panel** — click any body for distance, year/day length, diameter,
  moon count, and a fun fact.

> Distances and sizes are compressed for display (orbit radius ∝ AU^0.55 so
> Neptune fits on screen; sizes scaled by √radius) — not to scale.

### Controls

| Input | Action |
| --- | --- |
| drag | pan |
| scroll / pinch | zoom |
| click planet | focus + info panel |
| click empty space | release focus |
| `Space` | pause / resume |
| `1`–`8` | focus Mercury → Neptune |
| `T` | reset to today |
| `0` / `F` | fit view |
| `Esc` | release focus |

### Internal structure

The script is organized in three layers (see the header comments in the file):

1. `scale` — the single display-scale policy (km → px, AU → px, moon spacing).
2. `ephemeris` — pure orbital mechanics; no DOM, no globals, no mutation.
3. App — canvas, camera/transforms, input, starfield, belt, rendering loop.

---

## Solar System 2 · orbit camera

A rotatable 3D Solar System in one HTML file — Canvas 2D with a hand-rolled
perspective projection, zero dependencies, ~486 lines.

### Features

- **Orbit camera** — yaw/pitch rotation by dragging, exponential wheel zoom
  (0.25×–40×), pitch clamped to 0.03–1.55 rad. Bodies are painter-sorted by
  depth; the Sun's ring halves are drawn front/back around Saturn.
- **Simplified orbits** — circular, with compressed radii and hardcoded start
  phases. Periods are real (in days), so relative orbital speeds are correct;
  absolute positions are not.
- **Follow mode** — click the Sun or any planet to have the camera target glide
  to it (exponential easing); `Esc`, empty-space click, or *Reset view* releases.
- **Rendering** — radial-gradient Sun with corona, per-planet lit/dark gradient
  shading toward the screen-space Sun direction, Jupiter/Saturn cloud bands +
  Great Red Spot (clipped to the disc), Saturn's rings, Earth's Moon,
  ~700 asteroids, ~650 twinkling stars.
- **Hover tooltips** — AU distance, year length, and a fun fact.
- **Touch** — one finger rotates, two fingers pinch-zoom.

### Controls

| Input | Action |
| --- | --- |
| drag / one finger | rotate (yaw + pitch) |
| scroll / pinch | zoom |
| hover body | tooltip |
| click body | follow it |
| click empty space / `Esc` | stop following |
| `Space` | pause / resume |

HUD: speed slider (0–365 days/s), pause, reset view, and toggles for orbit
lines, labels, and the asteroid belt.

---

## City Explorer

A seeded, procedurally generated city you can fly through — three.js r160
via a CDN import map, in one HTML file (no build step; the only network
fetch is the three.js module).

### Run it

```bash
open city-explorer/city-explorer--pi--qwen3.8-27b.html
# or just double-click it — needs internet for the three.js CDN
```

Open [seed 12345](city-explorer/city-explorer--pi--qwen3.8-27b.html#s=12345) to reproduce
the same city on any machine. Without a hash (or after `R`), the demo picks
a random seed and writes it to the URL so you can share the city.

### Features

- **Seed-driven city** — street grid, zoning, buildings, parks and plaza are
  a pure function of a 5-digit seed (mulberry32 PRNG). Same seed → same city.
- **Zoning** — a dense glass core with rooftop details (water tanks,
  antennas), a warm midtown ring, and low-rise suburbs with empty lots;
  heights fall off from a ~110 m centre.
- **Parks & plaza** — five planted parks (instanced trees) and one open
  plaza at the centre.
- **Collision** — building volumes push the camera out with a 2 m margin;
  no clipping through facades, no jitter.
- **Day / night** — `N` swaps to a dark sky, dim moonlight and lit windows
  (two procedural canvas textures — no external image assets).
- **Performance** — the whole city renders in a constant handful of draw
  calls (merged building geometry + instanced trees/tanks/antennas); the
  HUD shows fps, draw calls and triangle count live.

### Controls

| Input | Action |
| --- | --- |
| `W` `A` `S` `D` | fly forward / left / back / right |
| `Space` / `C` | up / down |
| `Shift` | boost (3×) |
| mouse | look (pointer lock) |
| `Esc` | release mouse |
| `N` | toggle day / night |
| `R` | regenerate the city with a new random seed |

### Tests

[`city.test.mjs`](city-explorer/city.test.mjs) and
[`city-explorer.test.mjs`](city-explorer/city-explorer.test.mjs) extract the pure
`<script id="city-core">` and `<script id="flight-core">` blocks and run
them in a `node:vm` sandbox — 53 zero-dependency tests covering the street
grid, the zoned building plan, seed-hash round-trips, flight physics and
collision, plus a 500-seed planner fuzz run ad hoc during development.

```bash
node --test city-explorer/*.test.mjs
```

---

## Sakura Sanctuary

An interactive voxel-art garden in one self-contained HTML file. Three.js
r158 is embedded; no network connection, server, or build step is needed.
A WebGL-capable browser is required.

```bash
open -a "Google Chrome" sakura-sanctuary/sakura-sanctuary--pi--gpt-6.1-sol.html
```

### Features

- **40,003 colored blocks**, batched into just four instanced meshes by material
  role, with individual block colors and separate gold, window, and lamp materials.
- **Five-tier pagoda** with jade tile courses, gilded diagonal ridges, layered
  roof brackets, suspended bells, warm lattice windows, balconies, and a finial.
- **Botanical variety** — sculpted cherry-blossom crowns and exposed roots,
  drifting petals, autumn maple, pine, bamboo, hydrangeas, irises, ferns,
  mixed flower borders, and a hanging wisteria pergola.
- **Garden stories** — concentric raked-sand ripples and three standing stones,
  incense bowl, bronze bell, bamboo water basin, tea pavilion, parasol, bench,
  and two tiny red-crowned cranes beside the pond.
- **Water garden** — animated koi, lotus flowers, votive boats, an arched bridge,
  a rocky spring cascade, and a long waterfall dropping into a separate lower pool.
- **Floating island** with tapered basalt strata, ochre seams, trailing vines,
  and cached soft shadows.
- **Three lighting moods** — morning jade, amber afternoon, and lantern night.
  At night, windows and lanterns glow, fireflies flicker, sky lanterns drift,
  and a voxel crescent moon appears against pixel stars.
- **Four smooth camera tours** — the whole island, gilded roofs, koi pond,
  and quiet stone garden. Desktop orbit/zoom and touch orbit/pinch controls.
- **PNG export** from the current camera, with the current lighting mood in
  the filename. The exported image contains the scene, not the HTML interface.

### Controls

| Input | Action |
| --- | --- |
| Drag / one finger | Orbit the current subject |
| Scroll / two-finger pinch | Zoom |
| Discover / `1`–`4` | Cycle tours / select a camera composition |
| Lantern night / `N` | Toggle lantern night |
| Golden hour / `G` | Toggle amber afternoon |
| Home view / `R` | Smoothly return to the whole island |
| Slow orbit | Toggle automatic orbit (pauses after manual input) |
| Save image | Download a PNG |

Append `#night` or `#golden` to the file URL to start in that mood.

### Rendering and verification

The original 21,350-block scene is preserved in commit `ed3c3f4`; the expanded
scene nearly doubles its detail while reducing daytime draw calls from 145 to
38. Chrome measurements at the default composition: **38 calls / 485,378
triangles by day**, **113 calls / 489,032 triangles at night**. Device pixel
ratio is capped at 2; static shadow maps are refreshed only on lighting changes.
All geometry, animation, and the shared glow texture are generated locally;
there are no external asset or API requests.

Verified in Chrome at desktop (1440×1000 and 1600×1100) and mobile (390×844)
viewport sizes. Browser checks covered all four camera tours, lighting-mode
exclusivity, drag, native two-finger pinch, reset, PNG download, mobile layout,
URL-hash lighting presets, and offline loading:
**zero JavaScript errors and zero external network requests**.

---

## Voxel Pagoda Garden

Pi used the [same prompt](PROMPTS.md#sakura-sanctuary) and local Qwen4
model for the Off and High gardens. [Ultra](#voxel-pagoda-garden-ultra)
extends the High version with a second prompt. On December 20, Mistral 5
Nano got the same prompt through OXIL with Thinking High. See
[the OXIL notes](oxil.md#voxel-pagoda-garden-in-pi) for that run and for
the [10x follow-up](voxel-pagoda-garden/voxel-pagoda-garden-10x--pi--mistral-5-nano-95b--oxil-high.html) in the same session.

| | [Thinking Off](voxel-pagoda-garden/voxel-pagoda-garden--pi--qwen4-35b-a3b--thinking-off.html) | [Thinking High](voxel-pagoda-garden/voxel-pagoda-garden--pi--qwen4-35b-a3b--thinking-high.html) | [Mistral 5 Nano High](voxel-pagoda-garden/voxel-pagoda-garden--pi--mistral-5-nano-95b--oxil-high.html) |
| --- | --- | --- | --- |
| Pagoda | Three tiers, rounded roofs | Five tiers, gold trim and upturned eaves | Five tiers, teal roofs and a golden spire on a floating island |
| Garden | Six cherry trees, winding path, bamboo and stone lanterns | Eight cherry trees, torii gate, stream and arched bridge | Two cherry trees, a pine, a golden maple, bamboo, torii gate, koi pond and four stone lanterns |
| Motion | Camera circles the scene and changes height | Automatic orbit, swimming koi, falling petals and drifting clouds | Falling petals, optional automatic orbit, dusk mode with lit lanterns |
| Controls | Automatic camera only | Drag to orbit, scroll to zoom | Drag to orbit, scroll to zoom, buttons for auto orbit, dusk and reset |
| Rendering | Three.js r128 from cdnjs, individual voxel meshes | Three.js r160 and OrbitControls from jsDelivr, instanced voxels | Three.js r160 and OrbitControls from jsDelivr, instanced voxels |

All three files open directly in a WebGL-capable browser with internet access.
The trees and flowers vary on each reload.

```bash
open -a "Google Chrome" voxel-pagoda-garden/voxel-pagoda-garden--pi--qwen4-35b-a3b--thinking-off.html
open -a "Google Chrome" voxel-pagoda-garden/voxel-pagoda-garden--pi--qwen4-35b-a3b--thinking-high.html
```

### Voxel Pagoda Garden Ultra

Open [Ultra](voxel-pagoda-garden/voxel-pagoda-garden-ultra--pi--qwen4-35b-a3b--thinking-high.html) alongside
[Thinking High](voxel-pagoda-garden/voxel-pagoda-garden--pi--qwen4-35b-a3b--thinking-high.html)
to compare the same five-tier pagoda on a finer grid. Look for the striped
roof tiles and rings on the spire, the tea house, the raked gravel garden,
and the rowboat among the lily pads. Drag to orbit and scroll to zoom.
Both versions load Three.js r160 and OrbitControls from jsDelivr.

```bash
open -a "Google Chrome" voxel-pagoda-garden/voxel-pagoda-garden-ultra--pi--qwen4-35b-a3b--thinking-high.html
```

| Scene detail | Thinking High | Ultra |
| --- | ---: | ---: |
| Base voxel edge (world units) | 1 | 0.5 |
| Cherry trees | 8 | 11 |
| Swimming koi | 6 | 12 |
| Falling petals | 260 | 700 |
| Median static voxel count | 14,883 | 93,848 |

The [follow-up prompt](PROMPTS.md#voxel-pagoda-garden-ultra) asked for
ten times the detail. Across five Chrome loads per version, Ultra drew
**6.3 times as many static voxels** by median count. This measures the
instances in the main voxel mesh, excluding water, koi, petals and clouds.
Random vegetation changes the count on each load.

### Garden generation time and token usage

With the same prompt, **Thinking High took 3.8 times as long as Off** to
produce the HTML. High hit the 8,192-token response limit after 147.8
seconds, before Pi could write the file. Pi retried in chunks. Ultra
reused the High session and took about the same time as High.

| From prompt to finished HTML | Thinking Off | Thinking High | Ultra (High) |
| --- | ---: | ---: | ---: |
| Elapsed (m:ss.s) | 1:07.6 | 4:17.5 | 4:16.7 |
| New input tokens | 3,921 | 4,073 | 95 |
| Output tokens | 4,541 | 17,068 | 16,420 |
| Total tokens excluding cache | 8,462 | 21,141 | 16,515 |
| Tokens read from cache | 0 | 104,284 | 120,824 |
| Output tokens per elapsed second | 67.2 | 66.3 | 64.0 |
| HTML size (kB) | 15.7 | 17.6 | 26.0 |

| From prompt through Pi's final reply | Thinking Off | Thinking High | Ultra (High) |
| --- | ---: | ---: | ---: |
| Elapsed (m:ss.s) | 1:13.5 | 4:25.7 | 4:27.8 |
| Output tokens | 4,846 | 17,526 | 16,998 |
| Total tokens excluding cache | 8,817 | 21,652 | 17,121 |

The second table includes opening Chrome and sending the final reply.
Both tables include retries and reasoning. Pi's logs give no separate
reasoning token count. See [the Pi log analysis](llama.cpp.md#voxel-pagoda-garden-in-pi)
for the timing boundaries and how Pi counted cached context.

### Hetzner and local Qwen4

[Compare the runs in the interactive report](https://rupertgermann.github.io/pi-agent-tests/#hetzner)

**At 65,536 tokens per response, only [GLM 5.3 Flash](voxel-pagoda-garden/voxel-pagoda-garden--pi--glm-5.3-flash--hetzner-max-65k.html)
produced a working GLM garden.** Flash wrote a complete file in its first
response, then edited it twice. Chrome rendered the floating island and
the controls for rotation and falling petals worked. The mottled colors
make the roofs hard to distinguish from the ground. Flash took 13 min 7 s
to finish editing, about 3.1 times as long as local Qwen4 High and 11 times
as long as hosted Qwen4 High.

[GLM 5.3 at Max](hetzner/originals/glm-5.3-max-65k.html.txt) exhausted
65,536 tokens during its first write. It built a partial file over several
responses. Chrome rejected `[-1:1]` and the file still lacked the scene
layout and renderer. The last successful edit was at 802.192 seconds.
The harness stopped Pi at its 16-response limit at 805.184 seconds.
The original is preserved without a reconstructed demo.

**Qwen4 produced the strongest first attempt on Hetzner at 32,768 tokens.** The
[hosted garden](voxel-pagoda-garden/voxel-pagoda-garden--pi--qwen4-35b-a3b--hetzner.html)
took 4.2 seconds longer than local Off and 72% less time than
local High. Its five-tier pagoda, six cherry trees and 450 drifting petals
fill the frame. The closer view crops the edges. I prefer the overview in
[local High](voxel-pagoda-garden/voxel-pagoda-garden--pi--qwen4-35b-a3b--thinking-high.html)
for exploring the stream, bridge and swimming koi.

Pi 1.10.0 sent the [original garden prompt](PROMPTS.md#sakura-sanctuary)
to four Hetzner models on December 14, 2026. Each had a fresh directory
and only HTML read, write and edit tools.
The first attempts used [Hetzner's default reasoning levels](https://docs.hetzner.com/ai/inference-api/models/models-and-licences/#reasoning).
Both GLMs exhausted the limit before writing a file. Each got one separate
retry at Low with the same prompt. Both retries overlapped other requests.

At 17:06 UTC, both GLMs repeated the prompt at Max in parallel. Pi sent
`max_tokens=65536` and left reasoning at the provider default. The context
window also changed from 1,048,576 to 262,144 tokens. With one run per
configuration, we cannot isolate the effect of the output limit.

| Model and run | Output limit | Chrome result | Elapsed | Output | Reasoning | Context | New input | Cache reads | HTML bytes |
| --- | ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| GLM 5.3 Max | 32,768 | No file | 319.626 s | 32,768 | 32,745 | 1,048,576 | 1,168 | 128 | — |
| GLM 5.3 Max | 65,536 | Syntax error | 802.192 s | 83,605 | 60,366 | 262,144 | 188,406 | 752,000 | 22,238 |
| GLM 5.3 Flash Max | 32,768 | No file | 412.933 s | 32,768 | 32,750 | 1,048,576 | 1,301 | 0 | — |
| [GLM 5.3 Flash Max](voxel-pagoda-garden/voxel-pagoda-garden--pi--glm-5.3-flash--hetzner-max-65k.html) | 65,536 | Interactive | 786.867 s | 57,664 | 44,763 | 262,144 | 231,691 | 52,224 | 30,475 |
| [GLM 5.3 Low](voxel-pagoda-garden/voxel-pagoda-garden--pi--glm-5.3--hetzner-low-repaired.html) | 32,768 | Syntax error | 480.462 s | 52,988 | 33,906 | 1,048,576 | 157,730 | 50,624 | 45,495 |
| [GLM 5.3 Flash Low](voxel-pagoda-garden/voxel-pagoda-garden--pi--glm-5.3-flash--hetzner-low-repaired.html) | 32,768 | Script error | 118.473 s | 6,383 | 220 | 1,048,576 | 8,188 | 0 | 14,155 |
| [Hetzner Qwen4 High](voxel-pagoda-garden/voxel-pagoda-garden--pi--qwen4-35b-a3b--hetzner.html) | 32,768 | Interactive | 71.794 s | 13,085 | 6,271 | 1,048,576 | 1,364 | 0 | 17,448 |
| [Kolibri 1 High](voxel-pagoda-garden/voxel-pagoda-garden--pi--kolibri-1--hetzner.html) | 32,768 | Static | 58.470 s | 13,123 | 10,375 | 262,144 | 13,067 | 13,088 | 4,455 |
| [Local Qwen4 Off](voxel-pagoda-garden/voxel-pagoda-garden--pi--qwen4-35b-a3b--thinking-off.html) | 8,192 | Animated | 67.567 s | 4,541 | — | 65,536 | 3,921 | 0 | 15,654 |
| [Local Qwen4 High](voxel-pagoda-garden/voxel-pagoda-garden--pi--qwen4-35b-a3b--thinking-high.html) | 8,192 | Interactive | 257.544 s | 17,068 | — | 65,536 | 4,073 | 104,284 | 17,570 |
| [Local Mistral 5 Nano High](voxel-pagoda-garden/voxel-pagoda-garden--pi--mistral-5-nano-95b--oxil-high.html) | 32,768 | Interactive | 930.703 s | 27,458 | — | 524,288 | 29,782 | 15,919 | 31,381 |
| [Local Qwen4 High 128k](voxel-pagoda-garden/voxel-pagoda-garden--pi--qwen4-35b-a3b--thinking-high-128k.html) | 32,768 | Terrain only | 441.952 s | 16,491 | — | 131,072 | 11,932 | 3,677 | 20,300 |

Elapsed time runs from the user message to the last successful file change
or the end of a run that produced no file. Limits apply per response. Totals include all
turns through that point. Reasoning is part of output and the local logs
do not break it out separately. The table scores original files. Links to
repaired demos show what the scene looks like after the fixes below.
Chrome ran separately at 1280 × 840. These are individual runs. The local
Q4_K_M sessions used different tools and context, and High hit an 8,192-token
limit. Hetzner serves Qwen4 in FP8. Ultra used a follow-up prompt and is
excluded.

**Local Mistral 5 Nano High** ran through OXIL on December 20, 2026, with
Pi's full tool set in a directory that also held the solar demo. Its garden
is interactive and took 3.6 times as long as local Qwen4 High. Chrome ran
at 1440 × 900 for this row. See [the OXIL notes](oxil.md#voxel-pagoda-garden-in-pi).

**Local Qwen4 High 128k** is a rerun on December 20, 2026, with a 131,072-token
window and Pi's full tool set. Its file renders only terrain. See
[the 10x comparison](#mistral-5-nano-and-qwen4-with-a-10x-follow-up).

- [Kolibri](voxel-pagoda-garden/voxel-pagoda-garden--pi--kolibri-1--hetzner.html) finished first.
  Its tiers float apart above a brown plane. Four trees and six pink cubes
  suggest a garden, with no camera controls or moving objects.
- [GLM 5.3's Low output](hetzner/originals/glm-5.3-low.html.txt) stalled on the
  loading screen. Codex changed one Unicode minus to an ASCII minus in the
  [repaired demo](voxel-pagoda-garden/voxel-pagoda-garden--pi--glm-5.3--hetzner-low-repaired.html).
  It shows a floating island with a tea house and a day/night switch.
  The retry hit the response limit, then wrote the file in five pieces.
  The harness stopped Pi after its eleventh response at 527 seconds while
  it was reading back the file. The last edit was at 480.462 seconds.
- [Flash's original Low output](hetzner/originals/glm-5.3-flash-low.html.txt)
  stopped at an undefined `z`. In the [separate repaired demo](voxel-pagoda-garden/voxel-pagoda-garden--pi--glm-5.3-flash--hetzner-low-repaired.html),
  Codex removed the stray `z +` from the path coordinate and fixed a loop
  increment from `p++` to `pz++`. The table scores the original.

---

### Mistral 5 Nano and Qwen4 with a 10x follow-up

On December 20, 2026, two local models each got the
[garden prompt](PROMPTS.md#sakura-sanctuary) and then
[“make it 10 times better!!”](PROMPTS.md#voxel-pagoda-garden-10x) in the same
Pi session with Thinking High. Mistral 5 Nano 95B ran on OXIL and
Qwen4 35B on llama.cpp with `pi-qwen4 --ctx-size 128k --thinking high`.

| Garden run | Elapsed to last file change | Output tokens | Output tokens/s | HTML bytes | Static voxels | Chrome result |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| [Mistral 5 Nano · first garden](voxel-pagoda-garden/voxel-pagoda-garden--pi--mistral-5-nano-95b--oxil-high.html) | 930.7 s | 27,458 | 29.5 | 31,381 | 9,608 | Interactive |
| [Mistral 5 Nano · 10x](voxel-pagoda-garden/voxel-pagoda-garden-10x--pi--mistral-5-nano-95b--oxil-high.html) | 1,422.4 s | 31,019 | 21.8 | 39,206 | 11,914 | Interactive |
| [Qwen4 35B · first garden](voxel-pagoda-garden/voxel-pagoda-garden--pi--qwen4-35b-a3b--thinking-high-128k.html) | 442.0 s | 16,491 | 37.3 | 20,300 | 28,417 | Terrain only |
| [Qwen4 35B · 10x](voxel-pagoda-garden/voxel-pagoda-garden-10x--pi--qwen4-35b-a3b--thinking-high-128k.html) | 543.5 s | 26,316 | 48.4 | 37,821 | 123,597 | Interactive |

Elapsed time runs from each user message to the last successful file
change. Output tokens per second divide by that time, so they include
prompt processing and tool calls. Static voxels count the instances in the
main voxel meshes and are the same on every load. Chrome ran headless at
1440 × 900.

- **Qwen4 was faster in both rounds.** It needed 47% of Mistral's time for
  the first garden and 38% for the follow-up.
- **Qwen4's first garden shows no pagoda.** The file builds its voxel mesh
  before it adds the pagoda, torii gate, trees and lanterns. Chrome shows
  terrain, a pond, clouds and 380 falling petals, with no page errors.
  Qwen4 opened Chrome without checking the result.
- **The follow-up fixed that by accident.** Qwen4 rewrote the file in one
  23,485-token reply. The new version builds the mesh last. It adds a
  day and night cycle, bloom, a waterfall, a stream with a bridge, four
  torii gates, a teahouse, cranes, fireflies and sky lanterns. The distant
  mountains render as grey spikes, and the night scene is very dark.
- **Mistral checked its work and changed less.** Both of its versions
  render a complete garden. Its follow-up added a quarter more voxels.
  It spent 580 s of the second round on headless Chrome checks and fixes. See
  [the OXIL notes](oxil.md#voxel-pagoda-garden-10x-in-pi) for its timeline.

#### Qwen4 128k session with both prompts

| Qwen4 128k session | First garden | 10x follow-up |
| --- | ---: | ---: |
| Request time (UTC) | 23:17:34 | 23:25:09 |
| Elapsed to last file change (s) | 442.0 | 543.5 |
| Elapsed through Pi's final reply (s) | 454.2 | 554.8 |
| New input tokens through the final reply | 11,983 | 23,613 |
| Output tokens through the final reply | 16,905 | 26,862 |
| Tokens read from cache | 44,167 | 135,514 |
| Model replies | 4 | 4 |
| File writes and edits | 1 and 0 | 1 and 1 |

The setups differ in more than the model and engine. Qwen4 ran in an
empty directory and Pi sent the follow-up the moment the first reply
ended. The largest Qwen4 request used 47,646 tokens of its 131,072-token
window. Mistral's prompts came 68 minutes apart in a directory that also
held the solar demo. Unrelated tests kept a second Qwen4 `llama-server`
loaded on the Mac that evening. It was seen during Mistral's follow-up and
again after the Qwen4 session. The report was also rebuilt twice during
Qwen4's first minutes. Each configuration ran once.

## Pi with Hetzner Inference API

[Issue #17](https://github.com/rupertgermann/pi-agent-tests/issues/17) tested
Pi 1.0.2 on December 14, 2026. The live catalog returned four distinct chat
models after grouping aliases by model root. BGE M3 only produces embeddings.

| Model ID | Read, edit and reply | Elapsed | Total tokens |
| --- | --- | ---: | ---: |
| `zai-org/GLM-5.3-Flash` | Pass | 2.47 s | 3,836 |
| `zai-org/GLM-5.3` | Pass | 2.04 s | 3,932 |
| `Qwen/Qwen4-35B-A3B` | Pass | 1.46 s | 4,081 |
| `Aleph-Alpha/Kolibri-1` | Pass | 2.31 s | 4,489 |

Each row covers one run including Pi startup, tool calls and the final reply.
Token counts sum Pi's reported usage across turns. These timings are a single
sample per model and include network latency.

Two additional runs with Qwen4 both produced the correct edit. Only one
returned exactly `FIXED`, so Qwen4 passed the full check in two of three runs.

With Node.js 24 and `pi` on your PATH, set `HETZNER_INFERENCE_TOKEN` in your
environment or in the repository's untracked `.env`. Runs use **billable**
[Hetzner requests](https://docs.hetzner.com/ai/inference-api/api-usage/text-generation/).

### Run Pi with your own prompt

From the repository root, pass any model ID from the table after `--pi`.
The launcher uses a temporary Pi profile with a 262,144-token context window
and a 65,536-token response limit.
It leaves your global Pi settings alone and discards the chat on exit.
Pi's tools can still read and change files in your working directory.
The launcher starts both GLMs at `low` because both ran out of tokens on
the first 32,768-token garden runs at Hetzner's default `max`. Qwen4 and Kolibri start at
`high`. Choose a [supported level](https://docs.hetzner.com/ai/inference-api/models/models-and-licences/#reasoning)
with `--thinking` at startup or `/thinking` in Pi.

```sh
# Interactive session. Use /model to switch and Ctrl+D to exit.
node hetzner/run.mjs --pi zai-org/GLM-5.3-Flash
node hetzner/run.mjs --pi zai-org/GLM-5.3 --thinking low
node hetzner/run.mjs --pi Qwen/Qwen4-35B-A3B --thinking high
node hetzner/run.mjs --pi Aleph-Alpha/Kolibri-1

# Single reply with file and shell tools disabled
node hetzner/run.mjs --pi Qwen/Qwen4-35B-A3B --no-tools -p "Reply with PI_OK"
```

### Repeat the arithmetic check

```sh
node hetzner/run.mjs                       # All four models
node hetzner/run.mjs Qwen/Qwen4-35B-A3B    # One model
```

The [runner](hetzner/run.mjs) uses a temporary Pi profile and a
[test configuration](hetzner/models.json) with a 2,048-token response limit.
It checks the selected provider and model, successful `read` and `edit` calls,
the exact change from `a - b` to `a + b` in `sum.js`, and the final reply
`FIXED`. It exits with a nonzero status if any model fails.

## llama.cpp.md

See [llama.cpp.md](llama.cpp.md) for the local Qwen4 launcher, Thinking
Off and High benchmarks, and the three garden runs on an M2 Max.
It also documents serving **`ggml-org/Qwen3.8-27B-GGUF`** locally with MTP
draft speculative decoding (`--spec-default --spec-type draft-mtp`), including:

- simple / advanced / 32 GB VRAM (RTX 5090) / DGX Spark / 16 GB laptop (RTX
  5080, ~60 t/s) command variants,
- reasoning-budget flags (`--reasoning-budget`, `--reasoning-budget-message`),
- three `llama serve` configurations tested locally,
  with measured throughput (11 → 16 → 13 tok/s) as knobs were tuned.

Minimal reproduction:

```bash
llama serve -hf ggml-org/Qwen3.8-27B-GGUF --spec-type draft-mtp
```

Then point your client at the OpenAI-compatible endpoint and send the prompt
recorded in the file.

## oxil.md

See [oxil.md](oxil.md) for Mistral 5 Nano 95B on the same M2 Max with
[OXIL](https://github.com/zach0028/oxil), a Rust and Metal engine for
Apple Silicon. It covers the `pi-mistral5` launcher, the Pi profile, why
the engine had to be built from source on macOS 14 and the first smoke
test numbers.

## Support

Support this project on [Patreon](https://patreon.com/rupertgermann) or [Buy Me a Coffee](https://buymeacoffee.com/rupertgermann).
