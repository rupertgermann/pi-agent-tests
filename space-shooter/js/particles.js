/**
 * particles.js
 * Unified particle system: explosions, ink splatter, engine trails, bullet
 * trails, hit sparks, powerup sparkles, and floating damage numbers.
 * Call Particles.update() and Particles.draw(ctx) every frame.
 */
const Particles = (() => {
  let list = [];
  let damageNumbers = [];

  function spawn(p) {
    if (list.length < CONFIG.PARTICLES.MAX) list.push(p);
  }

  function rand(a, b) { return a + Math.random() * (b - a); }

  /** Generic particle with velocity, drag, gravity-less fade. */
  function particle(x, y, opts = {}) {
    spawn({
      x, y,
      vx: opts.vx !== undefined ? opts.vx : rand(-2, 2),
      vy: opts.vy !== undefined ? opts.vy : rand(-2, 2),
      life: opts.life || 30,
      maxLife: opts.life || 30,
      size: opts.size || 3,
      color: opts.color || '#FFFFFF',
      drag: opts.drag !== undefined ? opts.drag : 0.95,
      shrink: opts.shrink !== false,
      glow: opts.glow || false,
    });
  }

  /** White/yellow spark burst at bullet impact point (3-5 sparks). */
  function sparks(x, y) {
    const n = 3 + Math.floor(Math.random() * (CONFIG.PARTICLES.SPARK_COUNT - 2));
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = rand(1.5, 4);
      particle(x, y, {
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        life: rand(8, 16),
        size: rand(2, 4),
        color: Math.random() < 0.5 ? '#FFFFFF' : '#FFEE66',
      });
    }
  }

  /** Ink splatter on enemy death — color matches enemy type. */
  function inkSplatter(x, y, color, scale = 1) {
    const n = Math.floor(14 * scale);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = rand(1, 5) * scale;
      particle(x, y, {
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        life: rand(20, 45),
        size: rand(3, 7) * scale,
        color,
        drag: 0.92,
      });
    }
    // darker ink droplets
    for (let i = 0; i < Math.floor(6 * scale); i++) {
      particle(x, y, {
        vx: rand(-3, 3) * scale,
        vy: rand(-3, 3) * scale,
        life: rand(30, 60),
        size: rand(4, 9) * scale,
        color: 'rgba(10,10,20,0.8)',
        drag: 0.9,
      });
    }
  }

  /** Green core burst + rainbow dust — the full explosion. */
  function explosion(x, y, scale = 1) {
    // green core burst
    for (let i = 0; i < Math.floor(12 * scale); i++) {
      const a = Math.random() * Math.PI * 2;
      const s = rand(0.5, 3) * scale;
      particle(x, y, {
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        life: rand(15, 30),
        size: rand(4, 9) * scale,
        color: '#39FF14',
        glow: true,
      });
    }
    // rainbow dust
    const hues = ['#FF6EC7', '#4D9FFF', '#B266FF', '#FFD700', '#4ECDC4', '#FF3B3B'];
    for (let i = 0; i < Math.floor(18 * scale); i++) {
      const a = Math.random() * Math.PI * 2;
      const s = rand(1, 6) * scale;
      particle(x, y, {
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        life: rand(25, 55),
        size: rand(2, 5) * scale,
        color: hues[Math.floor(Math.random() * hues.length)],
        drag: 0.94,
      });
    }
  }

  /** Orange-yellow engine flame particles behind the ship's thrusters. */
  function engineTrail(x, y) {
    for (let i = 0; i < CONFIG.PARTICLES.ENGINE_RATE; i++) {
      particle(x + rand(-3, 3), y, {
        vx: rand(-0.4, 0.4),
        vy: rand(2, 4),
        life: rand(10, 20),
        size: rand(2, 5),
        color: Math.random() < 0.5 ? '#FFA630' : '#FFEE66',
        drag: 0.96,
      });
    }
  }

  /** Tiny neon trail particle along a bullet's path. */
  function bulletTrail(x, y, color) {
    particle(x, y, {
      vx: rand(-0.3, 0.3),
      vy: rand(0.5, 1.5),
      life: 10,
      size: 2,
      color,
    });
  }

  /** Sparkles around a floating powerup orb. */
  function sparkle(x, y) {
    const a = Math.random() * Math.PI * 2;
    const r = rand(8, 22);
    particle(x + Math.cos(a) * r, y + Math.sin(a) * r, {
      vx: Math.cos(a) * 0.5,
      vy: Math.sin(a) * 0.5,
      life: rand(15, 30),
      size: rand(1.5, 3),
      color: Math.random() < 0.5 ? '#FFFFFF' : '#FFD700',
      glow: true,
    });
  }

  /** Floating damage number: rises ~60px over 1s, fades out. */
  function damageNumber(x, y, amount) {
    damageNumbers.push({ x: x + rand(-8, 8), y, text: '-' + amount, life: 60, maxLife: 60 });
  }

  function update() {
    for (let i = list.length - 1; i >= 0; i--) {
      const p = list[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vx *= p.drag;
      p.vy *= p.drag;
      p.life--;
      if (p.life <= 0) list.splice(i, 1);
    }
    for (let i = damageNumbers.length - 1; i >= 0; i--) {
      const d = damageNumbers[i];
      d.y -= 1; // 60px over 60 frames (1 second)
      d.life--;
      if (d.life <= 0) damageNumbers.splice(i, 1);
    }
  }

  function draw(ctx) {
    for (const p of list) {
      const t = p.life / p.maxLife;
      ctx.globalAlpha = t;
      if (p.glow) {
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 8;
      }
      ctx.fillStyle = p.color;
      const s = p.shrink ? p.size * t : p.size;
      ctx.fillRect(p.x - s / 2, p.y - s / 2, s, s);
      ctx.shadowBlur = 0;
    }
    ctx.globalAlpha = 1;

    // damage numbers
    ctx.font = 'bold 16px monospace';
    ctx.textAlign = 'center';
    for (const d of damageNumbers) {
      ctx.globalAlpha = d.life / d.maxLife;
      ctx.fillStyle = '#FFEE66';
      ctx.fillText(d.text, d.x, d.y);
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
  }

  function clear() {
    list = [];
    damageNumbers = [];
  }

  return { sparks, inkSplatter, explosion, engineTrail, bulletTrail, sparkle, damageNumber, update, draw, clear };
})();