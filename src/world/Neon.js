// Neon Tokyo: a cyberpunk quarter of dark towers lit by bright strips and picture billboards, with
// raised highways over its streets. Glowing pieces are unlit bricks, so they cost no lights at all.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PALETTE } from '../gfx/LegoMaterials.js';
import { NEON, hash } from './Layout.js';

const GLOW = ['neonPink', 'neonCyan', 'neonPurple', 'neonGreen', 'neonOrange'];
const pick = (list, r) => list[Math.floor(r * list.length) % list.length];
const n = (count, f) => { for (let i = 0; i < count; i++) f(i); };
const sides = (f) => { f(-1); f(1); };

// ---- Buildings: draw(kit, x, z, colour, second colour, random).
const band = (k, c, x, y, z, w, d) => k.box(c, x, y, z, w + 0.6, 0.6, d + 0.6);
const edges = (k, c, x, y, z, w, d, h) => sides((s) => sides((t) => k.box(c, x + s * w / 2, y, z + t * d / 2, 0.7, h, 0.7)));
// A hanging sign of stacked glowing blocks, like shop names running down a wall (no words).
const hanging = (k, x, y, z, r, count) => n(count, (i) => {
  k.box('black', x, y + i * 4.6, z, 1.2, 4.2, 5);
  k.box(pick(GLOW, hash(i, r * 99)), x, y + i * 4.6 + 0.8, z, 1.5, 2.6, 3.4);
});
// A big screen on the front, with a picture made of blocks.
const screen = (k, x, y, z, w, h, c, c2, r) => {
  k.box(c, x, y, z, w, h, 0.5);
  if (r > 0.5) { k.box(c2, x, y + h * 0.25, z + 0.4, w * 0.4, h * 0.5, 0.2); k.box('neonWhite', x, y + h * 0.4, z + 0.6, w * 0.15, h * 0.2, 0.2); }
  else n(4, (i) => k.box(i % 2 ? c2 : 'neonWhite', x - w * 0.36 + i * w * 0.24, y + h * 0.15, z + 0.4, w * 0.12, h * (0.25 + 0.15 * ((i * 3) % 4)), 0.2));
};
const TYPES = [
  [28, 28, 90, function tower(k, x, z, c, c2, r) {
    const h = 48 + Math.floor(r * 4) * 12;
    k.box('night', x, 0, z, 24, h, 24);
    edges(k, c, x, 0, z, 24, 24, h);
    n(Math.floor(h / 12), (i) => band(k, i % 2 ? c2 : 'neonBlue', x, 8 + i * 12, z, 24, 24));
    screen(k, x, h * 0.45, z + 12.4, 16, 16, c2, c, r);
    hanging(k, x + 13, 6, z + 8, r, 6);
    k.box(c, x, h, z, 1, 10, 1);
  }],
  [34, 24, 66, function pair(k, x, z, c, c2, r) {
    sides((s) => {
      const h = 40 + Math.floor(hash(x + s, z) * 3) * 12;
      k.box('night', x + s * 9, 0, z, 13, h, 18);
      n(Math.floor(h / 8), (i) => k.box(s > 0 ? c : c2, x + s * 9, 5 + i * 8, z + 9.2, 11, 1.4, 0.3));
      band(k, 'neonWhite', x + s * 9, h, z, 13, 18);
    });
    k.box(c, x, 26, z, 6, 3, 8);
    hanging(k, x, 2, z + 10, r, 4);
  }],
  [32, 28, 34, function arcade(k, x, z, c, c2, r) {
    k.box('night', x, 0, z, 30, 26, 24);
    screen(k, x, 11, z + 12.3, 26, 12, c, c2, r);
    k.box(c2, x, 8, z + 14, 32, 1, 5);
    n(5, (i) => k.box('neonYellow', x - 12 + i * 6, 0.5, z + 12.3, 4, 6, 0.3));
    hanging(k, x - 16, 3, z + 9, r, 5);
    hanging(k, x + 16, 3, z + 9, 1 - r, 5);
    edges(k, c, x, 26, z, 30, 24, 3);
  }],
  [30, 30, 54, function pagoda(k, x, z, c, c2) {
    n(4, (i) => {
      const w = 22 - i * 3.5;
      k.box('night', x, i * 11, z, w, 8, w);
      k.box(c, x, i * 11 + 8, z, w + 8, 0.8, w + 8);
      k.box('night', x, i * 11 + 8.8, z, w + 6, 1.6, w + 6);
      k.box(c2, x, i * 11 + 2, z, w + 0.3, 3, w + 0.3);
    });
    k.box('neonYellow', x, 44, z, 1.2, 10, 1.2);
  }],
  [20, 20, 104, function redTower(k, x, z) {   // the tall lattice tower, red and white
    n(8, (i) => {
      const w = 18 - i * 2;
      const c = i % 2 ? 'neonWhite' : 'neonRed';
      sides((s) => sides((t) => k.box(c, x + s * w / 2, i * 11, z + t * w / 2, 1, 11, 1)));
      band(k, c, x, i * 11 + 10, z, w, w);
    });
    k.box('night', x, 44, z, 13, 5, 13);
    band(k, 'neonOrange', x, 46, z, 13, 13);
    k.box('neonRed', x, 88, z, 1, 16, 1);
  }],
  [36, 14, 26, function torii(k, x, z, c) {
    sides((s) => { k.box('neonRed', x + s * 12, 0, z, 3, 22, 3); k.box('night', x + s * 12, 0, z, 4, 2, 4); });
    k.box('neonRed', x, 17, z, 30, 2.4, 2.4);
    k.box('neonRed', x, 22, z, 36, 3, 3.4);
    k.box(c, x, 19.4, z + 1.4, 5, 2.6, 0.4);
  }],
  [34, 30, 40, function noodles(k, x, z, c, c2) {
    k.box('night', x, 0, z, 30, 12, 22);
    k.box(c, x, 8, z + 12, 32, 1, 4);
    n(5, (i) => k.box('neonOrange', x - 12 + i * 6, 5, z + 13, 2.4, 3, 2.4));
    // A giant bowl and chopsticks on the roof.
    k.box(c2, x, 12, z, 12, 3, 12);
    k.box('neonWhite', x, 15, z, 18, 6, 18);
    k.box('neonRed', x, 17, z, 18.4, 1.4, 18.4);
    k.box('neonYellow', x, 21, z, 15, 1, 15);
    sides((s) => k.box('tan', x + s * 2 + 4, 20, z, 1, 18, 1, 0, 0, -0.5));
  }],
];

export function neonBlock(kit, x, z, put) {
  const r = hash(x + 17, z - 29);
  // The red tower and the gates are rarer than the rest.
  const at = r < 0.04 ? 4 : r < 0.1 ? 5 : [0, 0, 1, 2, 3, 6][Math.floor(hash(z, x + 7) * 6) % 6];
  const [w, d, h, draw] = TYPES[at];
  const c = pick(GLOW, hash(x, z + 3)), c2 = pick(GLOW, hash(x, z + 3) + 0.41);
  put(x, z, w, d, h, () => draw(kit, x, z, c, c2, hash(z + 1, x - 2)));
  // A glowing kerb round the block.
  put(x, z, 44, 44, 0, () => sides((s) => {
    kit.box(c, x + s * 21.6, 0.2, z, 0.8, 0.3, 44);
    kit.box(c, x, 0.2, z + s * 21.6, 44, 0.3, 0.8);
  }));
}

// ---- Highways: two raised roads that cross in the middle, with a ramp up at every end.
export const DECK = 16;
const WIDE = 20, RAMP = 120;
const MID = { x: (NEON.x0 + NEON.x1) / 2, z: (NEON.z0 + NEON.z1) / 2 };
export const HIGHWAYS = [
  { axis: 'z', at: MID.x, from: NEON.z0, to: NEON.z1 },
  { axis: 'x', at: MID.z, from: NEON.x0 + 60, to: NEON.x1 - 60 },
];
// The height of the road surface over (x, z), or 0 where there is none.
export function deckAt(x, z) {
  let top = 0;
  for (const road of HIGHWAYS) {
    const across = road.axis === 'z' ? x - road.at : z - road.at, along = road.axis === 'z' ? z : x;
    if (Math.abs(across) > WIDE / 2) continue;
    const rise = Math.min(along - (road.from - RAMP), road.to + RAMP - along) / RAMP;
    if (rise > 0) top = Math.max(top, DECK * Math.min(1, rise));
  }
  return top;
}

export const nearNeon = (x, z) => x > NEON.x0 - 200 && x < NEON.x1 + 200 && z > NEON.z0 - 320 && z < NEON.z1 + 320;

export function buildHighways(scene, colliders) {
  const solid = [], glow = [];
  // A box in road terms: u across, y up, v along.
  const box = (list, road, color, u, y, v, w, h, d, tilt = 0) => {
    const g = new THREE.BoxGeometry(w, h, d);
    if (tilt) g.rotateX(tilt);
    g.translate(u, y, v);
    if (road.axis === 'x') g.rotateY(Math.PI / 2);
    g.translate(road.axis === 'z' ? road.at : 0, 0, road.axis === 'x' ? road.at : 0);
    const c = new THREE.Color(PALETTE[color]), a = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < a.length; i += 3) c.toArray(a, i);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    list.push(g);
  };
  for (const road of HIGHWAYS) {
    const { from, to } = road;
    // Turning the x road a quarter turn flips its along direction.
    const v = (along) => (road.axis === 'z' ? along : -along);
    const flip = road.axis === 'z' ? 1 : -1;
    const mid = (from + to) / 2, length = to - from, slope = Math.atan(DECK / RAMP), slant = Math.hypot(RAMP, DECK);
    box(solid, road, 'night', 0, DECK - 0.8, v(mid), WIDE, 1.5, length);
    [[from - RAMP / 2, -1], [to + RAMP / 2, 1]].forEach(([along, end]) => {
      const tilt = end * flip * slope;
      box(solid, road, 'night', 0, DECK / 2 - 0.8, v(along), WIDE, 1.5, slant, tilt);
      [-1, 1].forEach((s) => box(glow, road, s < 0 ? 'neonPink' : 'neonCyan', s * (WIDE / 2 - 0.4), DECK / 2 + 0.3, v(along), 0.8, 0.8, slant, tilt));
    });
    [-1, 1].forEach((s) => {
      const c = s < 0 ? 'neonPink' : 'neonCyan', middle = (road.axis === 'z' ? MID.z : MID.x);
      // Open where the two cross.
      [[from, middle - WIDE / 2], [middle + WIDE / 2, to]].forEach(([a, b]) => box(glow, road, c, s * (WIDE / 2 - 0.4), DECK + 0.4, v((a + b) / 2), 0.8, 0.8, b - a));
    });
    for (let along = from + 10; along < to; along += 20) box(glow, road, 'neonWhite', 0, DECK, v(along), 0.6, 0.2, 7);
    for (let along = from + 30; along < to; along += 60) {
      [-1, 1].forEach((s) => {
        box(solid, road, 'dark', s * 9.6, DECK / 2 - 0.8, v(along), 1.8, DECK - 1.5, 1.8);
        const x = road.axis === 'z' ? road.at + s * 9.6 : along, z = road.axis === 'z' ? along : road.at - s * 9.6;
        colliders.push({ minX: x - 1, maxX: x + 1, minZ: z - 1, maxZ: z + 1, top: DECK - 2, wall: true });
      });
    }
    // Glowing gates to drive through.
    for (let along = from + 120; along < to; along += 240) {
      [-1, 1].forEach((s) => box(glow, road, 'neonRed', s * 10.6, DECK + 6, v(along), 1, 12, 1));
      box(glow, road, 'neonRed', 0, DECK + 12.4, v(along), 26, 1.2, 1.2);
      box(glow, road, 'neonYellow', 0, DECK + 10, v(along), 22, 0.6, 0.6);
    }
  }
  const meshes = [[solid, new THREE.MeshLambertMaterial({ vertexColors: true })], [glow, new THREE.MeshBasicMaterial({ vertexColors: true })]].map(([list, material]) => {
    const mesh = new THREE.Mesh(mergeGeometries(list), material);
    mesh.userData.debris = true;
    scene.add(mesh);
    return mesh;
  });
  return (x, z) => { const near = Math.hypot(x - MID.x, z - MID.z) < 1600; meshes.forEach((m) => { m.visible = near; }); };
}
