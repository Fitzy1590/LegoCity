import { Group } from 'three';
import { MACHINES } from './Machines.js';
import { EVERYDAY } from './Everyday.js';
import { SKIES } from './Skies.js';
import { TANKS } from './Tank.js';
import { MORE_TANK_MODELS } from './MoreTanks.js';
import { MILITARY } from './Military.js';
import { rescue, lunar, stealth, courier } from './Rescue.js';
import { FUN } from './Fun.js';
import { b737, b747, a380, orion } from './Jets.js';
import { bus, bendybus } from './Bus.js';
import { bouncy } from './Bouncy.js';
import { withRolling, createKit, roll as rollOn } from '../gfx/Kit.js';
import { addRolling, CLEATS } from '../gfx/Wheels.js';
import { loadModel } from '../gfx/LDraw.js';
import { PALETTE } from '../gfx/LegoMaterials.js';
import { TRUCKS } from './Trucks.js';
import { plane } from './Plane.js';
import { BOAT_MODELS } from './Boats.js';
import { TESLAS } from './Teslas.js';
import { HAULER_MODELS } from './Haulers.js';
import { RACERS } from './Racers.js';
import { propPlane, jet, airliner, seaplane, motorbike } from './Planes.js';
import { custom } from './Custom.js';
import { JAM } from './MonsterJam.js';
import { DRAGON_MODELS } from './Dragons.js';
import { batmobile, heli, xwing, tie, falcon } from './Ships.js';

// Brick vehicle models. All face +z, ground at y 0, about 9 wide and 16 long.

function glassCab(kit, color, z, y, w, len) {
  kit.box('glass', 0, y, z, w - 0.6, 2.4, len);
  [-1, 1].forEach((sx) => [-1, 1].forEach((sz) =>
    kit.box(color, sx * (w / 2 - 0.4), y, z + sz * (len / 2 - 0.3), 0.7, 2.4, 0.7)));
  kit.brick(color, 0, y + 2.4, z - 0.2, w, 0.8, len - 0.4);
  [-1, 1].forEach((s) => {   // wing mirrors
    kit.box('dark', s * (w / 2 + 0.35), y + 0.5, z + len / 2 - 0.4, 0.7, 0.2, 0.2);
    kit.box(color, s * (w / 2 + 0.85), y + 0.3, z + len / 2 - 0.4, 0.4, 0.8, 0.7);
  });
}

function nose(kit, color, y, z, w) {
  kit.box('grey', 0, y, z, w - 2.6, 1.4, 0.4);
  for (let i = 0; i < 3; i++) kit.box('dark', 0, y + 0.2 + i * 0.4, z + 0.15, w - 3, 0.15, 0.2);
  [-1, 1].forEach((s) => {
    kit.box('lamp', s * (w / 2 - 0.7), y + 0.3, z, 1, 0.9, 0.5);
    kit.box('red', s * (w / 2 - 0.7), y + 0.3, -z, 1, 0.9, 0.5);
  });
  kit.box('grey', 0, y - 0.8, z + 0.2, w + 0.4, 0.8, 1);
  kit.box('grey', 0, y - 0.8, -z - 0.2, w + 0.4, 0.8, 1);
  [-1, 1].forEach((s) => {   // number plates and exhaust tips
    kit.box('white', 0, y - 0.7, s * (z + 0.75), 2.6, 0.6, 0.1);
    kit.box('dark', 0, y - 0.55, s * (z + 0.8), 1.8, 0.25, 0.05);
    kit.cyl('grey', s * 1.9, y - 0.5, -z - 0.8, 0.3, 0.7, 'z');
  });
}

function sports(kit, color = 'red') {
  kit.box('dark', 0, 1.2, 0, 6, 1, 14);
  kit.box(color, 0, 2.2, 0, 8.4, 1.8, 15);
  kit.brick(color, 0, 4, 4.8, 8, 0.6, 4.4);
  kit.brick(color, 0, 4, -5.6, 8, 0.9, 3);
  glassCab(kit, color, -1, 4, 7.4, 5.6);
  nose(kit, color, 2.4, 7.5, 8.4);
  [-1, 1].forEach((s) => kit.box('black', s * 3, 4.9, -7, 0.6, 1.4, 0.8));
  kit.box('black', 0, 6.2, -7.2, 9, 0.5, 1.8);
  [-4.4, 4.4].forEach((x) => [-4.6, 4.6].forEach((z) => {
    kit.wheel(x, 2.2, z, 2.2, 1.8);
    kit.box(color, x, 4.2, z, 2.2, 0.8, 5);
  }));
}

function monster(kit, color = 'blue') {
  kit.box('dark', 0, 4.4, 0, 4, 1.2, 13);
  [-5, 5].forEach((z) => kit.cyl('grey', 0, 3.8, z, 0.6, 10, 'x'));
  [-2.4, 2.4].forEach((x) => [-4.4, 4.4].forEach((z) => kit.cyl('grey', x, 5, z, 0.7, 2.4)));
  kit.box(color, 0, 6, 0, 8, 2.4, 14.5);
  kit.brick(color, 0, 8.4, 4.6, 7.6, 0.8, 4.8);
  glassCab(kit, color, -0.6, 8.4, 7.4, 5);
  [-1, 1].forEach((s) => kit.box(color, s * 3.5, 8.4, -5, 1, 1.4, 4.2));
  for (let i = -1.5; i <= 1.5; i++) kit.cyl('lamp', i * 1.5, 12.4, 0.6, 0.55, 0.9, 'z');
  nose(kit, color, 6.8, 7.3, 8);
  [-6, 6].forEach((x) => [-5.2, 5.2].forEach((z) => {
    kit.wheel(x, 3.8, z, 3.8, 3.2);
    kit.box('grey', x * 0.85, 8, z, 3, 0.8, 6);
  }));
}

function police(kit, color = 'white') {
  sports(kit, 'black');
  [-4.25, 4.25].forEach((x) => kit.box(color, x, 2.3, -0.8, 0.2, 1.6, 5.4));
  kit.brick(color, 0, 7.2, -1.2, 6, 0.3, 3.6);
  kit.box('blue', -1.4, 7.8, -1.2, 2.4, 0.9, 1.2);
  kit.box('red', 1.4, 7.8, -1.2, 2.4, 0.9, 1.2);
}

// Fire engine: tall red body, grey shutters and a roof ladder.
function fire(kit, color = 'red') {
  kit.box('dark', 0, 1.6, 0, 6, 1.2, 16);
  kit.box('white', 0, 2.8, 0, 8.6, 0.8, 17);
  kit.box(color, 0, 3.6, -2.8, 8.4, 5, 11);
  [-4.25, 4.25].forEach((x) => [-6, -2.4, 1].forEach((z) => kit.box('grey', x, 4.2, z, 0.2, 3.6, 2.8)));
  kit.brick(color, 0, 8.6, -2.8, 8, 0.6, 11);
  kit.box(color, 0, 3.6, 5.8, 8.4, 2.4, 5.4);
  glassCab(kit, color, 5.8, 6, 8.2, 5.2);
  nose(kit, color, 3.8, 8.6, 8.4);
  [-1.6, 1.6].forEach((x) => kit.box('grey', x, 9.8, -2.8, 0.5, 0.5, 12));
  for (let z = -8; z <= 2.6; z += 1.5) kit.box('grey', 0, 9.9, z, 3.6, 0.3, 0.4);
  kit.box('blue', -2.4, 9.3, 5.6, 1.8, 0.9, 1.2);
  kit.box('blue', 2.4, 9.3, 5.6, 1.8, 0.9, 1.2);
  [-4.4, 4.4].forEach((x) => [-5.4, 5.6].forEach((z) => kit.wheel(x, 2.5, z, 2.5, 2)));
}

// Yellow wheeled excavator: cab, engine deck, two-part arm and black bucket.
function digger(kit, color = 'yellow') {
  kit.box('dark', 0, 2, 0, 6.4, 1.4, 14);
  kit.brick(color, 0, 3.4, -1.5, 8.4, 2.6, 10);
  kit.box('black', 0, 3.6, -6.9, 8.6, 1, 0.8);
  glassCab(kit, 'black', 1.4, 6, 4.6, 4.4);
  kit.cyl('orange', 0, 10, 1.4, 0.7, 1);
  kit.box(color, 2.9, 8, 2.4, 1.4, 1.4, 10, -0.75);
  kit.box(color, 2.9, 9.2, 8.2, 1.2, 1.2, 7, 0.65);
  kit.box('black', 2.9, 4.4, 11, 3.8, 2.8, 2.6);
  for (let x = 1.6; x <= 4.2; x += 1.3) kit.box('grey', x, 3.6, 11.9, 0.5, 0.9, 0.8);
  [-4.6, 4.6].forEach((x) => [-4.4, 4.4].forEach((z) => kit.wheel(x, 3, z, 3, 2.4)));
}

// Green garbage truck: cab up front, ribbed studded hopper behind.
function garbage(kit, color = 'green') {
  kit.box('dark', 0, 1.8, 0, 6, 1.2, 17);
  kit.brick(color, 0, 3, -3, 8.6, 7.6, 10);
  [-4.4, 4.4].forEach((x) => [-6.5, -3.5, -0.5].forEach((z) => kit.box('lime', x, 3.6, z, 0.2, 6.2, 0.6)));
  kit.box(color, 0, 3, 5.6, 8.4, 2.6, 5.6);
  glassCab(kit, color, 5.6, 5.6, 8.2, 5.4);
  nose(kit, color, 3.2, 8.4, 8.4);
  [-2.4, 2.4].forEach((x) => kit.cyl('orange', x, 9.4, 5.4, 0.7, 1.2));
  [-4.4, 4.4].forEach((x) => [-5.6, -1, 5.6].forEach((z) => kit.wheel(x, 2.4, z, 2.4, 2)));
}

export const MODELS = { ...RACERS, ...TESLAS, ...HAULER_MODELS, ...TANKS, ...MORE_TANK_MODELS, ...MILITARY, ...MACHINES, ...EVERYDAY, ...SKIES, rescue, lunar, stealth, courier, ...FUN, b737, b747, a380, orion, bus, bendybus, bouncy, red: sports, monster, police, fire, digger, garbage, plane, prop: propPlane, jet, airliner, seaplane, motorbike, custom, batmobile, heli, xwing, tie, falcon, ...TRUCKS, ...JAM, ...BOAT_MODELS, ...DRAGON_MODELS };
// Real set models (LDraw) that replace the simple ones once loaded: [set, yaw that turns the nose
// to +z, colour groups that are bodywork, default paint].
const LDRAW = {
  // The sports set is black; the hero car is painted red.
  red: ['sports', 0, [0, 2], 'red'], purple: ['sports', 0, [0, 2], 'purple'],
  police: ['police', -Math.PI / 2, [2]], fire: ['fire', Math.PI / 2, [3]], digger: ['digger', 0, [1]],
  garbage: ['garbage', -Math.PI / 2, [4, 6]], dozer: ['dozer', 0, [5]], snowplough: ['snowplough', 0, [6]],
  logger: ['logger', 0, [4]], flatbed: ['flatbed', 0, [5]],
};

// Empties a vehicle group and frees what was made just for it, or memory grows with every switch.
// Set model shapes and kit shapes are shared and kept.
function release(group) {
  group.traverse((o) => {
    if (o.isInstancedMesh) o.dispose();
    else if (o.geometry?.type === 'PlaneGeometry') {
      o.geometry.dispose();
      o.material.map?.dispose();
      o.material.dispose();
    }
  });
  group.clear();
}

// Loads every set model ahead of time and draws each once, too small to see, one at a time, so
// picking that vehicle later does not have to prepare it.
export async function primeModels(scene) {
  if ((navigator.deviceMemory || 4) < 4) return;
  const frame = () => new Promise(requestAnimationFrame);
  for (const [set, yaw] of new Map(Object.values(LDRAW).map((r) => [r[0], r])).values()) {
    try {
      const mesh = await loadModel(set, 10, 16, yaw);
      mesh.scale.setScalar(1e-4);
      mesh.frustumCulled = false;
      scene.add(mesh);
      await frame();
      await frame();
      scene.remove(mesh);
    } catch (e) { console.warn(e); }   // offline and uncached: it loads when picked
    for (let i = 0; i < 20; i++) await frame();
  }
}

// Parts that sit still until the action moves its own copy (fx/Actions.js hides these meanwhile).
const REST = {
  robot(kit) {
    [-5.2, 5.2].forEach((x) => { kit.box('grey', x, 6.4, 0, 1.8, 6, 1.8); kit.box('red', x, 4.3, 0, 2.8, 2.6, 2.8); });
  },
  crane(kit, paint) {   // the jib, folded forward over the cab
    [-1, 1].forEach((x) => kit.box(paint, x, 12.4, 2, 0.7, 0.7, 20));
    for (let z = -6; z <= 10; z += 3) kit.box('dark', x0, 12.8, z, 2.4, 0.4, 0.4);
    kit.box('dark', x0, 10, -5, 1.6, 2.8, 1.6);
  },
  miningtruck(kit, paint) {   // the empty tray
    kit.box(paint, x0, 7.6, -3, 13, 1, 12);
    [-6.5, 6.5].forEach((x) => kit.box(paint, x, 8.6, -3, 1, 4, 12));
    kit.box(paint, x0, 8.6, 3, 13, 5, 1);
  },
  garbage(kit) {   // the compactor body behind the cab
    kit.box('lime', x0, 1.9, -3.4, 5.4, 4.8, 8.6);
    kit.box('dark', x0, 6.7, -3.4, 5.8, 0.5, 9);
  },
};
const x0 = 0;
function rest(group, type, color) {
  if (!REST[type]) return;
  const kit = createKit({ layered: true }), own = new Group();
  own.userData.rest = true;
  REST[type](kit, color || 'yellow');
  kit.build(own);
  group.add(own);
}

// Running cleats over the tracks of the crawler set models.
function cleats(group, set) {
  if (!CLEATS[set]) return;
  const [x, len, h, w, z] = CLEATS[set];
  withRolling(true, () => {
    const kit = createKit();
    [-x, x].forEach((px) => kit.track(px, 0.05, len, h, w, z));
    kit.build(group);
  });
}

// Builds the named model into group. color (a palette key) repaints the bodywork.
export function buildModel(group, type, color, { roll = false } = {}) {
  release(group);
  withRolling(roll, () => {
    const kit = createKit({ layered: true });
    (MODELS[type] || sports)(kit, color || (type === 'purple' ? 'purple' : undefined), group);
    kit.build(group);
  });
  rest(group, type, color);
  const real = LDRAW[type];
  const token = (group.userData.token = Symbol());
  if (!real) return;
  const [set, yaw, body, stock] = real;
  const rgb = PALETTE[color || stock];
  const paint = rgb === undefined ? undefined : Object.fromEntries(body.map((i) => [i, rgb]));
  loadModel(set, 10, 16, yaw, paint).then((mesh) => {
    if (group.userData.token !== token) return;   // another vehicle was picked meanwhile
    release(group);
    group.add(mesh);
    if (roll) {
      addRolling(group, mesh, set);
      cleats(group, set);
      rollOn(group, 0, 0);
    }
    rest(group, type, color);
  }).catch((e) => console.warn(e));               // offline and uncached: keep the simple model
}
