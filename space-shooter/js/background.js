/**
 * background.js
 * 4-layer parallax starfield: stars, nebula clouds, planets (far/near depth
 * variants), and comets. Everything scrolls DOWNWARD (vertical shooter);
 * layers shift slightly opposite the mouse for a depth feel.
 */
const Background = (() => {
  let stars = [];
  let nebulae = [];
  let planets = [];
  let comets = [];
  let w = 0, h = 0;
  let mouseX = 0.5; // normalized 0..1

  function rand(a, b) { return a + Math.random() * (b - a); }

  function resize(cw, ch) {
    w = cw; h = ch;
    build();
  }

  function build() {
    // --- Layer 1: stars (slow, small dots) ---
    stars = [];
    for (let i = 0; i < 120; i++) {
      stars.push({
        x: Math.random() * w,
        y: Math.random() * h,
        size: rand(1, 2.5),
        speed: rand(0.3, 0.9),
        twinkle: Math.random() * Math.PI * 2,
      });
    }

    // --- Layer 2: nebula clouds (medium speed, transparent blobs) ---
    nebulae = [];
    const nebColors = ['rgba(78,205,196,', 'rgba(178,102,255,', 'rgba(77,159,255,', 'rgba(255,110,199,'];
    for (let i = 0; i < 6; i++) {
      nebulae.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: rand(80, 220),
        speed: rand(0.4, 0.7),
        color: nebColors[Math.floor(Math.random() * nebColors.length)],
        alpha: rand(0.04, 0.09),
      });
    }

    // --- Layer 3: planets with depth variation ---
    planets = [];
    for (let i = 0; i < 5; i++) {
      const near = Math.random() < 0.4;
      planets.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: near ? rand(60, 100) : rand(20, 40),   // near: large; far: small
        opacity: near ? 1.0 : 0.4,                // near: full; far: dim
        speed: near ? rand(0.5, 0.8) : rand(0.1, 0.2), // near: faster parallax
        hue: rand(0, 360),
        ring: near && Math.random() < 0.4,
      });
    }

    // --- Layer 4: comets (occasional diagonal streaks, downward) ---
    comets = [];
  }

  function spawnComet() {
    comets.push({
      x: rand(-100, w),
      y: -20,
      vx: rand(2, 5) * (Math.random() < 0.5 ? 1 : -1),
      vy: rand(4, 8),          // downward component
      len: rand(40, 90),
      life: 120,
    });
  }

  function update(mx) {
    if (mx !== undefined) mouseX = mx;
    const depthX = (mouseX - 0.5); // -0.5..0.5, drives parallax shift

    for (const s of stars) {
      s.y += s.speed;
      s.twinkle += 0.08;
      if (s.y > h + 5) { s.y = -5; s.x = Math.random() * w; }
    }

    for (const n of nebulae) {
      n.y += n.speed;
      if (n.y - n.r > h) { n.y = -n.r; n.x = Math.random() * w; }
    }

    for (const p of planets) {
      p.y += p.speed;
      if (p.y - p.r > h) {
        p.y = -p.r;
        p.x = Math.random() * w;
        p.hue = rand(0, 360);
        p.ring = Math.random() < 0.4;
      }
    }

    if (Math.random() < 0.004) spawnComet();
    for (let i = comets.length - 1; i >= 0; i--) {
      const c = comets[i];
      c.x += c.vx;
      c.y += c.vy;
      c.life--;
      if (c.y > h + 100 || c.life <= 0) comets.splice(i, 1);
    }
  }

  function draw(ctx) {
    const depthX = mouseX - 0.5; // parallax shift from mouse position
    // stars — subtle mouse parallax (nearest layer shifts most)
    for (const s of stars) {
      const a = 0.4 + 0.6 * Math.abs(Math.sin(s.twinkle));
      ctx.globalAlpha = a;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(s.x - depthX * 4, s.y, s.size, s.size);
    }
    ctx.globalAlpha = 1;

    // nebulae
    for (const n of nebulae) {
      const px = n.x - depthX * 12;
      const grad = ctx.createRadialGradient(px, n.y, 0, px, n.y, n.r);
      grad.addColorStop(0, n.color + n.alpha + ')');
      grad.addColorStop(1, n.color + '0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(px, n.y, n.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // planets — far (dim/small) first, near (bright/large) on top
    const sorted = planets.slice().sort((a, b) => a.r - b.r);
    for (const p of sorted) {
      const shift = p.r > 50 ? 20 : 6; // near planets shift more
      const px = p.x - depthX * shift;
      ctx.globalAlpha = p.opacity;
      const grad = ctx.createRadialGradient(px - p.r * 0.3, p.y - p.r * 0.3, p.r * 0.1, px, p.y, p.r);
      grad.addColorStop(0, `hsl(${p.hue}, 60%, 55%)`);
      grad.addColorStop(1, `hsl(${p.hue}, 70%, 18%)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(px, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      if (p.ring) {
        ctx.strokeStyle = `hsla(${p.hue}, 70%, 70%, 0.5)`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(px, p.y, p.r * 1.6, p.r * 0.45, -0.3, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;

    // comets
    for (const c of comets) {
      const ang = Math.atan2(c.vy, c.vx);
      const tailX = c.x - Math.cos(ang) * c.len;
      const tailY = c.y - Math.sin(ang) * c.len;
      const grad = ctx.createLinearGradient(tailX, tailY, c.x, c.y);
      grad.addColorStop(0, 'rgba(150,220,255,0)');
      grad.addColorStop(1, 'rgba(220,240,255,0.9)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(tailX, tailY);
      ctx.lineTo(c.x, c.y);
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(c.x - 2, c.y - 2, 4, 4);
    }
  }

  return { resize, update, draw };
})();