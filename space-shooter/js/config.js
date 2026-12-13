/**
 * config.js
 * Central tuning constants for Octopus Invaders: palette, speeds, enemy stats,
 * sizes, weapon tiers, and gameplay knobs. Tweak everything here.
 */
const CONFIG = {
  // ---------- Palette ----------
  COLORS: {
    bg: '#0D1117',
    cyan: '#4ECDC4',
    pink: '#FF6EC7',
    blue: '#4D9FFF',
    purple: '#B266FF',
    gold: '#FFD700',
    orange: '#FFA630',
    yellow: '#FFEE66',
    white: '#FFFFFF',
    green: '#39FF14',
    red: '#FF3B3B',
  },

  // ---------- Canvas ----------
  IMAGE_SMOOTHING: false, // pixel art style

  // ---------- Player ----------
  PLAYER: {
    LERP: 0.35,           // mouse tracking lerp factor (feels sluggish below 0.2)
    SIZE: 36,             // visual size
    RADIUS: 18,           // base collision radius
    CONTACT_BUFFER: 30,   // extra px buffer for player-enemy contact damage
    MAX_HEALTH: 100,
    FIRE_RATE: 7,         // frames between shots at tier 1
    INVULN_FRAMES: 60,    // invulnerability window after taking contact damage
  },

  // ---------- Weapon tiers (upgrade every 3 levels) ----------
  // speeds kept modest so fast bullets can't phase through enemies
  BULLET_SPEEDS: { 1: 8, 2: 10, 3: 12, 4: 14 },
  WEAPONS: {
    1: { spread: 1, damage: 10, color: '#4ECDC4', width: 4, glow: '#4ECDC4' },
    2: { spread: 2, damage: 12, color: '#39FF14', width: 5, glow: '#39FF14' },
    3: { spread: 3, damage: 15, color: '#FFD700', width: 5, glow: '#FFD700' },
    4: { spread: 3, damage: 18, color: '#FFFFFF', width: 6, glow: '#FFFFFF', homing: true },
  },

  // ---------- Enemies ----------
  ENEMY_STATS: {
    small:  { size: 36,  hp: 20,  score: 10,  color: '#FF6EC7', ink: '#FF6EC7', speed: 1.6, fireChance: 0.0015, contactDamage: 10 },
    medium: { size: 48,  hp: 45,  score: 25,  color: '#4D9FFF', ink: '#4D9FFF', speed: 1.2, fireChance: 0.006,  contactDamage: 15 },
    baby:   { size: 20,  hp: 8,   score: 5,   color: '#7FDBFF', ink: '#7FDBFF', speed: 2.6, fireChance: 0,      contactDamage: 5 },
    boss:   { size: 150, hp: 600, score: 250, color: '#B266FF', ink: '#B266FF', speed: 0.8, fireChance: 0.02,   contactDamage: 30 },
  },
  ENEMY_PROJ_SPEED: 3.5,      // enemy ink blob speed
  ENEMY_PROJ_R: 7,            // enemy ink blob radius

  // ---------- Waves / levels ----------
  GAME: {
    BASE_ENEMIES: 6,           // enemies in wave 1 (grows with level)
    ENEMIES_PER_LEVEL: 2,      // extra enemies per level
    SPAWN_INTERVAL_MIN: 40,    // frames between spawns (shrinks with level)
    SPAWN_INTERVAL_MAX: 110,
    BOSS_EVERY: 5,             // boss every 5 levels
    SWARM_COUNT: 8,            // mini-swarm before each boss wave
    LEVEL_CLEAR_DELAY: 90,     // frames between waves
    UNLEASH_DURATION: 300,     // 5 seconds at 60fps
    UNLEASH_MULT: 3,           // score multiplier during unleash
    COMBO_WINDOW: 180,         // frames to keep combo alive after a kill
    SHAKE_ON_HIT: 12,          // screen shake frames on player contact
    FLASH_ON_HIT: 8,           // screen flash frames on player hit
    HIT_FLASH_FRAMES: 3,       // enemy white-flash on bullet hit
  },

  // ---------- Particles ----------
  PARTICLES: {
    MAX: 2000,
    SPARK_COUNT: 4,        // 3-5 sparks per bullet impact
    ENGINE_RATE: 2,        // engine trail particles per frame
  },

  // ---------- Audio ----------
  AUDIO: {
    MASTER_GAIN: 0.35,
    AMBIENT_GAIN: 0.05,
    DRONE_GAIN: 0.12,
  },
};