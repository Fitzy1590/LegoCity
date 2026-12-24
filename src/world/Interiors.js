import * as THREE from 'three';
import { createKit } from '../gfx/Kit.js';
import { note } from '../fx/Sound.js';
import { AIRPORT, AIRPORT2, LANDMARKS } from './Layout.js';
import { OVAL, toWorld } from './AdelaideMap.js';

// Doors on the landmarks and airports, and a room behind each one. Walk onto the red mat to go in.
// A room is built as you go in, in its own scene (so the city is not drawn), and freed as you leave.
// Rooms sit at their door's place on the map, so anything that reads where you are still makes sense.

// Where each door stands, from its landmark's middle: on the south face of what is solid there.
const AT = {
  pyramids: [-42, -17], uluru: [0, -49], colosseum: [0, 57], eiffel: [-38, -43], opera: [0, -51],
  bigben: [0, -16], liberty: [0, -29], castle: [-38, 9], coaster: [32, -46],
};

export function doorList() {
  const doors = LANDMARKS.filter((l) => AT[l.kind]).map((l) => ({ kind: l.kind, x: l.x + AT[l.kind][0], z: l.z + AT[l.kind][1] }));
  [AIRPORT, AIRPORT2].forEach((a) => doors.push({ kind: 'airport', x: a.x + 15, z: a.z + 114 }));
  const [ox, oz] = toWorld(OVAL.e, OVAL.n), [px, pz] = toWorld(-150, 818);
  doors.push({ kind: 'oval', x: ox, z: oz + OVAL.b + 10 }, { kind: 'parliament', x: px, z: pz - 19 });
  return doors;
}

// ---- Furnishings. Every room is 72 wide (x) and 84 deep (z), the way out at z = -42, and +z is the far end.
// k is a brick kit, solid(x, z, w, d, top) blocks the walker, spin(group, fn) animates a part.

function person(k, x, z, shirt, y = 0) {
  k.box('dark', x, y, z, 1.6, 2, 1.1);
  k.box(shirt, x, y + 2, z, 2.2, 2.4, 1.4);
  k.cyl('yellow', x, y + 5.3, z, 0.9, 1.6);
  k.stud('yellow', x, y + 6.3, z);
}
function pillar(k, solid, x, z, color = 'white', h = 18) {
  k.cyl(color, x, h / 2, z, 1.8, h);
  k.box('tan', x, 0, z, 5, 1.2, 5);
  k.box('tan', x, h, z, 5, 1.2, 5);
  solid(x, z, 4, 4, h);
}
function table(k, solid, x, z, top = 'white') {
  k.cyl('grey', x, 1.6, z, 0.6, 3.2);
  k.cyl(top, x, 3.4, z, 3.4, 0.5);
  [-5, 5].forEach((u) => { k.box('red', x + u, 0, z, 2.4, 2, 2.4); k.box('red', x + u + Math.sign(u), 2, z, 0.6, 2.6, 2.4); });
  solid(x, z, 7, 7, 4);
}
function statue(k, solid, x, z, color = 'grey') {
  k.brick('dark', x, 0, z, 6, 3, 6);
  k.box(color, x, 3, z, 3, 7, 2);
  k.box(color, x, 10, z, 2.4, 2.4, 2.4);
  k.box(color, x - 2.2, 6, z, 1, 4, 1);
  k.box(color, x + 2.2, 8, z, 1, 6, 1);
  solid(x, z, 6, 6, 12);
}
function chest(k, solid, x, z) {
  k.box('brown', x, 0, z, 7, 3.4, 4.4);
  k.box('yellow', x, 3.4, z, 6.4, 1, 3.8);
  [-2.6, 2.6].forEach((u) => k.box('yellow', x + u, 0, z, 0.6, 3.6, 4.6));
  solid(x, z, 7, 4.4, 4.4);
}

// Every room has an upstairs: stairs up to a gallery on the left, a lift up to one on the right.
const UP = 12, HALF = 48;
const STAIR = [-32, -4], PAD = [-16, -4];   // where the stairs climb, and where the lift stands (z)
function upstairs(k, solid, coins) {
  for (let i = 0; i < 14; i++) k.brick(i % 2 ? 'tan' : 'white', -42, 0, STAIR[0] + i * 2 + 1, 12, (i + 1) * UP / 14, 2);
  for (const side of [-1, 1]) {
    const x = side * 42;
    k.box('brown', x, 0, 19, 12, UP, 46);
    k.box(side < 0 ? 'red' : 'blue', x, UP, 19, 9, 0.2, 44);
    // The rail: posts and a bar along the open edge. Nobody can walk off it.
    for (let z = -2; z <= 40; z += 7) { k.box('yellow', side * 36.4, UP, z, 0.6, 3, 0.6); }
    k.box('yellow', side * 36.4, UP + 3, 19, 0.8, 0.6, 46);
    solid(side * 36.2, side < 0 ? 5 : 18, 0.8, side < 0 ? 74 : 44, 99);
    // Upstairs: pictures, plants, a telescope and a bench.
    [4, 18, 32].forEach((z, i) => { k.box('yellow', side * 47.6, UP + 3, z, 0.4, 7, 9); k.box(['blue', 'green', 'orange'][i], side * 47.3, UP + 3.8, z, 0.4, 5.4, 7.4); });
    k.cyl('brick', side * 45, UP + 1.2, 39, 1.8, 2.4); k.cyl('green', side * 45, UP + 4, 39, 2.6, 3.4);
    k.box('grey', side * 45, UP, 25, 0.6, 3, 0.6); k.cyl('dark', side * 45, UP + 3.6, 25, 1, 4, 'x');
    k.box('brown', side * 46, UP + 1.4, 11, 2.4, 0.6, 7);
    for (const z of [6, 16, 30]) coins.push([side * 41, UP + 3, z]);
  }
  // Lamps hanging down the middle of the room.
  for (const z of [-24, 2, 28]) for (const x of [-24, 24]) { k.box('dark', x, 19, z, 0.3, 3, 0.3); k.cyl('lamp', x, 18.4, z, 1.6, 1.2); }
  // Potted plants by the front corners.
  for (const x of [-33, 33]) { k.cyl('brick', x, 1.2, -38, 1.8, 2.4); k.cyl('green', x, 4, -38, 2.6, 3.4); solid(x, -38, 4, 4, 6); }
}

// How high the floor is at (x, z), measured from the door. `lift` is the lift's height now.
function floorAt(x, z, lift) {
  if (Math.abs(x) <= 36) return 0;
  if (z >= -4) return UP;
  if (x < 0) return Math.max(0, (z - STAIR[0]) / (STAIR[1] - STAIR[0])) * UP;
  return z >= PAD[0] ? lift : 0;
}

const ROOMS = {
  airport: { floor: 0xc9d1d9, wall: 0xf4f4f4, make(k, solid, spin) {
    // Check-in desks, the departures board, rows of seats and bags going round a carousel.
    [-22, -8, 8, 22].forEach((x, i) => {
      k.brick(i % 2 ? 'blue' : 'red', x, 0, 30, 10, 4, 4);
      k.box('black', x, 4.4, 30, 3, 2, 0.4);
      person(k, x, 34, i % 2 ? 'blue' : 'red');
      solid(x, 30, 10, 4, 5);
    });
    k.box('black', 0, 9, 41, 40, 9, 0.6);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 9; c++) k.box(['yellow', 'white', 'lime', 'orange'][(r + c) % 4], -16 + c * 4, 10 + r * 1.9, 40.5, 2.6, 0.9, 0.3);
    [-4, 8].forEach((z) => [-28, -23, -18].forEach((x) => { k.box('blue', x, 1.2, z, 4, 0.8, 3); k.box('blue', x, 2, z + 1.4, 4, 3, 0.6); k.box('grey', x, 0, z, 0.8, 1.2, 0.8); solid(x, z, 4, 3, 3); }));
    k.brick('dark', 20, 0, 4, 22, 1.6, 14);
    solid(20, 4, 22, 14, 2);
    const belt = new THREE.Group(), bags = createKit();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      bags.box(['red', 'blue', 'green', 'orange'][i % 4], Math.cos(a) * 8, 2.4, Math.sin(a) * 4.6, 2.6, 2, 2);
    }
    bags.build(belt);
    belt.position.set(20, 0, 4);
    spin(belt, (t) => belt.children.forEach((m) => { m.position.y = Math.sin(t * 3) * 0.15; m.position.x = Math.sin(t) * 1.4; }));
    person(k, 9, -10, 'green');
    person(k, -12, 16, 'orange');
  } },
  pyramids: { floor: 0xd9b56c, wall: 0xb8893f, make(k, solid) {
    // The pharaoh's chamber: a golden coffin, torches, treasure and picture writing.
    k.brick('tan', 0, 0, 30, 18, 3, 10);
    k.box('yellow', 0, 3, 30, 14, 3, 6);
    k.box('blue', -5, 6, 30, 3, 0.6, 5);
    k.box('yellow', -6.2, 6, 30, 2.4, 1.6, 2.4);
    solid(0, 30, 18, 10, 7);
    [-24, 24].forEach((x) => { statue(k, solid, x, 30, 'yellow'); [-18, 4].forEach((z) => pillar(k, solid, x, z, 'tan')); });
    [-30, -14, 14, 30].forEach((x) => { k.box('brown', x, 7, 41, 1, 4, 1); k.box('lamp', x, 11, 41, 1.8, 2.4, 1.8); });
    for (let i = 0; i < 24; i++) k.box(['brown', 'blue', 'red'][i % 3], -34 + i * 3, 13 + (i % 2) * 1.4, 41.4, 1.4, 1.8, 0.2);
    [[-13, 24], [13, 22], [-28, -30]].forEach(([x, z]) => chest(k, solid, x, z));
    for (let i = 0; i < 30; i++) k.cyl('yellow', 26 + (i % 5) * 1.6, 0.4 + Math.floor(i / 10) * 0.6, -28 + (i % 4) * 1.6, 0.9, 0.5);
  } },
  uluru: { floor: 0xc8763a, wall: 0x9c4f26, make(k, solid) {
    // A visitor centre: paintings on the walls, desert animals and a campfire.
    [-24, -8, 8, 24].forEach((x, i) => {
      k.box('brown', x, 6, 41.4, 12, 10, 0.4);
      for (let n = 0; n < 24; n++) k.cyl(['white', 'orange', 'yellow'][(n + i) % 3], x + Math.cos(n * 0.8) * (1 + n % 3 * 1.3), 11 + Math.sin(n * 0.8) * (1 + n % 3 * 1.3), 41, 0.4, 0.4, 'z');
    });
    [[-20, 14], [22, 8]].forEach(([x, z]) => {   // kangaroos
      k.box('orange', x, 2, z, 3, 4, 5);
      k.box('orange', x, 5, z + 2.6, 2, 3.4, 2);
      [-0.6, 0.6].forEach((u) => k.box('orange', x + u, 8.4, z + 2.6, 0.6, 1.6, 0.6));
      k.box('orange', x, 0.6, z - 3.8, 1.2, 1.2, 4);
      [-1, 1].forEach((u) => k.box('brown', x + u, 0, z + 0.6, 1, 2, 3));
      solid(x, z, 4, 7, 8);
    });
    for (let i = 0; i < 5; i++) k.box('brown', Math.cos(i * 1.26) * 2, 0, 16 + Math.sin(i * 1.26) * 2, 1, 1, 4, 0, -i * 1.26);
    [['orange', 2.4], ['yellow', 1.4]].forEach(([c, s], i) => k.box(c, 0, 1 + i, 16, s, s + i, s));
    solid(0, 16, 6, 6, 3);
    [[-30, -26], [30, 26], [28, -24]].forEach(([x, z]) => { k.brick('orange', x, 0, z, 9, 5, 7); k.brick('brown', x, 5, z, 5, 3, 4); solid(x, z, 9, 7, 8); });
  } },
  colosseum: { floor: 0xc9b99a, wall: 0xe4cd9e, make(k, solid) {
    // The gladiators' hall: columns, armour, shields and a friendly lion.
    [-22, 22].forEach((x) => [-20, 0, 20].forEach((z) => pillar(k, solid, x, z)));
    [-26, -13, 0, 13, 26].forEach((x, i) => { k.cyl(i % 2 ? 'blue' : 'red', x, 11, 41, 4, 0.8, 'z'); k.cyl('yellow', x, 11, 40.4, 1.4, 0.8, 'z'); });
    [-31, 31].forEach((x) => { statue(k, solid, x, -10); statue(k, solid, x, 14); });
    k.brick('tan', 0, 0, 30, 20, 2, 10);
    k.box('orange', 0, 2, 30, 4, 4, 8);
    k.box('brown', 0, 4, 26, 6.4, 6.4, 2);
    k.box('orange', 0, 5, 24.6, 4, 4.4, 1.6);
    [-1, 1].forEach((u) => { k.box('black', u, 8, 23.7, 0.7, 0.7, 0.2); k.box('orange', u * 1.6, 0, 26, 1.4, 4, 1.4); });
    solid(0, 30, 20, 10, 9);
  } },
  eiffel: { floor: 0x8a5a30, wall: 0x2a3b66, make(k, solid) {
    // The restaurant up the tower: windows over the lights of the city, tables and a chef.
    for (let i = 0; i < 40; i++) k.box(i % 3 ? 'lamp' : 'yellow', -34 + (i * 1.73), 4 + (i * 7) % 6, 41.4, 0.7, 0.7, 0.2);
    for (let x = -30; x <= 30; x += 12) k.box('brown', x, 0, 41, 1.2, 18, 0.8);
    [-20, 0, 20].forEach((x) => [-6, 16].forEach((z) => { table(k, solid, x, z); k.box('lamp', x, 3.7, z, 0.6, 1.4, 0.6); }));
    k.brick('white', 0, 0, 32, 16, 4, 4);
    person(k, 0, 36, 'white');
    k.cyl('white', 0, 7.2, 36, 1.2, 1.8);
    solid(0, 32, 16, 4, 5);
    [-31, 31].forEach((x) => { k.box('grey', x, 0, 30, 6, 14, 6); k.box('glass', x, 0, 26.8, 4, 9, 0.4); solid(x, 30, 6, 6, 14); });
  } },
  opera: { floor: 0x6b1f2a, wall: 0x40243a, make(k, solid, spin) {
    // The concert hall: a stage, red curtains, a piano, dancers and rows of seats.
    k.brick('tan', 0, 0, 30, 52, 2.4, 20);
    solid(0, 30, 52, 20, 3);
    for (let x = -30; x <= 30; x += 4) k.box('red', x, 0, 40.6 - (x % 8 ? 0.6 : 0), 4, 18, 1);
    k.box('black', -12, 4.4, 30, 9, 3, 6);
    k.box('white', -12, 5.4, 26.6, 8, 0.5, 1);
    [-15, -9].forEach((x) => k.box('black', x, 2.4, 30, 0.8, 2, 0.8));
    [4, 14].forEach((x, i) => {
      const dancer = new THREE.Group(), d = createKit();
      person(d, 0, 0, i ? 'yellow' : 'lime');
      d.cyl('white', 0, 2.2, 0, 2.6, 0.4);
      d.build(dancer);
      dancer.position.set(x, 2.4, 28);
      spin(dancer, (t) => { dancer.rotation.y = t * (i ? -2 : 2); dancer.position.y = 2.4 + Math.abs(Math.sin(t * 3 + i)); });
    });
    for (let z = -16; z <= 8; z += 8) [-24, -18, -12, 12, 18, 24].forEach((x) => { k.box('red', x, 0, z, 4.4, 2, 3); k.box('red', x, 2, z - 1.4, 4.4, 3, 0.8); solid(x, z, 4.4, 3, 3); });
    [-18, -6, 6, 18].forEach((x, i) => k.cyl(['yellow', 'glass', 'orange', 'lime'][i], x, 17, 24, 1.6, 1.6));
  } },
  bigben: { floor: 0x6b3f26, wall: 0xb99a68, make(k, solid, spin) {
    // Inside the clock: great gears turning, the pendulum swinging and the bell.
    [[-18, 11, 8, 'yellow', 1], [-4, 14, 5, 'grey', -1.6], [18, 10, 7, 'orange', -1]].forEach(([x, y, r, c, way]) => {
      const gear = new THREE.Group(), g = createKit();
      g.cyl(c, 0, 0, 0, r, 1.4, 'z');
      for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; g.box(c, Math.cos(a) * (r + 0.6), Math.sin(a) * (r + 0.6) - 0.9, 0, 1.8, 1.8, 1.3, 0, 0, a); }
      g.cyl('dark', 0, 0, -0.5, r * 0.3, 1.6, 'z');
      g.build(gear);
      gear.position.set(x, y, 39);
      spin(gear, (t) => { gear.rotation.z = t * way * 0.8; });
    });
    const swing = new THREE.Group(), p = createKit();
    p.box('dark', 0, -14, 0, 0.8, 14, 0.8);
    p.cyl('yellow', 0, -15.5, 0, 3, 1, 'z');
    p.build(swing);
    swing.position.set(6, 21, 26);
    spin(swing, (t) => { swing.rotation.z = Math.sin(t * 2.4) * 0.45; });
    [-1, 1].forEach((u) => k.box('brown', -20 + u * 4, 0, 4, 1.2, 14, 1.2));
    k.box('brown', -20, 14, 4, 10, 1.4, 1.4);
    k.cyl('yellow', -20, 10.5, 4, 3, 5);
    k.cyl('yellow', -20, 8, 4, 3.8, 1);
    solid(-20, 4, 10, 6, 15);
    [[22, -4], [26, 2], [22, 8]].forEach(([x, z]) => { k.brick('brown', x, 0, z, 5, 5, 5); solid(x, z, 5, 5, 5); });
  } },
  liberty: { floor: 0xa0a5a9, wall: 0x9fc7b5, make(k, solid) {
    // The museum: the great torch, the crown and stairs up to the windows.
    k.brick('dark', 0, 0, 18, 10, 3, 10);
    k.box('lime', 0, 3, 18, 3, 7, 3);
    k.box('yellow', 0, 10, 18, 8, 1.4, 8);
    k.box('orange', 0, 11.4, 18, 4, 4, 4);
    k.box('yellow', 0, 15.4, 18, 2, 3, 2);
    solid(0, 18, 10, 10, 18);
    for (let i = 0; i < 11; i++) { k.brick(i % 2 ? 'grey' : 'white', 28, i * 1.4, -12 + i * 4, 9, 1.4, 4); }
    solid(28, 8, 9, 44, 16);
    k.box('lime', -22, 6, 40, 14, 3, 1);
    for (let u = -6; u <= 6; u += 3) k.box('lime', -22 + u, 9, 40, 1.4, 6 - Math.abs(u) * 0.4, 0.8);
    [-24, -12].forEach((x) => { k.brick('white', x, 0, -6, 7, 4, 5); k.box('glass', x, 4.4, -6, 5, 3, 3); k.box('lime', x, 4.4, -6, 1.4, 2.4, 1.4); solid(x, -6, 7, 5, 7); });
    person(k, -10, 10, 'blue');
    person(k, 10, 2, 'red');
  } },
  castle: { floor: 0x6f7378, wall: 0x8d9298, make(k, solid) {
    // The throne room: a red carpet, the throne, knights, banners and treasure.
    k.box('red', 0, 0, 0, 12, 0.25, 70);
    k.brick('grey', 0, 0, 33, 24, 2, 12);
    k.box('yellow', 0, 2, 34, 8, 3, 6);
    k.box('yellow', 0, 5, 37, 8, 9, 1.6);
    k.box('red', 0, 5, 34.4, 6, 0.8, 4.6);
    [-4.6, 4.6].forEach((x) => k.box('yellow', x, 4, 34, 1.4, 2.6, 6));
    solid(0, 34, 12, 8, 10);
    person(k, 0, 33, 'blue', 3.6);
    k.box('yellow', 0, 10.4, 33, 2.4, 1, 2.4);
    [-20, 20].forEach((x) => { [-18, 2, 22].forEach((z) => { statue(k, solid, x, z); k.box('red', x * 1.6, 8, z + 8, 0.6, 9, 6); k.box('yellow', x * 1.58, 11, z + 8, 0.4, 3, 2.4); }); });
    chest(k, solid, -12, 34);
    chest(k, solid, 12, 34);
  } },
  coaster: { floor: 0x2a3b66, wall: 0x8a3fc0, make(k, solid, spin) {
    // The fun house arcade: game machines, a ball pit and balloons.
    [-28, -18, -8, 8, 18, 28].forEach((x, i) => {
      const c = ['red', 'blue', 'green', 'orange'][i % 4];
      k.box(c, x, 0, 36, 6, 10, 4);
      k.box('glass', x, 6, 33.8, 4, 3, 0.4);
      k.box('yellow', x, 10, 36, 6.4, 1.4, 4.4);
      k.cyl('lamp', x, 4.6, 33.6, 0.6, 0.6);
      solid(x, 36, 6, 4, 11);
    });
    for (let i = 0; i < 120; i++) k.cyl(['red', 'blue', 'yellow', 'lime'][i % 4], -30 + (i * 7) % 17, 0.8 + (i % 3) * 0.5, -6 + (i * 5) % 19, 0.9, 1.4);
    [[-31, -8], [-13, -8], [-31, 14], [-13, 14]].forEach(([x, z]) => k.box('white', x, 0, z, 1, 3, 1));
    [[20, -10], [26, 6], [22, 18]].forEach(([x, z], i) => {
      const bunch = new THREE.Group(), b = createKit();
      ['red', 'yellow', 'blue'].forEach((c, j) => b.cyl(c, (j - 1) * 2.4, j % 2 * 2, 0, 1.6, 2.6));
      b.box('white', 0, -6, 0, 0.2, 6, 0.2);
      b.build(bunch);
      spin(bunch, (t) => bunch.position.set(x, 8 + Math.sin(t * 1.5 + i) * 1.2, z));
    });
  } },
  oval: { floor: 0x3f9b3f, wall: 0xf4f4f4, make(k, solid) {
    // The players' rooms: lockers, the trophy cabinet, goal posts and footballs.
    for (let x = -30; x <= 30; x += 6) { k.box(x % 12 ? 'red' : 'blue', x, 0, 39, 5, 12, 3); k.box('yellow', x + 1.4, 6, 37.4, 0.4, 1, 0.3); solid(x, 39, 5, 3, 12); }
    k.brick('brown', 0, 0, 16, 18, 3, 6);
    [-6, 0, 6].forEach((x) => { k.cyl('yellow', x, 3.8, 16, 1.2, 0.8); k.cyl('yellow', x, 5.2, 16, 0.4, 2); k.cyl('yellow', x, 7, 16, 1.8, 2); });
    solid(0, 16, 18, 6, 8);
    [[-6, 16], [6, 16], [-13, 10], [13, 10]].forEach(([x, h]) => { k.cyl('white', x + 22, h / 2, 0, 0.5, h); solid(x + 22, 0, 1.2, 1.2, h); });
    [[-22, -8], [-18, -4], [-25, 2]].forEach(([x, z]) => k.cyl('brick', x, 1, z, 1.1, 2.6, 'x'));
    [-24, -12].forEach((x) => { k.box('brown', x, 1.6, 26, 10, 0.8, 3); [-4, 4].forEach((u) => k.box('grey', x + u, 0, 26, 0.8, 1.6, 2)); solid(x, 26, 10, 3, 2.4); });
    person(k, 14, 20, 'red');
    person(k, -14, 6, 'blue');
  } },
  parliament: { floor: 0x2c5a3a, wall: 0xe4cd9e, make(k, solid) {
    // The chamber: facing benches, the Speaker's chair and tall columns.
    k.box('red', 0, 0, -4, 8, 0.25, 62);
    [-1, 1].forEach((side) => {
      [0, 1, 2].forEach((row) => {
        const x = side * (12 + row * 6);
        k.brick('brown', x, 0, 2, 4, 2 + row * 1.6, 36);
        k.box('green', x, 2.4 + row * 1.6, 2, 2.4, 0.8, 36);
        solid(x, 2, 4, 36, 4 + row * 1.6);
      });
      person(k, side * 18, -6, 'dark', 4.4);
      person(k, side * 24, 10, 'blue', 6);
      [-26, 30].forEach((z) => pillar(k, solid, side * 30, z));
    });
    k.brick('brown', 0, 0, 33, 12, 4, 8);
    k.box('brown', 0, 4, 36, 8, 9, 1.6);
    k.box('yellow', 0, 11, 35, 3, 3, 0.6);
    solid(0, 33, 12, 8, 13);
    person(k, 0, 33, 'black', 4.4);
  } },
};

export function createInteriors(scene, { addGold }) {
  // Every door in the city, built once: a gold frame, a brown door and a red mat to step on.
  const doors = doorList(), kit = createKit(), before = scene.children.length;
  for (const { x, z } of doors) {
    kit.box('brown', x, 0, z + 0.2, 6, 9, 0.8);
    [-3.6, 3.6].forEach((u) => kit.box('yellow', x + u, 0, z, 1.2, 9.4, 1.4));
    kit.box('yellow', x, 9.4, z, 8.4, 1.4, 1.4);
    kit.box('lamp', x, 10.8, z, 2.4, 1.2, 1);
    kit.box('yellow', x + 1.8, 4, z - 0.4, 0.8, 0.8, 0.5);
    kit.box('red', x, 0.2, z - 3, 7, 0.25, 4.6);
  }
  kit.build(scene);
  scene.children.slice(before).forEach((m) => { m.userData.debris = true; });

  let room = null;
  function build(door) {
    const plan = ROOMS[door.kind], { x, z } = door;
    const inside = new THREE.Scene(), home = new THREE.Group(), colliders = [], spins = [], own = [];
    inside.background = new THREE.Color(0x121826);
    const sun = new THREE.DirectionalLight(0xffffff, 1.4);
    sun.position.set(0.4, 1, -0.6);
    inside.add(sun, new THREE.HemisphereLight(0xffffff, 0x665544, 1.1), home);
    home.position.set(x, 0, z);
    const solid = (dx, dz, w, d, top, wall) => colliders.push({ minX: x + dx - w / 2, maxX: x + dx + w / 2, minZ: z + dz - d / 2, maxZ: z + dz + d / 2, top, wall });
    // Walls face inwards only, so the camera behind you sees straight through the near one.
    const sheet = (color, w, h, px, py, pz, rx, ry) => {
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ color, roughness: 0.85 }));
      mesh.position.set(px, py, pz);
      mesh.rotation.set(rx, ry, 0);
      own.push(mesh);
      home.add(mesh);
    };
    sheet(plan.floor, HALF * 2, 84, 0, 0, 0, -Math.PI / 2, 0);
    sheet(plan.wall, HALF * 2, 26, 0, 13, 42, 0, Math.PI);
    sheet(plan.wall, 84, 26, -HALF, 13, 0, 0, Math.PI / 2);
    sheet(plan.wall, 84, 26, HALF, 13, 0, 0, -Math.PI / 2);
    sheet(plan.wall, HALF * 2, 26, 0, 13, -42, 0, 0);
    [[0, 44, 104, 4], [0, -44, 104, 4], [-HALF - 2, 0, 4, 92], [HALF + 2, 0, 4, 92]].forEach(([dx, dz, w, d]) => solid(dx, dz, w, d, 99, true));
    const k = createKit();
    // The way out: a lit green doorway and mat.
    k.box('lime', 0, 0.2, -39, 9, 0.25, 4.6);
    [-5, 5].forEach((u) => k.box('yellow', u, 0, -41.4, 1.2, 2.4, 1.2));   // kept low: the camera looks over it
    plan.make(k, solid, (group, run) => { home.add(group); run(0); spins.push(run); });
    const spots = [];
    upstairs(k, solid, spots);
    k.build(home);
    // The lift: a yellow platform in a frame, up the right hand side.
    const lift = new THREE.Group(), l = createKit();
    l.box('yellow', 0, -0.6, 0, 11.4, 0.6, 11.4);
    [-5.4, 5.4].forEach((u) => l.box('grey', u, 0, 5.4, 0.5, 3, 0.5));
    l.box('grey', 5.4, 0, -5.4, 0.5, 3, 0.5);
    l.build(lift);
    lift.position.set(42, 0, (PAD[0] + PAD[1]) / 2);
    home.add(lift);
    const gold = new THREE.MeshStandardMaterial({ color: 0xffc400, emissive: 0x7a5600, roughness: 0.3 });
    const disc = new THREE.CylinderGeometry(1.2, 1.2, 0.4, 12).rotateX(Math.PI / 2);
    const coins = [];
    for (const [dx, dz] of [[-6, -18], [6, -6], [-6, 6], [6, 20], [0, -26], [-28, -36], [28, -36]]) {   // floor coins
      if (colliders.some((c) => x + dx > c.minX - 1 && x + dx < c.maxX + 1 && z + dz > c.minZ - 1 && z + dz < c.maxZ + 1)) continue;
      const coin = new THREE.Mesh(disc, gold);
      coin.position.set(dx, 3, dz);
      coins.push(coin);
      home.add(coin);
    }
    for (const [dx, dy, dz] of spots) {
      const coin = new THREE.Mesh(disc, gold);
      coin.position.set(dx, dy, dz);
      coins.push(coin);
      home.add(coin);
    }
    // What the walker needs of a world.
    const ride = { mesh: lift, h: 0, to: 0, on: false };
    const world = { colliders, groundAt: (px, pz) => floorAt(px - x, pz - z, ride.h), isWater: () => false };
    return { scene: inside, door, world, coins, spins, ride, t: 0, free() {
      inside.traverse((m) => { if (m.isInstancedMesh) m.dispose(); });
      own.forEach((m) => { m.geometry.dispose(); m.material.dispose(); });
      disc.dispose();
      gold.dispose();
    } };
  }

  const chime = (notes) => notes.forEach((f, i) => note(f, i * 0.14, 0.3, 'triangle', 0.14));

  return {
    doors,
    get room() { return room; },
    // The door whose mat the walker is standing on, if any.
    at: (s) => doors.find((d) => Math.abs(s.x - d.x) < 3.6 && s.z > d.z - 5.4 && s.z < d.z && s.y < 3),
    enter(door, walker) {
      room = build(door);
      walker.start(door.x, 0, door.z - 33, 0);
      room.figure = walker.group;
      room.scene.add(walker.group);   // the figure comes indoors with you
      chime([523, 659, 784]);
      return room;
    },
    // True once the walker has stepped onto the way out.
    update(dt, s) {
      room.t += dt;
      room.spins.forEach((run) => run(room.t));
      // Step on the lift and it goes to the other floor; wait beside it and it comes to you.
      const ride = room.ride, dx = s.x - room.door.x, dz = s.z - room.door.z;
      const on = dx > 36 && dz > PAD[0] && dz < PAD[1];
      if (on && !ride.on) { ride.to = ride.h < UP / 2 ? UP : 0; chime([523, 784]); }
      else if (!on && dx > 30 && dz > PAD[0] - 10 && dz < PAD[1] + 8) ride.to = s.y > UP / 2 ? UP : 0;
      ride.on = on;
      ride.h += Math.max(-7 * dt, Math.min(7 * dt, ride.to - ride.h));
      ride.mesh.position.y = ride.h;
      if (on && !s.airborne) s.y = ride.h;
      for (const c of room.coins) {
        if (!c.visible) continue;
        c.rotation.y += dt * 3;
        if (Math.hypot(room.door.x + c.position.x - s.x, room.door.z + c.position.z - s.z) < 3) {
          c.visible = false;
          addGold(1);
          chime([880, 1320]);
        }
      }
      return s.z < room.door.z - 37.5 && Math.abs(s.x - room.door.x) < 5;
    },
    // Frees the room. With a walker, they step out in front of the door, facing away from it.
    leave(walker) {
      if (!room) return;
      const { door, figure } = room;
      scene.add(figure);
      room.free();
      room = null;
      if (walker) { walker.start(door.x, 0, door.z - 9, Math.PI); chime([784, 523]); }
    },
  };
}
