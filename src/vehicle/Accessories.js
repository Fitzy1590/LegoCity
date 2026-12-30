// The driver who rides along and the stickers on the vehicle. Both follow whatever is being
// driven, sized to it, so every vehicle gets them.
import { MORE_TANKS, measures } from './MoreTanks.js';
import { HAULERS } from './HaulerList.js';
import { BOAT_SEATS } from './Boats.js';
import * as THREE from 'three';
import { createKit } from '../gfx/Kit.js';
import { createBrickMaterial } from '../gfx/LegoMaterials.js';

const box = (kit, c, x, y, z, w, h, d) => kit.box(c, x, y, z, w, h, d);
const eyes = (kit, y = 4.9, z = 0.95) => [-0.35, 0.35].forEach((x) => box(kit, 'black', x, y, z, 0.25, 0.3, 0.1));

// A minifigure: legs, torso, arms and head; `extra` adds what makes each one recognisable.
export function fig(kit, { legs, torso, head = 'yellow', hands = head, extra }) {
  kit.legColor = legs;   // the walker (Walker.js) builds its own swinging legs
  if (!kit.noLegs) [-0.55, 0.55].forEach((x) => box(kit, legs, x, 0, 0, 1, 1.8, 1.1));
  box(kit, torso, 0, 1.8, 0, 2.4, 2.1, 1.3);
  kit.armColors = { torso, hands };   // and its own swinging arms
  if (!kit.noArms) [-1.5, 1.5].forEach((x) => { box(kit, torso, x, 2.1, 0, 0.6, 1.7, 0.8); box(kit, hands, x, 1.6, 0.2, 0.6, 0.6, 0.6); });
  kit.cyl(head, 0, 4.7, 0, 0.95, 1.6);
  eyes(kit);
  extra?.(kit);
}
const hair = (c) => (kit) => { box(kit, c, 0, 5.5, -0.1, 2.1, 0.6, 2); box(kit, c, 0, 4.4, -0.8, 2, 1.2, 0.5); };

export const DRIVERS = {
  none: null,
  vader: (k) => fig(k, { legs: 'black', torso: 'black', head: 'black', hands: 'black', extra: () => {
    box(k, 'black', 0, 5.2, -0.1, 2.5, 1, 2.3); box(k, 'black', 0, 4.1, -0.3, 2.6, 0.5, 2);
    box(k, 'grey', 0, 4.1, 1, 0.8, 0.6, 0.2); box(k, 'red', -0.4, 2.8, 0.75, 0.3, 0.3, 0.1); box(k, 'blue', 0.4, 2.8, 0.75, 0.3, 0.3, 0.1);
    box(k, 'black', 0, 0.3, -0.9, 2.6, 3.6, 0.3); box(k, 'red', 1.7, 1.8, 0.6, 0.25, 4.2, 0.25);
  } }),
  kylo: (k) => fig(k, { legs: 'black', torso: 'black', head: 'black', hands: 'black', extra: () => {
    k.cyl('black', 0, 5.6, -0.1, 1.15, 0.6); box(k, 'black', 0, 3.9, -0.7, 2.6, 1.9, 1); box(k, 'black', 0, 0.3, -0.9, 2.6, 3.6, 0.3);
    [4.45, 5.1].forEach((y) => box(k, 'grey', 0, y, 0.98, 1.3, 0.15, 0.15)); box(k, 'grey', 0, 4.1, 0.98, 0.5, 0.35, 0.15);
    box(k, 'grey', 1.7, 1.2, 0.6, 0.3, 0.9, 0.3); box(k, 'red', 1.7, 2.1, 0.6, 0.25, 4, 0.25); box(k, 'red', 1.7, 2.3, 0.6, 1.3, 0.25, 0.25);   // crossguard saber
  } }),
  luke: (k) => fig(k, { legs: 'black', torso: 'tan', extra: () => { hair('tan')(k); box(k, 'brown', 0, 1.8, 0, 2.5, 0.4, 1.4); box(k, 'lime', 1.7, 1.8, 0.6, 0.25, 4.2, 0.25); } }),
  leia: (k) => fig(k, { legs: 'white', torso: 'white', extra: () => { hair('brown')(k); [-1.1, 1.1].forEach((x) => k.cyl('brown', x, 4.8, 0, 0.55, 0.7, 'x')); box(k, 'grey', 0, 1.9, 0, 2.5, 0.35, 1.4); } }),
  yoda: (k) => fig(k, { legs: 'brown', torso: 'tan', head: 'lime', extra: () => { [-1.6, 1.6].forEach((x) => box(k, 'lime', x, 4.8, 0, 1.4, 0.4, 0.5)); box(k, 'green', 1.7, 1.8, 0.6, 0.25, 3, 0.25); } }),
  chewie: (k) => fig(k, { legs: 'brown', torso: 'brown', head: 'brown', hands: 'brown', extra: () => { box(k, 'brown', 0, 5.4, 0, 2, 0.8, 1.9); box(k, 'tan', 0, 4.1, 0.95, 0.9, 0.5, 0.2); box(k, 'dark', 0, 2, 0.75, 0.5, 2.2, 0.15); } }),
  trooper: (k) => fig(k, { legs: 'white', torso: 'white', head: 'white', hands: 'black', extra: () => { k.cyl('white', 0, 5.6, 0, 1.15, 0.7); box(k, 'black', 0, 4.8, 0.95, 1.5, 0.4, 0.15); box(k, 'dark', 0, 4.1, 0.95, 0.9, 0.4, 0.15); box(k, 'black', 0, 1.8, 0, 2.5, 0.35, 1.4); } }),
  r2: (k) => {
    [-1.3, 1.3].forEach((x) => box(k, 'white', x, 0, 0, 0.6, 3.4, 1));
    k.cyl('white', 0, 2.4, 0, 1.2, 2.8); k.cyl('grey', 0, 4.1, 0, 1.2, 0.6); k.cyl('blue', 0, 4.6, 0, 0.9, 0.5);
    box(k, 'blue', 0, 2.4, 1.15, 1.2, 0.4, 0.15); box(k, 'blue', 0, 1.6, 1.15, 1.2, 0.4, 0.15); box(k, 'black', 0, 4, 1.15, 0.5, 0.5, 0.15);
  },
  threepio: (k) => fig(k, { legs: 'yellow', torso: 'yellow', head: 'orange', hands: 'orange', extra: () => { box(k, 'orange', 0, 2.2, 0.7, 1.4, 1.4, 0.1); box(k, 'lamp', -0.35, 4.85, 1, 0.35, 0.4, 0.1); box(k, 'lamp', 0.35, 4.85, 1, 0.35, 0.4, 0.1); } }),
  firie: (k) => fig(k, { legs: 'dark', torso: 'red', extra: () => { k.cyl('yellow', 0, 5.8, 0, 1.15, 0.8); box(k, 'white', 0, 2.6, 0.7, 2.4, 0.3, 0.1); } }),
  officer: (k) => fig(k, { legs: 'black', torso: 'blue', extra: () => { k.cyl('black', 0, 5.7, 0, 1.1, 0.6); box(k, 'black', 0, 5.4, 0.9, 1.4, 0.2, 0.8); box(k, 'lamp', 0.5, 3, 0.7, 0.5, 0.5, 0.1); } }),
  builder: (k) => fig(k, { legs: 'blue', torso: 'orange', extra: () => { k.cyl('yellow', 0, 5.7, 0, 1.2, 0.8); box(k, 'lamp', 0, 2.4, 0.7, 2.4, 0.3, 0.1); } }),
};

// A pet sits behind the driver: body, head, two ears and a tail. Facing +z.
const animal = (coat, ear, earW, earH, tail) => (k) => {
  box(k, coat, 0, 0, 0, 1.7, 1.6, 1.8); box(k, coat, 0, 1.5, 0.7, 1.7, 1.5, 1.5); eyes(k, 2.3, 1.5);
  box(k, 'black', 0, 1.8, 1.5, 0.4, 0.3, 0.2);
  [-0.55, 0.55].forEach((x) => box(k, ear, x, 3, 0.6, earW, earH, 0.4));
  box(k, ear, 0, 0.6, -1.2, 0.4, tail, 0.4);
};
export const PETS = {
  none: null,
  puppy: animal('tan', 'brown', 0.5, 0.8, 1.6),
  kitten: animal('orange', 'orange', 0.45, 0.6, 2.4),
  bunny: animal('white', 'white', 0.4, 2, 0.6),
  dino: animal('lime', 'yellow', 0.3, 0.6, 1.2),
};

// Stickers are drawn here, so there are no picture files.
function drawSticker(name) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const disc = (colour, x = 64, y = 64, r = 60) => { g.fillStyle = colour; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };
  const shape = (colour, points) => { g.fillStyle = colour; g.beginPath(); points.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.fill(); };
  disc('#ffffff');
  if (name === 'star') shape('#f2a900', Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5 - Math.PI / 2, r = i % 2 ? 22 : 52; return [64 + Math.cos(a) * r, 66 + Math.sin(a) * r]; }));
  if (name === 'bolt') { disc('#0055bf', 64, 64, 52); shape('#ffd21f', [[76, 14], [34, 72], [60, 72], [48, 114], [96, 52], [68, 52]]); }
  if (name === 'flame') { shape('#e0300a', [[64, 12], [100, 70], [88, 104], [40, 104], [28, 70], [46, 48], [52, 66]]); shape('#ffc21c', [[66, 52], [86, 84], [76, 102], [52, 102], [44, 84]]); }
  if (name === 'heart') { disc('#e4509a', 45, 50, 24); disc('#e4509a', 83, 50, 24); shape('#e4509a', [[23, 60], [105, 60], [64, 106]]); }
  if (name === 'smile') { disc('#ffd21f', 64, 64, 52); disc('#16171a', 46, 50, 8); disc('#16171a', 82, 50, 8); g.lineWidth = 8; g.strokeStyle = '#16171a'; g.beginPath(); g.arc(64, 64, 28, 0.4, Math.PI - 0.4); g.stroke(); }
  if (name === 'paw') { disc('#6b3f26', 64, 82, 26); [[30, 54], [50, 34], [78, 34], [98, 54]].forEach(([x, y]) => disc('#6b3f26', x, y, 13)); }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
export const STICKERS = ['none', 'star', 'bolt', 'flame', 'heart', 'smile', 'paw'];

// Where the driver sits in each vehicle: [height of the feet, z, size, x]. The glass at that spot
// is taken out, so they sit in an open cockpit with their legs tucked inside.
const CAB = [4.7, 5.8, 0.75];
const SEATS = {
  ...Object.fromEntries(Object.entries(MORE_TANKS).map(([type, spec]) => [type, [measures(spec).deck - 1.6, spec.tz - 1, 0.65]])),
  pedicab: [3.4, 1.6, 0.7],
  racearrow: [2.6, 0, 0.55], racecomet: [2.6, 0, 0.55], racespeedster: [1.8, -0.9, 0.65], racehotrod: [2.6, -4.2, 0.6], racedragster: [3, -1.8, 0.55],
  tank: [8.4, -3, 0.65], jeep: [3.4, -0.5, 0.7], rockettruck: [6, 7, 0.6], armoured: [6.6, -1, 0.65], amphib: [7.4, -3, 0.65],
  fighter: [4, 4, 0.6], twinjet: [4, 4, 0.6], swingwing: [4, 4, 0.6], stealthjet: [3.8, 5, 0.55], bomber: [4.6, 3, 0.55], gunship: [3.4, 6, 0.6],
  lighttank: [5.2, -2, 0.6], heavytank: [10, -4, 0.7], rockettank: [6.4, 5, 0.6], aatank: [7.4, -2, 0.65],
  woolies: CAB, tipper: CAB, mixer: CAB, tanker: CAB, tow: CAB, icecream: CAB, ambulance: CAB,
  bathcar: [5.4, -1, 0.75], lunar: [6, 1, 0.75], rescue: [6.4, 3.4, 0.65],
  crane: [7.2, 6.6, 0.6], steamroller: [8.8, -4.5, 0.6], combine: [9.8, 1.6, 0.6], sweeper: [6.8, 3.6, 0.6], groomer: [7.8, 1.5, 0.6],
  forklift: [6.4, -1.5, 0.75], miningtruck: [9.8, 5.4, 0.6], transporter: [7.8, 10.4, 0.6],
  tractor: [4.8, -3.4, 0.75],
  bouncy: [9.6, -1.4, 0.75],
  monster: [7.1, -0.6, 0.75],
  eltoro: [7.5, -0.6, 0.75], gravedigger: [7.5, -0.6, 0.75], dalmatian: [7.5, -0.6, 0.75], megalodon: [7.5, -0.6, 0.75], dragon: [7.5, -0.6, 0.75],
  dino: [7.5, -0.6, 0.75], unicorn: [7.5, -0.6, 0.75], sheriff: [7.5, -0.6, 0.75], firemonster: [7.5, -0.6, 0.75], batmobile: [3.2, -0.6, 0.65], heli: [3.4, 6.4, 0.65],
  plane: [7.2, 4.5, 0.75], prop: [5, 1.5, 0.6], seaplane: [7, 2.4, 0.6], jet: [4.6, 3.5, 0.65],
  b737: [6.2, 10.6, 0.55], b747: [8, 15.6, 0.6], a380: [11.6, 15.4, 0.6], orion: [5.8, 9.4, 0.55],
  airliner: [6.9, 16.4, 0.6], xwing: [4.9, 1.5, 0.65], falcon: [3.8, 4.4, 0.6, 8.6],
  skydragon: [6.4, 0.6, 0.65], firedragon: [6.4, 0.6, 0.65], icedragon: [6.4, 0.6, 0.65], hydra: [6.4, 0.6, 0.65], golddragon: [6.4, 0.6, 0.65], lavadragon: [6.4, 0.6, 0.65], stormdragon: [6.4, 0.6, 0.65], rainbowdragon: [6.4, 0.6, 0.65], wyvern: [5.6, 0.6, 0.55], nightwyvern: [5.6, 0.6, 0.55],
  motorbike: [3.8, -1, 0.8], balloon: [3.6, 0, 0.6], glider: [4.6, 3, 0.5], moonbuggy: [5, -1.4, 0.65, -1.6], scooter: [4.4, -1.2, 0.8], quad: [4.4, -1.2, 0.8], buggy: [4.6, -1.4, 0.75],
};
// Solid models have no cockpit to open: sit them in the roof, head and shoulders out. [z, size]
const ROOF = {
  red: [-1, 0.75], purple: [-1, 0.75], police: [-1, 0.75], fire: [5, 0.75], digger: [0, 0.7],
  garbage: [5, 0.75], dozer: [-1, 0.75], snowplough: [2, 0.75], logger: [4, 0.75], flatbed: [4, 0.75],
  hovercraft: [2, 0.65], taxi: [-1, 0.7], blackcab: [-1, 0.65], maxitaxi: [3, 0.65], tuktuk: [1.6, 0.55], mailvan: [5, 0.65], schoolbus: [6, 0.7], tram: [10, 0.7], bus: [6, 0.75], bendybus: [9, 0.75], custom: [-1, 0.75], bananacar: [-1, 0.6], hotdogcar: [5, 0.6], rocketcar: [-1, 0.65], sharkcar: [-1, 0.65], duckcar: [-1.5, 0.7], cupcakecar: [-1, 0.6], snailcar: [2.6, 0.6], stealth: [-1, 0.7], tie: [0, 0.65],
};

const CLOSED = ['racefalcon', 'racebolt', 'raceblaze', 'racethunder', 'racebruiser', 'racerally', 'racestocker', 'racezoom', 'raceslider', 'racestreak', 'models', 'model3', 'modelx', 'modely', 'cybertruck', 'roadster', 'teslasemi', ...Object.keys(HAULERS), 'airliner', 'b737', 'b747', 'a380', 'orion', 'bus', 'bendybus', 'schoolbus', 'tram', 'airship', 'saucer', 'robot'];

export function createAccessories(scene) {
  const root = new THREE.Group();
  scene.add(root);
  const driver = new THREE.Group(), decals = new THREE.Group();
  const pet = new THREE.Group();
  root.add(driver, decals, pet);
  let petAt = 0;
  const textures = new Map(), ray = new THREE.Raycaster();
  const from = new THREE.Vector3(), toward = new THREE.Vector3(), matrix = new THREE.Matrix4();
  const gone = new THREE.Matrix4().makeScale(0, 0, 0);
  let sticker = 'none', riding = false, fitted = '', hidden = [];

  function set(who, which, animalName = 'none') {
    driver.clear();
    pet.clear();
    if (Object.hasOwn(PETS, animalName) && PETS[animalName]) {
      const kit = createKit();
      PETS[animalName](kit);
      kit.build(pet);
    }
    riding = Object.hasOwn(DRIVERS, who) && !!DRIVERS[who];
    if (riding) {
      const kit = createKit();
      DRIVERS[who](kit);
      kit.build(driver);
    }
    sticker = which;
    fitted = '';
  }

  // First point of the vehicle hit from a point in its own space, or null.
  function probe(vehicle, x, y, z, dx, dy, dz) {
    from.set(x, y, z).applyMatrix4(vehicle.matrixWorld);
    toward.set(dx, dy, dz).transformDirection(vehicle.matrixWorld);
    ray.set(from, toward);
    const hit = ray.intersectObjects(vehicle.children.filter((m) => m.isMesh && m.visible), false)[0];
    return hit ? vehicle.worldToLocal(hit.point) : null;
  }

  // Take out the glass (and a built-in rider) where the driver goes; put back the last lot.
  function open(vehicle, seat) {
    hidden.forEach(([mesh, i, m]) => { if (i < 0) mesh.visible = true; else { mesh.setMatrixAt(i, m); mesh.instanceMatrix.needsUpdate = true; } });
    hidden = [];
    if (!riding) return;
    for (const mesh of vehicle.children) {
      if (mesh.userData.rider) { mesh.visible = false; hidden.push([mesh, -1]); continue; }
      if (!seat || !mesh.isInstancedMesh || mesh.material !== createBrickMaterial('glass')) continue;
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, matrix);
        const e = matrix.elements;
        if (Math.abs(e[12] - (seat[3] || 0)) < 4.5 && Math.abs(e[14] - seat[1]) < 3 && e[13] > seat[0]) {
          hidden.push([mesh, i, matrix.clone()]);
          mesh.setMatrixAt(i, gone);
          mesh.instanceMatrix.needsUpdate = true;
        }
      }
    }
  }

  // A sticker flat on each side: the first place along the body that both sides have paint.
  function stick(vehicle) {
    decals.clear();
    if (sticker === 'none') return;
    if (!textures.has(sticker)) textures.set(sticker, drawSticker(sticker));
    const mat = new THREE.MeshBasicMaterial({ map: textures.get(sticker), transparent: true, alphaTest: 0.5 });
    for (const side of [1, -1]) {
      let spot = null;
      for (const z of [0, -2, 2, -4, 4]) {
        for (const y of [4.5, 3.4, 5.5, 7.2, 6.5, 2.6]) {
          // Flat enough: the corners of the sticker land at the same depth as its middle.
          const hits = [[0, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]].map(([a, b]) => probe(vehicle, side * 60, y + b * 0.7, z + a * 0.9, -side, 0, 0));
          if (hits.every((h) => h && Math.abs(h.x - hits[0].x) < 0.6)) spot = { x: Math.max(...hits.map((h) => h.x * side)) * side, y, z };
          if (spot) break;
        }
        if (spot) break;
      }
      if (!spot) continue;
      const s = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 2.3), mat);
      s.position.set(spot.x + side * 0.15, spot.y, spot.z);
      s.rotation.y = side * Math.PI / 2;
      decals.add(s);
    }
  }

  function fit(vehicle, type) {
    if (!vehicle.children.some((m) => m.isMesh)) return false;
    // Measure the model at its drawn size; follow() then scales everything with the vehicle.
    const k = vehicle.scale.x, turned = vehicle.quaternion.clone(), at = vehicle.position.clone();
    vehicle.scale.setScalar(1);
    vehicle.updateWorldMatrix(true, true);
    stick(vehicle);
    let seat = SEATS[type] || BOAT_SEATS[type];
    if (!seat) {
      const [z, size] = ROOF[type] || [-1, 0.75];
      const top = probe(vehicle, 0, 60, z, 0, -1, 0);
      seat = [(top ? top.y : 6) - 2.5 * size, z, size];
    }
    open(vehicle, SEATS[type]);
    driver.position.set(seat[3] || 0, seat[0], seat[1]);
    driver.scale.setScalar(seat[2]);
    const back = seat[1] - 3.2, under = probe(vehicle, seat[3] || 0, 60, back, 0, -1, 0);
    petAt = under ? under.y : seat[0] + 1;
    pet.position.set(seat[3] || 0, petAt, back);
    // People stay people-sized, however big the machine; airliners and buses have them inside.
    driver.scale.setScalar(seat[2] / k);
    pet.scale.setScalar(1 / k);
    driver.visible = pet.visible = !CLOSED.includes(type);
    vehicle.scale.setScalar(k);
    vehicle.updateWorldMatrix(true, true);
    return true;
  }

  // Each frame: copy the vehicle's place. Its model may still be loading, so refit when it changes.
  function follow(vehicle, type) {
    const now = type + vehicle.children.map((m) => m.id).join();
    if (now !== fitted && fit(vehicle, type)) fitted = now;
    root.position.copy(vehicle.position);
    root.quaternion.copy(vehicle.quaternion);
    root.scale.copy(vehicle.scale);
    root.scale.copy(vehicle.scale);
    pet.position.y = petAt + Math.abs(Math.sin(performance.now() / 260)) * 0.35;   // happy bouncing
  }
  return { set, follow, driver };
}
