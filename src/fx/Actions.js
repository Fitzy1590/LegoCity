import { RACE_SPECS } from '../vehicle/Racers.js';
import { DRAGON_TYPES } from '../vehicle/Dragons.js';
import { MORE_TANKS } from '../vehicle/MoreTanks.js';
import { HAULERS } from '../vehicle/HaulerList.js';
import * as THREE from 'three';
import { FX, TRICKS } from './Sound.js';
import { RIGS } from './Rigs.js';
import { EXTRA_RIGS } from './ExtraRigs.js';
import { MACHINE_ACTIONS, MACHINE_RIGS } from './MachineActions.js';
import { createAbilities } from './Abilities.js';
import { createHitch } from '../world/Hitch.js';

// The ACTION button: every vehicle has its own trick, with a sound and an animation.
// spray: where pieces come from and fly, in the vehicle's own space (+z forward), as fractions
// of its half length (z) and its height (y). tilt / shake move the body itself.

const WATER = [0x7fd0ff, 0x2f9be8, 0xd8f3ff];
export const ACTIONS = {
  red: { label: 'NITRO', sound: 'nitro', time: 2.5, boost: true, spray: { from: [0, 0.3, -1], v: [0, 3, -22], colors: [0xc91a09, 0xfe8a18, 0xf2cd37, 0x9bbf2a, 0x0055bf, 0x8a3fc0], shape: 'cube', gravity: 0, rate: 70 } },
  monster: { label: 'JUMP', sound: 'engine', time: 1.2, hop: 48, spray: { from: [0, 0.1, 0], v: [0, 8, 0], wide: 16, colors: [0xd9cdb8, 0x8a6a4a], shape: 'ball' } },
  woolies: { label: 'DELIVER', sound: 'beeper', time: 3.5, spray: { from: [0, 0.7, -1], v: [0, 16, -14], colors: [0xc91a09, 0xf2cd37, 0x9bbf2a, 0xfe8a18, 0xf4f4f4], shape: 'ball', rate: 14, size: 1.7 } },
  tractor: { label: 'HAY', sound: 'gravel', time: 3.8, shake: 0.04, spray: { from: [0, 0.5, -1], v: [0, 16, -12], colors: [0xf2cd37, 0xe0b020, 0xfff0a0], shape: 'log', rate: 24, size: 1.6 } },
  digger: { label: 'DIG', reach: { at: 12, r: 10 }, sound: 'gravel', time: 4, spray: { from: [0, 0.2, 1.1], v: [0, 30, -6], colors: [0x6b3f26, 0x8a5a30, 0x4a4f57], shape: 'cube', size: 1.5 } },
  fire: { label: 'WATER', reach: { at: 22, r: 12 }, sound: 'water', time: 4, spray: { from: [0, 1, 0.4], v: [0, 20, 42], colors: WATER, shape: 'ball', rate: 90, wide: 3, size: 1.5 } },
  police: { label: 'SIREN', sound: 'siren', time: 6, lights: [0xff2030, 0x2060ff] },
  tipper: { label: 'TIP', sound: 'gravel', time: 3.5, spray: { from: [0, 0.6, -1], v: [0, 6, -12], colors: [0x6b3f26, 0x4a4f57, 0x8a5a30], shape: 'cube', rate: 40, size: 1.6 } },
  mixer: { label: 'POUR', sound: 'gravel', time: 3.5, shake: 0.05, spray: { from: [0, 0.6, -1], v: [0, 2, -9], colors: [0x9aa0a6, 0xb9bdc0, 0x7d838a], shape: 'ball', rate: 40, size: 2, wide: 3 } },
  tanker: { label: 'SPRAY', sound: 'water', time: 4, spray: { from: [0, 0.3, -0.4], v: [30, 8, 0], both: true, colors: WATER, shape: 'ball', rate: 90, size: 1.3 } },
  tow: { label: 'HOOK', sound: 'beeper', time: 4, lights: [0xfe8a18, 0xffd040] },
  garbage: { label: 'BINS', reach: { at: -18, r: 11 }, sound: 'gravel', time: 4, shake: 0.04, spray: { from: [0, 1, -0.4], v: [0, 30, -8], colors: [0x287f46, 0x0055bf, 0x9bbf2a], shape: 'cube', rate: 22, size: 1.9 } },
  dozer: { label: 'PUSH', reach: { at: 10, r: 10 }, sound: 'engine', time: 4, boost: true, shake: 0.03, spray: { from: [0, 0.1, 1], v: [20, 14, 8], both: true, colors: [0x8a5a30, 0xd9cdb8, 0x6b3f26], shape: 'cube', rate: 50, size: 1.5 } },
  icecream: { label: 'SCOOPS', sound: 'scoops', time: 4, spray: { from: [0, 1.1, -0.3], v: [0, 24, 0], wide: 18, colors: [0xe4509a, 0xfff0d0, 0x6b3f26, 0x7fd0ff, 0x9bbf2a], shape: 'ball', rate: 18, size: 2.2 } },
  ambulance: { label: 'SIREN', sound: 'heehaw', time: 6, lights: [0xff2030, 0xf4f4f4] },
  logger: { label: 'LOGS', sound: 'gravel', time: 4, spray: { from: [0, 0.9, -0.6], v: [0, 12, -16], colors: [0x6b3f26, 0x8a5a30], shape: 'log', rate: 9, size: 2.4 } },
  flatbed: { label: 'CRATES', sound: 'beeper', time: 3.8, spray: { from: [0, 0.9, -0.6], v: [0, 20, -12], colors: [0xe4cd9e, 0xc98a40], shape: 'cube', rate: 8, size: 3 } },
  snowplough: { label: 'SNOW', sound: 'snow', time: 4, spray: { from: [0, 0.2, 1], v: [24, 18, 10], colors: [0xffffff, 0xdcefff], shape: 'ball', rate: 90, size: 1.6 } },
};
ACTIONS.purple = ACTIONS.red;
// The long haul trucks' buttons, by the action named in vehicle/Haulers.js.
const HAUL = {
  lights: { label: 'BEACONS', sound: 'beeper', time: 4, lights: [0xfe8a18, 0xffd040] },
  crates: ACTIONS.flatbed, hay: ACTIONS.tractor, logs: ACTIONS.logger, spray: ACTIONS.tanker,
  ore: { ...ACTIONS.tipper, spray: { ...ACTIONS.tipper.spray, colors: [0x7d3b23, 0x6b3f26] } },
  grain: { ...ACTIONS.tipper, label: 'POUR', spray: { ...ACTIONS.tipper.spray, colors: [0xf2cd37, 0xe4cd9e], shape: 'ball' } },
  moo: { label: 'MOO', sound: 'beeper', time: 3 },
};
for (const [type, spec] of Object.entries(HAULERS)) ACTIONS[type] = HAUL[spec.action];
// Pull up, kneel to the kerb, open the doors and let brick people hop on and off.
ACTIONS.bus = ACTIONS.bendybus = { label: 'DOORS', sound: 'ding', time: 5, kneel: 0.07 };
// Squash down on the springs, then fly right over the rooftops.
ACTIONS.schoolbus = { label: 'STOP', sound: 'ding', time: 5, kneel: 0.05 };
ACTIONS.taxi = ACTIONS.blackcab = ACTIONS.maxitaxi = ACTIONS.tuktuk = ACTIONS.pedicab = { label: 'PICK UP', sound: 'ding', time: 4.5 };
ACTIONS.tram = { label: 'DING', sound: 'ding', time: 5 };
ACTIONS.mailvan = { label: 'POST', sound: 'jingle', time: 4 };
ACTIONS.scooter = { label: 'PIZZA', sound: 'jingle', time: 3.5 };
ACTIONS.buggy = { label: 'RESCUE', sound: 'beeper', time: 3.5 };
ACTIONS.quad = { label: 'WHEELIE', sound: 'engine', time: 2, boost: true, tilt: -0.45, spray: { from: [0, 0.2, -0.8], v: [0, 9, -16], colors: [0x6b3f26, 0x8a5a30], shape: 'ball', rate: 30, size: 1.4 } };
ACTIONS.balloon = { label: 'FLAME', sound: 'nitro', time: 2.5 };
ACTIONS.airship = { label: 'BANNER', sound: 'jingle', time: 6 };
ACTIONS.hovercraft = { label: 'WHOOSH', sound: 'nitro', time: 2.5, boost: true, spray: { from: [0, 0.1, -1.1], v: [0, 8, -34], wide: 12, colors: [0xf4f4f4, 0x6fc8ff], shape: 'ball', rate: 40, size: 1.6 } };
ACTIONS.saucer = { label: 'BEAM', sound: 'beeper', time: 4 };
ACTIONS.moonbuggy = { label: 'FLOAT', sound: 'jingle', time: 3, float: true };
ACTIONS.robot = { label: 'STOMP', sound: 'gravel', time: 3, squash: true, shake: 0.06 };
ACTIONS.bouncy = { label: 'BOING', sound: 'boing', time: 1, launch: 142, spray: { from: [0, 0.1, 0], v: [0, 4, 0], wide: 26, colors: [0xf2cd37, 0x9bbf2a, 0xf4f4f4], shape: 'ball', rate: 30, size: 1.4 } };
const lasers = (colors) => ({ label: 'LASERS', sound: 'laser', time: 2, spray: { from: [0, 0.5, 1.6], v: [0, 0, 110], colors, shape: 'log', rate: 14, size: 1.8, gravity: 0, wide: 1 } });
ACTIONS.xwing = lasers([0xff2a2a, 0xff8a6a]);
ACTIONS.tie = lasers([0x35ff5a, 0xb0ffb8]);
ACTIONS.falcon = lasers([]);
ACTIONS.custom = { ...ACTIONS.red, label: 'TURBO' };
ACTIONS.batmobile = { ...ACTIONS.red, label: 'JET' };
ACTIONS.heli = { label: 'DROP', sound: 'beeper', time: 2.5, spray: { from: [0, 0.1, 0], v: [0, -4, 0], colors: [0xe4cd9e, 0xc91a09, 0x0055bf], shape: 'cube', rate: 8, size: 2.6 } };
// A barrel roll with a rainbow smoke trail.
ACTIONS.plane = { label: 'ROLL', sound: 'nitro', time: 1.8, roll: true, spray: { from: [0, 0.5, -1.2], v: [0, 0, -30], colors: [0xc91a09, 0xfe8a18, 0xf2cd37, 0x9bbf2a, 0x0055bf, 0x8a3fc0], shape: 'ball', rate: 40, size: 1.1, gravity: 0 } };

['prop', 'jet', 'airliner', 'seaplane', 'glider'].forEach((t) => { ACTIONS[t] = ACTIONS.plane; });
const JET_COLOURS = [0xc91a09, 0xfe8a18, 0xf2cd37, 0x9bbf2a, 0x0055bf, 0x8a3fc0];
ACTIONS.b737 = { label: 'GIFTS', sound: 'jingle', time: 5 };
ACTIONS.b747 = { label: 'RAINBOW', sound: 'nitro', time: 4, spray: { from: [0, 0.3, -0.8], v: [16, 0, -34], wide: 3, both: true, colors: JET_COLOURS, shape: 'ball', rate: 60, size: 2.6, gravity: 0 } };
ACTIONS.a380 = { label: 'PARTY', sound: 'jingle', time: 3.5, spray: { from: [0, 0.7, 0], v: [34, 14, 0], wide: 30, both: true, colors: JET_COLOURS, shape: 'cube', rate: 55, size: 2, gravity: 14 } };
ACTIONS.orion = { label: 'SEARCH', sound: 'beeper', time: 5 };
// Spec vehicles. second: a label for the other round button.
Object.assign(ACTIONS, {
  rescue: { label: 'BOMB', second: 'WINCH', sound: 'water', time: 1.5, bomb: true },
  lunar: { label: 'FLOAT', sound: 'laser', time: 3, float: true },
  stealth: { label: 'CLOAK', sound: 'snow', time: 4, cloak: true, spray: { from: [0, 0.3, -0.6], v: [14, 6, -10], both: true, wide: 16, colors: [0x6c6e68, 0x9aa0a6, 0x4a4f57], shape: 'ball', rate: 70, size: 3.4, gravity: -5 } },
});
ACTIONS.icecream.slick = true;
ACTIONS.icecream.time = 4;
Object.assign(ACTIONS.tractor, { reach: { at: 24, r: 14 }, shake: 0 });
// The silly cars.
Object.assign(ACTIONS, {
  duckcar: { label: 'QUACK', sound: 'quack', time: 5 },
  bananacar: { label: 'PEEL', sound: 'boing', time: 4 },
  hotdogcar: { label: 'SAUCE', sound: 'water', time: 3, spray: { from: [0, 1.2, 0], v: [26, 30, 0], both: true, colors: [0xc91a09, 0xf2cd37], shape: 'ball', rate: 45, size: 1.8 } },
  rocketcar: { label: 'BLAST', sound: 'nitro', time: 3, boost: true, shake: 0.04, spray: { from: [0, 0.5, -1.3], v: [0, 2, -40], colors: [0xfff3b0, 0xffc21c, 0xff7a12, 0xe0300a], shape: 'ball', rate: 100, size: 2.4, gravity: -8 } },
  sharkcar: { label: 'CHOMP', sound: 'water', time: 3.5 },
  bathcar: { label: 'BUBBLES', sound: 'water', time: 4, spray: { from: [0, 0.8, 0], v: [0, 12, 0], wide: 22, colors: [0xffffff, 0xbfe8ff, 0xffd6f0], shape: 'ball', rate: 45, size: 2.2, gravity: -6 } },
  cupcakecar: { label: 'SPRINKLE', sound: 'jingle', time: 4, spray: { from: [0, 1.1, 0], v: [0, 34, 0], wide: 28, colors: [0xe4509a, 0x2f9be8, 0xf2cd37, 0x9bbf2a, 0xfe8a18], shape: 'log', rate: 40, size: 1.1 } },
  snailcar: { label: 'SLIME', sound: 'gravel', time: 4, spray: { from: [0, 0.1, -1.1], v: [0, 2, -3], wide: 4, colors: [0x9bbf2a, 0xc6f06a], shape: 'ball', rate: 30, size: 2.6 } },
});
ACTIONS.motorbike = { label: 'WHEELIE', sound: 'engine', time: 2, boost: true, tilt: -0.5 };

// The monster truck series: each one does its own party trick.
const puff = (from, v, colors, shape, rate, size, gravity) => ({ from, v, colors, shape, rate, size, gravity });
Object.assign(ACTIONS, {
  eltoro: { label: 'SNORT', sound: 'engine', time: 2.5, boost: true, shake: 0.05, spray: puff([0, 0.6, 1.1], [20, 4, 18], [0xffffff, 0xd9d9d9], 'ball', 40, 2, -8) },
  gravedigger: { label: 'SPOOK', sound: 'engine', time: 2.5, shake: 0.03, spray: puff([0, 1, 0], [10, 20, 0], [0x7dff4a, 0x8a3fc0, 0xd8ffc8], 'ball', 40, 2.4, -6) },
  dalmatian: { label: 'WOOF', sound: 'jingle', time: 2.5, hop: 30, spray: puff([0, 1.2, 0], [0, 28, 0], [0xf4f4f4, 0xe4cd9e], 'log', 22, 1.8, 55) },
  megalodon: { label: 'CHOMP', sound: 'water', time: 2.5, tilt: -0.3, shake: 0.06, spray: puff([0, 0.4, 1.3], [0, 14, 30], [0x2f9be8, 0x7fd0ff, 0xffffff], 'ball', 50, 1.6, 55) },
  dragon: { label: 'FIRE', sound: 'nitro', time: 2.5, spray: puff([0, 0.7, 1.3], [0, 4, 55], [0xfff3b0, 0xffc21c, 0xff7a12, 0xe0300a], 'cube', 90, 1.8, -10) },
});

Object.assign(ACTIONS, {
  dino: { label: 'ROAR', sound: 'engine', time: 2.5, hop: 22, shake: 0.07, spray: puff([0, 0.6, 1.4], [6, 8, 34], [0xb6ff5a, 0x35a352, 0xffffff], 'ball', 50, 2, 0) },
  unicorn: { label: 'RAINBOW', sound: 'jingle', time: 3, boost: true, spray: puff([0, 0.8, -1.1], [6, 10, -18], [0xc91a09, 0xfe8a18, 0xf2cd37, 0x9bbf2a, 0x0055bf, 0x8a3fc0], 'ball', 80, 1.8, 6) },
  sheriff: { label: 'SIREN', sound: 'siren', time: 6, lights: [0xff2030, 0x2060ff] },
  firemonster: { label: 'WATER', sound: 'water', time: 2.5, spray: puff([0, 1.1, 0.4], [0, 22, 48], [0x2f9be8, 0x7fd0ff, 0xd8f0ff], 'ball', 110, 1.3, 55) },
});

// The fleet.
const RAINBOW = [0xc91a09, 0xfe8a18, 0xf2cd37, 0x9bbf2a, 0x0055bf, 0x8a3fc0];
Object.assign(ACTIONS, {
  sailboat: { label: 'BIG WIND', sound: 'nitro', time: 3, boost: true, tilt: -0.1, spray: puff([0, 1, -1], [6, 2, 24], [0xffffff, 0xd8f3ff], 'ball', 40, 1.4, 0) },
  gondola: { label: 'SING', sound: 'jingle', time: 2, boost: true, spray: puff([0, 4, 0], [3, 5, 3], [0xff5fa2, 0xffd23e, 0xffffff], 'ball', 0.5) },
  speedboat: { label: 'NITRO', sound: 'nitro', time: 2.5, boost: true, tilt: -0.18, spray: puff([0, 0.3, -1.2], [8, 22, -20], WATER, 'ball', 100, 1.8, 55) },
  jetski: { label: 'JUMP', sound: 'water', time: 1.2, hop: 40, spray: puff([0, 0.1, 0], [30, 16, 0], WATER, 'ball', 90, 1.5, 55) },
  yacht: { label: 'PARTY', sound: 'jingle', time: 4, lights: [0xe4509a, 0x2060ff], spray: puff([0, 1, 0], [20, 30, 0], RAINBOW, 'cube', 60, 1.4, 30) },
  tug: { label: 'STEAM', sound: 'engine', time: 3, shake: 0.03, spray: puff([0, 1.1, -0.5], [4, 18, -4], [0xffffff, 0xd9d9d9], 'ball', 30, 3, -6) },
  fishing: { label: 'FISH', reach: { at: -22, r: 14 }, sound: 'water', time: 2.5, spray: puff([0, 0.5, -1.4], [12, 30, -6], [0xfe8a18, 0x7fd0ff, 0x9bbf2a, 0xe4509a], 'log', 24, 2.2, 55) },
  fireboat: { label: 'WATER', reach: { at: 36, r: 16 }, sound: 'water', time: 4, spray: puff([0, 1, 0.6], [6, 30, 45], WATER, 'ball', 120, 1.8, 55) },
  cargoship: { label: 'CRATES', sound: 'beeper', time: 2.5, spray: puff([0, 1, 0], [34, 22, 0], [0xc91a09, 0xf2cd37, 0x287f46, 0x0055bf], 'cube', 14, 4, 55) },
  cruise: { label: 'FIREWORKS', sound: 'jingle', time: 4, spray: puff([0, 1.2, 0], [26, 70, 0], RAINBOW, 'cube', 80, 2, 34) },
});

Object.assign(ACTIONS, MACHINE_ACTIONS);
Object.assign(RIGS, MACHINE_RIGS);

// Race cars: a nitro burst, each with its own flame.
const FLAMES = [[0xfff3b0, 0xffc21c, 0xff7a12], [0x7fd0ff, 0x2f9be8, 0xffffff], [0xb6ff5a, 0x35a352, 0xffffff], [0xe4509a, 0x8a3fc0, 0xffffff], RAINBOW];
Object.keys(RACE_SPECS).forEach((type, i) => {
  ACTIONS[type] = { label: 'NITRO', sound: 'nitro', time: 2.5, boost: true, tilt: -0.04, spray: puff([0, 0.3, -1.1], [3, 3, -30], FLAMES[i % FLAMES.length], i % 2 ? 'ball' : 'cube', 80, 1.7, -4) };
});

// Guns are held, not triggered: fx/Arsenal.js fires them. These rows only name the button.
for (const [type, label] of [['tank', 'CANNON'], ['jeep', 'PAINT'], ['rockettruck', 'ROCKETS'], ['armoured', 'WATER'], ['amphib', 'BUBBLES'], ['fighter', 'DARTS'], ['gunship', 'STUDS'], ['lighttank', 'POP GUN'], ['heavytank', 'BIG BOOM'], ['rockettank', 'ROCKETS'], ['aatank', 'FLAK'], ['twinjet', 'MISSILES'], ['swingwing', 'STAR SPRAY'], ['stealthjet', 'ZAP'], ['bomber', 'BOMBS'], ['pirate', 'CANNON'], ...DRAGON_TYPES.map((t) => [t, 'FIRE']), ['battleship', 'BIG GUNS'], ...['models', 'model3', 'modelx', 'modely', 'cybertruck', 'roadster', 'teslasemi'].map((t) => [t, 'LASER']), ...Object.keys(MORE_TANKS).map((t) => [t, 'CANNON'])]) {
  ACTIONS[type] = { label, sound: 'engine', time: 0.1 };
}
ACTIONS.stealthjet.second = ACTIONS.bomber.second = 'CLOAK';

const MAX = 320;

// lit: whether its light bar shines on the city. Only the player's own does: each extra light in the
// scene rebuilds every shader (a long freeze) and costs speed on every pixel from then on.
export function createActions(scene, traffic, lit = true) {
  const geometries = {
    cube: new THREE.BoxGeometry(1, 1, 1),
    ball: new THREE.IcosahedronGeometry(0.6, 1),
    log: new THREE.CylinderGeometry(0.35, 0.35, 2.4, 10).rotateZ(Math.PI / 2),
    tyre: new THREE.TorusGeometry(0.7, 0.35, 8, 14),
  };
  const dummy = new THREE.Object3D(), color = new THREE.Color();
  const pools = {};
  for (const [name, geometry] of Object.entries(geometries)) {
    const mesh = new THREE.InstancedMesh(geometry, new THREE.MeshStandardMaterial({ roughness: 0.3 }), MAX);
    mesh.userData.debris = true;   // never part of the smashable city
    mesh.frustumCulled = false;
    mesh.count = 0;
    mesh.setColorAt(0, color);
    scene.add(mesh);
    pools[name] = { mesh, parts: [] };
  }

  // Flashing light bar, set on the roof of whichever vehicle is running it.
  const bar = new THREE.Group();
  const lamps = [-1.4, 1.4].map((x) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.1, 1.4), new THREE.MeshBasicMaterial());
    m.position.x = x;
    bar.add(m);
    return m;
  });
  const glow = lit ? new THREE.PointLight(0xffffff, 0, 45, 1.5) : { position: new THREE.Vector3(), color: new THREE.Color(), intensity: 0 };
  bar.visible = false;
  scene.add(bar);
  if (lit) scene.add(glow);   // the light stays in the scene at zero, so switching on never stutters

  const hitch = createHitch();
  let towed = null;   // the traffic car on the hook

  // Water bombs splash a ring of drops.
  const abilities = createAbilities(scene, traffic, (x, y, z) => {
    for (let i = 0; i < 70; i++) {
      const a = Math.random() * Math.PI * 2, out = 8 + Math.random() * 30;
      pools.ball.parts.push({ p: new THREE.Vector3(x, y, z), v: new THREE.Vector3(Math.cos(a) * out, 14 + Math.random() * 26, Math.sin(a) * out),
        life: 1.3, spin: 0, size: 1.4 + Math.random() * 2, color: i % 3 ? 0x2f9be8 : 0xd8f3ff, gravity: 55 });
    }
    pools.ball.parts.splice(0, Math.max(0, pools.ball.parts.length - MAX));
  });

  let run = null;   // { type, def, t, height, emit, rig }
  const box = new THREE.Box3(), size = new THREE.Vector3();
  const stop = () => {
    run?.rig?.root.removeFromParent();
    run?.rest?.forEach((o) => { o.visible = true; });
    abilities.uncloak();
    run = null; bar.visible = false; glow.intensity = 0;
  };
  function release() {
    if (!towed) return;
    hitch.unhitch();
    traffic.drop(towed);
    towed = null;
  }
  // The vehicle's own size, measured with it standing straight.
  function measure(group) {
    const turned = group.quaternion.clone();
    group.quaternion.identity();
    const k = group.scale.x;
    group.scale.setScalar(1);
    group.updateMatrixWorld(true);
    box.setFromObject(group).getSize(size);
    group.scale.setScalar(k);
    group.quaternion.copy(turned);
    return { W: size.x, H: Math.max(6, size.y), L: size.z };
  }

  // Start this vehicle's trick. car: the vehicle from createVehicle.
  function trigger(car) {
    const type = car.state.type, def = ACTIONS[type] || ACTIONS.red;
    if (towed) { release(); stop(); FX[def.sound](0.6); return; }   // second press lets go
    if (run && run.type === type) return;   // already going
    if (def.launch && car.state.airborne) return;
    stop();   // drop the last vehicle's lights
    const dims = measure(car.group);
    const k = car.state.size || 1;
    run = { type, def, t: 0, emit: 0, height: dims.H * k, k };
    const make = RIGS[type] || EXTRA_RIGS[type];
    if (make) {
      const root = new THREE.Group();
      car.group.add(root);
      run.rest = car.group.children.filter((o) => o.userData.rest && type !== 'garbage');
      run.rest.forEach((o) => { o.visible = false; });
      run.rig = { root, animate: make(root, dims), back: dims.L * k * 0.5 + 2 };
    }
    (TRICKS[type] || FX[def.sound])(def.time);
    if (def.bomb) abilities.drop(car.state);
    if (def.cloak) abilities.cloak(car);
    if (def.squash) traffic.squash(car.state.x, car.state.z);
    if (def.float) traffic.float(car.state.x, car.state.z);
    if (def.hop && !car.state.airborne) Object.assign(car.state, { airborne: true, vy: def.hop, airtime: 0, y: car.state.y + 0.5 });
  }

  function emit(car, spray, height) {
    const s = car.state, fx = Math.sin(s.heading), fz = Math.cos(s.heading);
    const pool = pools[spray.shape];
    const sides = spray.both ? [-1, 1] : [spray.v[0] && Math.random() < 0.5 ? -1 : 1];
    for (const side of sides) {
      if (pool.parts.length >= MAX) pool.parts.shift();
      const jitter = () => (Math.random() - 0.5) * (spray.wide || 6);
      const [ox, oy, oz] = spray.from, z = oz * 8 * (car.state.size || 1);
      const vx = spray.v[0] * side + jitter(), vz = spray.v[2] + jitter();
      pool.parts.push({
        p: new THREE.Vector3(s.x + fx * z + fz * ox * 4, s.y + oy * height, s.z + fz * z - fx * ox * 4),
        // Turn the local velocity to the way the vehicle faces, plus the vehicle's own motion.
        v: new THREE.Vector3(fz * vx + fx * (vz + s.speed), spray.v[1] + jitter() * 0.5, -fx * vx + fz * (vz + s.speed)),
        life: 1.3, spin: Math.random() * 6, size: (spray.size || 1.2) * (0.7 + Math.random() * 0.6),
        color: spray.colors[Math.floor(Math.random() * spray.colors.length)],
        gravity: spray.gravity ?? 55,
      });
    }
  }

  // Every frame, after the vehicle has been placed.
  function update(dt, car) {
    if (towed && car.state.type !== 'tow') release();
    if (run && run.type !== car.state.type) stop();
    hitch.update(dt, car.state);
    abilities.update(dt, car);
    if (run?.def.slick) abilities.slick(dt, car.state);
    if (run) {
      const { def } = run;
      run.t += dt;
      const s = car.state;
      if (def.launch && !run.launched) {
        s.squash = Math.min(1, run.t / 0.35);
        if (run.t > 0.45) {
          run.launched = true;
          Object.assign(s, { squash: 0, airborne: true, vy: def.launch, airtime: 0, y: s.y + 0.5, bounces: [46, 26] });
        }
      }
      if (def.kneel) {
        if (run.t < 0.5) s.speed *= Math.max(0, 1 - dt * 8);
        else if (Math.abs(s.speed) > 6 && run.t < def.time - 0.4) run.t = def.time - 0.4;   // driving off: doors shut
      }
      if (run.rig) {
        // Unfold, work, fold away. The tow hook stays down while something is on it.
        const hold = !!towed;
        run.rig.animate(run.t, Math.max(0, Math.min(1, run.t * 2, hold ? 1 : (def.time - run.t) * 3)));
        if (run.type === 'tow' && !towed && run.t > 0.5 && run.t < 1) {
          // Hook the nearest car, or have one dropped in behind if the street is empty.
          towed = traffic.grab(s.x - Math.sin(s.heading) * 22, s.z - Math.cos(s.heading) * 22);
          if (towed) hitch.hitch(towed.mesh, { back: run.rig.back, length: 7, lift: 0.2 });
        }
      }
      if (def.boost) { s.ringTimer = 0.2; if (run.t < 0.1) s.speed = Math.max(s.speed, 40); }
      if (def.spray) {
        // Short tricks such as the jump throw one burst; the rest keep streaming.
        run.emit += dt * (def.spray.rate || (def.hop ? 60 : 45));
        while (run.emit >= 1) { run.emit -= 1; emit(car, def.spray, run.height); }
      }
      if (!s.loop) {
        const ease = Math.min(1, run.t * 3, (def.time - run.t) * 3);
        car.group.rotation.order = 'YXZ';
        if (def.tilt) car.group.rotation.x = def.tilt * ease * (def.sound === 'gravel' && def.tilt > 0 ? Math.sin(run.t * 9) : 1);
        if (def.roll) car.group.rotation.z = (s.bank || 0) + (s.airborne ? Math.PI * 2 * Math.min(1, run.t / def.time) : 0);
        if (def.kneel) car.group.rotation.z = -def.kneel * ease;
        if (def.shake) car.group.rotation.z = Math.sin(run.t * 32) * def.shake * ease;
      }
      if (def.lights) {
        const side = Math.floor(run.t * 6) % 2;
        bar.visible = true;
        bar.position.set(s.x, s.y + run.height + 0.8, s.z);
        bar.rotation.y = s.heading;
        lamps.forEach((m, i) => m.material.color.setHex(def.lights[(i + side) % 2]).multiplyScalar(i === side ? 1.6 : 0.5));
        glow.color.setHex(def.lights[side]);
        glow.position.set(s.x, bar.position.y + 5, s.z);
        glow.intensity = 90;
      }
      if (run.t >= def.time && !towed) stop();
    }
    for (const { mesh, parts } of Object.values(pools)) {
      if (!parts.length && !mesh.count) continue;
      let n = 0;
      for (let i = 0; i < parts.length; i++) {
        const q = parts[i];
        q.life -= dt;
        if (q.life <= 0) continue;
        q.v.y -= q.gravity * dt;
        q.p.addScaledVector(q.v, dt);
        if (q.p.y < 0.8) { q.p.y = 0.8; q.v.set(q.v.x * 0.8, -q.v.y * 0.3, q.v.z * 0.8); }
        dummy.position.copy(q.p);
        dummy.rotation.set(q.spin + q.life * 4, q.spin, 0);
        dummy.scale.setScalar(q.size * Math.min(1, q.life * 2.5));
        dummy.updateMatrix();
        mesh.setMatrixAt(n, dummy.matrix);
        mesh.setColorAt(n, color.setHex(q.color));
        parts[n++] = q;
      }
      parts.length = mesh.count = n;
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor.needsUpdate = true;
    }
  }

  // Where the running trick is knocking things away, or null.
  function reach(s) {
    const r = run?.def.reach;
    const k = run?.k || 1;
    return r && { x: s.x + Math.sin(s.heading) * r.at * k, z: s.z + Math.cos(s.heading) * r.at * k, r: r.r * Math.sqrt(k) };
  }

  // Loose wheels bouncing away from a crash.
  function tyres(x, y, z) {
    const { parts } = pools.tyre;
    for (let i = 0; i < 6 && parts.length < 36; i++) {
      parts.push({
        p: new THREE.Vector3(x, y + 3, z), v: new THREE.Vector3((Math.random() - 0.5) * 40, 18 + Math.random() * 22, (Math.random() - 0.5) * 40),
        life: 1.8, spin: Math.random() * 6, size: 2, color: 0x1b1d22, gravity: 55,
      });
    }
  }

  const second = (car) => { if (ACTIONS[car.state.type]?.second) { abilities.winch(car.state); FX.beeper(0.8); } };

  return { trigger, second, abilities, update, reach, tyres, get towing() { return !!towed; } };
}
