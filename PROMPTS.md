# Original project prompts

These are the first requests to build each demo, copied from the user
messages in Pi's session logs. Times are **session starts in UTC** unless
labeled as request times. Identical prompts appear once. Greetings, follow-up fixes and
the instructions Pi inserts when a skill runs are omitted.

| Project | What the prompt started |
| --- | --- |
| [Solar System](#solar-system) | Four local Pi runs with the same prompt |
| [City Explorer](#city-explorer) | Three Hetzner attempts and two local prompts for Qwen4 and Mistral 5 Nano |
| [AFTERGLOW](#afterglow) | The original 2D game, its 3D rewrite and Neon Breakout |
| [Sakura Sanctuary](#sakura-sanctuary) | GPT-6.1-sol's original voxel garden |
| [Voxel Pagoda Garden](#voxel-pagoda-garden) | Local Qwen4, four Hetzner models and local Mistral 5 Nano using the same garden prompt |
| [Voxel Pagoda Garden Ultra](#voxel-pagoda-garden-ultra) | A new file with smaller voxels, requested in the Thinking High session |
| [Voxel Pagoda Garden 10x](#voxel-pagoda-garden-10x) | An open-ended follow-up in the Mistral 5 Nano and Qwen4 128k sessions |
| [Space Shooter](#space-shooter) | The full Octopus Invaders brief, used in three runs |

The [Solar System 2 prompt](#solar-system-2) comes from LM Studio and is
included for comparison.

## Solar System

On 2026-08-18, Pi ran Qwen 3.8 27B via llama.cpp twice with this prompt.
The 21:41 run used IQ3_XXS. The 21:54 run used Q4_K_M and produced the
[top-down demo](solar-system/solar-system--pi--qwen3.8-27b.html).

On 2026-12-13 at 20:11, local Qwen4 35B with Thinking High and 128k
context produced [Solar System Simulation](solar-system/solar-system.html).

On 2026-12-20, Pi ran Mistral 5 Nano 95B via OXIL with the same prompt.
The session started at 19:51 and received the request at 21:07. It produced
the [Mistral 5 Nano demo](solar-system/solar-system--pi--mistral-5-nano-95b.html).

```text
write a solar system simulation that i can run in my browser. single html file. no dependencies.
```

## Solar System 2

**LM Studio** · 2026-08-18 15:39 · Qwen 3.8 27B Q4_K_M

The saved LM Studio conversation for the [orbit-camera demo](solar-system/solar-system2--lm-studio--qwen3.8-27b.html)
starts the build with a shorter request.

```text
write a solar system simulation that i can run in my browser
```

## City Explorer

The first three Pi sessions used Qwen 3.8 27B via Hetzner.

**2026-08-22 13:10** · First attempt

```text
create city explorer with three.js where i can fly around. city should be generated procedurally at start.
```

**2026-08-23 11:50** · The skill name was part of the message.

```text
create city explorer with three.js where i can fly around. city should be generated procedurally at start. /to-tickets
```

**2026-08-23 11:51** · This time the session opened with the `to-tickets`
skill. The next message supplied the brief that led to the
[working demo](city-explorer/city-explorer--pi--qwen3.8-27b.html).

```text
create city explorer with three.js where i can fly around. city should be generated procedurally at start
```

**2026-12-21 · [Local comparison](README.md#city-explorer)** · The Original
runs reused the third prompt verbatim in fresh Pi sessions without the skill.
Pi ran both Original and Harbor with Qwen4 on llama.cpp at Off, Low, High
and XHigh, then with Mistral 5 Nano on OXIL at Low, High and Max.

### City Explorer Harbor

```text
create city explorer with three.js where i can fly around. city should be generated procedurally at start. Build a harbor city at sunset with a waterfront, bridges, distinct downtown and residential districts, moving traffic and a day/night toggle. Show the flight controls on screen. Make the city reproducible from a seed.
```

### City Explorer setup

Pi appended this system instruction to every local run, including the
Mistral retries with a larger output limit.

```text
Work only in index.html in the current empty directory. Use the write tool to create one self-contained HTML page with inline CSS and JavaScript. For Three.js use only the ES module at https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js (no other external resources). No shell or browser is available. Finish with a brief description of the controls.
```

## AFTERGLOW

Both October sessions used Pi with OpenAI's `gpt-6.1-sol`.

**2026-10-02 12:11** · Original 2D game

```text
create a cool breakout game in one html file that i can play in my browser
```

The first session ran in a different project directory. Replaying its
successful write and edit reproduces `breakout.html` in commit `44e4462`
byte for byte.

On **2026-12-13 at 20:03**, local Qwen4 35B with Thinking High and 128k
context received the same 2D prompt. A follow-up, `add sound effects`,
produced the final [Neon Breakout](breakout/breakout.html).

**2026-10-03 13:33** · [3D rewrite](breakout/breakout--pi--gpt-6.1-sol.html)

The prompt refers to the original filename, before the demos were renamed.

```text
analyze @breakout.html and make it better, use three.js and actual 3d models made with blender
```

## Sakura Sanctuary

**2026-10-04 12:40** · Pi · OpenAI `gpt-6.1-sol` · [Voxel garden](sakura-sanctuary/sakura-sanctuary--pi--gpt-6.1-sol.html)

Google’s Deep Think team published the [original voxel pagoda prompt](https://x.com/GoogleAI/status/1951284436739260452)
on 2025-08-01 in the [Gemini 2.5 Deep Think announcement](https://blog.google/products-and-platforms/products/gemini/gemini-2-5-deep-think/).

The Pi sessions for Sakura Sanctuary and [Voxel Pagoda Garden](#voxel-pagoda-garden)
used the version below. The only change was replacing “I can paste” with
“you write” in the final sentence.

```text
Design and create a very creative, elaborate, and detailed voxel art scene of a pagoda in a beautiful garden with trees, including some cherry blossoms. Make the scene impressive and varied and use colorful voxels. Use whatever libraries to get this done but make sure you write it all into a single HTML file and open it in Chrome.
```

## Voxel Pagoda Garden

Pi used the same [adapted Google AI prompt](#sakura-sanctuary) in two
local llama.cpp sessions with `Qwen4-35B-A3B-Q4_K_M` via `qwen4-local`.

| Session start (UTC) | Thinking | Result |
| --- | --- | --- |
| 2026-12-13 16:58 | Off | [Voxel Pagoda Garden · Thinking Off](voxel-pagoda-garden/voxel-pagoda-garden--pi--qwen4-35b-a3b--thinking-off.html) |
| 2026-12-13 17:43 | High | [Voxel Pagoda Garden · Thinking High](voxel-pagoda-garden/voxel-pagoda-garden--pi--qwen4-35b-a3b--thinking-high.html) |

The second run overwrote the first file. The first session's successful
write contained the complete HTML, so the [side-by-side comparison](README.md#voxel-pagoda-garden)
uses both original versions.

On December 14, 2026, Pi 1.10.0 sent that same text to Qwen4 35B A3B,
Kolibri 1, GLM 5.3 and GLM 5.3 Flash via Hetzner. Each run started in an
empty directory. A system instruction told Pi to use a simple relative HTML
filename and that the test harness would open Chrome after generation.
At 17:06 UTC, both GLMs repeated the original prompt in parallel at
Hetzner's default Max reasoning level. Pi allowed 65,536 tokens per response
and 262,144 tokens of context, up from 32,768 output tokens and down from
1,048,576 context tokens in the first GLM runs.
See the [comparison and retry results](README.md#hetzner-and-local-qwen4).

On December 20, 2026, Pi sent the same text to Mistral 5 Nano 95B via OXIL
with Thinking High. The session started at 21:38 UTC in a directory that
also held the solar demo and produced the [Mistral 5 Nano garden](voxel-pagoda-garden/voxel-pagoda-garden--pi--mistral-5-nano-95b--oxil-high.html).

At 23:17 UTC the same day, `pi-qwen4 --ctx-size 128k --thinking high` sent the
text to local Qwen4 in an empty directory. That session produced the
[Qwen4 128k garden](voxel-pagoda-garden/voxel-pagoda-garden--pi--qwen4-35b-a3b--thinking-high-128k.html).

## Voxel Pagoda Garden Ultra

**Request time (UTC)** · 2026-12-13 18:34 · Pi · `Qwen4-35B-A3B-Q4_K_M` · Thinking High

This follow-up continued the [17:43 session](#voxel-pagoda-garden) on
local llama.cpp (`qwen4-local`). Pi kept the original High version and
wrote [Ultra](voxel-pagoda-garden/voxel-pagoda-garden-ultra--pi--qwen4-35b-a3b--thinking-high.html)
to a separate file.

```text
make the voxel smaller and the result 10 times more detailed (use a new html file for this)
```

See the [High and Ultra comparison](README.md#voxel-pagoda-garden-ultra)
for the measured voxel counts and changes to the garden.

## Voxel Pagoda Garden 10x

**Request times (UTC)** · 2026-12-20 22:47 · Pi · Mistral 5 Nano 95B-A7B OXIL Q3 · Thinking High
· 2026-12-20 23:25 · Pi · `Qwen4-35B-A3B-Q4_K_M` · Thinking High

This follow-up continued the [21:38 session](#voxel-pagoda-garden) on
local OXIL (`oxil`). Pi replaced its first garden in place and produced the
[10x version](voxel-pagoda-garden/voxel-pagoda-garden-10x--pi--mistral-5-nano-95b--oxil-high.html).
The [first version](voxel-pagoda-garden/voxel-pagoda-garden--pi--mistral-5-nano-95b--oxil-high.html)
is the file as it stood before this request.

```text
make it 10 times better!!
```

See [the OXIL notes](oxil.md#voxel-pagoda-garden-10x-in-pi) for the timeline
and what changed in the garden.

Qwen4 got the same follow-up in its own [23:17 session](#voxel-pagoda-garden)
on local llama.cpp (`qwen4-local`) with a 128k window. It also replaced its
[first garden](voxel-pagoda-garden/voxel-pagoda-garden--pi--qwen4-35b-a3b--thinking-high-128k.html)
in place with a [10x version](voxel-pagoda-garden/voxel-pagoda-garden-10x--pi--qwen4-35b-a3b--thinking-high-128k.html).
See the [comparison of both models](README.md#mistral-5-nano-and-qwen4-with-a-10x-follow-up).

## Space Shooter

[@sudoingX](https://github.com/sudoingX) published the
[original Octopus Invaders prompt](https://gist.github.com/sudoingX/d2df91b5efa8f21c315501133fe22d33)
as a coding benchmark on 2026-03-14.

Pi received the same Octopus Invaders brief on **2026-08-28 16:16** and
**2026-08-29 13:29**, both times with Qwen 3.8 27B via Hetzner. The second
run used the `to-tickets` skill and produced a [test draft](space-shooter.test.mjs).

On **2026-12-13 at 19:34**, local Qwen4 35B with Thinking High and 128k
context received the same prompt. After `continue` and a follow-up bug
report it produced the [playable demo](space-shooter/index.html).
See [timings for all three December runs](README.md#local-qwen4-runs-with-128k-context).

```text
build a space shooter game with vanilla JavaScript and canvas. no libraries. no frameworks. multi-file project structure.

PROJECT STRUCTURE:
space-shooter/
  index.html          -- entry point, canvas setup, script imports in dependency order (config > audio > particles > background > enemies > player > ui > game)
  README.md           -- what it is, how to run, controls, screenshot placeholder
  css/styles.css      -- fullscreen canvas, cursor hidden during gameplay, no-select, overflow hidden
  js/
    config.js         -- color palette, speeds, enemy stats, sizes, all tuning constants
    game.js           -- main game loop, state machine (menu/playing/paused/gameover), collision detection, damage numbers, screen shake
    player.js         -- ship rendering, mouse tracking with lerp, weapons, upgrade tiers, health, engine trail spawning
    enemies.js        -- pixelated octopus enemy types (grid-based fillRect rendering, NOT smooth arcs), wave spawning, boss logic
    particles.js      -- explosion system, ink splatter, engine trails, bullet trails, spark impacts, powerup sparkles
    background.js     -- 4-layer parallax (stars, nebula, planets, comets), all scrolling DOWNWARD (vertical shooter), mouse-reactive depth
    ui.js             -- HUD (20px font, y=40 baseline, proper spacing), start/gameover screens, score display, health bar, combo counter
    audio.js          -- Web Audio API procedural sounds (laser, explosions, boss music, powerup, hit sound, unleash drone)

CRITICAL IMPLEMENTATION DETAILS (do not skip these):

CANVAS SETUP:
- in game.js init(), explicitly set canvas.width = window.innerWidth, canvas.height = window.innerHeight
- set ctx.imageSmoothingEnabled = false (pixel art style requires this)
- add window resize listener to update canvas dimensions

ENEMY SIZES (must be large enough for collision):
- small octopus: size 36
- medium octopus: size 48
- baby octopus: size 20
- boss octopus: size 150

BULLET SPEEDS (must be slow enough to not phase through enemies):
- tier 1: speed 8
- tier 2: speed 10
- tier 3: speed 12
- tier 4: speed 14

SHIP MOUSE TRACKING:
- use lerp with factor 0.35 (not lower, feels sluggish below 0.2)
- ship.x += (mouseX - ship.x) * 0.35 per frame

COLLISION DETECTION:
- use circle-to-circle distance check: dx*dx + dy*dy < (r1+r2)*(r1+r2)
- bullet collision radius = bullet width
- enemy collision radius = enemy size / 2
- do NOT use bounding box point-in-rect. fast bullets tunnel through enemies with point checks
- player-enemy contact: use ship radius + 30px buffer, apply screen shake on contact damage

OCTOPUS RENDERING (pixel art style):
- render ALL octopus types using grid-based fillRect patterns, NOT ctx.arc() or smooth shapes
- define pixel grids (e.g. 8x8 or 10x10 arrays of 0s and 1s) for each octopus type
- calculate cell size from enemy size / grid dimensions
- draw each filled cell with ctx.fillRect(x + col*cellW, y + row*cellH, cellW, cellH)
- tentacles animate by toggling bottom row cells between frames
- this gives authentic pixelated look. smooth arcs look wrong for this art style

BACKGROUND SCROLLING:
- this is a VERTICAL top-down shooter. everything scrolls DOWNWARD (positive y direction)
- stars: small dots moving down slowly, wrap when off bottom
- nebula: transparent cloud shapes drifting down
- planets: mix of far (small 20-40px, dim 0.4 opacity, slow 0.1-0.2 speed) and near (large 60-100px, full opacity, faster 0.5-0.8 speed) for depth variation
- comets: streak across diagonally, moving downward
- parallax reacts to mouse position for depth feel
- do NOT scroll sideways or upward

PARTICLE SYSTEM:
- particles.draw(ctx) MUST be called in the game's main draw loop. if you forget this, no particles render
- engine trails: spawn in player.update() every frame, small orange-yellow particles behind thrusters
- bullet trails: spawn in game.js bullet update loop, tiny particles along bullet path matching bullet color
- spark particles: spawn at hit point when bullet hits enemy (white/yellow, short lived)
- ink splatter: spawn on enemy death, color matches enemy type
- explosions: green core burst + scattered colored particles

HIT FEEDBACK (critical for game feel):
- when bullet hits enemy: enemy flashes white for 3 frames (hitFlash property, render white overlay)
- spawn 3-5 spark particles at impact point
- spawn floating damage number that rises and fades ("-10" text, yellow, floats up 60px over 1 second)
- play hit sound (short noise burst)

HUD LAYOUT:
- font size 20px monospace
- SCORE at x=20, y=40
- LEVEL at canvas center, y=40
- COMBO at right edge minus padding, y=40
- health bar at bottom center
- do NOT stack labels or let them overlap

GAMEPLAY:
- top-down vertical infinite scrolling. ship follows mouse cursor smoothly
- hold left click for continuous rapid fire. bullet spread improves per level
- enemies are PIXELATED OCTOPUS ALIENS that spawn from top in wave patterns
- infinite flying, levels increase enemy count, speed, and bullet patterns
- boss octopus every 5 levels with health bar and tentacle attack patterns
- score counter, combo multiplier for consecutive kills without getting hit

ENEMY TYPES (all pixel art octopus variants):
- small octopus (2 tentacles waving animation, neon pink) - basic grunt, moves in sine wave patterns
- medium octopus (4 tentacles, electric blue) - shoots ink blobs back at player, splits into 2 baby octopi on death
- baby octopus (tiny, cyan) - spawns from medium death, fast but fragile
- BOSS octopus (8 tentacles, glowing purple, large) - every 5 levels, tentacles visually reach toward player, multi-phase health bar, ink barrage attack

POWER-UP SYSTEM:
- killing a big/boss octopus drops a glowing orb pickup
- collecting orb = UNLEASH MODE for 5 seconds
- during unleash: bullets become massive spread beams, ship glows white-hot, chain reaction explosions on everything touched, score multiplier goes 3x
- subtle chromatic aberration screen effect during unleash
- countdown ring around ship showing remaining unleash time (green ring that shrinks)
- right before each boss wave, a mini-swarm of small octopi rushes in (perfect unleash timing opportunity)

SHIP DESIGN (pixel art, all canvas-drawn):
- angular stealth fighter shape (F-117 style but pixelated)
- main body: dark gunmetal gray with cyan edge glow (#4ECDC4)
- 2 rear thrusters with orange-yellow flame particles trailing behind (spawned every frame in player.update)
- ship banks slightly left/right when moving (2-3 frame tilt animation)
- UPGRADE TIERS (every 3 levels):
  - tier 1: basic ship, single cannon, cyan glow
  - tier 2: wider wings, dual cannons, green glow
  - tier 3: full delta wing, triple spread shot, gold glow
  - tier 4: final form, homing missiles + spread, white glow with rainbow edge shimmer

VISUALS:
- neon cyberpunk color palette on dark space background
- 4-layer parallax background: distant stars (slow), colorful nebula clouds (medium), planets with depth variation (far=dim+small, near=bright+large), occasional comet streaks
- parallax reacts slightly to mouse movement for depth feel
- explosions: green core burst + rainbow colored dust particles that scatter and fade
- ink splatter effect on octopus death (color matches enemy type: pink/blue/cyan/purple)
- bullets leave short neon color trails (spawned as particles in bullet update loop)
- enemies flash WHITE when hit (3-frame hitFlash, not just glow)
- screen shake on explosions, scales with enemy size
- screen flash on player hit

EFFECTS:
- full particle system for: explosions, ink splatter, engine trails, bullet trails, hit sparks, dust clouds, powerup sparkles
- smooth 60fps target with requestAnimationFrame
- dark space background (#0D1117) with vibrant neon everything else

AUDIO (Web Audio API, procedural, no external files):
- laser pew sound on shoot (short oscillator sweep)
- explosion sounds (noise burst + low rumble, varies by enemy size)
- powerup collect chime (ascending tone)
- unleash mode bass drone
- boss warning alarm
- ambient space hum (very subtle background)
- hit sound (short noise burst when bullet hits enemy)

UI:
- start screen: game title "OCTOPUS INVADERS" with pulsing glow, all 4 octopus types displayed as pixel art preview, "CLICK TO START" text
- HUD: score (top left), level (top center), combo counter (top right) -- all at y=40 with 20px font, health bar (bottom), unleash meter if active
- game over screen: final score, level reached, enemies killed, screen shake effect, "CLICK TO RESTART"
- pause with ESC key
- all UI text in monospace font

DOCUMENTATION:
- README.md with: game description, how to run (python3 -m http.server 3001), controls list, project structure explanation
- brief JSDoc comments at top of each JS module explaining its responsibility
- config.js should have clear sections with comments for easy tuning

serve with python3 -m http.server 3001 when done. make sure all imports work and game runs immediately on first load.
```
