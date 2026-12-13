# pi-agent-tests

Playground for testing the coding agent [pi](https://pi.dev/)
([coding-agent source](https://github.com/earendil-works/pi/tree/main/packages/coding-agent))
against **Qwen 3.8 27B** in two deployment modes:

- **local** — GGUF quants served by [LM Studio](https://lmstudio.ai) (one-shot
  generation runs),
- **cloud** — Hetzner Inference API, 262k context (iterative, test-driven
  work; pi's configured default model).

Each top-level file/directory is an artifact or test case from a run. Most
HTML demos open directly; the Blender/Three.js Breakout upgrade has its own
local server and build instructions in [`breakout/README.md`](breakout/README.md).

## Contents

| File | What it is |
| --- | --- |
| [`solar-system.html`](solar-system.html) | Attempt 1 — top-down 2D sim with real J2000 ephemerides (~665 lines). |
| [`solar-system2.html`](solar-system2.html) | Attempt 2 — orbit-camera perspective 3D sim with simplified orbits (~486 lines). |
| [`city-explorer.html`](city-explorer.html) | Seeded procedural city explorer — pointer-lock flight over a zoned skyline, day/night, R to regenerate (tickets #1–#5). |
| [`breakout.html`](breakout.html) / [`breakout/`](breakout/README.md) | AFTERGLOW — playable Three.js Breakout with original Blender-authored models, editable `.blend` source, five sectors, and four power-ups. |
| [`sakura-sanctuary.html`](sakura-sanctuary.html) | Sakura Sanctuary — 40,003-block floating garden, five-tier pagoda, twin cascades, cherry blossoms, koi, lantern festival night mode, and cinematic camera tours; one offline HTML file. |
| [`llama.cpp.md`](llama.cpp.md) | `llama serve` recipes for Qwen3.8-27B-GGUF (MTP draft decoding, hardware variants), the prompt used to generate the sims, and per-config throughput notes. |

## How the artifacts were made

| Artifact | Made with | Model | Process |
| --- | --- | --- | --- |
| `solar-system.html` | pi (two local sessions, 2026-08-18) | local Qwen 3.8 27B via LM Studio — `unsloth/Qwen3.8-27B-GGUF:IQ3_XXS` for the one-shot, `ggml-org/Qwen3.8-27B-GGUF:Q4_K_M` for the follow-up | one-shot from the prompt, then a fix pass ("moon is way too big compared to earth") plus an architecture-review skill session; later doc passes on the cloud model |
| `solar-system2.html` | LM Studio directly — no pi session recorded | local Qwen 3.8 27B, `Q4_K_M` | one-shot from the same prompt |
| `city-explorer.html` | pi (one session, 2026-08-23, ~200 model turns) | Qwen 3.8 27B via Hetzner Inference API (cloud) | prompt → `/to-tickets` → 5 GitHub issues; per ticket: TDD red→green at user-confirmed seams, tsc-strict typechecked cores, 500-seed fuzz, two-axis code review, commit, in-flight visual verification. Ends at 53 tests. |

The prompt for both solar-system attempts: *"write a solar system simulation
that i can run in my browser. single html file. no dependencies."* — two
independent answers to that prompt, useful as a side-by-side of what the model
does run to run. Session-level model IDs come from the pi session logs in
`~/.pi/agent/sessions/`; `llama.cpp.md` records the local-serving recipes and
measured throughput from that phase.

| | `solar-system.html` | `solar-system2.html` |
| --- | --- | --- |
| View | fixed top-down, pseudo-3D | rotatable 3D (yaw/pitch, perspective projection) |
| Orbits | Keplerian, eccentric, J2000 phases → real positions for today | circular, hardcoded phases, compressed radii |
| Time | log-scale slider 0.1–1000 days/s, reset-to-today | linear slider 0–365 days/s, sim starts at "Year 1, day 0" |
| Body info | click → info panel | hover → tooltip |
| Detail | 3 moons, ~420 asteroids, fit-view + number-key focus | 1 moon (Earth's), ~700 asteroids, click-to-follow only |
| Style | layered (`scale` / `ephemeris` / app), modern JS | flat ES5-ish script, `var` throughout |

---

## solar-system.html

A top-down, pseudo-3D Solar System in one HTML file — Canvas 2D, zero
dependencies, ~665 lines.

### Run it

```bash
open solar-system.html
# or just double-click it
```

No build step, no server, works offline. Same for `solar-system2.html`.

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

## solar-system2.html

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

## city-explorer.html

A seeded, procedurally generated city you can fly through — three.js r160
via a CDN import map, in one HTML file (no build step; the only network
fetch is the three.js module).

### Run it

```bash
open city-explorer.html
# or just double-click it — needs internet for the three.js CDN
```

The URL hash pins the city: `city-explorer.html#s=12345` reproduces that
exact city on any machine. Without a hash (or after `R`) a random seed is
chosen and written to the hash, so a shared link is a shared city.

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
node --test
```

---

## sakura-sanctuary.html

An interactive voxel-art garden in one self-contained HTML file. Three.js
r158 is embedded; no network connection, server, or build step is needed.
A WebGL-capable browser is required.

```bash
open -a "Google Chrome" sakura-sanctuary.html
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

## llama.cpp.md

Reference sheet for serving **`ggml-org/Qwen3.8-27B-GGUF`** locally with MTP
draft speculative decoding (`--spec-default --spec-type draft-mtp`), including:

- simple / advanced / 32 GB VRAM (RTX 5090) / DGX Spark / 16 GB laptop (RTX
  5080, ~60 t/s) command variants,
- reasoning-budget flags (`--reasoning-budget`, `--reasoning-budget-message`),
- the three `llama serve` configs used while generating the solar system sims,
  with measured throughput (11 → 16 → 13 tok/s) as knobs were tuned.

Minimal reproduction:

```bash
llama serve -hf ggml-org/Qwen3.8-27B-GGUF --spec-type draft-mtp
```

Then point your client at the OpenAI-compatible endpoint and send the prompt
recorded in the file.