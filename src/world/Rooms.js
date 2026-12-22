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
// The ground beyond the room, far enough to meet the sky.
const ground = (kit, color, top = -1.6) => kit.box(color, 0, top - 4, -60, 420, 4, 320);
// These rooms are seen from lower and further back than the workshop, so roof and horizon show.
const VIEW = { eye: [14, 25, 76], aim: [0, 14.5, 0], wide: 1.4 };
const rnd = (i, n) => (i * 7919 + 13) % n;

const ROOMS = {
  // An aircraft hangar: corrugated walls on steel columns, a pitched roof on trusses, and the tall
  // doors slid open to the airfield behind the plane.
  fly: { sky: 0x9fd0f4, build(kit, shell) {
    ground(kit, 'green');
    kit.box('grey', 0, -4, 6, 84, 3, 96);   // smooth concrete, running out to the apron
    kit.box('grey', 0, -4, -54, 120, 2.9, 26);
    kit.box('dark', 0, -1.05, -40, 74, 0.1, 0.8);   // door track
    for (let z = -28; z <= 30; z += 6) kit.box('yellow', 0, -1.05, z, 0.9, 0.1, 3.4);
    // Outside: runway, control tower, a parked plane and a line of trees.
    kit.box('dark', 0, -4, -92, 400, 2.9, 26);
    for (let x = -96; x <= 96; x += 12) kit.box('white', x, -1.05, -92, 6, 0.1, 1);
    kit.box('white', 22, -1, -124, 6, 24, 6); kit.box('glass', 22, 23, -124, 11, 6, 11); kit.box('red', 22, 29, -124, 12, 1.4, 12);
    kit.box('white', -20, 2, -68, 22, 3.6, 3.6); kit.box('white', -20, 2.6, -68, 5, 0.8, 20); kit.box('red', -29.5, 5.6, -68, 3, 5, 0.8);
    [-24, -16].forEach((x) => { kit.box('dark', x, -1, -68, 0.6, 3, 0.6); kit.box('black', x, -1, -68, 1.6, 1.6, 1.8); });
    for (let x = -150; x <= 150; x += 14) kit.cyl('green', x, 3, -150 - rnd(x + 200, 12), 6, 8);
    // Side walls.
    [-37, 37].forEach((x) => {
      shell.box('grey', x, -1, -10, 1.4, 31, 62);
      for (let z = -39; z <= 20; z += 2.4) shell.box('white', x * 0.975, -1, z, 0.5, 31, 1);
      for (let z = -40; z <= 20; z += 15) shell.box('dark', x * 0.955, -1, z, 1.2, 31, 1.4);
      [9, 20].forEach((y) => shell.box('dark', x * 0.962, y, -10, 0.4, 0.5, 62));
    });
    // The doors, slid right back to each side, and the beam they hang from.
    [-1, 1].forEach((side) => [0, 1].forEach((i) => {
      const x = side * (33 - i * 4), z = -40 - i * 1.2;
      shell.box('grey', x, -1, z, 7.6, 27, 0.8);
      for (let dx = -3; dx <= 3; dx += 1.5) shell.box('white', x + dx, -1, z + 0.5, 0.5, 27, 0.3);
    }));
    shell.box('dark', 0, 26, -40, 75, 2, 2);
    shell.box('grey', 0, 28, -40, 75, 3, 1);
    for (let i = 0; i < 4; i++) shell.box('grey', 0, 31 + i * 1.8, -40, 66 - i * 17, 1.8, 1);   // gable
    // Pitched roof: two sheets, trusses under them, purlins and roof lights.
    const slope = Math.atan2(8, 37), run = Math.hypot(37, 8);
    [-1, 1].forEach((side) => {
      const at = (x) => 30 + (37 - Math.abs(x)) * 8 / 37;
      shell.box('white', side * 18.5, at(18.5), -10, run, 0.6, 62, 0, 0, -side * slope);
      for (let z = -38; z <= 20; z += 11) {
        shell.box('dark', side * 18.5, at(18.5) - 1.4, z, run, 1, 0.8, 0, 0, -side * slope);
        shell.box('dark', side * 18.5, 28.4, z, 37, 0.6, 0.6);
        [9, 18, 27].forEach((x) => shell.box('dark', side * x, 28.4, z, 0.5, at(x) - 29, 0.5));
      }
      [8, 19, 30].forEach((x) => shell.box('grey', side * x, at(x) - 0.6, -10, 0.6, 0.5, 62));
      [-30, -12, 6].forEach((z) => shell.box('lamp', side * 13, at(13) - 0.7, z, 5, 0.3, 4, 0, 0, -side * slope));
    });
    // Ground equipment along the walls.
    for (let i = 0; i < 4; i++) kit.cyl(i % 2 ? 'blue' : 'red', 31 - (i % 2) * 2.8, 0.6, -22 + i * 2.4, 1.3, 3.2);
    for (let i = 0; i < 8; i++) kit.box('yellow', -33 + i * 0.9, -1, -18, 0.9, i + 1, 4);   // boarding steps
    kit.box('red', -31, -1, 0, 5, 6, 7); kit.box('dark', -31, 5, 0, 5.4, 0.6, 7.4);   // tool chest
  }, people: [[-25, 8], [25, 10], [-22, -24]] },

  // A warehouse: tall racks of crates and roller doors.
  truck: { sky: 0x3a3f47, build(kit, shell) {
    ground(kit, 'dark');
    floor(kit, 'grey', 'grey', 9);
    [-40, 40].forEach((x) => {
      shell.box('grey', x, -1, -6, 1.4, 34, 54);
      for (let z = -30; z <= 18; z += 12) shell.box('dark', x * 0.97, -1, z, 1.2, 34, 1.4);
    });
    [-36.2, 36.2].forEach((x) => shell.box('grey', x, -1, -32.6, 8, 36, 1));
    shell.box('dark', 0, 36, -10, 82, 0.8, 50);
    for (let z = -30; z <= 10; z += 10) {
      shell.box('black', 0, 33.6, z, 80, 1, 0.8);
      for (let x = -36; x <= 36; x += 12) shell.box('black', x, 34.6, z, 0.6, 1.4, 0.6);
      [-18, 0, 18].forEach((x) => { shell.box('black', x, 31.6, z, 0.3, 2, 0.3); shell.box('lamp', x, 30.8, z, 4, 0.8, 2.4); });
    }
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
    ground(kit, 'orange');
    for (let row = 0; row < 6; row++) [-1, 1].forEach((side) => {
      const x = side * (39 + row * 3);
      kit.box('grey', x, -1, -12, 3, 3.4 + row * 3.4, 40);
      for (let z = -30; z <= 6; z += 3) kit.box(['red', 'yellow', 'blue', 'lime', 'white'][rnd(z + 40 + row * 7 + side, 5)], x, 2.4 + row * 3.4, z, 1.4, 2, 1.8);
    });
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
    ground(kit, 'tan');
    for (let i = 0; i < 9; i++) for (let step = 0; step < 4; step++) kit.box(step > 2 ? 'green' : 'tan', -160 + i * 40, -2 + step * 3, -150 - rnd(i, 5) * 4, 46 - step * 11 - rnd(i, 3) * 3, 3, 8);   // hills
    [-44, 44].forEach((x) => { for (let z = -28; z <= 8; z += 9) kit.box('dark', x, -1, z, 0.8, 7, 0.8); [2, 4.5].forEach((y) => kit.box('dark', x, y, -10, 0.3, 0.3, 37)); });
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
    ground(kit, 'blue', -0.8);
    for (let x = -160; x <= 160; x += 20) { kit.box('tan', x, -1, -150, 22, 2, 8); kit.cyl('green', x + rnd(x + 200, 9) - 4, 4, -152, 4, 8); }   // far shore
    kit.brick('dark', -22, -2, -36, 9, 4, 9);
    for (let i = 0; i < 80; i++) kit.box(i % 3 ? 'blue' : 'white', -40 + rnd(i, 81), -0.8, -30 + rnd(i * 5, 71), 2.6, i % 3 ? 0.3 : 0.14, 0.8);
    for (let x = -33; x <= 33; x += 3) kit.box('tan', x, -0.5, -22, 2.8, 1.4, 12);
    for (let z = -14; z <= 26; z += 3) kit.box('tan', -26, -0.5, z, 10, 1.4, 2.8);
    [-30, -18, -6, 6, 18, 30].forEach((x) => kit.cyl('dark', x, 1, -16.5, 1, 4));
    kit.brick('white', 20, 0.9, -24, 12, 8, 7); kit.brick('red', 20, 8.9, -24, 13, 2, 8); kit.box('glass', 20, 3, -20.3, 7, 3, 0.4);
    [0, 1, 2, 3, 4].forEach((i) => kit.cyl(i % 2 ? 'white' : 'red', -22, 3 + i * 4, -36, 3 - i * 0.3, 4));   // lighthouse
    kit.box('lamp', -22, 21, -36, 3, 2.4, 3);
  }, people: [[-24, 6], [8, -20]] },

  // A toy workshop: giant blocks, balloons and bunting.
  fun: { sky: 0x6fc3e8, build(kit, shell) {
    ground(kit, 'yellow');
    floor(kit, 'yellow', 'white', 9);
    [-37, 37].forEach((x) => {
      shell.box('lime', x, -1, -8, 1.4, 33, 49);
      [8, 20].forEach((y) => { for (let z = -28; z <= 12; z += 10) shell.box(['red', 'yellow', 'blue', 'white'][rnd(z + 40 + y, 4)], x * 0.975, y, z, 0.4, 6, 6); });
    });
    shell.box('white', 0, 33, -10, 75, 0.8, 46);
    for (let z = -26; z <= 8; z += 17) [-16, 16].forEach((x) => shell.box('lamp', x, 32.2, z, 8, 0.8, 5));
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
  const group = new THREE.Group(), walls = new THREE.Group(), kit = createKit(), shell = createKit();
  room.build(kit, shell);
  kit.build(group);
  shell.build(walls);
  walls.children.forEach((mesh) => { mesh.castShadow = false; });
  group.add(walls);
  room.people.forEach(([x, z], i) => {
    const who = new THREE.Group(), k = createKit();
    fig(k, { legs: ['blue', 'dark', 'green'][i % 3], torso: ['orange', 'red', 'yellow'][i % 3], extra: () => k.cyl(name === 'military' ? 'green' : 'white', 0, 5.7, 0, 1.1, 0.6) });
    k.build(who);
    who.position.set(x, -0.5, z);
    who.rotation.y = Math.atan2(-x, -z);
    group.add(who);
  });
  group.userData = { sky: room.sky, water: !!room.water, view: VIEW };
  return group;
}
export const ROOM_NAMES = Object.keys(ROOMS);
