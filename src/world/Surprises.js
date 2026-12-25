import { note } from '../fx/Sound.js';
import { MOMENTS } from '../fx/Voices.js';

// The bigger surprises, run by world/Events.js like its own: each kind takes the spot ahead
// { x, z, ux, uz } and returns step(dt, car state, age), which returns true when it is over.
// kit: what Events.js builds with.

const bells = () => { for (let i = 0; i < 10; i++) [2093, 2637].forEach((f) => note(f, i * 0.22 + (i % 4 === 3 ? 0.05 : 0), 0.12, 'triangle', 0.05)); };

export function surprises({ group, blocks, bits, near, party, gold }) {
  const put = (mesh) => { group.add(mesh); return mesh; };

  // Santa's sleigh and four reindeer, facing +z.
  const sleighParts = () => {
    const list = [
      [0xc91a09, 0, 2.2, -6, 5, 2.4, 7], [0xc91a09, 0, 4.2, -9, 5, 2.4, 1.2], [0xf2cd37, -2.4, 0.5, -6, 0.5, 0.5, 9], [0xf2cd37, 2.4, 0.5, -6, 0.5, 0.5, 9],
      [0xc91a09, 0, 4.6, -5.5, 2.4, 2.6, 2], [0xf5cda0, 0, 6.6, -5.5, 1.6, 1.4, 1.5], [0xf4f4f4, 0, 5.9, -4.6, 1.8, 1.4, 0.6], [0xc91a09, 0, 7.7, -5.5, 1.7, 0.9, 1.6], [0xf4f4f4, 0, 8.5, -6, 0.8, 0.8, 0.8],
      [0x287f46, 0, 5, -7.6, 3.4, 3.2, 2.4], [0x6b4423, -0.9, 4, 0, 0.15, 0.15, 6], [0x6b4423, 0.9, 4, 0, 0.15, 0.15, 6],
    ];
    for (const [x, z] of [[-2, 2], [2, 2], [-2, 8], [2, 8]]) {
      list.push([0x8a5a2b, x, 3, z, 1.6, 1.8, 3.4], [0x8a5a2b, x, 4.6, z + 1.9, 1.3, 1.6, 1.4], [0x3f2a16, x, 6, z + 1.6, 2.4, 0.3, 0.3],
        [0x3f2a16, x - 1, 6.5, z + 1.6, 0.3, 1, 0.3], [0x3f2a16, x + 1, 6.5, z + 1.6, 0.3, 1, 0.3],
        ...[-0.55, 0.55].flatMap((a) => [-1.2, 1.2].map((b) => [0x3f2a16, x + a, 1.4, z + b, 0.4, 1.8, 0.4])));
    }
    list.push([0xff2a1a, -2, 4.6, 10.8, 0.7, 0.7, 0.5]);   // the lead one's red nose
    return list;
  };
  const WRAP = [0xc91a09, 0x0055bf, 0x287f46, 0x8a3fc0, 0xfe8a18];

  return {
    santa(at) {
      const sleigh = put(blocks(sleighParts()));
      sleigh.scale.setScalar(1.5);
      // It cuts across the road at a slant, so its side and the reindeer show.
      sleigh.rotation.y = Math.atan2(at.ux * 13 + at.uz * 11, at.uz * 13 - at.ux * 11);
      // Presents waiting in the sack, each with its own place along the road.
      const gifts = Array.from({ length: 8 }, (_, i) => {
        const wrap = WRAP[i % WRAP.length];
        const box = put(blocks([[wrap, 0, 2, 0, 4.4, 4, 4.4], [0xf2cd37, 0, 2, 0, 4.6, 4.2, 1], [0xf2cd37, 0, 2, 0, 1, 4.2, 4.6], [0xf2cd37, 0, 4.6, 0, 2.4, 0.9, 1.1]]));
        const on = i * 9 - 28, side = (i % 3 - 1) * 4;
        box.position.set(at.x + at.ux * on + at.uz * side, 24, at.z + at.uz * on - at.ux * side);
        box.visible = false;
        return { box, on, wrap, gone: false };
      });
      bells();
      let rung = 0;
      return (dt, s, age) => {
        const on = age * 13 - 38, across = (age - 3.2) * 11;
        sleigh.position.set(at.x + at.ux * on + at.uz * across, 15 + Math.sin(age * 3) * 1.5, at.z + at.uz * on - at.ux * across);
        sleigh.visible = age < 9;
        if (age > 4 && !rung) { rung = 1; bells(); }
        for (const g of gifts) {
          if (g.gone || on < g.on) continue;
          g.box.visible = true;
          const p = g.box.position;
          p.y = Math.max(0.2, p.y - 16 * dt);
          g.box.rotation.y += p.y > 0.2 ? dt * 3 : 0;
          if (p.y > 7 || !near(g.box, s, 8)) continue;
          g.gone = true;
          g.box.visible = false;
          bits(p.x, 2, p.z, [g.wrap, 0xf2cd37], 16);
          gold(2);
          MOMENTS.treasure(0.15);
        }
        if (gifts.every((g) => g.gone)) { party.celebrate(s.x, s.y, s.z, s.heading); return true; }
        return false;
      };
    },
  };
}
