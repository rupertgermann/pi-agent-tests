/**
 * game.js
 * Main entry: canvas setup, requestAnimationFrame loop, state machine
 * (menu/playing/paused/gameover), collision detection (circle-to-circle),
 * damage numbers, screen shake, wave progression, powerups, unleash mode
 * with chromatic aberration, and input handling.
 */
const Game = (() => {
  let canvas, ctx;
  let state = 'menu'; // menu | playing | paused | gameover
  let score = 0, level = 1, kills = 0, combo = 0, comboTimer = 0;
  let shake = 0, flash = 0;
  let mouseX = 0, mouseY = 0, mouseDown = false;
  let frameCount = 0;
  let waveTimer = 0;          // countdown to next wave spawn
  let waveActive = false;
  let bossWarning = false, bossWarningTimer = 0;
  let powerup = null;         // { x, y, t }
  let unleashTimer = 0;
  let time = 0;

  // ---------- Setup ----------
  function init() {
    canvas = document.getElementById('game');
    ctx = canvas.getContext('2d');
    resize();
    window.addEventListener('resize', resize);

    canvas.addEventListener('mousemove', e => { mouseX = e.clientX; mouseY = e.clientY; });
    canvas.addEventListener('mousedown', e => {
      AudioSys.resume();
      if (state === 'menu') { startGame(); return; }
      if (state === 'gameover') { startGame(); return; }
      mouseDown = true;
    });
    canvas.addEventListener('mouseup', () => { mouseDown = false; });
    window.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        if (state === 'playing') { state = 'paused'; AudioSys.droneOff(); }
        else if (state === 'paused') state = 'playing';
      }
    });
    mouseX = window.innerWidth / 2;
    mouseY = window.innerHeight * 0.8;

    requestAnimationFrame(loop);
  }

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    ctx.imageSmoothingEnabled = false; // pixel art style
    Background.resize(canvas.width, canvas.height);
  }

  function startGame() {
    state = 'playing';
    document.body.classList.add('playing'); // hides cursor during gameplay
    score = 0; level = 1; kills = 0; combo = 0; comboTimer = 0;
    shake = 0; flash = 0;
    waveActive = false; waveTimer = 60;
    bossWarning = false;
    powerup = null;
    unleashTimer = 0;
    AudioSys.droneOff();
    AudioSys.ambient();
    Player.reset();
    Enemies.clear();
    Enemies.clearProjectiles();
    Enemies.setLevel(level);
    Particles.clear();
  }

  function gameOver() {
    state = 'gameover';
    document.body.classList.remove('playing');
    shake = 30;
    AudioSys.droneOff();
    AudioSys.explosion(2);
  }

  // ---------- Unleash ----------
  function isUnleashActive() { return unleashTimer > 0; }
  function getUnleashRemaining() { return unleashTimer; }
  function getUnleashDuration() { return CONFIG.GAME.UNLEASH_DURATION; }

  function activateUnleash() {
    unleashTimer = CONFIG.GAME.UNLEASH_DURATION;
    AudioSys.powerup();
    AudioSys.droneOn();
    const s = Player.getShip();
    Particles.explosion(s.x, s.y, 1.5);
  }

  // ---------- Waves ----------
  function updateWaves() {
    const bossLevel = level % CONFIG.GAME.BOSS_EVERY === 0;

    if (!waveActive) {
      waveTimer--;
      if (waveTimer <= 0) {
        // mini-swarm right before a boss wave (unleash timing opportunity)
        if (bossLevel && !bossWarning) {
          bossWarning = true;
          bossWarningTimer = 180;
          AudioSys.bossAlarm();
          Enemies.spawnWave(level); // spawns swarm + boss (boss descends slowly)
          waveActive = true;
        } else {
          Enemies.spawnWave(level);
          waveActive = true;
        }
      }
    } else if (Enemies.count() === 0) {
      // wave cleared — next level
      waveActive = false;
      waveTimer = CONFIG.GAME.LEVEL_CLEAR_DELAY;
      level++;
      Enemies.setLevel(level);
      Player.setTier(Math.min(4, Math.floor((level - 1) / 3) + 1));
    }
  }

  // ---------- Collisions (circle-to-circle) ----------
  function circleHit(x1, y1, r1, x2, y2, r2) {
    const dx = x1 - x2, dy = y1 - y2;
    return dx * dx + dy * dy < (r1 + r2) * (r1 + r2);
  }

  function addScore(base) {
    const mult = (isUnleashActive() ? CONFIG.GAME.UNLEASH_MULT : 1) * (1 + Math.floor(combo / 5) * 0.5);
    score += Math.round(base * mult);
  }

  function onEnemyKilled(e, isChain) {
    kills++;
    combo++;
    comboTimer = CONFIG.GAME.COMBO_WINDOW;
    addScore(e.score);
    const scale = e.type === 'boss' ? 3 : (e.type === 'medium' ? 1.4 : (e.type === 'baby' ? 0.6 : 1));
    Particles.explosion(e.x, e.y, scale);
    Particles.inkSplatter(e.x, e.y, CONFIG.ENEMY_STATS[e.type].ink, scale);
    AudioSys.explosion(Math.min(scale, 2));
    shake = Math.min(shake + 3 * scale, 24); // screen shake scales with enemy size

    // big/boss kills drop a glowing orb
    if ((e.type === 'medium' || e.type === 'boss') && Math.random() < (e.type === 'boss' ? 1 : 0.35)) {
      powerup = { x: e.x, y: e.y, t: 0 };
    }

    // unleash chain reactions: explosions touch everything nearby
    if (isUnleashActive()) {
      for (const other of Enemies.getList().slice()) {
        if (circleHit(e.x, e.y, 120 * scale, other.x, other.y, other.size / 2)) {
          Enemies.damage(other, 999, o => onEnemyKilled(o, true));
        }
      }
    }
  }

  function handleCollisions() {
    const ship = Player.getShip();
    const bullets = Player.getBullets();
    const enemies = Enemies.getList();

    // bullets vs enemies — circle-to-circle distance check
    for (const b of bullets) {
      for (const e of enemies.slice()) {
        // bullet collision radius = bullet width; enemy radius = size/2
        if (circleHit(b.x, b.y, b.width, e.x, e.y, e.size / 2)) {
          b.dead = true;
          const dmg = isUnleashActive() ? b.damage * 3 : b.damage;
          Particles.sparks(b.x, b.y);            // white/yellow sparks at impact
          Particles.damageNumber(e.x, e.y - e.size / 2, dmg); // floating damage number
          AudioSys.hit();                          // short noise burst
          const died = Enemies.damage(e, dmg, dead => onEnemyKilled(dead, false));
          if (died) AudioSys.hit();
          break;
        }
      }
    }

    // player vs enemies — ship radius + 30px buffer, screen shake on contact
    for (const e of enemies.slice()) {
      const r = CONFIG.PLAYER.RADIUS + CONFIG.PLAYER.CONTACT_BUFFER;
      if (circleHit(ship.x, ship.y, r, e.x, e.y, e.size / 2)) {
        if (Player.takeDamage(e.contactDamage)) {
          combo = 0; // combo breaks on getting hit
          flash = CONFIG.GAME.FLASH_ON_HIT;
          shake = CONFIG.GAME.SHAKE_ON_HIT;
          AudioSys.hit();
          if (e.type !== 'boss') {
            // grunt dies on contact
            Enemies.damage(e, 9999, dead => {
              Particles.inkSplatter(dead.x, dead.y, CONFIG.ENEMY_STATS[dead.type].ink);
            });
          }
          if (ship.health <= 0) gameOver();
        }
      }
    }

    // player vs enemy projectiles
    const projectiles = Enemies.getProjectiles();
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const p = projectiles[i];
      if (circleHit(ship.x, ship.y, CONFIG.PLAYER.RADIUS, p.x, p.y, p.r)) {
        projectiles.splice(i, 1);
        if (Player.takeDamage(8)) {
          combo = 0;
          flash = CONFIG.GAME.FLASH_ON_HIT;
          shake = 6;
          AudioSys.hit();
          if (ship.health <= 0) gameOver();
        }
      }
    }

    // player vs powerup orb
    if (powerup && circleHit(ship.x, ship.y, CONFIG.PLAYER.RADIUS + 20, powerup.x, powerup.y, 18)) {
      powerup = null;
      activateUnleash();
    }
  }

  // ---------- Main loop ----------
  function loop(ts) {
    time = ts || 0;
    Background.update(mouseX / canvas.width);

    if (state === 'playing') {
      frameCount++;

      // combo decay
      if (comboTimer > 0) { comboTimer--; if (comboTimer === 0) combo = 0; }
      if (unleashTimer > 0) {
        unleashTimer--;
        if (unleashTimer === 0) AudioSys.droneOff();
      }

      updateWaves();
      const newBullets = Player.update(mouseX, mouseY, mouseDown, Enemies.getList());
      if (newBullets.length) AudioSys.laser();
      Enemies.update(Player.getShip().x, Player.getShip().y);
      handleCollisions();
      Particles.update();

      // powerup orb drifts down slowly + sparkles
      if (powerup) {
        powerup.y += 0.4;
        powerup.t++;
        if (powerup.t % 6 === 0) Particles.sparkle(powerup.x, powerup.y);
        if (powerup.y > canvas.height + 30) powerup = null;
      }

      if (shake > 0) shake--;
      if (flash > 0) flash--;
    }

    draw();
    requestAnimationFrame(loop);
  }

  function draw() {
    // screen shake offset
    ctx.save();
    if (shake > 0) {
      ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    }

    // background
    ctx.fillStyle = CONFIG.COLORS.bg;
    ctx.fillRect(-30, -30, canvas.width + 60, canvas.height + 60);
    Background.draw(ctx);

    if (state !== 'menu') {
      Enemies.draw(ctx);
      // player bullets
      for (const b of Player.getBullets()) {
        ctx.shadowColor = b.color;
        ctx.shadowBlur = 8;
        ctx.fillStyle = b.color;
        ctx.fillRect(b.x - b.width / 2, b.y - b.width, b.width, b.width * 2);
        ctx.shadowBlur = 0;
      }
      // powerup orb
      if (powerup) {
        const pulse = 10 + Math.sin(powerup.t * 0.15) * 3;
        ctx.shadowColor = CONFIG.COLORS.gold;
        ctx.shadowBlur = 20;
        ctx.fillStyle = CONFIG.COLORS.gold;
        ctx.beginPath();
        ctx.arc(powerup.x, powerup.y, pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(powerup.x, powerup.y, pulse * 0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }
      if (state !== 'gameover') Player.draw(ctx);
      Particles.draw(ctx);
    }

    // screen flash on player hit
    if (flash > 0) {
      ctx.fillStyle = `rgba(255,60,60,${flash / CONFIG.GAME.FLASH_ON_HIT * 0.35})`;
      ctx.fillRect(-30, -30, canvas.width + 60, canvas.height + 60);
    }

    // subtle chromatic aberration during unleash (red/blue ghost edges)
    if (isUnleashActive()) {
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = 0.06;
      ctx.drawImage(canvas, 3, 0);
      ctx.drawImage(canvas, -3, 0);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }

    ctx.restore();

    // UI on top (not shaken)
    if (state === 'menu') {
      UI.drawStartScreen(ctx, canvas.width, canvas.height, time);
    } else if (state === 'playing' || state === 'paused') {
      const boss = Enemies.getList().find(e => e.type === 'boss');
      UI.drawHUD(ctx, canvas.width, canvas.height, {
        score, level, combo,
        ship: Player.getShip(),
        boss: boss || null,
      });
      if (state === 'paused') UI.drawPauseScreen(ctx, canvas.width, canvas.height);
    } else if (state === 'gameover') {
      UI.drawGameOver(ctx, canvas.width, canvas.height, { score, level, kills, time });
    }
  }

  return {
    init,
    isUnleashActive,
    getUnleashRemaining,
    getUnleashDuration,
    frame: () => frameCount,
  };
})();

window.addEventListener('DOMContentLoaded', Game.init);