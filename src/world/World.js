import { sfHeight } from './SanFranHills.js';
import { spare } from './Smash.js';
import * as THREE from 'three';
import { createStudTexture, groundDetail } from '../gfx/Textures.js';
import { createKit, S } from '../gfx/Kit.js';
import { buildModel } from '../vehicle/Models.js';
import { castCoarsely, loadModel } from '../gfx/LDraw.js';
import { buildHighways, deckAt } from './Neon.js';
import { buildDistrict, jumpGround, ARENA_AT } from './District.js';
import { createCity } from './City.js';
import { EDGE, districtAt } from './Layout.js';
import { trex } from './Trex.js';
import { createJumps, rampAt } from './Jumps.js';
import { height, hill, lift } from './Mountains.js';

// LEGO city: grey studded baseplate, roads with crosswalks, modular-style buildings, street
// furniture, parked cars, a yellow ramp, a loop-de-loop, and a bridge over the pond.
// Colliders are boxes { minX, maxX, minZ, maxZ, top } on the XZ plane.

const RAMP = { minX: -7, maxX: 7, minZ: 28, maxZ: 44, height: 8 };
const RAMP_SLOPE = RAMP.height / (RAMP.maxZ - RAMP.minZ);
// The middle of the bridge is raised open: a leap from g0 to g1, lip metres high.
const BRIDGE = { z: -60, halfW: 8, x0: 102, x1: 122, g0: 140, g1: 160, x2: 178, x3: 198, top: 9, lip: 13 };
const BRIDGE_UP = BRIDGE.top / (BRIDGE.x1 - BRIDGE.x0);
const LOOP = { cx: -30, cz: -60, R: 18 };
const RING = { x: 36, z: -60 };

// [x, z, width, depth, storeys, wall colour, trim colour, roof colour, awning colour]
const BUILDINGS = [
  [-23, 23, 22, 22, 3, 'tan', 'white', 'dark', 'yellow'],
  [23, 23, 22, 22, 4, 'sand', 'white', 'blue', 'red'],
  [-23, -23, 22, 22, 3, 'brick', 'white', 'dark', 'green'],
  [23, -23, 22, 22, 2, 'white', 'grey', 'brick', 'blue'],
  [-86, -36, 24, 28, 4, 'brick', 'tan', 'blue', 'yellow'],
  [-86, 0, 24, 28, 3, 'lime', 'white', 'dark', 'red'],
  [-86, 36, 24, 28, 5, 'tan', 'brown', 'brick', 'green'],
  [86, -30, 24, 28, 3, 'white', 'blue', 'dark', 'red'],
  [86, 6, 24, 28, 5, 'brick', 'white', 'blue', 'yellow'],
  [86, 40, 24, 28, 3, 'sand', 'white', 'brown', 'orange'],
  [-42, -88, 30, 22, 4, 'sand', 'white', 'dark', 'red'],
  [-6, -88, 30, 22, 3, 'tan', 'brown', 'brick', 'blue'],
  [30, -88, 30, 22, 5, 'white', 'grey', 'blue', 'yellow'],
  [66, -88, 30, 22, 3, 'brick', 'tan', 'dark', 'green'],
  [-42, 88, 30, 22, 3, 'white', 'blue', 'brick', 'orange'],
  [-6, 88, 30, 22, 4, 'brick', 'white', 'dark', 'yellow'],
  [30, 88, 30, 22, 3, 'tan', 'white', 'blue', 'red'],
  [66, 88, 30, 22, 4, 'sand', 'white', 'brown', 'green'],
];

function building(kit, [cx, cz, w, d, storeys, wall, trim, roof, awning]) {
  const H = 7;
  kit.box('dark', cx, 0, cz, w + 2, 0.6, d + 2);
  // Four faces: (normal, centre offset, face width)
  const faces = [[0, 1, d / 2, w], [0, -1, d / 2, w], [1, 0, w / 2, d], [-1, 0, w / 2, d]];
  for (let L = 0; L < storeys; L++) {
    const y = 0.6 + L * H;
    const body = L === 0 ? trim : wall;
    kit.box(body, cx, y, cz, w, H - 0.8, d);
    kit.box(L === 0 ? wall : trim, cx, y + H - 0.8, cz, w + 1.2, 0.8, d + 1.2);
    faces.forEach(([nx, nz, off, fw]) => {
      const at = (u, out, yy, color, bw, bh, bd) => kit.box(color,
        cx + nx * (off + out) + (nz ? u : 0), yy, cz + nz * (off + out) + (nx ? u : 0),
        nx ? bd : bw, bh, nx ? bw : bd);
      const n = Math.floor((fw - 2) / 5);
      for (let i = 0; i < n; i++) {
        const u = (i - (n - 1) / 2) * 5;
        const door = L === 0 && i === Math.floor(n / 2);
        const wy = door ? y : y + 1.4;
        const wh = door ? 4.8 : 3.4;
        at(u, 0.15, wy, trim === 'white' && L === 0 ? 'dark' : 'white', 3.4, wh + 0.5, 0.3);
        if (!door && L > 0) {
          // Lintel with a keystone, plus shutters or a flower box on alternate floors.
          at(u, 0.55, wy + wh + 0.35, trim, 3.8, 0.45, 0.7);
          at(u, 0.75, wy + wh + 0.35, awning, 0.7, 0.7, 0.6);
          if (L % 2) [-2.05, 2.05].forEach((s) => at(u + s, 0.25, wy + 0.25, awning, 0.6, wh, 0.35));
          else {
            at(u, 0.95, wy, 'brown', 3, 0.6, 0.8);
            [-1, 0, 1].forEach((s) => at(u + s, 0.95, wy + 0.6, s ? 'green' : awning, 0.8, 0.6, 0.7));
          }
        }
        at(u, 0.35, wy + 0.25, door ? 'brown' : (L === 0 ? 'lamp' : 'glass'), 2.6, wh, 0.3);
        if (!door) {
          at(u, 0.55, wy + 0.25, 'white', 0.2, wh, 0.2);
          at(u, 0.6, wy - 0.4, trim, 4, 0.5, 1);
        }
      }
      if (L === 0) {
        at(0, 0.45, y + H - 1.6, 'dark', fw - 1, 1.1, 0.4);                     // shop sign band
        for (let u = -fw / 2 + 3; u < fw / 2 - 2; u += 2.4) at(u, 0.75, y + H - 1.35, u % 4.8 ? 'white' : awning, 1.4, 0.6, 0.3);
        for (let u = -fw / 2 + 1; u < fw / 2; u += 2) {
          at(u, 1.2, y + 5.2, Math.round((u + fw / 2) / 2) % 2 ? 'white' : awning, 2, 0.6, 2.4);
        }
      } else {
        at(-fw / 2 + 0.6, 0.2, y, trim, 1.2, H - 0.8, 1);
        at(fw / 2 - 0.6, 0.2, y, trim, 1.2, H - 0.8, 1);
      }
      for (let u = -fw / 2 + 1; u < fw / 2; u += 1.8) at(u, 0.75, y + H - 1.35, trim, 0.8, 0.55, 0.5);   // cornice teeth
    });
  }
  // Roof: studded deck, parapet and a pitched crown.
  const top = 0.6 + storeys * H;
  kit.brick(roof, cx, top, cz, w - 2, 1.2, d - 2);
  kit.box(trim, cx, top, cz + d / 2, w + 1.2, 2.2, 1);
  kit.box(trim, cx, top, cz - d / 2, w + 1.2, 2.2, 1);
  kit.box(trim, cx + w / 2, top, cz, 1, 2.2, d);
  kit.box(trim, cx - w / 2, top, cz, 1, 2.2, d);
  // Corner posts with caps, and chimneys.
  [-1, 1].forEach((sx) => [-1, 1].forEach((sz) => {
    kit.box(wall, cx + sx * w / 2, top, cz + sz * d / 2, 1.8, 3.2, 1.8);
    kit.box('white', cx + sx * w / 2, top + 3.2, cz + sz * d / 2, 2.2, 0.5, 2.2);
  }));
  [-1, 1].forEach((s) => {
    kit.box('brick', cx + s * (w / 2 - 2.5), top + 1.2, cz - d / 2 + 2.5, 1.8, 3.6, 1.8);
    kit.box('dark', cx + s * (w / 2 - 2.5), top + 4.8, cz - d / 2 + 2.5, 2.2, 0.5, 2.2);
  });
  if (storeys > 2) {
    for (let i = 0; i < 3; i++) kit.brick(roof, cx, top + 1.2 + i * 1.6, cz, w - 8 - i * 4, 1.6, d - 8 - i * 4);
  } else {
    kit.box('grey', cx - 4, top + 1.2, cz, 5, 2.5, 5);
    kit.cyl('dark', cx + 5, top + 3, cz - 3, 1.2, 4);
  }
}

// Roads are smooth grey tile, as in the mock screenshots; everything else is studded baseplate.
const ROAD = 0x5b6067;

function tree(kit, x, z) {
  kit.cyl('brown', x, 3, z, 0.8, 6);
  kit.cyl('brown', x, 0.4, z, 1.3, 0.8);   // root flare
  // Round leaf plates, stepped and a little off centre, with loose sprigs around the edge.
  [[0, 5.6, 0, 3.3, 'leaf'], [0.4, 7.2, -0.3, 3.8, 'green'], [-0.3, 8.8, 0.3, 3, 'leaf'], [0.2, 10.3, 0, 2, 'fern'], [0, 11.5, 0, 0.9, 'fern']]
    .forEach(([dx, y, dz, r, c]) => kit.cyl(c, x + dx, y, z + dz, r, 1.6));
  [[3.4, 7, 1], [-3, 8.4, -1.6], [1, 8.6, 3], [-1.4, 6.2, -3.2], [2, 10, -1.2]].forEach(([dx, y, dz]) => {
    kit.brick('fern', x + dx, y, z + dz, 1.8, 1, 1.8);
  });
}

function lamp(kit, x, z) {
  kit.cyl('white', x, 0.5, z, 1, 1);
  kit.cyl('white', x, 5, z, 0.35, 9);
  kit.cyl('lamp', x, 10.2, z, 0.9, 1.4);
  kit.cyl('white', x, 11.2, z, 1.1, 0.5);
  kit.stud('white', x, 11.65, z);
  kit.cyl('dark', x, 1.3, z, 0.6, 0.6);
  kit.cyl('dark', x, 9.4, z, 0.6, 0.3);
}

function minifig(kit, x, z, shirt) {
  spare(x, z);
  [-0.5, 0.5].forEach((s) => kit.box('blue', x + s, 0.3, z, 0.9, 1.8, 0.9));
  kit.box(shirt, x, 2.1, z, 2.2, 1.9, 1.2);
  [-1.35, 1.35].forEach((s) => kit.box(shirt, x + s, 2.4, z, 0.5, 1.5, 0.7));
  kit.cyl('yellow', x, 4.7, z, 0.75, 1.3);
  kit.cyl('brown', x, 5.5, z, 0.85, 0.45);                     // hair
  kit.box('brown', x, 4.2, z - 0.65, 1.4, 1.3, 0.35);
  kit.stud('brown', x, 5.85, z);
  [-0.28, 0.28].forEach((s) => kit.box('black', x + s, 4.75, z + 0.73, 0.18, 0.25, 0.1));   // eyes
  kit.box('black', x, 4.3, z + 0.73, 0.55, 0.12, 0.1);         // smile
  [-1.35, 1.35].forEach((s) => kit.box('yellow', x + s, 1.95, z, 0.45, 0.45, 0.55));        // hands
  kit.box('black', x, 2.05, z, 2.25, 0.3, 1.25);               // belt
  kit.box('white', x, 3.2, z + 0.62, 0.5, 0.7, 0.06);
}

// Chequered line, two towers, a banner and a gold trophy over the z = 60 road.
function finishLine(kit, x, z) {
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 8; j++) kit.box((i + j) % 2 ? 'black' : 'white', x - 2 + i * 2, 0.32, z - 7 + j * 2, 2, 0.1, 2);
  [-9, 9].forEach((dz) => { for (let h = 0; h < 8; h++) kit.brick(h % 2 ? 'white' : 'red', x, h * 2, z + dz, 2, 2, 2); });
  kit.brick('blue', x, 16, z, 2, 2.4, 20);
  kit.cyl('yellow', x, 19, z, 0.7, 1.6);
  kit.cyl('yellow', x, 22, z, 2.2, 4);
  [-2.8, 2.8].forEach((dz) => kit.box('yellow', x, 21, z + dz, 0.6, 2.6, 0.6));
}

export function createWorld(scene) {
  const colliders = [];
  const solid = (x, z, w, d, top) =>
    colliders[colliders.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, top }) - 1];

  const ground = (color, x, z, w, d, y, h = 1) => {
    const tex = createStudTexture(color);
    tex.repeat.set(w / S, d / S);
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d),
      groundDetail(new THREE.MeshStandardMaterial(color === ROAD ? { color: 0x666c74, roughness: 0.6 } : { map: tex, roughness: 0.75 }),
        ...(color === ROAD ? [0.16, 0.3] : [])));
    m.position.set(x, y - h / 2, z);
    m.receiveShadow = true;
    scene.add(m);
  };
  buildDistrict(scene, { building, tree, lamp, minifig, ground, solid });
  ground(0xb9bdc0, 0, 0, 224, 224, 0);
  // Grass verges and the green park by the start.
  [[-37, 36, 6, 30], [37, -36, 6, 30], [0, -112, 200, 16], [0, 112, 200, 16]]
    .forEach(([x, z, w, d]) => ground(0x3f9b3f, x, z, w, d, 0.15));
  // Roads: outer ring plus a central cross.
  [[0, -60, 204, 16], [0, 60, 136, 16], [-60, 0, 16, 104], [60, 0, 16, 104], [0, 0, 16, 104], [-30, 0, 44, 16], [30, 0, 44, 16]]
    .forEach(([x, z, w, d]) => ground(ROAD, x, z, w, d, 0.3));

  const kit = createKit();
  const y = 0.3;
  // Lane dashes.
  for (let t = -96; t <= 96; t += 10) {
    if ([-60, 0, 60].some((c) => Math.abs(t - c) < 14)) continue;
    if (Math.abs(t - LOOP.cx) > 20) kit.box('white', t, y, -60, 5, 0.1, 0.7);
    kit.box('white', t, y, 60, 5, 0.1, 0.7);
    if (Math.abs(t) < 52) {
      kit.box('white', t, y, 0, 5, 0.1, 0.7);
      kit.box('white', -60, y, t, 0.7, 0.1, 5);
      kit.box('white', 60, y, t, 0.7, 0.1, 5);
      if (t < 16) kit.box('white', 0, y, t, 0.7, 0.1, 5);
    }
  }
  // Zebra crossings on every approach to each junction.
  [-60, 0, 60].forEach((jx) => [-60, 0, 60].forEach((jz) => {
    for (let o = -6; o <= 6; o += 3) {
      if (Math.abs(jx) < 60 || Math.sign(jx) > 0) kit.box('white', jx - 12, y, jz + o, 5, 0.12, 1.5);
      if (Math.abs(jx) < 60 || Math.sign(jx) < 0) kit.box('white', jx + 12, y, jz + o, 5, 0.12, 1.5);
      if (Math.abs(jz) < 60 || Math.sign(jz) > 0) kit.box('white', jx + o, y, jz - 12, 1.5, 0.12, 5);
      if (Math.abs(jz) < 60 || Math.sign(jz) < 0) kit.box('white', jx + o, y, jz + 12, 1.5, 0.12, 5);
    }
  }));

  // Three central plots hold real LEGO set buildings; the simple ones stay if loading fails.
  const sets = ['detective', 'bank', 'station'];
  BUILDINGS.forEach((b, i) => {
    const [x, z, w, d, storeys] = b;
    const name = sets[i];
    const c = solid(x, z, w, d, name ? 34 : storeys * 7 + 2);
    if (!name) return building(kit, b);
    const own = createKit(), g = new THREE.Group();
    building(own, b);
    own.build(g);
    scene.add(g);
    c.obj = g;
    loadModel(name, w, d, z > 0 ? Math.PI : 0).then((mesh) => {
      g.clear();
      mesh.position.set(x, 0.3, z);
      castCoarsely(mesh);
      g.add(mesh);
    }).catch((e) => console.warn(e));
  });

  [[-42, 42], [-42, 30], [42, -42], [42, -30], [-72, -56], [72, 56], [-72, 20], [72, -12], [-70, -110], [-20, -110],
    [20, -110], [70, -110], [-70, 110], [20, 110], [70, 110], [110, -30], [110, 30], [-110, 0]]
    .forEach(([x, z]) => { tree(kit, x, z); solid(x, z, 3, 3, 10); });
  [[-10, -10], [10, -10], [-10, 10], [10, 10], [-10, 50], [10, -50], [-50, 10], [50, -10], [-70, 70], [70, -70], [50, 50], [-50, -50]]
    .forEach(([x, z]) => { lamp(kit, x, z); solid(x, z, 2, 2, 10); });
  [[-11, 16, 'red'], [11, 34, 'green'], [-11, -36, 'orange'], [36, 10, 'blue'], [-34, 10, 'red'], [-70, 14, 'lime'],
    [70, -46, 'orange'], [14, -11, 'purple'], [-44, 46, 'red'], [44, 46, 'white']]
    .forEach(([x, z, c]) => { minifig(kit, x, z, c); solid(x, z, 2, 2, 6); });

  // Ramp: studded yellow wedge with blue sides.
  const steps = 16, len = (RAMP.maxZ - RAMP.minZ) / steps, w = RAMP.maxX - RAMP.minX;
  const pitch = -Math.atan(RAMP_SLOPE);
  const run = Math.hypot(RAMP.maxZ - RAMP.minZ, RAMP.height);
  kit.box('yellow', 0, RAMP.height / 2 - 0.5, (RAMP.minZ + RAMP.maxZ) / 2, w, 0.5, run, pitch);
  for (let i = 0; i < steps; i++) {
    const z = RAMP.minZ + (i + 0.5) * len;
    const h = (z - RAMP.minZ) * RAMP_SLOPE;
    for (let x = -6; x <= 6; x += S) kit.stud('yellow', x, h + 0.2, z, pitch);
    [-1, 1].forEach((s) => kit.box('blue', s * (w / 2 - 0.5), 0, z, 1, Math.max(0.2, h - 0.5), len));
  }

  // Loop track: studded yellow segments around the circle.
  const segs = 56, seg = (2 * Math.PI * (LOOP.R + 0.8)) / segs;
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const at = (r) => [LOOP.cx + r * Math.sin(a), LOOP.R - r * Math.cos(a)];
    const [x, yy] = at(LOOP.R + 0.8);
    const zz = LOOP.cz + (a / (Math.PI * 2) - 0.5) * 0.5;
    kit.box('yellow', x, yy - 0.7, zz, seg + 0.4, 1.4, 13, 0, 0, a);
    const [sx, sy] = at(LOOP.R);
    [-5, -3, 3, 5].forEach((dz) => kit.stud('yellow', sx, sy, zz + dz, 0, 0, a));
    const [rx, ry] = at(LOOP.R - 0.6);
    [-6.6, 6.6].forEach((dz) => kit.box('orange', rx, ry - 0.9, zz + dz, seg + 0.4, 1.8, 0.8, 0, 0, a));
  }

  // Bridge: two stepped studded approaches and a deck over the water.
  const bl = BRIDGE.x1 - BRIDGE.x0, tilt = Math.atan(BRIDGE_UP), slant = Math.hypot(bl, BRIDGE.top);
  kit.box('red', (BRIDGE.x0 + BRIDGE.x1) / 2, BRIDGE.top / 2 - 1, BRIDGE.z, slant, 1, 16, 0, 0, tilt);
  kit.box('red', (BRIDGE.x2 + BRIDGE.x3) / 2, BRIDGE.top / 2 - 1, BRIDGE.z, slant, 1, 16, 0, 0, -tilt);
  const rise = BRIDGE.lip - BRIDGE.top;
  [[BRIDGE.x1, BRIDGE.g0, 1], [BRIDGE.g1, BRIDGE.x2, -1]].forEach(([a, b, dir]) => {
    const len = b - a, angle = dir * Math.atan(rise / len);
    kit.box('orange', (a + b) / 2, (BRIDGE.top + BRIDGE.lip) / 2 - 1, BRIDGE.z, Math.hypot(len, rise), 1, 16, 0, 0, angle);
    [-8.4, 8.4].forEach((dz) => kit.box('yellow', (a + b) / 2, (BRIDGE.top + BRIDGE.lip) / 2, BRIDGE.z + dz, Math.hypot(len, rise), 1.6, 1, 0, 0, angle));
  });
  // Towers that hold the two leaves up.
  [BRIDGE.x1, BRIDGE.x2].forEach((x) => [-10, 10].forEach((dz) => kit.box('blue', x, 0, BRIDGE.z + dz, 3, 20, 3)));
  [130, 170].forEach((x) => [-6, 6].forEach((dz) => kit.box('grey', x, 0, BRIDGE.z + dz, 4, BRIDGE.top - 1.2, 3)));
  trex(kit, 43, -26, 0.7);
  solid(43, -26, 8, 22, 19);
  finishLine(kit, -16, 60);
  [51, 69].forEach((z) => solid(-16, z, 2, 2, 16));
  kit.build(scene);
  const jumps = createJumps(scene, colliders);
  const city = createCity(scene, colliders);
  const highways = buildHighways(scene, colliders);

  // A small car, solid and smashable like the rest.
  const park = (type, color, x, z, deg, scale = 1) => {
    const g = new THREE.Group();
    buildModel(g, type, color);
    g.position.set(x, 0.3, z);
    g.rotation.y = (deg * Math.PI) / 180;
    g.scale.setScalar(scale);
    scene.add(g);
    const side = Math.abs(deg) % 180 === 90;
    solid(x, z, (side ? 15 : 9) * scale, (side ? 9 : 15) * scale, 7 * scale).obj = g;
  };
  // Traffic jam on the west road: taxis nose to tail around a red truck.
  [[-63, -22, 15], [-56, -28, -30], [-64, -34, -5], [-57, -40, 60]].forEach(([x, z, deg]) => park('taxi', 'yellow', x, z, deg, 0.7));
  park('fire', undefined, -58, -50, 20, 0.8);
  // Row of bright cars to jump over beyond the ramp.
  [['red', -7], ['blue', 0], ['lime', 7]].forEach(([c, x]) => park('taxi', c, x, 51, 0, 0.6));

  // Parked cars: solid, so driving into one bursts bricks.
  [['garbage', undefined, -30, -4.5, 90], ['fire', undefined, 30, 4.5, -90], ['logger', undefined, -60, 30, 0],
    ['police', undefined, 60, -30, 180], ['monster', 'red', 22, 71, 90], ['flatbed', undefined, -28, 49, 90], ['dozer', undefined, 4.5, -36, 0]]
    .forEach((car) => park(...car));

  // y: how high the asker is. A raised road only carries what is already up at its height.
  function groundAt(x, z, y) {
    const deck = y === undefined ? 0 : deckAt(x, z);
    if (deck && y >= deck - 2.5) return deck;
    const peak = height(x, z) || sfHeight(x, z);
    if (peak) return peak;
    const big = rampAt(x, z);
    if (big) return big.y;
    const jump = jumpGround(x, z);
    if (jump) return jump.y;
    if (x >= RAMP.minX && x <= RAMP.maxX && z >= RAMP.minZ && z <= RAMP.maxZ) return (z - RAMP.minZ) * RAMP_SLOPE;
    if (Math.abs(z - BRIDGE.z) <= BRIDGE.halfW) {
      if (x >= BRIDGE.x0 && x < BRIDGE.x1) return (x - BRIDGE.x0) * BRIDGE_UP;
      const rise = (BRIDGE.lip - BRIDGE.top) / (BRIDGE.g0 - BRIDGE.x1);
      if (x >= BRIDGE.x1 && x <= BRIDGE.g0) return BRIDGE.top + (x - BRIDGE.x1) * rise;
      if (x >= BRIDGE.g1 && x <= BRIDGE.x2) return BRIDGE.top + (BRIDGE.x2 - x) * rise;
      if (x > BRIDGE.x2 && x <= BRIDGE.x3) return (BRIDGE.x3 - x) * BRIDGE_UP;
    }
    return 0;
  }

  return { colliders, groundAt, hill: (x, z, y) => (y !== undefined && deckAt(x, z) && y >= deckAt(x, z) - 2.5 ? { h: deckAt(x, z) } : sfHeight(x, z) ? { h: sfHeight(x, z) } : hill(x, z)), highways, lift, lanes: city.lanes, drivable: city.drivable, districtAt, runway: city.runway, runway2: city.runway2, edge: EDGE, tallest: 105, isWater: city.isWater, waterSpot: city.waterSpot, roadPoint: city.roadPoint, findPlace: city.findPlace, city, jumps, rampAt, loop: LOOP, ring: RING, finish: { x: -16, z: 60 }, bridge: BRIDGE, arena: ARENA_AT };
}
