# AFTERGLOW 3D — analysis and verification

## Result

**PASS for this scoped Three.js/Blender upgrade.** This is not an AAA or
cross-device release-certification claim. The game keeps Breakout's planar
arcade mechanics and replaces Canvas 2D drawing with imported 3D models.

## Analysis of the original

Keep: five sector patterns, 240Hz circle/AABB collision, power-up rotation,
combo scoring, six-ball cap, persistent best/mute, gesture-unlocked tones,
mouse/keyboard/touch, visibility pause, and reduced-motion support.

Improve: 2D-only assets, monolithic renderer/simulation/UI, lack of model
loading/error ownership, screen-space input incompatible with a tilted
camera, column-count changes between sectors after changing viewport size,
and ball speeds not adapted between desktop/mobile field widths.

The render is now isolated in `view.js`; simulation is DOM-free in `core.js`.
Models are deliberately visual-only. A complex 3D rigid-body engine would
change the authored paddle angles and arcade feel without helping this loop.

## Commands and artifacts

```sh
npm --prefix breakout run models
npm --prefix breakout test
npm --prefix breakout run build
npm --prefix breakout run preview -- --port 5189
cd breakout
BASE_URL=http://127.0.0.1:5189/breakout--pi--gpt-6.1-sol.html npm run test:browser
npm audit
```

- Build: PASS, Vite 7.3.6. HTML 10.36 kB; JS 605.42 kB / 157.96 kB gzip;
  GLB 2,796.52 kB. Vite's 500 kB JS chunk warning remains, not a build failure.
- Simulation/model tests: **15/15 PASS**. Four-sided collision, max-speed
  tunneling, armored health, all powers, loss/retry, five-sector win, resize,
  pause, and named/self-contained GLB library.
- Dependency audit: **0 vulnerabilities**, including development dependencies.
- Production URL: `http://127.0.0.1:5189/breakout--pi--gpt-6.1-sol.html`.
- Dev URL: `http://127.0.0.1:5188/breakout--pi--gpt-6.1-sol.html`.
- Local screenshots and JSON: ignored `breakout/artifacts/` (recreated by QA).

Latest production browser run:

| Evidence | Result |
| --- | --- |
| Real mouse-controlled play | ~119.95 seconds simulated; score 6,685; sector 2 |
| Objective progression | Bricks destroyed, sector cleared, next sector started |
| Power-ups | Wide, slow, shield observed; multiball reached 6 balls |
| Desktop keyboard | Arrow movement; pause/resume; restart; launch |
| Failure/retry | Three deliberate misses → game over → fresh three-life run |
| Audio | User-gesture unlock, event tones, mute verified |
| Touch | Raycast movement, pause/resume, reachable 44px toolbar targets |
| Layout | 1440×1000, 1024×768, 390×844, 844×390; no page overflow |
| Diagnostics | Present with `?debug`, absent on normal production URL |
| Console/page errors | 0 |
| Failed HTTP requests | 0 |
| WebGL canvas pixels | 1250×759; 37 distinct sampled colors, not blank |

Screenshots inspected after the last rendering change:
`desktop-playing.png`, `desktop-progress.png` (six-ball play),
`mobile-playing.png`, and `fit-844x390.png`. Also captured menu, pause,
game-over, late play, portrait resize, and laptop fit.

Extra manual checks (`artifacts/extra-checks.json`): a forced 404 for the GLB
shows the visible retry/error state, and reduced-motion mode reaches playing.
The initial bootstrap error is intentionally logged for that forced-failure
check; it is not counted as a clean-load console error.

## Renderer/performance evidence

- Full cabinet/brick field, real RAF timestamps after warmup, Chromium/Metal
  on the local Mac at 1440×1000: **26 calls, 225,120 triangles, 33 geometries,
  2 textures, DPR 1, 16.67ms mean frame interval**.
- Latest late-play sample: 31 calls, 88,520 triangles, 49 geometries,
  2 textures; pooled balls 6, pooled pickups 4.
- Mobile emulation: 27 calls, 187,904 triangles, DPR capped at **1.5**;
  real frame-interval sample ~19.14ms. Not a physical-phone benchmark.
- Desktop DPR cap 2. One 1024² PCF soft shadow map; no composer, bloom,
  SSAO, motion blur, or full-screen post-processing.
- Repeated brick parts are instanced by variant/material. Blender collapses
  disconnected detail by material, keeping the housing and player inexpensive.
- Geometry/materials are shared; balls/pickups/effects are reused across retry.
- The browser playtest uses controlled time: its desktop frame intervals are
  **not a performance benchmark**. The separate real-RAF sample above is.
- Software-only WebGL was visibly slower; Chromium Metal was used on this Mac.
  No CPU/GPU profiler traces or physical-mobile measurements were collected.

### Physics diagnostics

Physics engine: custom arcade circle/AABB; no physics package/WASM.
Timestep: `1/240 s`; frame delta clamp `0.05 s`.
At sector 5 desktop max speed, travel per step is 3.16 logical pixels versus
ball radius 9 and minimum brick thickness 18. Unit tests cover a max-speed
thin-brick collision. Live colliders: remaining bricks + walls/paddle;
up to 6 balls; pickups use explicit catch overlaps. No mesh colliders, rigid
bodies, or CCD bodies. Retry resets all gameplay arrays/timers/proxies.

### Audio matrix

| Event | Original synthesized sound | Runtime |
| --- | --- | --- |
| Launch | Rising triangle sweep | User-gesture-unlocked Web Audio |
| Wall/paddle | Short sine tick, paddle pitch follows offset | Master gain |
| Brick | Row/chain-dependent triangle transient | Master gain |
| Pickup/sector clear | Four-note chime | Master gain |
| Shield | Rising absorb sweep | Master gain |
| Life loss | Falling low sweep | Master gain |

Mute persists and applies to all tones. Oscillator/gain nodes disconnect
when finished. No ambience loop, voice, or music; no loop-stacking risk.
Generated premium audio is deferred due to missing credentials, not claimed.

## External asset sourcing ledger

Credential probe output from the packaged director script (literal):

```text
TRIPO_API_KEY=
GEMINI_API_KEY=
ELEVENLABS_API_KEY=
```

That installed script prints an empty string for unset keys, despite its
skill's advertised SET/MISSING format. A second profile-sourced probe with
explicit status handling confirmed:

```text
TRIPO_API_KEY=MISSING
GEMINI_API_KEY=MISSING
ELEVENLABS_API_KEY=MISSING
```

Chosen sources:

| Surface | Source / evidence |
| --- | --- |
| Hero/player | Original Blender-authored Paddle and Ball; `art/afterglow.blend` → `assets/afterglow.glb` |
| Obstacles/enemies | Blender BrickStandard, BrickSplit, BrickArmored; armored appears in sectors 4–5 |
| Signature props/pickups | Blender wing, three-core, chronometer, shield-crest models |
| World/sky/background | Blender cabinet, rails, vents, ticks, seams; no sky imagery |
| Materials/textures/decals | Blender PBR material roles and modeled inlays; no image textures |
| Logos/icons/GUI art | Original CSS mark, inline SVG toolbar, text glyphs |
| VFX | Procedural Three.js instanced shards/trails/rings/shield beam |
| Audio/SFX/voice | Original Web Audio synthesis; no provider generation |

3D generator, image generator, and audio generator guidance was loaded.
No provider calls or task IDs: credentials are missing, and the user's
explicit request was **Blender-made models**, which were delivered directly.
No remote generation URLs, API secrets, or generation calls exist in runtime.

Model inventory is in `assets/models.json`: Paddle 4,360 triangles; the three
brick designs 3,116/3,392/3,492; Ball 1,296; four pickups 1,232/1,136/2,736/660;
Arena 26,984. Ten centered roots, 48,404 total source triangles (see the
per-root manifest); no rigging/clips or external image textures.

## Skill-loading ledger

Loaded, not slash-invoked, from `~/.agents/skills/`:

- `threejs-game-director/SKILL.md`: active orchestrator, serial execution.
- `threejs-gameplay-systems/SKILL.md`: loaded; arcade loop/simulation ownership.
- `threejs-aaa-graphics-builder/SKILL.md`: loaded; asset/render guidance only,
  not an assertion that the result meets its AAA quality threshold.
- `threejs-game-ui-designer/SKILL.md`: loaded; states/responsive controls.
- `threejs-debug-profiler/SKILL.md`: loaded; render diagnosis and measurements.
- `threejs-qa-release/SKILL.md`: loaded; production browser verification.
- `threejs-3d-generator/SKILL.md`: loaded; Blender chosen, no Tripo calls.
- `threejs-image-generator/SKILL.md`: loaded; missing credentials, no images.
- `threejs-audio-generator/SKILL.md`: loaded; existing synthesis preserved.

## Reference ledger

All paths below resolve beneath `~/.agents/skills/<skill>/references/`.
All listed files were read; none failed to load.

| Skill | References loaded |
| --- | --- |
| gameplay-systems | `gameplay-workflows.md`, `physics-engine-selection.md`, `checklists/new-game-definition-of-done.md` |
| aaa-graphics-builder | `visual-scorecard.md`, `implementation-blueprint.md`, `model-recipes.md`, `render-recipes.md`, `checklists/aaa-game-quality-gate.md`, `checklists/aaa-visual-scorecard.md`, `checklists/procedural-model-quality.md`, `checklists/material-lighting-quality.md`, `checklists/performance-safe-visual-detail.md` |
| game-ui-designer | `ui-patterns.md`, `checklists/game-ui-quality.md`, `checklists/hud-readability.md`, `checklists/responsive-ui-fit.md`, `checklists/mobile-input.md` |
| debug-profiler | `debug-profile-checklists.md`, `checklists/scene-debugging.md`, `checklists/performance-profile.md` |
| qa-release | `qa-release-checklists.md`, `checklists/visual-verification.md`, `checklists/playtest-qa.md`, `checklists/release.md` |
| 3d-generator | `api-notes.md`, `threejs-integration.md`, `image-generator-workflows.md` |
| audio-generator | `audio-workflows.md` |

Runner-specific references are not applicable. No scaffold created because
this is an upgrade of an existing game, not a new starter project.

## Phase ledger / checklist outcomes

- **Gameplay systems — done:** playable objective, scoring, collision,
  power-ups, five-sector state machine; unit + real-input browser evidence.
- **External asset sourcing — done for requested Blender scope:** `.blend`,
  rebuild script, self-contained GLB and manifest exist and load. Provider
  AI image/model/audio generation skipped with missing-credential evidence.
- **AAA graphics — scoped graphics pass done:** imported authored silhouettes,
  instancing, PBR/lighting/shadows/VFX, measured render counts; no AAA claim.
- **UI — done for tested sizes:** loading/menu/play/pause/clear/loss/win/error
  states implemented; play/pause/loss/loading-error observed in browser;
  clear/win covered by simulation tests. Focus, safe areas and touch checked.
- **Debug/profile — done for scoped checks:** fixed mirrored winding,
  emissive instance tint, exposure/material readability; desktop/mobile
  screenshots reviewed. Counts/real RAF captured, deep profiling deferred.
- **QA/release — scoped verification done:** unit tests, production build,
  browser input/progress/loss/retry, responsive screenshots, WebGL pixels,
  console/network checks, debug gating and dependency audit passed. Physical
  device/browser matrix and hosting-subdirectory smoke test remain deferred.

## Visual scorecard (0–3; self-assessment, not an independent critique)

Before refers to the inspected Canvas 2D source and previous screenshots.

- Art direction: before 1 / after 2 — cabinet forms and ceramic/metal language.
- Hero/player: before 1 / after 2 — tapered paddle with cooling vanes and core.
- Obstacles/enemies: before 1 / after 2 — standard/split/armored imported shells;
  last variant is model/unit-verified, not reached in the latest live playtest.
- Rewards/interactables: before 1 / after 2 — four distinct authored shapes,
  bob/spin, catch feedback; all powers exercised.
- World/environment: before 1 / after 2 — authored housing, ribs, service
  hatches, vents, seams; intentionally calm and confined to one cabinet.
- Materials/textures: before 1 / after 2 — named shared PBR roles, modeled
  inlays, roughness/metal contrast; no texture-image art pass.
- Lighting/render: before 1 / after 2 — intentional environment/key/fill/rim,
  corrected tint, contact shadows, no bloom masking the models.
- VFX/motion: before 1 / after 2 — instanced shards, fading trails, impact
  rings, shield absorption, power-up feedback.
- UI/HUD: before 2 / after 2 — restrained genre HUD, all states, responsive fit.
- Performance evidence: before 1 / after 3 — build/browser/resource budgets,
  full-field + live-play counts, real frame intervals, desktop/mobile evidence.

Average: before 1.1 / after **2.1**. This is below the skill's premium average
threshold of 2.3; no premium/AAA/showcase completion claim is made.
Automatic failures remaining: the strict "sparse/flat arena" criterion may
still apply to the calm Breakout floor; there is no broad exterior world.
No input, screenshot, renderer-evidence, mobile-overlap, or primitive-placeholder
failure was found. The next optional art pass would focus on richer cabinet
surface treatment and a physical-phone readability/performance pass.

## Remaining risks

- Physical mobile Safari/Android, Firefox/WebKit, context recovery and static
  subdirectory hosting were not exhaustively exercised.
- Browser end-to-end reached sector 2 in the final run (sector 3 in the prior
  run). All five clear/win transitions and armored hits are unit-tested, not
  claimed as a live browser five-sector completion.
- Very short landscape viewports letterbox the cabinet to keep it visible.
- Software-only WebGL can be slow; no adaptive quality or low-poly LOD yet.
- The JS chunk-size warning remains; no generated ambience/music/voice.
- The source `.blend` is editable, but the authored build script is the
  reproducible source for the centered runtime export. Studio placement is
  intentionally different from exported identity roots.
