// Where each kind of vehicle is shown: hangar, warehouse, army base and so on (the cars keep the
// workshop in Garage.js). Same floor, camera and turntable; only the surroundings change.
// Small people and props make the vehicle look big.
import * as THREE from 'three';
import { createKit } from '../gfx/Kit.js';
import { fig } from '../vehicle/Accessories.js';

const floor = (kit, a, b, size = 9) => {
  kit.box('dark', 0, -4, 0, 70, 2.9, 80);
  for (let x = -31.5; x <= 31.5; x += size) for (let z = -36; z <= 36; z += size) kit.box((Math.round((x + z) / size) & 1) ? a : b, x, -1.1, z, size - 0.2, 0.5, size - 0.2);
};
const rnd = (i, n) => (i * 7919 + 13) % n;

const ROOMS = {
  // An aircraft hangar: steel ribs, the big doors open to the sky, painted guide lines.
  fly: { sky: 0x8fc7ee, build(kit) {
    floor(kit, 'grey', 'grey', 12);
    for (let z = -30; z <= 32; z += 6) kit.box('yellow', 0, -0.55, z, 1, 0.1, 3.4);
    [-32, 32].forEach((x) => {
      kit.box('grey', x, -1, -12, 2, 30, 40);
      for (let z = -30; z <= 6; z += 9) kit.box('dark', x * 0.95, -1, z, 2, 32, 1.4);
    });
    [-30, -21].forEach((x) => kit.box('grey', x, -1, -32, 8.6, 34, 1.4));
    [30, 21].forEach((x) => kit.box('grey', x, -1, -32, 8.6, 34, 1.4));
    kit.box('dark', 0, 31, -32, 70, 3, 2);
    for (let x = -28; x <= 28; x += 8) { kit.box('dark', x, 33, -20, 1, 1.4, 24); kit.box('lamp', x, 31.8, -12, 2.4, 1, 1.4); }
    kit.box('white', -8, 0, -60, 30, 3, 3); kit.box('red', -8, 3, -60, 4, 8, 3);   // another plane outside
    for (let i = 0; i < 4; i++) kit.cyl(i % 2 ? 'blue' : 'red', 22 + (i % 2) * 3, 0.9, -18 + i * 2.4, 1.3, 3);
    for (let i = 0; i < 8; i++) kit.box('yellow', -22 + i * 0.5, i, -16, 3.4, 0.5, 1.2);   // boarding steps
  }, people: [[-20, 8], [19, 12], [-16, -12]] },

  // A warehouse: tall racks of crates and roller doors.
  truck: { sky: 0x3a3f47, build(kit) {
    floor(kit, 'grey', 'grey', 9);
    kit.box('dark', 0, -1, -32, 72, 36, 1.6);
    for (let y = 0; y < 22; y += 1.6) [-12, 12].forEach((x) => kit.box('grey', x, y, -30.8, 18, 1.3, 0.8));
    [-12, 12].forEach((x) => kit.box('yellow', x, 22, -30.5, 20, 1.2, 1));
    [-27, 27].forEach((x, s) => {
      for (let z = -26; z <= 10; z += 12) [-3, 3].forEach((dx) => kit.box('blue', x + dx, -1, z, 0.8, 26, 0.8));
      [6, 14, 22].forEach((y, row) => {
        kit.box('orange', x, y, -8, 7, 0.6, 38);
        for (let i = 0; i < 6; i++) if (rnd(i + row * 7 + s * 3, 5)) kit.brick(['tan', 'orange', 'white', 'tan'][rnd(i + row + s, 4)], x, y + 0.6, -24 + i * 6.4, 4.6, 3 + rnd(i + row, 3), 4.6);
      });
      for (let i = 0; i < 4; i++) kit.brick('tan', x, -0.6, -22 + i * 9, 5, 4, 5);
    });
    for (let z = -20; z <= 28; z += 4) [-17, 17].forEach((x) => kit.box(z % 8 ? 'yellow' : 'black', x, -0.55, z, 1, 0.1, 3.6));
  }, people: [[-18, 14], [20, -16]] },

  // A stadium pit: dirt, tyre walls, a crowd in the stands and floodlights.
  jam: { sky: 0x1b2440, build(kit) {
    floor(kit, 'orange', 'orange', 8);
    for (let i = 0; i < 90; i++) kit.stud('tan', -28 + rnd(i, 57), -0.6, -22 + rnd(i * 3, 50));
    kit.box('white', 0, -1, -26, 66, 4, 1.4);
    for (let x = -30; x <= 30; x += 6) kit.box('red', x, -0.5, -25.2, 3, 3, 0.2);
    for (let row = 0; row < 6; row++) {
      kit.box('grey', 0, -1 + row * 3.4, -30 - row * 3, 72, 3.4, 3);
      for (let x = -32; x <= 32; x += 3) {
        const c = ['red', 'yellow', 'blue', 'lime', 'white', 'pink'][rnd(x + 40 + row * 11, 6)];
        kit.box(c, x, 2.4 + row * 3.4, -30 - row * 3, 1.8, 2, 1.4);
        kit.box('yellow', x, 4.4 + row * 3.4, -30 - row * 3, 1.2, 1.2, 1.2);
      }
    }
    [-31, 31].forEach((x) => {
      kit.box('dark', x, -1, -22, 1.4, 34, 1.4);
      kit.box('dark', x, 33, -22, 9, 4, 1.4);
      [-3, 0, 3].forEach((dx) => kit.box('lamp', x + dx, 34, -21, 2.2, 2.2, 0.6));
      for (let z = -12; z <= 20; z += 6.4) [0, 2].forEach((y) => kit.cyl('black', x * 0.82, y, z, 2.8, 2));
    });
  }, people: [[-21, -16], [21, -16]] },

  // An army base: sand, sandbags, tents, a watch tower and a flag.
  military: { sky: 0xa9cbe0, build(kit) {
    floor(kit, 'tan', 'tan', 9);
    for (let row = 0; row < 3; row++) for (let x = -32 + (row % 2) * 2; x <= 32; x += 4.2) if (Math.abs(x) > 9) kit.box('tan', x, -0.6 + row * 1.4, -23, 3.8, 1.3, 2.4);
    [-20, 20].forEach((x) => [0, 1, 2, 3, 4].forEach((i) => kit.box('green', x, -1 + i * 2.2, -34, 18 - i * 3.6, 2.2, 10 - i)));
    [-3, 3].forEach((dx) => [-3, 3].forEach((dz) => kit.box('dark', -27 + dx, -1, -12 + dz, 0.9, 22, 0.9)));
    kit.box('green', -27, 21, -12, 9, 1, 9); kit.box('green', -27, 22, -15.6, 9, 3.4, 0.8); kit.brick('dark', -27, 29, -12, 10, 1.4, 10);
    [-3.6, 3.6].forEach((dx) => [-3.6, 3.6].forEach((dz) => kit.box('dark', -27 + dx, 22, -12 + dz, 0.6, 7, 0.6)));
    kit.box('grey', 27, -1, -16, 0.8, 30, 0.8);
    kit.box('red', 31, 23, -16, 8, 5, 0.3); kit.box('white', 31, 25, -15.8, 8, 1, 0.3);
    for (let i = 0; i < 6; i++) kit.cyl('green', 23 + (i % 2) * 3.2, 0.9, -2 + i * 2.6, 1.4, 3.2);
    for (let i = 0; i < 5; i++) kit.brick('green', -23 + (i % 2) * 4.4, -0.6 + Math.floor(i / 2) * 2.4, 12, 4, 2.4, 4);
  }, people: [[-18, -16], [18, -14], [20, 14]] },

  // A dock: the vehicle floats beside a wooden jetty.
  boat: { sky: 0x8fd0f2, water: true, build(kit) {
    kit.box('blue', 0, -4, 0, 90, 3.2, 100);
    for (let i = 0; i < 80; i++) kit.box(i % 3 ? 'blue' : 'white', -40 + rnd(i, 81), -0.8, -30 + rnd(i * 5, 71), 2.6, i % 3 ? 0.3 : 0.14, 0.8);
    for (let x = -33; x <= 33; x += 3) kit.box('tan', x, -0.5, -22, 2.8, 1.4, 12);
    for (let z = -14; z <= 26; z += 3) kit.box('tan', -26, -0.5, z, 10, 1.4, 2.8);
    [-30, -18, -6, 6, 18, 30].forEach((x) => kit.cyl('dark', x, 1, -16.5, 1, 4));
    kit.brick('white', 20, 0.9, -24, 12, 8, 7); kit.brick('red', 20, 8.9, -24, 13, 2, 8); kit.box('glass', 20, 3, -20.3, 7, 3, 0.4);
    [0, 1, 2, 3, 4].forEach((i) => kit.cyl(i % 2 ? 'white' : 'red', -22, 3 + i * 4, -36, 3 - i * 0.3, 4));   // lighthouse
    kit.box('lamp', -22, 21, -36, 3, 2.4, 3);
  }, people: [[-24, 6], [8, -20]] },

  // A toy workshop: giant blocks, balloons and bunting.
  fun: { sky: 0x6fc3e8, build(kit) {
    floor(kit, 'yellow', 'white', 9);
    kit.box('pink', 0, -1, -32, 72, 34, 1.4);
    for (let x = -30; x <= 30; x += 6) { kit.box(['red', 'yellow', 'lime', 'blue'][rnd(x + 36, 4)], x, 24 - Math.abs(x % 12) / 4, -30.8, 3.6, 3, 0.4); }
    [[-25, -18, 'red'], [-25, -8, 'blue'], [-25, -13, 'yellow', 8], [25, -20, 'lime'], [26, -9, 'orange'], [25, 14, 'purple'], [-24, 14, 'green']].forEach(([x, z, c, y]) => kit.brick(c, x, y || -0.6, z, 8, 8, 8));
    [[-14, 'red'], [-9, 'yellow'], [12, 'blue'], [17, 'lime']].forEach(([x, c], i) => {
      kit.box('grey', x, 0, -27, 0.2, 14 + (i % 2) * 4, 0.2);
      kit.cyl(c, x, 16 + (i % 2) * 4, -27, 2.4, 4.4);
    });
  }, people: [[-18, 6], [19, -2]] },
};

export function buildRoom(name) {
  const room = ROOMS[name];
  if (!room) return null;
  const group = new THREE.Group(), kit = createKit();
  room.build(kit);
  kit.build(group);
  room.people.forEach(([x, z], i) => {
    const who = new THREE.Group(), k = createKit();
    fig(k, { legs: ['blue', 'dark', 'green'][i % 3], torso: ['orange', 'red', 'yellow'][i % 3], extra: () => k.cyl(name === 'military' ? 'green' : 'white', 0, 5.7, 0, 1.1, 0.6) });
    k.build(who);
    who.position.set(x, -0.5, z);
    who.rotation.y = Math.atan2(-x, -z);
    group.add(who);
  });
  group.userData = { sky: room.sky, water: !!room.water };
  return group;
}
export const ROOM_NAMES = Object.keys(ROOMS);
