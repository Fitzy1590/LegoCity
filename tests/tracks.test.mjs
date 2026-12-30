import test from 'node:test';
import assert from 'node:assert/strict';
import { TRACKS, buildTrack, HALF } from '../src/world/RaceTracks.js';

// Every Race Car City track closes up, has no breaks, stays above the floor and never runs through itself.
for (const [n, { id }] of TRACKS.entries()) {
  test(`track ${id} lines up`, () => {
    const { samples: s, length } = buildTrack(n);
    for (let i = 0; i < s.length; i++) {
      const a = s[i], b = s[(i + 1) % s.length];
      assert.ok(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < 6, `break at ${Math.round(a.d)}`);
      assert.ok(a.y > -0.5, `under the floor at ${Math.round(a.d)}`);
      for (let j = i + 1; j < s.length; j++) {
        const c = s[j], along = Math.min(c.d - a.d, length - (c.d - a.d));
        if (along < 90 || a.air || c.air) continue;
        assert.ok(Math.hypot(a.x - c.x, a.z - c.z) >= 2 * HALF || Math.abs(a.y - c.y) >= 16, `crosses itself at ${Math.round(a.d)} and ${Math.round(c.d)}`);
      }
    }
  });
}
