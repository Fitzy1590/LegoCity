import * as THREE from 'three';
import { createKit } from '../gfx/Kit.js';

// South Australian style city buses: red front, white sides, blue and yellow slashes, black
// wraparound windscreen, yellow mirrors, orange sign. No operator names, badges or plates.
// The bendy one's back half is its own group (userData.trailer), hinged at the origin.

function sign(group, text, w, x, y, z, turn = 0) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#111111';
  g.fillRect(0, 0, 256, 64);
  g.fillStyle = '#ff9d1e';
  g.font = '900 46px monospace';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 128, 35, 240);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), new THREE.MeshBasicMaterial({ map }));
  panel.position.set(x, y, z);
  panel.rotation.y = turn;
  group.add(panel);
}

// One stretch of white body from z0 to z1, with a window band and axles.
function shell(kit, z0, z1, axles) {
  const len = z1 - z0, mid = (z0 + z1) / 2;
  kit.box('dark', 0, 1.6, mid, 7, 1, len);
  kit.box('white', 0, 2.6, mid, 9, 3.6, len);
  kit.box('black', 0, 6.2, mid, 8.8, 3.6, len);
  for (let z = z0 + 0.4; z < z1; z += 3.6) [-4.45, 4.45].forEach((x) => kit.box('white', x, 6.2, z, 0.2, 3.6, 0.5));
  kit.brick('white', 0, 9.8, mid, 9, 1.2, len);
  kit.box('grey', 0, 11.2, mid, 5, 0.8, len * 0.55);
  axles.forEach((z) => [-4.2, 4.2].forEach((x) => kit.wheel(x, 2.4, z, 2.4, 1.6)));
}

// Red nose with the windscreen, sign, lights and mirrors; z is the very front.
function nose(kit, group, color, z) {
  kit.box(color, 0, 2, z - 1, 9.2, 4.2, 2);
  kit.box('black', 0, 6.2, z - 1, 9.2, 4.4, 2);
  kit.box('yellow', 0, 5.7, z + 0.1, 9.3, 0.6, 0.3);
  kit.brick(color, 0, 10.6, z - 1.4, 9.2, 0.8, 2.8);
  [-4.6, 4.6].forEach((x) => {
    kit.box(color, x, 6.2, z - 1.6, 0.4, 4.4, 0.8);
    [-3.2, -1.9].forEach((o) => kit.cyl('lamp', Math.sign(x) * -o, 3.6, z + 0.1, 0.55, 0.3, 'z'));
    kit.box('yellow', x * 1.22, 6.8, z + 0.4, 0.9, 2.4, 0.9);
    kit.box('dark', x * 1.1, 9, z, 1.4, 0.4, 0.4);
    // Red front quarter with the blue and yellow slashes behind it.
    kit.box(color, x, 2.6, z - 5, 0.35, 3.6, 6);
    kit.box('blue', x * 1.01, 2.7, z - 8.6, 0.35, 3.8, 1.4, 0.5);
    kit.box('yellow', x * 1.02, 2.7, z - 10.2, 0.35, 3.8, 0.9, 0.5);
  });
  sign(group, '99 CITY', 6.4, 0, 9.7, z + 0.12);
}

// The back end is what the camera sees most, so it carries the colours too.
function tail(kit, color, z) {
  kit.box('white', 0, 2.6, z + 0.2, 9.1, 7.2, 0.4);
  kit.box(color, 0, 2, z, 9.3, 4.4, 0.5);
  kit.box('blue', -0.6, 2.2, z - 0.3, 1.4, 4.4, 0.2, 0, 0, -0.6);
  kit.box('yellow', 1, 2.2, z - 0.35, 0.9, 4.4, 0.2, 0, 0, -0.6);
  kit.box('black', 0, 7, z - 0.1, 7.6, 2.6, 0.3);
  [-3.6, 3.6].forEach((x) => kit.box('lamp', x, 3.4, z - 0.3, 1.1, 1.4, 0.3));
  kit.brick(color, 0, 11.2, z + 1.2, 9.2, 0.6, 2.4);
}

// A coloured line along both roof edges.
function roofline(kit, color, z0, z1) {
  [-4.3, 4.3].forEach((x) => kit.box(color, x, 11.1, (z0 + z1) / 2, 0.5, 0.4, z1 - z0));
}

export function bus(kit, color = 'red', group) {
  shell(kit, -13, 11, [-8, 7]);
  nose(kit, group, color, 13);
  roofline(kit, color, -11, 11);
  tail(kit, color, -13);
}

export function bendybus(kit, color = 'red', group) {
  shell(kit, 1.2, 15, [2.8, 12]);
  nose(kit, group, color, 17);
  roofline(kit, color, 1.2, 15);
  const back = new THREE.Group(), own = createKit({ layered: true });
  back.userData.trailer = true;
  shell(own, -17, -1.2, [-11]);
  tail(own, color, -17);
  [-4.6, 4.6].forEach((x) => {
    own.box('yellow', x * 1.02, 2.7, -13, 0.35, 3.8, 0.9, 0.5);
    own.box(color, x, 2.6, -15.4, 0.35, 3.6, 3.4);
  });
  roofline(own, color, -15, -1.2);
  own.build(back);
  group.add(back);
  // The concertina: dark folds round the hinge.
  for (let i = -2; i <= 2; i++) kit.box(i % 2 ? 'grey' : 'dark', 0, 2.2, i * 0.55, i % 2 ? 8 : 8.8, i % 2 ? 8.4 : 9, 0.6);
}
