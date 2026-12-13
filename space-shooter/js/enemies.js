/**
 * enemies.js
 * Pixelated octopus enemies rendered via grid-based fillRect patterns (NOT
 * smooth arcs): small (pink, sine movement), medium (blue, shoots ink, splits
 * into babies on death), baby (cyan, fast/fragile), and boss (purple, every 5
 * levels, multi-phase health bar + tentacle reach attacks). Handles wave
 * spawning and enemy projectiles.
 */
const Enemies = (() => {
  let list = [];
  let projectiles = [];
  let frame = 0;

  // ---------- Pixel art grids (1 = filled) ----------
  // 10x10 head + eyes; tentacle rows are swapped per animation frame.
  const GRID_SMALL_A = [
    [0,0,1,1,1,1,1,1,0,0],
    [0,1,1,1,1,1,1,1,1,0],
    [1,1,0,1,1,1,1,0,1,1],
    [1,1,0,1,1,1,1,0,1,1],
    [1,1,1,1,1,1,1,1,1,1],
    [1,1,1,1,0,0,1,1,1,1],
    [0,1,1,1,1,1,1,1,1,0],
    [0,1,0,1,0,0,1,0,1,0], // tentacles frame A
    [1,0,1,0,0,0,0,1,0,1],
    [0,0,0,0,0,0,0,0,0,0],
  ];
  const GRID_SMALL_B = [
    [0,0,1,1,1,1,1,1,0,0],
    [0,1,1,1,1,1,1,1,1,0],
    [1,1,0,1,1,1,1,0,1,1],
    [1,1,0,1,1,1,1,0,1,1],
    [1,1,1,1,1,1,1,1,1,1],
    [1,1,1,1,0,0,1,1,1,1],
    [0,1,1,1,1,1,1,1,1,0],
    [1,0,1,0,0,0,0,1,0,1], // tentacles frame B (toggled)
    [0,0,0,0,0,0,0,0,0,0],
    [0,1,0,1,0,0,1,0,1,0],
  ];

  // Medium: 12x12, 4 tentacles
  const GRID_MEDIUM_A = [
    [0,0,0,1,1,1,1,1,1,0,0,0],
    [0,1,1,1,1,1,1,1,1,1,1,0],
    [1,1,1,1,1,1,1,1,1,1,1,1],
    [1,1,0,0,1,1,1,1,0,0,1,1],
    [1,1,0,0,1,1,1,1,0,0,1,1],
    [1,1,1,1,1,1,1,1,1,1,1,1],
    [1,1,1,1,1,0,0,1,1,1,1,1],
    [0,1,1,1,1,1,1,1,1,1,1,0],
    [0,1,0,1,0,1,1,0,1,0,1,0], // 4 tentacles A
    [1,0,1,0,1,0,0,1,0,1,0,1],
    [0,0,0,1,0,0,0,0,1,0,0,0],
    [0,0,0,0,0,0,0,0,0,0,0,0],
  ];
  const GRID_MEDIUM_B = [
    [0,0,0,1,1,1,1,1,1,0,0,0],
    [0,1,1,1,1,1,1,1,1,1,1,0],
    [1,1,1,1,1,1,1,1,1,1,1,1],
    [1,1,0,0,1,1,1,1,0,0,1,1],
    [1,1,0,0,1,1,1,1,0,0,1,1],
    [1,1,1,1,1,1,1,1,1,1,1,1],
    [1,1,1,1,1,0,0,1,1,1,1,1],
    [0,1,1,1,1,1,1,1,1,1,1,0],
    [1,0,1,0,1,0,0,1,0,1,0,1], // 4 tentacles B (toggled)
    [0,1,0,1,0,1,1,0,1,0,1,0],
    [0,0,1,0,0,0,0,0,0,1,0,0],
    [0,0,0,0,0,0,0,0,0,0,0,0],
  ];

  // Baby: 6x6 tiny
  const GRID_BABY_A = [
    [0,1,1,1,1,0],
    [1,0,1,1,0,1],
    [1,1,1,1,1,1],
    [0,1,1,1,1,0],
    [1,0,0,0,0,1], // tentacles A
    [0,0,0,0,0,0],
  ];
  const GRID_BABY_B = [
    [0,1,1,1,1,0],
    [1,0,1,1,0,1],
    [1,1,1,1,1,1],
    [0,1,1,1,1,0],
    [0,0,0,0,0,0],
    [1,0,0,0,0,1], // tentacles B
  ];

  // Boss: 16x16 head; tentacles handled procedurally (reach toward player)
  const GRID_BOSS = [
    [0,0,0,0,1,1,1,1,1,1,1,1,0,0,0,0],
    [0,0,1,1,1,1,1,1,1,1,1,1,1,1,0,0],
    [0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0],
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
    [1,1,1,0,0,0,0,1,1,0,0,0,0,1,1,1], // eyes row 1
    [1,1,1,0,0,0,0,1,1,0,0,0,0,1,1,1], // eyes row 2
    [1,1,1,0,1,1,1,1,1,1,1,1,0,1,1,1], // pupils
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
    [1,1,1,1,1,1,0,0,0,0,1,1,1,1,1,1], // mouth
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
    [0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0],
    [0,0,1,1,1,1,1,1,1,1,1,1,1,1,0,0],
  ];

  /**
   * Draw one octopus using its grid: cell size derived from enemy size /
   * grid dims, every filled cell drawn as a fillRect. Tentacle rows toggle
   * between animation frames. Boss tentacles reach toward the player.
   */
  function drawOctopus(ctx, e) {
    const flash = e.hitFlash > 0;
    let grid, tentacleStartRow;
    switch (e.type) {
      case 'small':  grid = frame % 20 < 10 ? GRID_SMALL_A : GRID_SMALL_B;  tentacleStartRow = 7; break;
      case 'medium': grid = frame % 24 < 12 ? GRID_MEDIUM_A : GRID_MEDIUM_B; tentacleStartRow = 8; break;
      case 'baby':   grid = frame % 14 < 7 ? GRID_BABY_A : GRID_BABY_B;     tentacleStartRow = 4; break;
      default:       grid = GRID_BOSS;                                       tentacleStartRow = 12; break;
    }

    const cols = grid[0].length;
    const rows = grid.length;
    const cellW = e.size / cols;
    const cellH = e.size / rows;
    const ox = e.x - e.size / 2;
    const oy = e.y - e.size / 2;
    const color = flash ? '#FFFFFF' : e.color;

    // glow for boss / non-flashing enemies
    if (!flash && (e.type === 'boss' || e.type === 'medium')) {
      ctx.shadowColor = e.color;
      ctx.shadowBlur = e.type === 'boss' ? 25 : 10;
    }

    // body grid cells
    ctx.fillStyle = color;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (grid[r][c]) {
          ctx.fillRect(Math.floor(ox + c * cellW), Math.floor(oy + r * cellH), Math.ceil(cellW), Math.ceil(cellH));
        }
      }
    }

    // boss: 8 procedural tentacles reaching toward player
    if (e.type === 'boss') {
      const nTent = 8;
      for (let i = 0; i < nTent; i++) {
        const baseX = ox + (e.size / (nTent + 1)) * (i + 1);
        const baseY = oy + rows * cellH;
        // reach toward player when close, else wave
        const dx = e.targetX - baseX;
        const dy = e.targetY - baseY;
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;
        const reach = e.reaching ? Math.min(dist * 0.35, e.size * 0.7) : 0;
        const wob = Math.sin(frame * 0.08 + i * 1.3) * e.size * 0.08;
        const len = e.size * 0.35 + reach;
        const tx = baseX + (dx / dist) * reach + wob;
        const ty = baseY + (dy / dist) * reach + len * (1 - reach / (e.size || 1) * 0.5);
        // segmented pixel tentacle
        const segs = 6;
        const seg = e.size * 0.045;
        for (let s2 = 0; s2 <= segs; s2++) {
          const t = s2 / segs;
          const px = baseX + (tx - baseX) * t + Math.sin(frame * 0.1 + i + t * 4) * (1 - t) * 6;
          const py = baseY + (ty - baseY) * t;
          const sz = seg * (1 - t * 0.6);
          ctx.fillRect(px - sz / 2, py - sz / 2, sz, sz);
        }
      }
    }
    ctx.shadowBlur = 0;
  }

  function make(type, x, y) {
    const stats = CONFIG.ENEMY_STATS[type];
    const e = {
      type,
      x, y,
      size: stats.size,
      hp: stats.hp,
      maxHp: stats.hp,
      color: stats.color,
      score: stats.score,
      speed: stats.speed,
      contactDamage: stats.contactDamage,
      hitFlash: 0,
      fireChance: stats.fireChance,
      phase: Math.random() * Math.PI * 2, // sine offset
      baseX: x,
      t: 0,
      dead: false,
    };
    if (type === 'boss') {
      e.targetX = x;
      e.targetY = y;
      e.reaching = false;
      e.attackTimer = 0;
      e.barrageTimer = 0;
      e.maxHp = stats.hp;
    }
    return e;
  }

  /** Spawn a wave of enemies. Returns nothing; pushes into list. */
  function spawnWave(level) {
    const isBossLevel = level % CONFIG.GAME.BOSS_EVERY === 0;
    if (isBossLevel) {
      // mini-swarm first (unleash timing opportunity), then boss
      spawnSwarm();
      list.push(make('boss', canvasW() / 2, -CONFIG.ENEMY_STATS.boss.size));
      return 'boss';
    }
    const count = CONFIG.GAME.BASE_ENEMIES + level * CONFIG.GAME.ENEMIES_PER_LEVEL;
    for (let i = 0; i < count; i++) {
      const x = 60 + Math.random() * (canvasW() - 120);
      const y = -40 - Math.random() * 400;
      let type = 'small';
      if (level >= 2 && Math.random() < Math.min(0.15 + level * 0.05, 0.45)) type = 'medium';
      list.push(make(type, x, y));
    }
    return 'normal';
  }

  function spawnSwarm() {
    const n = CONFIG.GAME.SWARM_COUNT;
    for (let i = 0; i < n; i++) {
      list.push(make('small', canvasW() * (0.15 + 0.7 * i / (n - 1)), -30 - i * 25));
    }
  }

  function canvasW() { return window.innerWidth; }

  /** Update all enemies; returns collision info via callbacks set by game.js. */
  function update(playerX, playerY, onFire) {
    frame++;
    const speedScale = 1 + (level - 1) * 0.06;
    for (let i = list.length - 1; i >= 0; i--) {
      const e = list[i];
      e.t++;
      if (e.hitFlash > 0) e.hitFlash--;

      if (e.type === 'boss') {
        // descend to y=180, then sway; periodically reach + barrage
        const targetY = 180;
        if (e.y < targetY) {
          e.y += e.speed;
        } else {
          e.x = canvasW() / 2 + Math.sin(e.t * 0.01) * canvasW() * 0.25;
        }
        e.targetX = playerX;
        e.targetY = playerY;
        e.attackTimer++;
        e.reaching = e.attackTimer % 240 > 150 && e.attackTimer % 240 < 210;
        // ink barrage attack — more phases = more bullets
        e.barrageTimer++;
        if (e.barrageTimer > 70) {
          e.barrageTimer = 0;
          const phase = e.hp < e.maxHp * 0.33 ? 3 : (e.hp < e.maxHp * 0.66 ? 2 : 1);
          const n = 4 + phase * 2;
          for (let b = 0; b < n; b++) {
            const a = Math.PI * 0.25 + (Math.PI * 0.5) * b / (n - 1);
            fireProjectile(e.x, e.y + e.size * 0.3, Math.cos(a) * CONFIG.ENEMY_PROJ_SPEED, Math.sin(a) * CONFIG.ENEMY_PROJ_SPEED, e.ink || CONFIG.ENEMY_STATS.boss.ink);
          }
        }
      } else {
        // normal descent; small octopi sine-wave horizontally
        e.y += e.speed * speedScale * (e.type === 'baby' ? 1.2 : 1);
        if (e.type === 'small') {
          e.x = e.baseX + Math.sin(e.t * 0.04 + e.phase) * 70;
        } else if (e.type === 'baby') {
          e.x += Math.sin(e.t * 0.09 + e.phase) * 1.6;
        } else {
          e.x = e.baseX + Math.sin(e.t * 0.02 + e.phase) * 40;
        }
        // medium ink shots
        if (e.fireChance > 0 && Math.random() < e.fireChance * speedScale && e.y > 0 && e.y < canvasH() * 0.7) {
          const dx = playerX - e.x, dy = playerY - e.y;
          const d = Math.sqrt(dx * dx + dy * dy) || 1;
          fireProjectile(e.x, e.y, dx / d * CONFIG.ENEMY_PROJ_SPEED, dy / d * CONFIG.ENEMY_PROJ_SPEED, e.color);
        }
      }

      // remove if off bottom
      if (e.y - e.size > canvasH() + 60) list.splice(i, 1);
    }

    // enemy projectiles
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const p = projectiles[i];
      p.x += p.vx;
      p.y += p.vy;
      if (p.y > canvasH() + 20 || p.y < -20 || p.x < -20 || p.x > canvasW() + 20) {
        projectiles.splice(i, 1);
      }
    }
  }

  let level = 1;
  function canvasH() { return window.innerHeight; }

  function fireProjectile(x, y, vx, vy, color) {
    projectiles.push({ x, y, vx, vy, color, r: CONFIG.ENEMY_PROJ_R });
  }

  function setLevel(l) { level = l; }

  /**
   * Apply bullet damage. Returns true if enemy died.
   * Medium enemies split into 2 babies on death.
   */
  function damage(e, amount, onDeath) {
    e.hp -= amount;
    e.hitFlash = CONFIG.GAME.HIT_FLASH_FRAMES; // white flash 3 frames
    if (e.hp <= 0) {
      e.dead = true;
      const idx = list.indexOf(e);
      if (idx !== -1) list.splice(idx, 1);
      if (onDeath) onDeath(e);
      if (e.type === 'medium') {
        list.push(make('baby', e.x - 14, e.y));
        list.push(make('baby', e.x + 14, e.y));
      }
      return true;
    }
    return false;
  }

  function draw(ctx) {
    for (const e of list) drawOctopus(ctx, e);
    // enemy ink projectiles
    for (const p of projectiles) {
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 8;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }
  }

  /** Draw a single standalone octopus (used by the start-screen preview). */
  function drawPreview(ctx, e) { drawOctopus(ctx, e); }

  function getList() { return list; }
  function getProjectiles() { return projectiles; }
  function clearProjectiles() { projectiles = []; }
  function clear() { list = []; projectiles = []; frame = 0; }

  /** Remaining enemy count (for wave completion) — excludes spawned swarms flag. */
  function count() { return list.length; }

  function hasBoss() { return list.some(e => e.type === 'boss'); }

  return { spawnWave, update, damage, draw, drawPreview, clear, getList, getProjectiles, clearProjectiles, setLevel, count, hasBoss };
})();