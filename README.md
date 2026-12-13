# pi-agent-tests

Browser demos made with the [Pi coding agent](https://pi.dev/)
([source](https://github.com/earendil-works/pi/tree/main/packages/coding-agent))
and [LM Studio](https://lmstudio.ai). Each HTML filename follows
`demo--agent--model.html`. For a direct LM Studio run, the app takes the
agent's place.

| Demo | Agent or app | Model | Provider | Session start (UTC) |
| --- | --- | --- | --- | --- |
| [Solar System · top-down](solar-system--pi--qwen3.8-27b.html) | Pi | Qwen 3.8 27B Q4_K_M | `llama.cpp` | 2026-08-18 21:54 |
| [Solar System 2 · orbit camera](solar-system2--lm-studio--qwen3.8-27b.html) | LM Studio | Qwen 3.8 27B Q4_K_M | Local | 2026-08-18 15:39 |
| [City Explorer](city-explorer--pi--qwen3.8-27b.html) | Pi | Qwen 3.8 27B | Hetzner | 2026-08-23 11:51 |
| [AFTERGLOW · 3D Breakout](breakout--pi--gpt-6.1-sol.html) | Pi | `gpt-6.1-sol` | OpenAI | 2026-10-03 13:33 |
| [Sakura Sanctuary](sakura-sanctuary--pi--gpt-6.1-sol.html) | Pi | `gpt-6.1-sol` | OpenAI | 2026-10-04 12:40 |
| [Voxel Pagoda Garden](voxel-pagoda-garden--pi--qwen4-35b-a3b.html) | Pi | `Qwen4-35B-A3B-Q4_K_M` | Local llama.cpp (`qwen4-local`) | 2026-12-13 17:43 |

The solar demos and Sakura Sanctuary work offline. City Explorer and
Voxel Pagoda Garden load Three.js from a CDN. Breakout needs a
[local server](breakout/README.md).

## How the artifacts were made

See the [original project prompts](PROMPTS.md) for each demo, including
both Breakout versions and the two solar simulations.

The filenames credit the runs that produced the current demos. To verify a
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
- **Voxel Pagoda Garden** — Pi ran the [same garden prompt](PROMPTS.md#sakura-sanctuary)
  twice with local Qwen4 on December 13. The 16:58 UTC run used Thinking Off.
  The 17:43 UTC run switched to High before the prompt. Replaying its
  successful write, three appends and final edit reproduces the current
  HTML byte for byte.

The [space-shooter test draft](space-shooter.test.mjs) matches a Pi write
using Hetzner's `Qwen3.8-27B` on August 30, 2026. The game itself is absent.

## Comparing the solar demos

Both runs asked for a browser-based solar system simulation. The Pi prompt
also specified one dependency-free HTML file. [The local serving notes](llama.cpp.md)
record that prompt, llama.cpp configurations and throughput measurements.

| | `solar-system--pi--qwen3.8-27b.html` | `solar-system2--lm-studio--qwen3.8-27b.html` |
| --- | --- | --- |
| View | fixed top-down, pseudo-3D | rotatable 3D (yaw/pitch, perspective projection) |
| Orbits | Keplerian, eccentric, J2000 phases → real positions for today | circular, hardcoded phases, compressed radii |
| Time | log-scale slider 0.1–1000 days/s, reset-to-today | linear slider 0–365 days/s, sim starts at "Year 1, day 0" |
| Body info | click → info panel | hover → tooltip |
| Detail | 3 moons, ~420 asteroids, fit-view + number-key focus | 1 moon (Earth's), ~700 asteroids, click-to-follow only |
| Style | layered (`scale` / `ephemeris` / app), modern JS | flat ES5-ish script, `var` throughout |

---

## Solar System · top-down

A top-down, pseudo-3D Solar System in one HTML file — Canvas 2D, zero
dependencies, ~665 lines.

### Run it

```bash
open solar-system--pi--qwen3.8-27b.html
# or just double-click it
```

No build step, no server, works offline. Same for `solar-system2--lm-studio--qwen3.8-27b.html`.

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
open city-explorer--pi--qwen3.8-27b.html
# or just double-click it — needs internet for the three.js CDN
```

Open [seed 12345](city-explorer--pi--qwen3.8-27b.html#s=12345) to reproduce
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

`city.test.mjs` and `city-explorer.test.mjs` extract the pure
`<script id="city-core">` and `<script id="flight-core">` blocks and run
them in a `node:vm` sandbox — 53 zero-dependency tests covering the street
grid, the zoned building plan, seed-hash round-trips, flight physics and
collision, plus a 500-seed planner fuzz run ad hoc during development.

```bash
node --test city.test.mjs city-explorer.test.mjs
```

---

## Sakura Sanctuary

An interactive voxel-art garden in one self-contained HTML file. Three.js
r158 is embedded; no network connection, server, or build step is needed.
A WebGL-capable browser is required.

```bash
open -a "Google Chrome" sakura-sanctuary--pi--gpt-6.1-sol.html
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

The [Qwen4 garden](voxel-pagoda-garden--pi--qwen4-35b-a3b.html) places a
five-tier pagoda behind a red torii gate. A footbridge crosses the stream
beside the koi pond. Cherry petals fall from eight trees as clouds drift
overhead. The trees and flowers vary on each reload.

```bash
open -a "Google Chrome" voxel-pagoda-garden--pi--qwen4-35b-a3b.html
```

The camera circles the garden automatically. Drag to orbit and scroll to
zoom. The HTML file loads Three.js r160 and OrbitControls from jsDelivr,
so it needs internet access and a WebGL-capable browser.

See the [Pi runs and original prompt](PROMPTS.md#voxel-pagoda-garden)
to compare this scene with [Sakura Sanctuary](#sakura-sanctuary).

---

## llama.cpp.md

Reference sheet for serving **`ggml-org/Qwen3.8-27B-GGUF`** locally with MTP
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
