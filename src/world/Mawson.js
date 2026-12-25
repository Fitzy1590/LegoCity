// Mawson Lakes, Adelaide: the town's lakes and main roads where they really are (MawsonMap.js), with
// the university campus, Mawson Central, the Interchange and homes round them.
import * as THREE from 'three';
import { THEMES, hash } from './Layout.js';
import { LAKES, ROADS } from './MawsonMap.js';
import { n, sides, pick, slab, gable, door, columns, tree, car, lamp } from './Cities.js';

const AT = THEMES.find((t) => t.id === 'mawson');
// Metres east and north to the game's ground: 0.4 units a metre, the map's north is +z so east is -x.
const gx = (e) => AT.x - (e + 100) * 0.4, gz = (north) => AT.z + (north - 100) * 0.4;
const pairs = (row) => Array.from({ length: row.length / 2 }, (_, i) => [gx(row[2 * i]), gz(row[2 * i + 1])]);
// Swelled by half about their middles, so they read as lakes from a car.
const swell = (p) => { const cx = p.reduce((a, q) => a + q[0], 0) / p.length, cz = p.reduce((a, q) => a + q[1], 0) / p.length; return p.map(([x, z]) => [cx + (x - cx) * 1.5, cz + (z - cz) * 1.5]); };
const lakes = LAKES.map(pairs).map(swell);
const legs = ROADS.map(pairs).flatMap((run) => run.slice(1).map((b, i) => [...run[i], ...b]));
const WIDE = 14;

const inside = (p, x, z) => p.reduce((hit, [ax, az], i) => {
  const [bx, bz] = p[(i + p.length - 1) % p.length];
  return (az > z) !== (bz > z) && x < ax + ((z - az) / (bz - az)) * (bx - ax) ? !hit : hit;
}, false);
const wet = (x, z) => lakes.some((p) => inside(p, x, z));
const onMain = (x, z, reach) => legs.some(([ax, az, bx, bz]) => {
  const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(x - ax - t * dx, z - az - t * dz) < reach;
});
// Anything w by d at (x, z) that would stand in a lake or on a main road.
const taken = (x, z, w, d) => onMain(x, z, WIDE / 2 + Math.min(w, d) / 2) || [-1, 0, 1].some((i) => [-1, 0, 1].some((j) => wet(x + (i * w) / 2, z + (j * d) / 2)));

// The water and the main roads lie flat on the ground, always there, one mesh of each.
export function mawsonGround(scene) {
  const flat = (geometry, colour, rough, y) => {
    const m = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color: colour, roughness: rough, side: THREE.DoubleSide }));
    m.position.y = y;
    m.receiveShadow = true;
    m.userData.debris = true;
    scene.add(m);
  };
  const water = new THREE.ShapeGeometry(lakes.map((p) => new THREE.Shape(p.map(([x, z]) => new THREE.Vector2(x, -z)))));
  flat(water.rotateX(-Math.PI / 2), 0x1d9bd6, 0.25, 0.34);
  const strip = (width) => {
    const points = [];
    for (const [ax, az, bx, bz] of legs) {
      const len = Math.hypot(bx - ax, bz - az) || 1, ux = (bx - ax) / len, uz = (bz - az) / len, h = width / 2;
      const c = [[-h, -h], [len + h, -h], [len + h, h], [-h, h]].map(([u, v]) => [ax + ux * u - uz * v, az + uz * u + ux * v]);
      for (const i of [0, 1, 2, 0, 2, 3]) points.push(c[i][0], 0, c[i][1]);
    }
    const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(points.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    return g;
  };
  flat(strip(WIDE), 0x3b3f45, 0.85, 0.38);
  flat(strip(0.8), 0xfacc15, 0.7, 0.42);   // the median line
}

const duck = (k, x, z) => { k.box('white', x, 0.3, z, 2.6, 1.4, 1.8); k.box('white', x + 1.2, 1.4, z, 1.1, 1.4, 1.1); k.box('orange', x + 2.1, 1.9, z, 0.9, 0.4, 0.7); };
const gum = (k, x, z) => { k.box('white', x, 0, z, 1, 6, 1); k.cyl('leaf', x - 1.4, 7, z, 2.6, 3); k.cyl('green', x + 1.6, 8.6, z, 2.4, 3); };
const homes = [
  function townhouses(k, x, z, r) { sides((s) => { slab(k, pick(s < 0 ? ['tan', 'white'] : ['brick', 'sand'], r * 9), x + s * 3.8, 0, z, 7.4, 12, 11); gable(k, 'dark', x + s * 3.8, 12, z, 7.8, 12); door(k, x + s * 3.8, z + 5.6); }); },
  function apartments(k, x, z, r) { const h = 20 + (Math.floor(r * 30) % 3) * 6; slab(k, pick(['sand', 'white', 'tan'], r * 5), x, 0, z, 15, h, 12); k.box('brick', x, h, z, 16, 1.4, 13); n(Math.floor(h / 6), (i) => k.box('grey', x, 6 + i * 6, z + 6.6, 14, 0.5, 1.2)); },
  function lakeHouse(k, x, z) { slab(k, 'white', x, 0, z, 14, 10, 11); gable(k, 'brick', x, 10, z, 16, 13); door(k, x - 3, z + 5.6, 'blue'); k.box('glass', x + 3, 3, z + 5.8, 6, 4, 0.3); },
];
const props = [gum, (k, x, z) => tree(k, x, z), lamp, (k, x, z) => car(k, x, z, 'red'), (k, x, z) => { n(2, (i) => k.cyl('black', x - 2 + i * 4, 1.2, z, 1.2, 0.4, 'z')); k.box('red', x, 1.6, z, 4, 0.4, 0.4); }];
// UniSA's campus: low modern buildings with coloured fins.
const campus = (k, x, z, r) => { slab(k, r < 0.5 ? 'white' : 'sand', x, 0, z, 30, 18, 16, 'blue'); n(6, (i) => k.box(pick(['red', 'orange', 'yellow', 'lime', 'blue', 'purple'], i / 6), x - 12.5 + i * 5, 2, z - 8.4, 1, 17, 1)); k.box('grey', x, 18, z, 22, 2, 10); };
// Mawson Central: a long low centre with a glass front and trolleys.
const central = (k, x, z) => { k.box('sand', x, 0, z, 34, 12, 20); k.box('glass', x, 0, z - 10.2, 22, 7, 0.4); k.box('red', x, 8, z - 10.6, 24, 3, 0.8); columns(k, 'white', x, 0, z - 13, 24, 5, 7); k.box('white', x, 7, z - 12, 28, 0.8, 5); k.box('blue', x - 13, 12, z, 4, 9, 4); k.box('white', x - 13, 21, z, 6, 4, 1); };
// The Interchange: a wavy roof over the bus and train stops, and a bus waiting.
const interchange = (k, x, z) => { n(5, (i) => { k.box('grey', x - 14 + i * 7, 0, z - 4, 0.8, 9, 0.8); k.box(i % 2 ? 'white' : 'blue', x - 14 + i * 7, 9 + (i % 2) * 1.4, z - 3, 7.4, 0.8, 9); }); k.box('lime', x, 1.4, z + 8, 20, 7, 5); k.box('glass', x, 4, z + 8, 20.4, 2.8, 5.2); sides((s) => k.cyl('black', x + s * 6, 1.4, z + 8, 1.5, 5.8, 'z')); };

// One 60-unit block, centred at (x, z). put as in City.js.
function block(kit, x, z, put) {
  const dx = x - AT.x, dz = z - AT.z;
  const stand = (px, pz, w, d, top, draw) => { if (!taken(px, pz, w, d)) put(px, pz, w, d, top, draw); };
  if (dx === -30 && dz === -30) return put(x, z - 4, 34, 22, 22, () => central(kit, x, z - 4));
  if (dx === 90 && dz === 210) return stand(x, z, 32, 20, 10, () => interchange(kit, x, z));
  if (dx <= -150 && dx >= -270 && dz >= -150 && dz <= 90) return stand(x, z - 4, 30, 16, 20, () => campus(kit, x, z - 4, hash(x, z)));
  [-13, 13].forEach((u) => [-11, 13].forEach((v, j) => {
    const px = x + u, pz = z + v, r = hash(px, pz);
    if (r > 0.62) return stand(px, pz, 8, 6, 8, () => pick(props, hash(pz, px))(kit, px, pz));
    if (j && r < 0.3) return;   // room to drive among them
    stand(px, pz, 16, 13, 14, () => pick(homes, hash(px + 7, pz + 3))(kit, px, pz, r));
  }));
  // Ducks on the water (drawn only).
  n(3, (i) => { const px = x - 24 + hash(x + i, z) * 48, pz = z - 24 + hash(z, x + i) * 48; if (wet(px, pz) && !onMain(px, pz, 8)) put(px, pz, 3, 3, 0, () => duck(kit, px, pz)); });
}

export const MAWSON = { ground: 0x8fbf6a, road: 0x6a6e74, block };
