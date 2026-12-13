# AFTERGLOW / 3D

A Three.js upgrade of [`../breakout--pi--gpt-6.1-sol.html`](../breakout--pi--gpt-6.1-sol.html). All ten model
roots were authored locally with Blender 5.2.1, exported as a GLB library,
and imported by `GLTFLoader`. No Three.js boxes stand in for the paddle,
bricks, ball, pickups, or cabinet. The runtime uses small procedural meshes
only for trails, impact shards/rings, and the shield beam.

## Run

Requires Node 20.19+ or 22.12+ and a WebGL2-capable browser.

```sh
cd breakout
npm ci
npm run dev
# http://127.0.0.1:5188/breakout--pi--gpt-6.1-sol.html
```

**Do not double-click the HTML.** Browser ES modules and model loading need
HTTP. Dependencies and models are served locally; there are no CDN, API,
or asset-generator requests during gameplay. Internet is needed for the
initial `npm ci`, not for playing the installed/built game.

```sh
npm run build
npm run preview
# Deploy the contents of breakout/dist/ to any static HTTP host.
# Entry point: breakout--pi--gpt-6.1-sol.html (not index.html).
```

Relative build URLs support deployment under a subdirectory.

## What the analysis changed

The original already had good mechanics: fixed 240Hz updates, five sector
patterns, a combo multiplier, deterministic rotating power-up types,
multiball capped at six balls, pause/retry, saved best score, and touch input.
Those were worth preserving rather than replacing with rigid-body physics.

The weaknesses were the Canvas 2D presentation, monolithic ownership of
simulation/render/UI, no imported asset lifecycle, and screen-space pointer
mapping that could not survive a tilted 3D camera. The upgrade adds:

- A real 3D cabinet, beveled brick shells, a layered interceptor paddle,
  ceramic/metal ball, and four geometry-distinct power-ups.
- Orthographic oblique camera, environment reflections, key/fill/rim lights,
  material contrast, contact shadows, instanced bricks, pooled effects.
- Ray/plane pointer mapping, including phone touch and letterboxed landscape.
- A DOM-free tested simulation with deliberately simple circle/AABB proxies.
- Column count locked for the whole run, resize-preserved health/progress,
  and ball speed adapted when moving between mobile and desktop fields.
- Explicit model-loading/error states, context-loss message, query-gated
  diagnostics, and a real production-build browser playtest.

The game is **3D rendered, with an arcade 2D gameplay plane**. It is not a
free-roaming game or a gravity simulation. That is intentional for Breakout.

## Blender source and asset pipeline

- [`art/afterglow.blend`](art/afterglow.blend): editable source studio scene;
  small assets are laid out beside the cabinet for inspection.
- [`art/build_models.py`](art/build_models.py): reproducible Blender authoring
  script. Builds extruded cut-corner silhouettes, bevels, cooling vanes,
  sockets, glyph-like pickups, machined rails and panel seams.
- [`assets/afterglow.glb`](assets/afterglow.glb): 2.8 MB self-contained runtime
  library; no external buffers, textures, rigging, or animation clips.
- [`assets/models.json`](assets/models.json): per-root mesh/triangle inventory.

The GLB library uses centered identity roots named `Arena`, `Paddle`, `Ball`,
`BrickStandard`, `BrickSplit`, `BrickArmored`, `PickupWide`, `PickupMulti`,
`PickupSlow`, and `PickupShield`. Blender Z-up exports to glTF Y-up. Runtime
units are 50 logical arcade pixels per world unit. Instance transforms match
brick footprints; detailed meshes are never used as collision geometry.

Rebuild assets on this Mac:

```sh
npm run models
```

Or on another installation:

```sh
blender --background --python art/build_models.py
```

The script exports centered roots **before** moving models into the source
studio layout. Editing the `.blend` alone does not change the browser GLB;
export changes deliberately, or change the script and rebuild. It merges
parts by material to keep draw calls low while retaining editable geometry.
Mirrored outlines are winding-corrected for front-side rendering.

## Controls

| Input | Action |
| --- | --- |
| Mouse / drag touch / ← → / A D | Move paddle |
| Space / click / tap | Launch a ready ball |
| P / Esc | Pause / resume |
| R | Restart, then launch when ready |
| M | Mute / unmute |
| F | Fullscreen where supported |

Power-ups: **W** widens the paddle for 15 seconds; **3** creates multiball;
**S** slows balls for 12 seconds; **◇** absorbs one missed return. Catch the
matching wing, three-core token, chronometer, or shield crest.

## Modules and verification

- `core.js`: state transitions, sector layout, fixed-step collisions,
  scoring, effects, power-ups, resize.
- `view.js`: Blender asset intake, lighting/camera, instancing, raycasting,
  pooled effects, render diagnostics.
- `audio.js`: original event-driven Web Audio tones; stored mute preference.
- `game.js`: input, loading, UI, persistence and single animation loop.

```sh
npm test                    # 15 simulation/GLB tests
npx playwright install chromium  # first browser-test setup
npm run test:browser         # server must already be running
# To verify the production preview on a separate port:
npm run preview -- --port 5189
BASE_URL=http://127.0.0.1:5189/breakout--pi--gpt-6.1-sol.html npm run test:browser
```

Browser QA uses real mouse/touch/keyboard input and read-only diagnostics
with controlled browser time for roughly two minutes of simulated play.
Artifacts are generated in ignored `artifacts/`. See
[`VERIFICATION.md`](VERIFICATION.md) for the evidence, sourcing decisions,
reference/phase ledgers, and known limitations.

Add `?debug` to enable `window.__BREAKOUT__.snapshot()`, `screenPoint(x,y)`,
and WebGL pixel inspection. The normal game exposes no diagnostics or cheats.

## Sources and remaining scope

Models, styling, and synthesized sounds are original local work. Three.js
and Vite are MIT licensed; Playwright is Apache-2.0. Installed package license
files are included under `node_modules/`; lockfile versions are pinned.

The render uses no bloom or heavy post-processing. Software-only WebGL is
much slower than GPU rendering. Phone emulation was tested, not physical
mobile Safari/Android hardware. The single JS bundle currently triggers
Vite's 500 kB warning (about 158 kB gzip), mainly the Three.js renderer and
GLTFLoader. This is a compact upgrade, not a claim of AAA art or release
certification across every browser.
