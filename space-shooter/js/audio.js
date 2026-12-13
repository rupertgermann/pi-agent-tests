/**
 * audio.js
 * Procedural Web Audio API sounds: laser pew, explosions (noise + rumble),
 * powerup chime, unleash drone, boss alarm, ambient hum, bullet-hit tick.
 * No external audio files. Lazily initializes on first user gesture.
 */
const AudioSys = (() => {
  let ctx = null;
  let master = null;
  let droneOsc = null;
  let droneGain = null;
  let ambientStarted = false;

  function init() {
    if (ctx) return;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain();
      master.gain.value = CONFIG.AUDIO.MASTER_GAIN;
      master.connect(ctx.destination);
    } catch (e) {
      ctx = null; // audio unsupported — fail silently
    }
  }

  function resume() {
    init();
    if (ctx && ctx.state === 'suspended') ctx.resume();
  }

  function noiseBuffer(duration) {
    const len = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  }

  /** Short oscillator sweep — the classic laser pew. */
  function laser() {
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(880, t);
    osc.frequency.exponentialRampToValueAtTime(220, t + 0.12);
    g.gain.setValueAtTime(0.15, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    osc.connect(g).connect(master);
    osc.start(t);
    osc.stop(t + 0.13);
  }

  /** Noise burst + low rumble; scale varies with enemy size. */
  function explosion(scale = 1) {
    if (!ctx) return;
    const t = ctx.currentTime;
    // noise burst
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(0.4 * scale);
    const nf = ctx.createBiquadFilter();
    nf.type = 'lowpass';
    nf.frequency.setValueAtTime(1200 / scale, t);
    nf.frequency.exponentialRampToValueAtTime(80, t + 0.4 * scale);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.4 * Math.min(scale, 2), t);
    ng.gain.exponentialRampToValueAtTime(0.001, t + 0.4 * scale);
    src.connect(nf).connect(ng).connect(master);
    src.start(t);
    // low rumble
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(120 / scale, t);
    osc.frequency.exponentialRampToValueAtTime(30, t + 0.5 * scale);
    const og = ctx.createGain();
    og.gain.setValueAtTime(0.3 * Math.min(scale, 2), t);
    og.gain.exponentialRampToValueAtTime(0.001, t + 0.5 * scale);
    osc.connect(og).connect(master);
    osc.start(t);
    osc.stop(t + 0.5 * scale + 0.05);
  }

  /** Short noise tick when a bullet connects. */
  function hit() {
    if (!ctx) return;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(0.05);
    const f = ctx.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.value = 2000;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.12, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
    src.connect(f).connect(g).connect(master);
    src.start(t);
  }

  /** Ascending three-note chime for powerup collect. */
  function powerup() {
    if (!ctx) return;
    const t = ctx.currentTime;
    [523, 659, 988].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const start = t + i * 0.09;
      g.gain.setValueAtTime(0.0001, start);
      g.gain.exponentialRampToValueAtTime(0.25, start + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, start + 0.18);
      osc.connect(g).connect(master);
      osc.start(start);
      osc.stop(start + 0.2);
    });
  }

  /** Sustained bass drone while unleash mode is active. */
  function droneOn() {
    if (!ctx || droneOsc) return;
    droneOsc = ctx.createOscillator();
    droneGain = ctx.createGain();
    droneOsc.type = 'sawtooth';
    droneOsc.frequency.value = 55;
    droneGain.gain.value = CONFIG.AUDIO.DRONE_GAIN;
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 6;
    lfoGain.gain.value = 8;
    lfo.connect(lfoGain).connect(droneOsc.frequency);
    lfo.start();
    droneOsc.connect(droneGain).connect(master);
    droneOsc.start();
    droneOsc._lfo = lfo;
  }

  function droneOff() {
    if (!droneOsc) return;
    try {
      const t = ctx.currentTime;
      droneGain.gain.setValueAtTime(droneGain.gain.value, t);
      droneGain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
      droneOsc.stop(t + 0.35);
      droneOsc._lfo.stop(t + 0.35);
    } catch (e) { /* ignore */ }
    droneOsc = null;
    droneGain = null;
  }

  /** Two-tone alarm for boss wave warning. */
  function bossAlarm() {
    if (!ctx) return;
    const t = ctx.currentTime;
    for (let i = 0; i < 3; i++) {
      [440, 554].forEach((freq, j) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'square';
        osc.frequency.value = freq;
        const start = t + i * 0.35 + j * 0.17;
        g.gain.setValueAtTime(0.0001, start);
        g.gain.exponentialRampToValueAtTime(0.12, start + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, start + 0.15);
        osc.connect(g).connect(master);
        osc.start(start);
        osc.stop(start + 0.16);
      });
    }
  }

  /** Very subtle looping ambient space hum. */
  function ambient() {
    if (!ctx || ambientStarted) return;
    ambientStarted = true;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = 48;
    g.gain.value = CONFIG.AUDIO.AMBIENT_GAIN;
    // slow amplitude drift
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.1;
    lfoGain.gain.value = CONFIG.AUDIO.AMBIENT_GAIN * 0.4;
    lfo.connect(lfoGain).connect(g.gain);
    osc.connect(g).connect(master);
    osc.start();
    lfo.start();
  }

  return { resume, laser, explosion, hit, powerup, droneOn, droneOff, bossAlarm, ambient };
})();