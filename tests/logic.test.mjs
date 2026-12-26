// Game rules that run without a browser. `npm test`.
import test from 'node:test';
import assert from 'node:assert/strict';
import { scrub } from '../src/net/Validate.js';
import { createAdaptive } from '../src/gfx/Adaptive.js';
import { districtAt, hash, onBridge, RIVER } from '../src/world/Layout.js';
import { sizeOf } from '../src/vehicle/Scale.js';

test('a friend\'s message keeps good values', () => {
  const race = { track: 1, type: 'fire', paint: 'red', travelled: 10, side: 0, y: 0 };
  const m = scrub({ car: 'monster', paint: 'blue', driver: 'none', race: { ...race }, build: { body: 1, wheels: 2, top: 0 } });
  assert.deepEqual(m, { car: 'monster', paint: 'blue', driver: 'none', race, build: { body: 1, wheels: 2, top: 0 } });
});

test('a friend\'s message cannot smuggle in markup or bad numbers', () => {
  const m = scrub({ car: '"><img src=x onerror=alert(1)>', paint: {}, race: { track: 1, type: '<b>', travelled: 0, side: 0 }, build: { body: 99, wheels: '1', __proto__: null, extra: 1 } });
  assert.deepEqual(m, { build: {} });
  assert.equal(scrub({ race: { track: 1, type: 'red', travelled: NaN, side: 0 } }).race, undefined);
});

test('slow frames lower the render scale, never under its floor', () => {
  let changes = 0;
  const a = createAdaptive(2, () => { changes++; }, 'HIGH');
  const start = a.scale;
  let now = 1000;
  for (let i = 0; i < 4000; i++) a.frame(now += 45);
  assert.ok(changes > 0 && a.scale < start);
  assert.ok(a.scale >= 0.75);
});

test('the map is steady: same place, same answer', () => {
  assert.equal(hash(3, 4), hash(3, 4));
  assert.ok(hash(3, 4) >= 0 && hash(3, 4) < 1);
  assert.equal(districtAt(100, 100), districtAt(100, 100));
  assert.ok(onBridge(RIVER.every * 2));
  assert.ok(!onBridge(RIVER.every * 2.5));
});

test('every vehicle size is a positive number', () => {
  for (const type of ['red', 'monster', 'a380', 'no-such-vehicle']) assert.ok(sizeOf(type) > 0, type);
});
