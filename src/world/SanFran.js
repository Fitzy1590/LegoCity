// San Francisco: painted houses up and down two steep hills (SanFranHills.js), the big red bridge
// over the bay just beyond them, the pointed tower and the cable cars (world/Townsfolk.js).
import * as THREE from 'three';
import { THEMES, hash } from './Layout.js';
import { HILL, sfHeight } from './SanFranHills.js';
import { n, sides, pick, slab, gable, door, tree, lamp, palm } from './Cities.js';

const AT = THEMES.find((t) => t.id === 'sanfran');
export const SF_START = { x: AT.x, z: AT.z - 270, heading: 0 };   // at the foot of the first hill

// The hills themselves: one mesh, its streets painted where the grid's roads run.
export function sfGround(scene) {
  const step = 4, points = [], colours = [], c = new THREE.Color();
  const near = (v) => Math.abs(v - Math.round(v / 60) * 60);
  for (let x = HILL.x0; x < HILL.x1; x += step) {
    for (let z = HILL.z0; z < HILL.z1; z += step) {
      const mx = x + step / 2, mz = z + step / 2, line = Math.min(near(mx), near(mz));
      c.set(line < 1.5 && (near(mx) < 1.5 ? near(mz) > 8 && Math.floor(mz / 8) % 2 : near(mx) > 8 && Math.floor(mx / 8) % 2) ? 0xffffff : line < 8 ? 0x55595f : 0x86b86a);
      for (const [u, v] of [[0, 0], [0, 1], [1, 1], [0, 0], [1, 1], [1, 0]]) {
        const px = x + u * step, pz = z + v * step;
        points.push(px, sfHeight(px, pz) + 0.45, pz);
        colours.push(c.r, c.g, c.b);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }));
  m.receiveShadow = true;
  m.userData.debris = true;
  scene.add(m);
}

// A tall narrow house with a bay window, in any colour going.
const lady = (k, x, z, r) => { const c = pick(['pink', 'yellow', 'lime', 'blue', 'orange', 'white', 'purple', 'red'], r * 17); slab(k, c, x, 0, z, 9, 17, 11, 'glass'); gable(k, 'dark', x, 17, z, 10, 12); k.box('white', x, 4, z - 6, 5, 11, 1.6); k.box('glass', x, 6, z - 6.9, 3.4, 7, 0.3); door(k, x + 2.8, z - 5.6); };
const pyramid = (k, x, z) => { n(12, (i) => k.box('white', x, i * 6, z, 22 - i * 1.7, 6, 22 - i * 1.7)); n(11, (i) => k.box('glass', x, 2 + i * 6, z, 22.3 - i * 1.7, 2.4, 22.3 - i * 1.7)); k.box('white', x, 72, z, 1.4, 12, 1.4); };
const tower = (k, x, z) => { sides((s) => k.box('red', x + s * 11, 0, z, 3.4, 62, 4)); [20, 38, 55].forEach((y) => k.box('red', x, y, z, 25, 3, 3)); };
const boat = (k, x, z) => { k.box('white', x, 0.3, z, 14, 3, 6); k.box('red', x - 2, 3.3, z, 6, 3, 4.4); };

function block(kit, x, z, put) {
  const dx = x - AT.x, dz = z - AT.z;
  // The bay, painted on: the road x = AT.x crosses it between the two red towers.
  if (dz >= 90 && dz <= 210) {
    put(x, z, 60, 60, 0, () => kit.box('blue', x, 0.18, z, 60, 0.12, 60));
    if (dx === 30) {
      put(AT.x, z, 16, 60, 0, () => { kit.box('dark', AT.x, 0.3, z, 18, 0.1, 60); sides((s) => kit.box('red', AT.x + s * 9, 0.3, z, 1, 3, 60)); n(3, (i) => kit.box('white', AT.x, 0.42, z - 20 + i * 20, 0.7, 0.1, 6)); });
      // The towers stand at each end of the middle stretch; the cables hang between and run down to the shores.
      for (let t = -28; t <= 28; t += 8) {
        const v = dz + t, y = v >= 90 && v <= 210 ? 14 + 46 * ((v - 150) / 60) ** 2 : 60 - ((v < 90 ? 90 - v : v - 210) * 0.9);
        if (y > 3) sides((s) => put(AT.x + s * 11, AT.z + v, 1, 8, 0, () => { kit.box('red', AT.x + s * 11, y, AT.z + v, 0.9, 1.4, 8.6); kit.box('red', AT.x + s * 11, 0, AT.z + v, 0.4, y, 0.4); }));
      }
      if (dz === 90 || dz === 210) sides((s) => put(AT.x + s * 11, z, 4, 5, 62, () => { if (s < 0) tower(kit, AT.x, z); }));
    } else if (hash(x, z) > 0.8 && Math.abs(dx) > 60) put(x, z, 14, 6, 0, () => boat(kit, x, z));
    return;
  }
  if (dx === 210 && dz === -90) return put(x, z, 24, 24, 80, () => pyramid(kit, x, z));
  [-13, 13].forEach((u) => [-11, 13].forEach((v) => {
    const px = x + u, pz = z + v, r = hash(px, pz), base = sfHeight(px, pz), low = Math.min(base, sfHeight(px, pz - 6), sfHeight(px, pz + 6));
    if (r > 0.8) { if (!base) put(px, pz, 4, 4, 8, () => pick([(k) => tree(k, px, pz), (k) => palm(k, px, pz), (k) => lamp(k, px, pz)], hash(pz, px))(kit)); return; }
    if (!base) return put(px, pz, 10, 12, 17, () => lady(kit, px, pz, r));
    // Up on a hill: stand the house on a plinth, level with the ground under its middle.
    const raised = { box: (c, a, y, b, w, h, d, ...turn) => kit.box(c, a, y + base, b, w, h, d, ...turn), cyl: (c, a, y, b, ...rest) => kit.cyl(c, a, y + base, b, ...rest) };
    put(px, pz, 10, 12, base + 17, () => { kit.box('grey', px, low - 1, pz, 9.6, base - low + 1.4, 11.6); lady(raised, px, pz, r); });
  }));
}

export const SANFRAN = { ground: 0x86b86a, road: 0x55595f, block };
