// Tests for the flight core embedded in city-explorer.html.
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
const htmlPath = fileURLToPath(new URL('./city-explorer.html', import.meta.url));
const html = readFileSync(htmlPath, 'utf8');
const match = html.match(/<script id="flight-core">([\s\S]*?)<\/script>/);
assert.ok(match, 'city-explorer.html contains a <script id="flight-core"> block');

const sandbox = {};
vm.createContext(sandbox);
vm.runInContext(match[1], sandbox, { filename: 'flight-core.js' });
const { updateFlight } = sandbox.FlightCore;
assert.ok(typeof updateFlight === 'function', 'FlightCore exposes updateFlight');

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