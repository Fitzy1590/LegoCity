import { createKit } from '../gfx/Kit.js';
import { PADS } from './Toys.js';

// The outer city around the start area: a road grid every 60 units with buildings, parks, a dirt
// arena and a water jump. Everything past INNER is built here.
const INNER = 112, EDGE = 248;
// Water jump on the z = 0 road, west side: up ramp, pool, down ramp.
const JUMP = { z: 0, halfW: 8, x0: -206, x1: -188, x2: -172, x3: -154, top: 7 };
const UP = JUMP.top / (JUMP.x1 - JUMP.x0);
const DOWN = JUMP.top / (JUMP.x3 - JUMP.x2);
const ARENA = [150, 30];
export const ARENA_AT = { x: ARENA[0], z: ARENA[1] };

// Height and x slope of the water jump at (x, z), or null when not on it.
export function jumpGround(x, z) {
  if (Math.abs(z - JUMP.z) > JUMP.halfW) return null;
  if (x >= JUMP.x0 && x <= JUMP.x1) return { y: (x - JUMP.x0) * UP, slope: UP };
  if (x >= JUMP.x2 && x <= JUMP.x3) return { y: (JUMP.x3 - x) * DOWN, slope: -DOWN };
  return null;
}

const STYLES = [['tan', 'white', 'dark', 'yellow'], ['brick', 'tan', 'blue', 'red'], ['sand', 'white', 'brown', 'green'],
  ['white', 'blue', 'brick', 'orange'], ['lime', 'white', 'dark', 'red'], ['yellow', 'white', 'blue', 'blue']];

export function buildDistrict(scene, { building, tree, lamp, minifig, ground, solid }) {
  ground(0xb9bdc0, 0, 0, 2 * EDGE, 2 * EDGE, -0.05);
  for (let v = -240; v <= 240; v += 60) {
    const spans = Math.abs(v) > INNER ? [[-EDGE, EDGE]] : [[-EDGE, -INNER], [INNER, EDGE]];
    spans.forEach(([a, b]) => {
      ground(0x5b6067, (a + b) / 2, v, b - a, 16, 0.25);
      ground(0x5b6067, v, (a + b) / 2, 16, b - a, 0.24);
    });
  }
  // Join the start area's two long roads to the outer grid.
  [-60, 60].forEach((z) => [-90, 90].forEach((x) => ground(0x5b6067, x, z, 44, 16, 0.28)));

  // One brick kit per 120-unit region, so off-screen regions are not drawn.
  const kits = new Map();
  const kitAt = (x, z) => {
    const key = `${Math.floor(x / 120)},${Math.floor(z / 120)}`;
    if (!kits.has(key)) kits.set(key, createKit());
    return kits.get(key);
  };

  let n = 0;
  for (let cx = -210; cx <= 210; cx += 60) {
    for (let cz = -210; cz <= 210; cz += 60) {
      if (Math.abs(cx) < 120 && Math.abs(cz) < 120) continue;
      const kit = kitAt(cx, cz);
      n++;
      const lake = cx === 150 && (cz === -30 || cz === -90);   // under the drawbridge (StuntSet.js)
      // Lane dashes along the block's lower-left roads, and a corner lamp.
      for (let t = -12; t <= 12; t += 12) {
        kit.box('white', cx + t, 0.25, cz - 30, 5, 0.1, 0.7);
        kit.box('white', cx - 30, 0.25, cz + t, 0.7, 0.1, 5);
      }
      if (lake) {   // a stone edge along the three dry sides
        [-23, 23].forEach((o) => kit.box('grey', cx + o, 0, cz, 2, 1.2, 44));
        kit.box('grey', cx, 0, cz + Math.sign(cz + 60) * 23, 48, 1.2, 2);
        continue;
      }
      lamp(kit, cx - 20, cz - 20);
      solid(cx - 20, cz - 20, 2, 2, 10);
      if (cx === ARENA[0] && cz === ARENA[1]) {
        ground(0xb06a35, cx, cz, 44, 44, 0.3);
        // Barrel stacks to smash, with red and white blocks on the two far sides.
        [[-10, -8], [-6, -8], [-8, -4], [8, 6], [12, 6], [10, 10], [6, -12], [-12, 12]].forEach(([dx, dz]) => {
          kit.cyl('red', cx + dx, 2, cz + dz, 1.6, 4);
          kit.cyl('grey', cx + dx, 2, cz + dz, 1.7, 0.6);
          solid(cx + dx, cz + dz, 3, 3, 4);
        });
        // Stands full of fans on the two far sides, and a floodlight in each corner.
        const fans = ['red', 'yellow', 'blue', 'green', 'white', 'orange'];
        for (let row = 0; row < 4; row++) {
          const out = 20 + row * 2, h = 1.5 + row * 2;
          kit.box(row % 2 ? 'grey' : 'blue', cx, 0.3, cz + out, 44, h, 2);
          kit.box(row % 2 ? 'grey' : 'blue', cx + out, 0.3, cz, 2, h, 44);
          for (let t = -20, i = row; t <= 20; t += 2, i += 5) {
            kit.box(fans[i % 6], cx + t, 0.3 + h, cz + out, 1.2, 1.4, 1);
            kit.cyl('yellow', cx + t, h + 2.2, cz + out, 0.55, 0.9);
            kit.box(fans[(i + 2) % 6], cx + out, 0.3 + h, cz + t, 1, 1.4, 1.2);
            kit.cyl('yellow', cx + out, h + 2.2, cz + t, 0.55, 0.9);
          }
        }
        [[-24, -24], [-24, 25], [25, -24], [25, 25]].forEach(([dx, dz]) => {
          kit.cyl('grey', cx + dx, 10, cz + dz, 0.6, 20);
          kit.box('lamp', cx + dx, 19, cz + dz, 5, 3, 1.2, 0, Math.atan2(-dx, -dz));
        });
        // Dirt kickers to hop off, and loose clods.
        for (let i = 0; i < 40; i++) kit.brick('brown', cx - 18 + (i * 37) % 36, 0.3, cz - 18 + (i * 23) % 36, 2, 0.5, 2);
        solid(cx, cz + 23, 44, 8, 8).wall = true;
        solid(cx + 23, cz, 8, 44, 8).wall = true;
      } else if (Object.values(PADS).some((p) => p.x === cx && p.z === cz)) {
        ground(cz > 0 && cx > 0 ? 0x2f7d4a : 0xb9a06a, cx, cz, 44, 44, 0.3);   // play pads (Toys.js)
      } else if (n % 5 === 0) {
        ground(0x3f9b3f, cx, cz, 42, 42, 0.3);
        [[-12, -12], [12, -10], [0, 4], [-10, 13], [13, 12]].forEach(([dx, dz]) => {
          tree(kit, cx + dx, cz + dz);
          solid(cx + dx, cz + dz, 3, 3, 10);
        });
      } else {
        [-11, 11].forEach((dx, i) => {
          const storeys = 1 + ((n * 7 + i * 3) % 3);   // low, so the camera sees over them
          building(kit, [cx + dx, cz, 18, 38, storeys, ...STYLES[(n + i * 2) % STYLES.length]]);
          solid(cx + dx, cz, 18, 38, storeys * 7 + 2);
        });
        // Street life on the pavements: a tree and two people per block.
        tree(kit, cx, cz + 23);
        solid(cx, cz + 23, 3, 3, 10);
        [[-9, -23, 'red'], [10, 23, 'blue']].forEach(([dx, dz, shirt]) => {
          minifig(kit, cx + dx, cz + dz, (n % 2) ? shirt : 'green');
          solid(cx + dx, cz + dz, 2, 2, 6);
        });
      }
    }
  }

  // Water jump: blue pool between two studded yellow ramps.
  const kit = kitAt(-180, 0);
  ground(0x0f7fd6, -180, 0, 16, 16, 0.4);
  [[JUMP.x0, JUMP.x1, 1], [JUMP.x2, JUMP.x3, -1]].forEach(([a, b, dir]) => {
    const len = b - a, tilt = dir * Math.atan(JUMP.top / len);
    kit.box('yellow', (a + b) / 2, JUMP.top / 2 - 0.5, JUMP.z, Math.hypot(len, JUMP.top), 0.5, 16, 0, 0, tilt);
    for (let x = a + 1; x < b; x += 2) {
      const y = (dir > 0 ? x - a : b - x) * (JUMP.top / len);
      for (let z = -7; z <= 7; z += 2) kit.stud('yellow', x, y + 0.2, JUMP.z + z, 0, 0, tilt);
      [-7.5, 7.5].forEach((z) => kit.box('blue', x, 0, JUMP.z + z, 2, Math.max(0.2, y - 0.5), 1));
    }
  });

  // Recycling-bin wall and cones across the road north of the start: made to be driven through.
  const bins = kitAt(0, 150);
  [-6.75, -2.25, 2.25, 6.75].forEach((x, i) => {
    for (let level = 0; level < 3; level++) {
      const color = (i + level) % 3 ? 'green' : 'blue';
      bins.brick(color, x, 0.3 + level * 3.4, 150, 4, 3, 3);
      bins.box('grey', x, 3.25 + level * 3.4, 150, 4.2, 0.3, 3.2);
    }
    solid(x, 150, 4, 3, 10);
    bins.box('orange', x, 0.5, 141, 2.4, 0.4, 2.4);
    bins.cyl('orange', x, 1.5, 141, 0.8, 1.8);
    bins.cyl('white', x, 2.6, 141, 0.55, 0.5);
    bins.cyl('orange', x, 3.2, 141, 0.35, 0.8);
    solid(x, 141, 2, 2, 3);
  });

  kits.forEach((k) => k.build(scene));
}
