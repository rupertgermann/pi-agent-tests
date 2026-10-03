// Tests for the pure logic of space-shooter/ (ticket #6 — scaffold).
//
// Seams under test (public, no DOM):
//   1. Config  — spec constants (enemy sizes, bullet speeds, lerp, palette).
//   2. GameCore.applyEvent   — pure state machine (states + transitions).
//   3. GameCore.eventForInput — raw input → state event mapping.
//   4. GameCore.shipStep     — per-frame lerp movement.
//   5. index.html / css / JSDoc / README — structural spec compliance.
//
// The shipped files ARE the tested code: js/*.js are eval'd in a vm sandbox
// (no DOM), index.html and css/styles.css are read as text. Zero build step,
// zero dependencies (node:test + node:vm only).
//
// Run: node --test space-shooter.test.mjs

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('./', import.meta.url));
const dir = (p) => `${ROOT}space-shooter/${p}`;
const read = (p) => readFileSync(dir(p), 'utf8');

// ---- vm sandbox loading (same code that ships) ----
function loadJs(file) {
  const sandbox = {};
  vm.createContext(sandbox);
  vm.runInContext(read(`js/${file}`), sandbox, { filename: `space-shooter/js/${file}` });
  return sandbox;
}

// ================= 1. Config =================

// Spec literals (independent source of truth, from ticket #6 + the game spec):
const ENEMY_SIZES = { small: 36, medium: 48, baby: 20, boss: 150 };
const BULLET_SPEEDS = [8, 10, 12, 14]; // tier 1..4
const SHIP_LERP = 0.35;

test('Config: enemy sizes match spec (small 36, medium 48, baby 20, boss 150)', () => {
  const { Config } = loadJs('config.js');
  assert.deepEqual(Config.enemies.sizes, ENEMY_SIZES);
});

test('Config: bullet speeds per tier match spec (8/10/12/14)', () => {
  const { Config } = loadJs('config.js');
  assert.deepEqual(Config.bullets.speeds, BULLET_SPEEDS);
});

test('Config: ship lerp factor is 0.35', () => {
  const { Config } = loadJs('config.js');
  assert.equal(Config.ship.lerp, SHIP_LERP);
});

test('Config: dark space background and tier-1 glow colors', () => {
  const { Config } = loadJs('config.js');
  assert.equal(Config.canvas.background, '#0D1117');
  assert.equal(Config.ship.glow.tier1, '#4ECDC4');
});