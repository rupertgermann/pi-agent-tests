// Tests for the city generator embedded in city-explorer.html.
//
// The seam under test is CityCore.generateCity(seed) → layout — a pure
// seed-to-plan function, no DOM, no three.js. This file extracts the
// <script id="city-core"> block from the artifact and evals it in a vm
// sandbox, so the shipped code and the tested code are the same code.
//
// Run: node --test city.test.mjs

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

// ---- extract the seam from the artifact ----
const htmlPath = fileURLToPath(new URL('./city-explorer.html', import.meta.url));
const html = readFileSync(htmlPath, 'utf8');
const match = html.match(/<script id="city-core">([\s\S]*?)<\/script>/);
assert.ok(match, 'city-explorer.html contains a <script id="city-core"> block');

const sandbox = {};
vm.createContext(sandbox);
vm.runInContext(match[1], sandbox, { filename: 'city-core.js' });
const { generateCity } = sandbox.CityCore;
assert.ok(typeof generateCity === 'function', 'CityCore exposes generateCity');

// ---- helpers ----
// Spec literals (independent source of truth, from ticket #2 + the core's
// documented constants):
const FOOTPRINT = 1200;    // m, square, centred on the origin
const MINX = -FOOTPRINT / 2;
const MINZ = -FOOTPRINT / 2;
const MAXX = FOOTPRINT / 2;
const MAXZ = FOOTPRINT / 2;
const AVE_CENTER_TOL = 0.15 * FOOTPRINT; // avenue centreline within 15% of center
const SWALK = 3;              // m, sidewalk width off every street-facing edge
const EPS = 1e-6;

const gen = (seed) => generateCity(seed);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// Block intervals along one axis, computed from the streets (independent of
// how the generator builds blocks): the regions between consecutive street
// edges, plus the margins out to the footprint bounds.
function axisIntervals(layout, axis, min, max) {
  const streets = layout.streets
    .filter((s) => s.axis === axis)
    .sort((a, b) => a.at - b.at);
  const out = [];
  let prev = min;
  for (const s of streets) {
    const l = s.at - s.width / 2;
    const r = s.at + s.width / 2;
    if (l - prev > EPS) out.push([prev, l]);
    prev = r;
  }
  if (max - prev > EPS) out.push([prev, max]);
  return out;
}
const overlap = (a0, a1, b0, b1) => a0 < b1 - EPS && b0 < a1 - EPS;

// ---- tests ----

test('deterministic: same seed gives a deep-equal layout, as a fresh object', () => {
  const a = gen(12345);
  const b = gen(12345);
  assert.notStrictEqual(a, b, 'each call returns a fresh layout');
  assert.deepEqual(a, b);
});

test('stateless: interleaving other seeds does not disturb a seed', () => {
  const a = gen(1);
  gen(99999);
  gen(42);
  const c = gen(1);
  assert.deepEqual(a, c);
});

test('different seeds give different layouts', () => {
  assert.notEqual(same(gen(1), gen(2)), true);
  assert.notEqual(same(gen(42), gen(43)), true);
  assert.notEqual(same(gen(12345), gen(54321)), true);
});

test('footprint is a fixed 1200 m square centred on the origin', () => {
  const f = gen(7).footprint;
  assert.equal(f.size, FOOTPRINT);
  assert.equal(f.minX, MINX);
  assert.equal(f.minZ, MINZ);
});

test('exactly one avenue', () => {
  const avenues = gen(999).streets.filter((s) => s.avenue);
  assert.equal(avenues.length, 1);
});

test('avenue is central: centreline within 15% of the centre', () => {
  for (const seed of [1, 2, 3, 777, 99999]) {
    const av = gen(seed).streets.find((s) => s.avenue);
    assert.ok(
      Math.abs(av.at) <= AVE_CENTER_TOL + EPS,
      `seed ${seed}: avenue at ${av.at}, expected within ±${AVE_CENTER_TOL}`
    );
  }
});

test('avenue is strictly wider than every other street', () => {
  for (const seed of [1, 777, 99999]) {
    const streets = gen(seed).streets;
    const av = streets.find((s) => s.avenue);
    for (const s of streets) {
      if (!s.avenue) assert.ok(s.width < av.width - EPS, `seed ${seed}: ${s.width} >= ${av.width}`);
    }
  }
});

test('non-avenue street widths vary (at least two distinct widths)', () => {
  for (const seed of [1, 777, 99999]) {
    const widths = new Set(gen(seed).streets.filter((s) => !s.avenue).map((s) => s.width));
    assert.ok(widths.size >= 2, `seed ${seed}: only ${widths.size} distinct width(s)`);
  }
});

test('streets lie inside the footprint and never overlap on their axis', () => {
  for (const seed of [1, 777, 99999]) {
    const layout = gen(seed);
    for (const s of layout.streets) {
      const lo = s.axis === 'z' ? MINX : MINZ;
      const hi = s.axis === 'z' ? MAXX : MAXZ;
      assert.ok(s.at - s.width / 2 >= lo - EPS && s.at + s.width / 2 <= hi + EPS, `street out of bounds: ${JSON.stringify(s)}`);
    }
    for (const axis of ['x', 'z']) {
      const list = layout.streets.filter((s) => s.axis === axis).sort((a, b) => a.at - b.at);
      for (let i = 1; i < list.length; i++) {
        assert.ok(
          list[i].at - list[i].width / 2 >= list[i - 1].at + list[i - 1].width / 2 + EPS,
          `seed ${seed}: overlapping ${axis}-streets`
        );
      }
    }
  }
});

test('dense: at least 200 blocks', () => {
  for (const seed of [1, 777, 99999]) {
    assert.ok(gen(seed).blocks.length >= 200, `seed ${seed}: ${gen(seed).blocks.length} blocks`);
  }
});

test('blocks are non-degenerate and inside the footprint', () => {
  const blocks = gen(555).blocks;
  for (const b of blocks) {
    assert.ok(b.w > 1 && b.d > 1, `degenerate block ${JSON.stringify(b)}`);
    assert.ok(b.x >= MINX - EPS && b.x + b.w <= MAXX + EPS, `block past X bounds: ${JSON.stringify(b)}`);
    assert.ok(b.z >= MINZ - EPS && b.z + b.d <= MAXZ + EPS, `block past Z bounds: ${JSON.stringify(b)}`);
  }
});

test('no two blocks overlap', () => {
  const blocks = gen(555).blocks;
  for (let i = 0; i < blocks.length; i++) {
    for (let j = i + 1; j < blocks.length; j++) {
      const a = blocks[i], b = blocks[j];
      assert.ok(
        !overlap(a.x, a.x + a.w, b.x, b.x + b.w) ||
        !overlap(a.z, a.z + a.d, b.z, b.z + b.d),
        `overlapping blocks ${JSON.stringify(a)} and ${JSON.stringify(b)}`
      );
    }
  }
});

test('blocks tile the footprint exactly: one block per street-bounded region', () => {
  for (const seed of [1, 777, 99999]) {
    const layout = gen(seed);
    const xInts = axisIntervals(layout, 'z', MINX, MAXX); // z-axis streets cut X
    const zInts = axisIntervals(layout, 'x', MINZ, MAXZ); // x-axis streets cut Z

    const seen = new Set();
    for (const b of layout.blocks) {
      const xi = xInts.findIndex(([a, c]) => Math.abs(a - b.x) <= EPS && Math.abs(c - (b.x + b.w)) <= EPS);
      const zi = zInts.findIndex(([a, c]) => Math.abs(a - b.z) <= EPS && Math.abs(c - (b.z + b.d)) <= EPS);
      assert.ok(xi >= 0, `block X span ${b.x}..${b.x + b.w} matches no street-bounded region`);
      assert.ok(zi >= 0, `block Z span ${b.z}..${b.z + b.d} matches no street-bounded region`);
      const key = xi + ':' + zi;
      assert.ok(!seen.has(key), `two blocks in region ${key}`);
      seen.add(key);
    }
    assert.equal(layout.blocks.length, xInts.length * zInts.length, 'every region has exactly one block');
  }
});

test('sidewalks: 3 m off every street-facing edge, 0 m on footprint-boundary edges', () => {
  for (const seed of [1, 777, 99999]) {
    for (const b of gen(seed).blocks) {
      assert.equal(b.sw.w, b.x > MINX + EPS ? SWALK : 0, `west edge of ${JSON.stringify(b)}`);
      assert.equal(b.sw.e, b.x + b.w < MAXX - EPS ? SWALK : 0, `east edge of ${JSON.stringify(b)}`);
      assert.equal(b.sw.s, b.z > MINZ + EPS ? SWALK : 0, `south edge of ${JSON.stringify(b)}`);
      assert.equal(b.sw.n, b.z + b.d < MAXZ - EPS ? SWALK : 0, `north edge of ${JSON.stringify(b)}`);
    }
  }
});

test('every street is wide enough for both sidewalks (width/2 − 3 m > 0.05)', () => {
  for (const seed of [1, 321, 777, 99999]) {
    for (const s of gen(seed).streets) {
      assert.ok(
        s.width / 2 - SWALK > 0.05,
        `seed ${seed}: street ${JSON.stringify(s)} too narrow for ${SWALK} m sidewalks on both sides`
      );
    }
  }
});