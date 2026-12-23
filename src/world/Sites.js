// Where the voted places stand: each takes one empty 120-unit chunk near the start, clear of the
// railway, the jumps and the airport. City.js and FarCity.js build nothing else there.
import { inJumpLane } from './Jumps.js';
import { districtAt, hash } from './Layout.js';
import { nearRail } from './Rail.js';

const KINDS = ['zoo', 'farm', 'paint', 'rocket', 'volcano', 'tunnel'];

const free = [];
for (let i = -11; i <= 10; i++) {
  for (let j = -11; j <= 10; j++) {
    const x = i * 120 + 60, z = j * 120 + 60;
    if (Math.max(Math.abs(x), Math.abs(z)) < 420 || inJumpLane(x, z, 130, 130) || [x - 30, x + 30].some((v) => ['airport', 'river', 'freeway', 'landmark', 'adelaide'].includes(districtAt(v, z)))) continue;
    let clear = true;
    for (let dx = -60; dx <= 60; dx += 20) for (let dz = -60; dz <= 60; dz += 20) if (nearRail(x + dx, z + dz, 12)) clear = false;
    if (clear) free.push({ x, z });
  }
}
free.sort((a, b) => Math.hypot(a.x, a.z) + hash(a.x, a.z) * 120 - Math.hypot(b.x, b.z) - hash(b.x, b.z) * 120);

export const SITES = [];
for (const spot of free) {
  if (SITES.length === KINDS.length) break;
  if (SITES.every((s) => Math.hypot(s.x - spot.x, s.z - spot.z) > 230)) SITES.push({ ...spot, kind: KINDS[SITES.length] });
}
export const siteAt = (x, z) => SITES.find((s) => Math.abs(x - s.x) < 60 && Math.abs(z - s.z) < 60);
