/**
 * ui.js
 * HUD and screens: score (top-left), level (top-center), combo (top-right)
 * all at y=40 in 20px monospace; health bar bottom-center; start screen with
 * octopus preview and pulsing title; pause and game over screens.
 */
const UI = (() => {
  const HUD_FONT = '20px monospace';
  const HUD_Y = 40; // baseline for all top HUD text
  const PAD = 20;

  function drawHUD(ctx, w, h, state) {
    ctx.font = HUD_FONT;
    ctx.fillStyle = CONFIG.COLORS.white;
    ctx.textBaseline = 'alphabetic';

    // SCORE top-left
    ctx.textAlign = 'left';
    ctx.fillText('SCORE ' + state.score, PAD, HUD_Y);

    // LEVEL centered
    ctx.textAlign = 'center';
    ctx.fillText('LEVEL ' + state.level, w / 2, HUD_Y);

    // COMBO right edge minus padding
    if (state.combo > 1) {
      ctx.textAlign = 'right';
      ctx.fillStyle = CONFIG.COLORS.gold;
      ctx.fillText('COMBO x' + state.combo, w - PAD, HUD_Y);
    }
    ctx.textAlign = 'left';

    // health bar bottom center
    const barW = 300, barH = 16;
    const bx = w / 2 - barW / 2, by = h - 40;
    const frac = Math.max(0, state.ship.health / state.ship.maxHealth);
    ctx.strokeStyle = CONFIG.COLORS.cyan;
    ctx.lineWidth = 2;
    ctx.strokeRect(bx, by, barW, barH);
    ctx.fillStyle = frac > 0.5 ? CONFIG.COLORS.green : (frac > 0.25 ? CONFIG.COLORS.gold : CONFIG.COLORS.red);
    ctx.fillRect(bx + 2, by + 2, (barW - 4) * frac, barH - 4);
    ctx.font = '12px monospace';
    ctx.fillStyle = CONFIG.COLORS.white;
    ctx.textAlign = 'center';
    ctx.fillText('HULL ' + Math.ceil(state.ship.health), w / 2, by - 6);

    // boss health bar under the level text when a boss is active
    if (state.boss) {
      const bw2 = 400;
      const bx2 = w / 2 - bw2 / 2, by2 = HUD_Y + 16;
      ctx.strokeStyle = CONFIG.COLORS.purple;
      ctx.strokeRect(bx2, by2, bw2, 12);
      ctx.fillStyle = CONFIG.COLORS.purple;
      ctx.fillRect(bx2 + 2, by2 + 2, (bw2 - 4) * Math.max(0, state.boss.hp / state.boss.maxHp), 8);
      ctx.font = HUD_FONT;
    }
    ctx.textAlign = 'left';
  }

  function drawOctopusPreview(ctx, type, cx, cy) {
    // reuse the enemy renderer by faking a minimal enemy object
    const stats = CONFIG.ENEMY_STATS[type];
    const fake = {
      type, x: cx, y: cy,
      size: stats.size * 1.4,
      color: stats.color,
      hitFlash: 0,
      targetX: cx, targetY: cy + 200,
      reaching: false,
      t: 0,
    };
    Enemies.drawPreview(ctx, fake);
  }

  function drawStartScreen(ctx, w, h, time) {
    ctx.fillStyle = 'rgba(13,17,23,0.75)';
    ctx.fillRect(0, 0, w, h);

    // pulsing glow title
    const pulse = 0.6 + 0.4 * Math.sin(time * 0.004);
    ctx.font = 'bold 56px monospace';
    ctx.textAlign = 'center';
    ctx.shadowColor = CONFIG.COLORS.cyan;
    ctx.shadowBlur = 20 + 25 * pulse;
    ctx.fillStyle = CONFIG.COLORS.cyan;
    ctx.fillText('OCTOPUS INVADERS', w / 2, h * 0.28);
    ctx.shadowBlur = 0;

    // all 4 octopus types as pixel-art preview
    const types = ['small', 'medium', 'baby', 'boss'];
    const spacing = 160;
    const startX = w / 2 - spacing * 1.5;
    types.forEach((t, i) => drawOctopusPreview(ctx, t, startX + i * spacing, h * 0.5));
    ctx.font = '14px monospace';
    ctx.fillStyle = '#8B949E';
    ctx.fillText('GRUNT   INKER   HATCHLING   KRAKEN', w / 2, h * 0.5 + 90);

    // click to start
    ctx.font = '24px monospace';
    ctx.fillStyle = `rgba(255,255,255,${0.5 + 0.5 * Math.sin(time * 0.006)})`;
    ctx.fillText('CLICK TO START', w / 2, h * 0.72);

    ctx.font = '14px monospace';
    ctx.fillStyle = '#8B949E';
    ctx.fillText('MOVE: mouse   FIRE: hold left click   PAUSE: ESC', w / 2, h * 0.72 + 34);
    ctx.textAlign = 'left';
  }

  function drawPauseScreen(ctx, w, h) {
    ctx.fillStyle = 'rgba(13,17,23,0.6)';
    ctx.fillRect(0, 0, w, h);
    ctx.font = 'bold 40px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = CONFIG.COLORS.cyan;
    ctx.fillText('PAUSED', w / 2, h / 2);
    ctx.font = '18px monospace';
    ctx.fillStyle = '#8B949E';
    ctx.fillText('PRESS ESC TO RESUME', w / 2, h / 2 + 40);
    ctx.textAlign = 'left';
  }

  function drawGameOver(ctx, w, h, state) {
    ctx.fillStyle = 'rgba(13,17,23,0.8)';
    ctx.fillRect(0, 0, w, h);
    ctx.textAlign = 'center';

    ctx.font = 'bold 52px monospace';
    ctx.shadowColor = CONFIG.COLORS.red;
    ctx.shadowBlur = 20;
    ctx.fillStyle = CONFIG.COLORS.red;
    ctx.fillText('GAME OVER', w / 2, h * 0.32);
    ctx.shadowBlur = 0;

    ctx.font = '24px monospace';
    ctx.fillStyle = CONFIG.COLORS.white;
    ctx.fillText('FINAL SCORE: ' + state.score, w / 2, h * 0.45);
    ctx.fillText('LEVEL REACHED: ' + state.level, w / 2, h * 0.45 + 38);
    ctx.fillText('ENEMIES KILLED: ' + state.kills, w / 2, h * 0.45 + 76);

    ctx.font = '20px monospace';
    ctx.fillStyle = `rgba(255,255,255,${0.5 + 0.5 * Math.sin(state.time * 0.006)})`;
    ctx.fillText('CLICK TO RESTART', w / 2, h * 0.72);
    ctx.textAlign = 'left';
  }

  return { drawHUD, drawStartScreen, drawPauseScreen, drawGameOver };
})();