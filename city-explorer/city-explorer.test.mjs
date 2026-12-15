// Tests for the flight core embedded in city-explorer--pi--qwen3.8-27b.html.
//
// The seam under test is FlightCore.updateFlight(state, input, dt) → state —
// pure math, no DOM, no three.js. This file extracts the <script
// id="flight-core"> block from the artifact and evals it in a vm sandbox, so
// the shipped file and the tested code are the same code, with zero build
// step and zero dependencies (node:test + node:vm only).
//
// Run: node --test city-explorer.test.mjs

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

// ---- extract the seam from the artifact ----
const htmlPath = fileURLToPath(new URL('./city-explorer--pi--qwen3.8-27b.html', import.meta.url));
const html = readFileSync(htmlPath, 'utf8');
const match = html.match(/<script id="flight-core">([\s\S]*?)<\/script>/);
assert.ok(match, 'city-explorer--pi--qwen3.8-27b.html contains a <script id="flight-core"> block');

const sandbox = {};
vm.createContext(sandbox);
vm.runInContext(match[1], sandbox, { filename: 'flight-core.js' });
const { updateFlight, resolveCollision } = sandbox.FlightCore;
assert.ok(typeof updateFlight === 'function', 'FlightCore exposes updateFlight');
assert.ok(typeof resolveCollision === 'function', 'FlightCore exposes resolveCollision');

// ---- helpers ----
// Spec literals (independent source of truth, from the ticket + HUD):
const SPEED = 30;              // m/s
const BOOST = 3;               // boost multiplier
const SENS = 0.002;            // rad per px
const PITCH_LIMIT = Math.PI / 2 - 0.02;
const FLOOR = 2;               // min camera height, m

const mkState = (over = {}) => ({ x: 0, y: 60, z: 220, yaw: 0, pitch: 0, ...over });
const mkInput = (over = {}) => ({
  forward: false, back: false, left: false, right: false,
  up: false, down: false, boost: false, dx: 0, dy: 0, ...over
});
const closeTo = (actual, expected, eps = 1e-9) =>
  assert.ok(Math.abs(actual - expected) <= eps, `expected ${expected}, got ${actual}`);

test('W flies forward (−Z) at base speed', () => {
  const n = updateFlight(mkState(), mkInput({ forward: true }), 1);
  closeTo(n.z, 220 - SPEED);
  closeTo(n.x, 0);
  closeTo(n.y, 60);
});

test('S flies backward (+Z) at base speed', () => {
  const n = updateFlight(mkState(), mkInput({ back: true }), 1);
  closeTo(n.z, 220 + SPEED);
});

test('D strafes +X and A strafes −X at yaw 0', () => {
  const r = updateFlight(mkState(), mkInput({ right: true }), 1);
  closeTo(r.x, +SPEED);
  closeTo(r.z, 220);
  const l = updateFlight(mkState(), mkInput({ left: true }), 1);
  closeTo(l.x, -SPEED);
  closeTo(l.z, 220);
});

test('strafe follows the heading (yaw = π/2 faces −X)', () => {
  const n = updateFlight(mkState({ yaw: Math.PI / 2 }), mkInput({ right: true }), 1);
  closeTo(n.z, 220 - SPEED);
  closeTo(n.x, 0, 1e-6);
});

test('Space climbs and C descends', () => {
  const u = updateFlight(mkState(), mkInput({ up: true }), 1);
  closeTo(u.y, 60 + SPEED);
  const d = updateFlight(mkState(), mkInput({ down: true }), 1);
  closeTo(d.y, 60 - SPEED);
});

test('descent clamps at the ground (min height 2 m)', () => {
  const n = updateFlight(mkState({ y: 4 }), mkInput({ down: true }), 1);
  closeTo(n.y, FLOOR);
});

test('boost triples the speed', () => {
  const n = updateFlight(mkState(), mkInput({ forward: true, boost: true }), 1);
  closeTo(n.z, 220 - SPEED * BOOST);
});

test('diagonal input is normalized — speed stays at base', () => {
  const n = updateFlight(mkState(), mkInput({ forward: true, right: true }), 1);
  closeTo(n.x, SPEED / Math.SQRT2);
  closeTo(n.z, 220 - SPEED / Math.SQRT2);
});

test('mouse right (dx > 0) turns yaw negative', () => {
  const n = updateFlight(mkState(), mkInput({ dx: 100 }), 0);
  closeTo(n.yaw, -(100 * SENS));
});

test('mouse up (dy < 0) looks up (pitch positive)', () => {
  const n = updateFlight(mkState(), mkInput({ dy: -50 }), 0);
  closeTo(n.pitch, 50 * SENS);
});

test('pitch clamps just short of vertical', () => {
  const up = updateFlight(mkState(), mkInput({ dy: -1e5 }), 0);
  closeTo(up.pitch, PITCH_LIMIT);
  const down = updateFlight(mkState(), mkInput({ dy: 1e5 }), 0);
  closeTo(down.pitch, -PITCH_LIMIT);
});

test('forward while pitched up climbs and advances', () => {
  const n = updateFlight(mkState({ pitch: 0.5 }), mkInput({ forward: true }), 1);
  closeTo(n.y, 60 + SPEED * Math.sin(0.5));
  closeTo(n.z, 220 - SPEED * Math.cos(0.5));
});

test('no input: nothing moves', () => {
  const n = updateFlight(mkState(), mkInput(), 5);
  closeTo(n.x, 0); closeTo(n.y, 60); closeTo(n.z, 220);
  closeTo(n.yaw, 0); closeTo(n.pitch, 0);
});

test('pure: does not mutate the input state', () => {
  const s = mkState();
  updateFlight(s, mkInput({ forward: true, boost: true, dx: 42, dy: -7 }), 0.5);
  assert.deepEqual(s, { x: 0, y: 60, z: 220, yaw: 0, pitch: 0 });
});

// ---- resolveCollision: the building push-out seam ----
// Spec literals for ticket #3: the camera keeps a 2 m margin (COLLIDE_R)
// around each building volume and is unaffected at/above the roofline.
const R = 2;
// One 20x20 m building, 30 m tall, at the origin.
const BOX = { x: 0, z: 0, w: 20, d: 20, h: 30 };
const expanded = (b) => ({ x0: b.x - R, x1: b.x + b.w + R, z0: b.z - R, z1: b.z + b.d + R });
const isOutside = (p, b) => {
  const e = expanded(b);
  return !(p.x > e.x0 && p.x < e.x1 && p.z > e.z0 && p.z < e.z1) || p.y >= b.h;
};
// Field-wise pose check: the sandbox realm's objects carry a foreign
// Object.prototype, so strict deep-equality against local literals fails.
const samePose = (n, x, y, z) => {
  assert.equal(n.x, x);
  assert.equal(n.y, y);
  assert.equal(n.z, z);
  assert.equal(n.yaw, 0);
  assert.equal(n.pitch, 0);
};

test('no buildings: nothing changes', () => {
  samePose(resolveCollision(mkState({ x: 5, y: 10, z: 7 }), []), 5, 10, 7);
});

test('clear of the volume: nothing changes', () => {
  samePose(resolveCollision(mkState({ x: 100, y: 10, z: 100 }), [BOX]), 100, 10, 100);
});

test('at or above the roofline: nothing changes', () => {
  for (const y of [BOX.h, BOX.h + 1, 100]) {
    samePose(resolveCollision(mkState({ x: 10, y: y, z: 10 }), [BOX]), 10, y, 10);
  }
});

test('inside the expanded volume: pushed out on the least-penetration axis', () => {
  // 1 m past the west face's margin -> resolve to the west face margin.
  const n = resolveCollision(mkState({ x: -1, y: 10, z: 10 }), [BOX]);
  assert.equal(n.x, BOX.x - R);
  assert.equal(n.z, 10);
  assert.equal(n.y, 10);
});

test('deep inside: ends on a boundary face, never inside', () => {
  const n = resolveCollision(mkState({ x: 10, y: 10, z: 10 }), [BOX]);
  const e = expanded(BOX);
  const onFace = n.x === e.x0 || n.x === e.x1 || n.z === e.z0 || n.z === e.z1;
  assert.ok(onFace, `not on a face: ${JSON.stringify(n)}`);
  assert.ok(isOutside(n, BOX));
});

test('does not tunnel: a long head-on approach stops at the face and stays put', () => {
  let s = mkState({ x: -80, y: 10, z: 10 });
  const dt = 1 / 60;
  let last = null;
  for (let i = 0; i < 600; i++) {
    s = resolveCollision(updateFlight(s, mkInput({ right: true }), dt), [BOX]);
    assert.ok(isOutside(s, BOX), `frame ${i}: inside the volume at ${JSON.stringify(s)}`);
    if (i > 570) {
      if (last === null) last = s.x;
      assert.ok(Math.abs(s.x - last) <= 1e-9, `frame ${i}: jitter ${last} -> ${s.x}`);
    }
  }
  // Stopped at the margin in front of the near (west) face.
  assert.ok(Math.abs(s.x - (BOX.x - R)) <= 1e-6, `stopped at ${s.x}, expected ${BOX.x - R}`);
});

test('pure: does not mutate the input state (collision)', () => {
  const s = mkState({ x: -1, y: 10, z: 10 });
  resolveCollision(s, [BOX]);
  assert.deepEqual(s, { x: -1, y: 10, z: 10, yaw: 0, pitch: 0 });
});

test('multiple buildings: resolves against the volume actually overlapped', () => {
  const other = { x: 60, z: 0, w: 20, d: 20, h: 30 };
  const n = resolveCollision(mkState({ x: 59, y: 10, z: 10 }), [BOX, other]);
  assert.equal(n.x, other.x - R, 'pushed off the second building\'s west face');
  assert.ok(isOutside(n, BOX) && isOutside(n, other));
});