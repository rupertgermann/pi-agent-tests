// Tests for the city generator embedded in city-explorer--pi--qwen3.8-27b.html.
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
const htmlPath = fileURLToPath(new URL('./city-explorer--pi--qwen3.8-27b.html', import.meta.url));
const html = readFileSync(htmlPath, 'utf8');
const match = html.match(/<script id="city-core">([\s\S]*?)<\/script>/);
assert.ok(match, 'city-explorer--pi--qwen3.8-27b.html contains a <script id="city-core"> block');

const sandbox = {};
vm.createContext(sandbox);
vm.runInContext(match[1], sandbox, { filename: 'city-core.js' });
const { generateCity, planCity } = sandbox.CityCore;
assert.ok(typeof generateCity === 'function', 'CityCore exposes generateCity');
assert.ok(typeof planCity === 'function', 'CityCore exposes planCity');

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


// ---- planCity: the seed -> zoned city plan seam ----
// Spec literals for ticket #4 (pinned by the confirmed seam design):
const MIN_H = 8;          // m — shortest building
const CORE_H = 110;       // m — peak height at the centre
const CORE_R = 220;       // m — Chebyshev radius of the dense core
const MID_R = 420;        // m — Chebyshev radius of the midtown ring
const PARKS = 5;          // parks per city
const TREE_INSET = 4;     // m — trees stay this far inside a park block
const ZONE_CAP = { core: CORE_H, midtown: 60, suburb: 25 };

const plan = (layout) => planCity(layout);

// Chebyshev distance of a block's centroid from the origin — the zone metric.
const blockZone = (blk) => {
  const d = Math.max(Math.abs(blk.x + blk.w / 2), Math.abs(blk.z + blk.d / 2));
  return d <= CORE_R ? 'core' : d <= MID_R ? 'midtown' : 'suburb';
};

const entriesOf = (layout) => plan(layout).entries;
const mean = (xs) => xs.reduce((a, c) => a + c, 0) / xs.length;
const buildingsOf = (layout) =>
  entriesOf(layout).flatMap((e, i) => e.buildings.map((b) => ({ ...b, block: i })));

test('planCity is deterministic and stateless', () => {
  const layout = gen(42);
  const a = plan(layout);
  const b = plan(layout);
  assert.notStrictEqual(a, b, 'fresh object per call');
  plan(gen(7)); // interleave another city
  const c = plan(layout);
  assert.deepEqual(a, c);
});

test('planCity does not mutate its layout', () => {
  const layout = gen(42);
  const before = JSON.stringify(layout);
  plan(layout);
  assert.equal(JSON.stringify(layout), before);
});

test('one entry per block, in layout order, with the zone its distance implies', () => {
  for (const seed of [42, 777, 99999]) {
    const layout = gen(seed);
    const entries = entriesOf(layout);
    assert.equal(entries.length, layout.blocks.length);
    for (let i = 0; i < layout.blocks.length; i++) {
      assert.equal(entries[i].zone, blockZone(layout.blocks[i]),
        `seed ${seed}: block ${i} zoned ${entries[i].zone}, expected ${blockZone(layout.blocks[i])}`);
    }
  }
});

test('core: every block built, two to three lots each', () => {
  for (const seed of [42, 777, 99999]) {
    const entries = entriesOf(gen(seed));
    for (const e of entries) {
      if (e.zone !== 'core') continue;
      if (e.use === 'plaza') continue; // the open square — covered by the plaza test
      assert.equal(e.use, 'build', 'core block not built');
      assert.ok(e.buildings.length >= 2 && e.buildings.length <= 3,
        `core block has ${e.buildings.length} lots`);
    }
  }
});

test('midtown: built blocks carry one to two lots', () => {
  for (const seed of [42, 777, 99999]) {
    for (const e of entriesOf(gen(seed))) {
      if (e.zone !== 'midtown' || e.use !== 'build') continue;
      assert.ok(e.buildings.length >= 1 && e.buildings.length <= 2,
        `midtown block has ${e.buildings.length} lots`);
    }
  }
});

test('suburbs: built blocks carry at most one lot, and some blocks stay empty', () => {
  for (const seed of [42, 777, 99999]) {
    const sub = entriesOf(gen(seed)).filter((e) => e.zone === 'suburb' && e.use === 'build');
    assert.ok(sub.length > 0, `seed ${seed}: no suburb blocks`);
    for (const e of sub) {
      assert.ok(e.buildings.length <= 1, `suburb block has ${e.buildings.length} lots`);
    }
    assert.ok(sub.some((e) => e.buildings.length === 0), `seed ${seed}: no empty suburb blocks`);
  }
});

test(`parks: exactly ${PARKS}, none in the core, each a planted block`, () => {
  for (const seed of [42, 777, 99999]) {
    const layout = gen(seed);
    const parks = entriesOf(layout).map((e, i) => ({ e, i })).filter(({ e }) => e.use === 'park');
    assert.equal(parks.length, PARKS, `seed ${seed}: ${parks.length} parks`);
    for (const { e, i } of parks) {
      assert.notEqual(e.zone, 'core', `seed ${seed}: park in the core`);
      assert.equal(e.buildings.length, 0, `seed ${seed}: park block has buildings`);
      assert.ok(e.trees.length >= 10 && e.trees.length <= 18,
        `seed ${seed}: park has ${e.trees.length} trees`);
      const blk = layout.blocks[i];
      for (const t of e.trees) {
        assert.ok(t.x >= blk.x + TREE_INSET - EPS && t.x <= blk.x + blk.w - TREE_INSET + EPS,
          `seed ${seed}: tree ${JSON.stringify(t)} outside park block ${JSON.stringify(blk)}`);
        assert.ok(t.z >= blk.z + TREE_INSET - EPS && t.z <= blk.z + blk.d - TREE_INSET + EPS,
          `seed ${seed}: tree ${JSON.stringify(t)} outside park block ${JSON.stringify(blk)}`);
        assert.ok(t.s >= 0.8 - EPS && t.s <= 1.4 + EPS, `seed ${seed}: tree scale ${t.s}`);
      }
    }
  }
});

test('plaza: exactly one, on the closest eligible block to the centre', () => {
  for (const seed of [42, 777, 99999]) {
    const layout = gen(seed);
    const entries = entriesOf(layout);
    const plazas = entries.map((e, i) => ({ e, i })).filter(({ e }) => e.use === 'plaza');
    assert.equal(plazas.length, 1, `seed ${seed}: ${plazas.length} plazas`);
    const { e, i } = plazas[0];
    assert.ok(e.zone === 'core' || e.zone === 'midtown', `seed ${seed}: plaza zone ${e.zone}`);
    assert.equal(e.buildings.length, 0);
    assert.equal(e.trees.length, 0);
    const cheby = (blk) => Math.max(Math.abs(blk.x + blk.w / 2), Math.abs(blk.z + blk.d / 2));
    const parkIdx = new Set(entries.map((x, j) => (x.use === 'park' ? j : -1)).filter((j) => j >= 0));
    const eligible = layout.blocks
      .map((blk, j) => ({ j, d: cheby(blk) }))
      .filter(({ j }) => !parkIdx.has(j) && blockZone(layout.blocks[j]) !== 'suburb')
      .sort((a, b) => a.d - b.d)[0];
    assert.equal(eligible.j, i, `seed ${seed}: plaza not on the closest eligible block`);
  }
});

test('buildings stay inside their block and never overlap within it', () => {
  for (const seed of [42, 777]) {
    const layout = gen(seed);
    const seen = new Map();
    for (const b of buildingsOf(layout)) {
      const blk = layout.blocks[b.block];
      assert.ok(b.x >= blk.x - EPS && b.x + b.w <= blk.x + blk.w + EPS &&
                b.z >= blk.z - EPS && b.z + b.d <= blk.z + blk.d + EPS,
        `seed ${seed}: building ${JSON.stringify(b)} escapes block ${b.block}`);
      assert.ok(b.w > 0 && b.d > 0 && b.tint >= 0 && b.tint <= 1, `degenerate building ${JSON.stringify(b)}`);
      if (!seen.has(b.block)) seen.set(b.block, []);
      for (const o of seen.get(b.block)) {
        assert.ok(!(b.x < o.x + o.w - EPS && o.x < b.x + b.w - EPS &&
                    b.z < o.z + o.d - EPS && o.z < b.z + b.d - EPS),
          `seed ${seed}: overlapping buildings in block ${b.block}`);
      }
      seen.get(b.block).push(b);
    }
  }
});

test('zone height caps: core 110 m, midtown 60 m, suburbs 25 m, floor 8 m', () => {
  for (const seed of [42, 777, 99999]) {
    for (const e of entriesOf(gen(seed))) {
      for (const b of e.buildings) {
        assert.ok(b.h >= MIN_H - EPS && b.h <= ZONE_CAP[e.zone] + EPS,
          `seed ${seed}: ${e.zone} building at ${b.h} m`);
      }
    }
  }
});

test('zoning is legible: mean height falls off core > midtown > suburb', () => {
  for (const seed of [42, 777, 99999]) {
    const byZone = { core: [], midtown: [], suburb: [] };
    for (const e of entriesOf(gen(seed))) byZone[e.zone].push(...e.buildings.map((b) => b.h));
    assert.ok(Object.values(byZone).every((xs) => xs.length > 0), 'every zone built');
    const [c, m, s] = ['core', 'midtown', 'suburb'].map((z) => mean(byZone[z]));
    assert.ok(c > m * 1.15, `seed ${seed}: core ${c} <= midtown ${m}`);
    assert.ok(m > s * 1.15, `seed ${seed}: midtown ${m} <= suburb ${s}`);
  }
});

test('roof details: suburbs plain, details only above 20 m, core carries both kinds', () => {
  for (const seed of [42, 777, 99999]) {
    const seen = new Set();
    for (const e of entriesOf(gen(seed))) {
      for (const b of e.buildings) {
        if (e.zone === 'suburb') assert.equal(b.roof, 'plain');
        if (b.roof !== 'plain') assert.ok(b.h > 20 + EPS, `seed ${seed}: detail on a ${b.h} m building`);
        if (e.zone === 'core' && b.roof !== 'plain') seen.add(b.roof);
      }
    }
    assert.ok(seen.has('tank') && seen.has('antenna'), `seed ${seed}: core details ${[...seen]}`);
  }
});

test('different seeds give different plans', () => {
  const a = plan(gen(42));
  const b = plan(gen(43));
  assert.notDeepEqual(a, b);
});
// ---- seed hash: the shared-link identity seam ----
const { parseSeedHash, formatSeedHash } = sandbox.CityCore;
assert.ok(typeof parseSeedHash === 'function', 'CityCore exposes parseSeedHash');
assert.ok(typeof formatSeedHash === 'function', 'CityCore exposes formatSeedHash');

test('parseSeedHash accepts valid #s= hashes', () => {
  assert.equal(parseSeedHash('#s=12345'), 12345);
  assert.equal(parseSeedHash('#s=0'), 0);
  assert.equal(parseSeedHash('#s=99999'), 99999);
  assert.equal(parseSeedHash('#s=00007'), 7);
});

test('parseSeedHash rejects anything else', () => {
  for (const s of ['', '#', '#s=', '#s', '#s=abc', '#s=-1', '#s=1.5', '#s=100000',
                   '#s= 5', '#s=5 ', '#x=5', 's=5', '#s=5x', '##s=5']) {
    assert.equal(parseSeedHash(s), null, `accepted ${JSON.stringify(s)}`);
  }
});

test('formatSeedHash round-trips every seed in range', () => {
  for (const seed of [0, 1, 7, 12345, 99998, 99999]) {
    assert.equal(formatSeedHash(seed), '#s=' + seed);
    assert.equal(parseSeedHash(formatSeedHash(seed)), seed);
  }
});
