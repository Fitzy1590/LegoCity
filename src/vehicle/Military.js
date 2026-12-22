// The military garage: our own toy designs in khaki and grey, no insignia. All face +z.
import * as THREE from 'three';
import { createKit } from '../gfx/Kit.js';

const wheels = (kit, zs, x = 4.8, r = 2.6) => [-x, x].forEach((px) => zs.forEach((z) => kit.wheel(px, r, z, r, 2.2)));
function spinner(group, x, y, z, span) {
  const kit = createKit(), g = new THREE.Group();
  kit.box('black', 0, 0, 0, span, 0.3, 1.2);
  kit.box('black', 0, 0, 0, 1.2, 0.3, span);
  kit.build(g);
  g.position.set(x, y, z);
  g.userData.spin = 'y';
  group.add(g);
}

function jeep(kit, c = 'olive') {
  wheels(kit, [-5, 5]);
  kit.box(c, 0, 2.6, 0, 8, 2.4, 14);
  kit.brick(c, 0, 5, 5, 7.4, 1.4, 4);
  kit.box('glass', 0, 6.4, 2.6, 7, 2.6, 0.4);
  [-2, 2].forEach((x) => kit.box('black', x, 5, -0.5, 2, 2.6, 2));
  kit.cyl('dark', 0, 7.6, -4, 0.8, 5);
  kit.cyl('pink', 0, 10.4, -2.4, 1.1, 4, 'z');     // the paint blaster
  kit.cyl('yellow', 0, 10.4, -4.8, 1.6, 1.6);
  kit.wheel(0, 5, -8, 2.2, 1.6);
}
function rockettruck(kit, c = 'olive') {
  wheels(kit, [-6, -1, 7], 4.6);
  kit.box('dark', 0, 2.6, 0, 7, 1.4, 20);
  kit.brick(c, 0, 4, 7, 8.4, 5, 5.6);
  kit.box('glass', 0, 6.4, 9.9, 7.4, 2, 0.3);
  kit.box('grey', 0, 6, -4, 3, 3, 4);
  [-3, 0, 3].forEach((x) => [9, 11.6].forEach((y, row) => {
    kit.box(c, x, y, -4 - row, 2.6, 2.4, 9, -0.25);
    kit.cyl('orange', x, y + 2.3 - row * 0.1, 0.4 - row, 0.8, 1, 'z');
  }));
}
function armoured(kit, c = 'sage') {
  wheels(kit, [-5.6, 0, 5.6], 5, 2.6);
  kit.brick(c, 0, 2.6, -1, 9, 4.6, 16);
  kit.brick(c, 0, 2.6, 8, 9, 2.8, 3);
  kit.box('glass', 0, 5.6, 7.2, 7, 1.4, 0.4);
  kit.cyl(c, 0, 8.6, -1, 2.8, 2);
  kit.cyl('grey', 0, 9.4, 3, 0.8, 7, 'z');           // the water cannon
  kit.cyl('blue', 0, 8.8, -5.6, 1.8, 4);
}
function amphib(kit, c = 'tan') {
  wheels(kit, [-5.4, 5.4], 5.2, 3);
  kit.box(c, 0, 3, -1, 8.6, 3.4, 16);
  [[8, 7.4], [9.8, 5]].forEach(([z, w]) => kit.box(c, 0, 3.6, z, w, 2.6, 2));
  kit.brick('orange', 0, 6.4, -1, 9.4, 0.8, 16);
  kit.brick('white', 0, 7.2, -3, 6, 3.6, 6);
  kit.cyl('pink', 0, 8.6, 6.4, 1.6, 3, 'z');          // the bubble blower
  kit.cyl('grey', 0, 5, -10.4, 2.2, 1, 'z');
}
function fighter(kit, c = 'grey') {
  kit.box(c, 0, 3.4, 0, 4, 3, 20);
  kit.box(c, 0, 3.9, 11.5, 2.6, 2, 4);
  kit.box('black', 0, 4.4, 14, 1.2, 1, 1.4);
  kit.box('glass', 0, 6.4, 4, 2.4, 1.6, 5);
  [-1, 1].forEach((s) => {
    for (let i = 0; i < 4; i++) kit.box(c, s * (3 + i * 2.2), 4, -1 - i * 1.6, 2.4, 0.6, 7 - i);
    kit.box('dark', s * 2.4, 5.6, -8, 0.5, 4.6, 3.6, 0, 0, -s * 0.25);
    kit.cyl('orange', s * 9, 3.6, -3, 0.7, 7, 'z');
    kit.box(c, s * 5, 4, -9, 5, 0.5, 3);
  });
  kit.cyl('dark', 0, 4.9, -10.6, 1.5, 1.6, 'z');
  kit.cyl('orange', 0, 4.9, -11.6, 1.1, 0.4, 'z');
  [[-2.6, -3], [2.6, -3], [0, 8]].forEach(([x, z]) => { kit.box('dark', x, 1.4, z, 0.5, 2, 0.5); kit.wheel(x, 1.3, z, 1.3, 1); });
}
function gunship(kit, c = 'olive', group) {
  kit.box(c, 0, 3, 1, 5.4, 4.6, 11);
  kit.box('glass', 0, 4.4, 7.4, 4.6, 2.8, 2.4);
  kit.box(c, 0, 5, -9, 1.6, 1.8, 10);
  kit.brick(c, 0, 6.8, -13.2, 1.2, 3.6, 2);
  kit.brick('dark', 0, 7.6, 0, 3.6, 1, 6);
  kit.cyl('grey', 0, 9.4, 1, 0.7, 2);
  [-1, 1].forEach((s) => {
    kit.box(c, s * 4.6, 4, 0, 4, 0.8, 3);
    kit.cyl('yellow', s * 5, 3, 2.4, 1.1, 5, 'z');     // stud shooters
    kit.box('dark', s * 3, 0.4, 1, 0.8, 0.8, 12);
    [-3, 4].forEach((z) => kit.box('dark', s * 3, 1.2, z, 0.6, 1.8, 0.6));
  });
  spinner(group, 0, 10.6, 1, 24);
  spinner(group, 0, 10.9, 1, 14);
}

// Shared by the jets: three thin legs and wheels.
const legs = (kit, points, y = 1.3) => points.forEach(([x, z]) => { kit.box('dark', x, y + 0.1, z, 0.5, 2.2, 0.5); kit.wheel(x, y, z, 1.3, 1); });
// Body, nose, cockpit: what the pointed jets have in common.
function fuselage(kit, c, w) {
  kit.box(c, 0, 3.4, 0, w, 2.8, 20);
  kit.box(c, 0, 3.8, 11.5, w * 0.6, 2, 4);
  kit.box('black', 0, 4.3, 14.2, 1, 0.9, 1.4);
  kit.box('glass', 0, 6.2, 4.5, 2.4, 1.6, 5);
}
const burner = (kit, x, z) => { kit.cyl('dark', x, 4.8, z, 1.4, 1.6, 'z'); kit.cyl('orange', x, 4.8, z - 1, 1, 0.4, 'z'); };

// Big and broad, with two engines and two tail fins.
function twinjet(kit, c = 'sage') {
  fuselage(kit, c, 6.4);
  [-1, 1].forEach((s) => {
    for (let i = 0; i < 5; i++) kit.box(c, s * (4.2 + i * 2.2), 4.4, -0.5 - i * 1.3, 2.4, 0.6, 9 - i * 1.3);
    kit.box('dark', s * 3, 6.2, -8.5, 0.6, 5, 4);
    kit.box(c, s * 6, 4.4, -10, 5.6, 0.5, 3.6);
    kit.cyl('white', s * 8, 3.4, -1, 0.7, 8, 'z');
    burner(kit, s * 1.8, -10.6);
  });
  legs(kit, [[-3, -3], [3, -3], [0, 9]]);
}
// Long straight wings that sweep, on big round pivots.
function swingwing(kit, c = 'grey') {
  fuselage(kit, c, 4.6);
  [-1, 1].forEach((s) => {
    kit.box(c, s * 3.6, 3.6, -1, 3.4, 2.2, 13);            // wing gloves
    kit.cyl('dark', s * 4.6, 6, 1, 1.4, 0.5);
    for (let i = 0; i < 5; i++) kit.box('white', s * (6 + i * 2.3), 5.2, 0.4 - i * 1.7, 2.5, 0.5, 4.6 - i * 0.4);
    kit.box('red', s * 2.4, 6.2, -8.4, 0.5, 4.4, 3.4);
    kit.box(c, s * 5.4, 4, -9.6, 5.4, 0.5, 3.4);
    burner(kit, s * 1.3, -10.6);
  });
  legs(kit, [[-3, -2], [3, -2], [0, 9]]);
}
// All flat slabs and sharp corners, so nothing shines back.
function stealthjet(kit, c = 'dark') {
  [[13, 2.4], [9, 4.6], [5, 6.4], [1, 7.6], [-3, 8.6], [-7, 7]].forEach(([z, w]) => kit.box(c, 0, 3.6, z, w, 2, 4));
  kit.box('black', 0, 5.6, 5, 2.4, 1.3, 6);
  [-1, 1].forEach((s) => {
    for (let i = 0; i < 4; i++) kit.box(c, s * (5 + i * 2), 4.2, -2 - i * 1.7, 2.2, 0.7, 8 - i * 1.6);
    kit.box(c, s * 3.6, 5.6, -8, 0.5, 4, 4, 0, 0, -s * 0.5);   // slanted tails
    kit.box('black', s * 1.8, 3.9, -9.4, 2.2, 1.2, 1);
  });
  legs(kit, [[-3, -3], [3, -3], [0, 9]], 1.3);
}
// A flying wing: no body or tail at all, just a wide arrowhead with a zig-zag back.
function bomber(kit, c = 'black') {
  for (let i = -8; i <= 8; i++) {
    const x = i * 2.4, out = Math.abs(i);
    const front = 10 - out * 1.7;
    const back = -7 - out * 0.45 + (out % 4 < 2 ? 0 : 1.8);
    kit.box(c, x, 4, (front + back) / 2, 2.45, out < 2 ? 2.2 : out < 5 ? 1.3 : 0.7, front - back);
  }
  kit.box('dark', 0, 6.2, 3, 4.4, 1.2, 6);
  kit.box('glass', 0, 6.6, 6.2, 3.6, 0.8, 0.6);
  [-4.6, 4.6].forEach((x) => kit.box('dark', x, 5.4, -3, 2.6, 0.9, 4));
  legs(kit, [[-6, -2], [6, -2], [0, 6]], 1.7);
}

export const MILITARY = { jeep, rockettruck, armoured, amphib, fighter, twinjet, swingwing, stealthjet, bomber, gunship };
