# OCTOPUS INVADERS

A vertical top-down space shooter built with **vanilla JavaScript and Canvas 2D** — no libraries, no frameworks, no external assets. Every sprite (the stealth fighter, all four pixel-art octopus types), every sound (Web Audio API, fully procedural), and every background layer is generated in code.

Fight endless waves of pixelated octopus aliens, break combos, collect orbs from big kills to trigger **UNLEASH MODE** (5 seconds of spread beams, chain explosions, and 3x score), and survive a boss octopus every 5 levels.

## How to Run

Any static file server works. From the `space-shooter/` directory:

```bash
python3 -m http.server 3001
```

Then open <http://localhost:3001>.

(Opening `index.html` directly with `file://` also works — there are no modules or fetches — but a server is the recommended way.)

## Controls

| Input            | Action                                |
|------------------|---------------------------------------|
| Mouse move       | Ship follows cursor (smooth lerp)     |
| Left click (hold)| Continuous rapid fire                 |
| ESC              | Pause / resume                        |
| Click            | Start game / restart after game over  |

## Project Structure

```
space-shooter/
  index.html          -- entry point, canvas element, scripts in dependency order
  css/styles.css      -- fullscreen canvas, hidden cursor during play, no-select
  js/
    config.js         -- ALL tuning constants: palette, speeds, enemy stats, sizes,
                         weapon tiers, wave pacing, audio levels
    audio.js          -- procedural Web Audio sounds (laser, explosions, boss alarm,
                         powerup chime, unleash drone, ambient hum, hit ticks)
    particles.js      -- particle system: explosions, ink splatter, engine trails,
                         bullet trails, hit sparks, sparkles, floating damage numbers
    background.js     -- 4-layer parallax (stars / nebulae / planets / comets),
                         all scrolling downward, mouse-reactive depth
    enemies.js        -- pixel-grid octopus rendering (fillRect cells, NOT arcs),
                         4 enemy types, wave spawning, boss phases + tentacle attacks
    player.js         -- ship rendering, mouse lerp (0.35), weapons, 4 upgrade tiers,
                         health, engine trail spawning
    ui.js             -- HUD (score/level/combo at y=40), health bar, start/pause/
                         gameover screens with octopus preview
    game.js           -- main loop, state machine, circle-to-circle collisions,
                         damage numbers, screen shake, powerups, unleash mode
```

Script load order in `index.html` is the dependency order:
**config → audio → particles → background → enemies → player → ui → game**.

## Enemy Bestiary

- **Grunt** (neon pink, small) — sine-wave flyer, basic fodder
- **Inker** (electric blue, medium) — shoots ink at you, splits into two hatchlings on death
- **Hatchling** (cyan, tiny) — fast and fragile
- **Kraken** (glowing purple, boss) — every 5th level, multi-phase ink barrages, tentacles reach toward you

Weapon upgrades every 3 levels: single cannon → dual cannons → triple spread → homing missiles with rainbow shimmer.