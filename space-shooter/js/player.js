/**
 * player.js
 * Pixel-art stealth fighter: mouse tracking with lerp 0.35, banking tilt,
 * upgrade tiers (1-4, every 3 levels) with matching glows and weapons,
 * rapid fire on held click, health, unleash mode glow, engine trail spawning.
 */
const Player = (() => {
  const P = CONFIG.PLAYER;
  let ship = null;

  function reset() {
    ship = {
      x: window.innerWidth / 2,
      y: window.innerHeight * 0.8,
      tilt: 0,           // -1..1 banking
      health: P.MAX_HEALTH,
      maxHealth: P.MAX_HEALTH,
      fireCooldown: 0,
      invuln: 0,
      tier: 1,
      bullets: [],
      hitFlash: 0,
    };
  }

  function setTier(tier) { ship.tier = tier; }

  /**
   * Fire weapon per tier. Returns bullets spawned (also pushed internally).
   */
  function fire() {
    const w = CONFIG.WEAPONS[ship.tier];
    const speed = CONFIG.BULLET_SPEEDS[ship.tier];
    const out = [];
    const angles = [];
    if (w.spread === 1) angles.push(-Math.PI / 2);
    else if (w.spread === 2) angles.push(-Math.PI / 2 - 0.06, -Math.PI / 2 + 0.06);
    else angles.push(-Math.PI / 2 - 0.14, -Math.PI / 2, -Math.PI / 2 + 0.14);

    for (const a of angles) {
      out.push({
        x: ship.x, y: ship.y - P.RADIUS,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed,
        damage: w.damage,
        color: w.color,
        width: w.width,
        homing: !!w.homing,
        dead: false,
      });
    }
    ship.bullets.push(...out);
    return out;
  }

  function update(mouseX, mouseY, firing, enemies) {
    // lerp toward mouse — factor 0.35 (lower feels sluggish)
    const prevX = ship.x;
    ship.x += (mouseX - ship.x) * P.LERP;
    ship.y += (mouseY - ship.y) * P.LERP;

    // banking: tilt from horizontal velocity, clamped, eased
    const velX = ship.x - prevX;
    const targetTilt = Math.max(-1, Math.min(1, velX / 12));
    ship.tilt += (targetTilt - ship.tilt) * 0.25;

    if (ship.invuln > 0) ship.invuln--;
    if (ship.hitFlash > 0) ship.hitFlash--;

    // engine trail: spawn orange-yellow flame particles every frame
    const flameY = ship.y + P.RADIUS + 4;
    Particles.engineTrail(ship.x - 8, flameY);
    Particles.engineTrail(ship.x + 8, flameY);

    // firing
    if (ship.fireCooldown > 0) ship.fireCooldown--;
    let newBullets = [];
    if (firing && ship.fireCooldown <= 0) {
      newBullets = fire();
      const rate = Math.max(3, P.FIRE_RATE - (ship.tier - 1));
      ship.fireCooldown = rate;
    }

    // bullet update: move, cull, spawn trail particles along path
    for (let i = ship.bullets.length - 1; i >= 0; i--) {
      const b = ship.bullets[i];
      // tier 4 light homing toward nearest enemy
      if (b.homing && enemies) {
        let nearest = null, nd = Infinity;
        for (const e of enemies) {
          const dx = e.x - b.x, dy = e.y - b.y;
          const d = dx * dx + dy * dy;
          if (d < nd && dy < 0) { nd = d; nearest = e; }
        }
        if (nearest) {
          const d = Math.sqrt(nd) || 1;
          b.vx += ((nearest.x - b.x) / d * 14 - b.vx) * 0.08;
          b.vy += ((nearest.y - b.y) / d * 14 - b.vy) * 0.08;
        }
      }
      b.x += b.vx;
      b.y += b.vy;
      Particles.bulletTrail(b.x, b.y + 4, b.color);
      if (b.y < -20 || b.x < -20 || b.x > window.innerWidth + 20 || b.dead) {
        ship.bullets.splice(i, 1);
      }
    }
    return newBullets;
  }

  /** Pixel-art F-117 style stealth fighter, drawn with fillRect cells. */
  function draw(ctx) {
    const w = CONFIG.WEAPONS[ship.tier];
    const cell = 3; // pixel cell size
    ctx.save();
    ctx.translate(ship.x, ship.y);
    // bank: slight horizontal skew per tilt (2-3 frame tilt animation via easing)
    ctx.transform(1, 0, ship.tilt * 0.35, 1, 0, 0);

    const invulnFlicker = ship.invuln > 0 && Math.floor(ship.invuln / 4) % 2 === 0;
    if (invulnFlicker) ctx.globalAlpha = 0.4;

    const glowing = Game && Game.isUnleashActive && Game.isUnleashActive();
    const bodyColor = ship.hitFlash > 0 ? '#FFFFFF' : (glowing ? '#FFFFFF' : '#3A4149'); // dark gunmetal
    const edgeColor = glowing ? '#FFFFFF' : w.glow;

    // tier-dependent wing grids (rows of ascii-ish pixel maps).
    // Legend: G=gunmetal body, E=edge glow, T=thruster, C=cockpit
    const grids = {
      1: [ // single cannon, narrow
        '....C....',
        '...CGC...',
        '...CGC...',
        '..GCGCG..',
        '..GCGCG..',
        '.EGCGCGE.',
        '.EGCGCGE.',
        'EGGCGCGGE',
        'EG.GTG.E.',
        '...T.T...',
      ],
      2: [ // wider wings, dual cannons
        '....C....',
        '...CGC...',
        '..GCGCG..',
        '.EGCGCGE.',
        'EGGCGCGGE',
        'EGCGCGCGE',
        'EGCG.GCGE',
        'EGG.G.GGE',
        'EG.T.T.TE',
        '...T.T...',
      ],
      3: [ // delta wing, gold
        '....C....',
        '...CGC...',
        '..GCGCG..',
        '.EGCGCGE.',
        '.EGCGCGE.',
        'EGGCGCGGE',
        'EGCGCGCGE',
        'EGCGCGCGE',
        'EGG.T.TGE',
        'EG.T.T.TE',
        '..T...T..',
      ],
      4: [ // final form
        '....C....',
        '...CGC...',
        '..GCGCG..',
        '.EGCGCGE.',
        '.EGCGCGE.',
        'EGGCGCGGE',
        'EGCGCGCGE',
        'EGCGCGCGE',
        'EGCGCGCGE',
        'EGG.T.TGE',
        'EG.T.T.TE',
        'EG.T.T.TE',
        '..T...T..',
      ],
    };

    const grid = grids[ship.tier];
    const rows = grid.length;
    const cols = grid[0].length;
    const ox = -cols * cell / 2;
    const oy = -rows * cell / 2;

    // edge glow
    ctx.shadowColor = edgeColor;
    ctx.shadowBlur = glowing ? 30 : (ship.tier >= 3 ? 16 : 10);

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const ch = grid[r][c];
        if (ch === '.') continue;
        let color = bodyColor;
        if (ch === 'E') color = edgeColor;
        else if (ch === 'C') color = '#7FE8E0';
        else if (ch === 'T') color = '#FFA630';
        // tier 4 rainbow edge shimmer
        if (ship.tier === 4 && ch === 'E') {
          color = `hsl(${(Game.frame() * 6 + r * 20 + c * 30) % 360}, 100%, 70%)`;
        }
        ctx.fillStyle = color;
        ctx.fillRect(ox + c * cell, oy + r * cell, cell, cell);
      }
    }
    ctx.shadowBlur = 0;

    // unleash countdown ring (green, shrinks clockwise)
    if (glowing) {
      const frac = Game.getUnleashRemaining() / Game.getUnleashDuration();
      ctx.strokeStyle = CONFIG.COLORS.green;
      ctx.lineWidth = 3;
      ctx.shadowColor = CONFIG.COLORS.green;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(0, 0, P.RADIUS + 16, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac);
      ctx.stroke();
      ctx.shadowBlur = 0;
    }

    ctx.restore();
    ctx.globalAlpha = 1;
  }

  function getShip() { return ship; }
  function getBullets() { return ship.bullets; }

  function takeDamage(amount) {
    if (ship.invuln > 0) return false;
    ship.health -= amount;
    ship.hitFlash = CONFIG.GAME.HIT_FLASH_FRAMES;
    ship.invuln = P.INVULN_FRAMES;
    return true;
  }

  return { reset, update, draw, getShip, getBullets, setTier, takeDamage };
})();