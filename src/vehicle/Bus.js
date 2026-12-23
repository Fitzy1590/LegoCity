import * as THREE from 'three';
import { createKit } from '../gfx/Kit.js';

// South Australian style city buses: red front, white sides, blue and yellow slashes, black
// wraparound windscreen, yellow mirrors, orange sign. No operator names, badges or plates.
// The bendy one's back half is its own group (userData.trailer), hinged at the origin.

// Real Adelaide Metro routes, checked against the operator's published timetable data (December 2026).
const ROUTES = [['G10', 'MARION'], ['G40', 'GOLDEN GROVE'], ['H20', 'GLENELG'], ['H30', 'PARADISE'], ['H33', 'HENLEY BEACH'],
  ['M44', 'GOLDEN GROVE'], ['J1', 'ELIZABETH'], ['J2', 'GREENWITH'], ['W90', 'MARION'], ['99A', 'CITY LOOP'], ['98C', 'CITY LOOP'],
  ['150', 'OSBORNE'], ['174', 'PARADISE'], ['190', 'GLENELG'], ['228', 'SMITHFIELD'], ['263', 'MARION'], ['287', 'HENLEY BEACH'],
  ['500', 'ELIZABETH'], ['502', 'SALISBURY'], ['600', 'OLD REYNELLA']];
const anyRoute = () => ROUTES[Math.floor(Math.random() * ROUTES.length)];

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
  g.fillText(text, 128, 35, 244);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), new THREE.MeshBasicMaterial({ map }));
  panel.position.set(x, y, z);
  panel.rotation.y = turn;
  group.add(panel);
}

// One stretch of body from z0 to z1: white sides, tinted windows, smooth roof, axles.
function shell(kit, z0, z1, axles, doors) {
  const len = z1 - z0, mid = (z0 + z1) / 2;
  kit.box('black', 0, 1.6, mid, 7.4, 1, len);
  kit.box('white', 0, 2.6, mid, 9, 3.4, len);
  kit.box('dark', 0, 2.4, mid, 9.1, 0.5, len);
  kit.box('black', 0, 6, mid, 8.9, 3.8, len);
  for (let z = z0 + 0.3; z < z1; z += 3.4) [-4.5, 4.5].forEach((x) => kit.box('grey', x, 6.1, z, 0.12, 3.6, 0.25));   // window posts
  [-4.52, 4.52].forEach((x) => kit.box('glass', x, 8.5, mid, 0.08, 0.2, len - 0.6));   // glint along the glass
  kit.box('white', 0, 9.8, mid, 9.1, 1, len);
  kit.box('white', 0, 10.8, mid, 8.2, 0.5, len);
  kit.box('grey', 0, 11.3, mid - len * 0.12, 6, 0.9, len * 0.4);   // air conditioner
  kit.box('dark', 0, 12.2, mid - len * 0.12, 4.6, 0.15, len * 0.3);
  kit.box('grey', 0, 11.3, mid + len * 0.28, 4, 0.5, len * 0.18);
  axles.forEach((z) => [-4.2, 4.2].forEach((x) => {
    kit.box('dark', Math.sign(x) * 4.55, 2.3, z, 0.15, 3, 5.8);   // wheel arch
    kit.wheel(x, 2.4, z, 2.4, 1.6);
  }));
  // Doors on the kerb (left) side.
  doors.forEach((z) => {
    kit.box('grey', 4.58, 2, z, 0.12, 7.6, 3.4);
    [-0.8, 0.8].forEach((o) => kit.box('glass', 4.66, 2.5, z + o, 0.08, 6.6, 1.3));
    kit.box('yellow', 4.68, 2, z, 0.08, 0.4, 3.4);
  });
}

// Red nose with a tall windscreen, the route sign, lights and mirrors; z is the very front.
function nose(kit, group, color, z, [number, place]) {
  kit.box(color, 0, 2, z - 1, 9.3, 3.4, 2);
  kit.box('black', 0, 1.6, z + 0.1, 9.4, 1.1, 0.5);          // bumper
  kit.box('black', 0, 5.4, z - 1, 9.2, 5.2, 2);
  kit.box('yellow', 0, 5.1, z + 0.1, 9.3, 0.35, 0.3);
  kit.box('grey', 0, 5.6, z + 0.08, 0.2, 3.2, 0.2);          // windscreen divider
  [-2.2, 2.2].forEach((x) => kit.box('grey', x, 5.6, z + 0.14, 0.18, 2.2, 0.15, 0, 0, x * 0.3));   // wipers
  kit.box('glass', -3, 8, z + 0.06, 1.6, 0.25, 0.1, 0, 0, 0.5);
  kit.box(color, 0, 10.6, z - 1.2, 9.3, 0.7, 2.4);
  kit.box('dark', 0, 3.1, z + 0.08, 3.6, 1.4, 0.15);         // grille
  [-4.6, 4.6].forEach((x) => {
    const side = Math.sign(x);
    kit.box(color, x, 5.4, z - 1.8, 0.4, 5.2, 0.6);
    [2.7, 3.7].forEach((o) => kit.cyl('lamp', side * o, 3.7, z + 0.1, 0.42, 0.3, 'z'));
    kit.box('orange', side * 4.3, 2.9, z + 0.1, 0.5, 0.5, 0.25);
    kit.box('black', x * 1.12, 9.2, z - 0.2, 1.2, 0.35, 0.35);
    kit.box('yellow', x * 1.24, 6.9, z + 0.3, 0.8, 2.4, 0.8);   // mirror
    // Red front quarter with the blue and yellow slashes behind it.
    kit.box(color, x, 2.6, z - 5, 0.35, 3.4, 6);
    kit.box('blue', x * 1.01, 2.7, z - 8.6, 0.35, 3.8, 1.4, 0.5);
    kit.box('yellow', x * 1.02, 2.7, z - 10.2, 0.35, 3.8, 0.9, 0.5);
    sign(group, number, 3.6, side * 4.75, 9.85, z - 3.4, side * Math.PI / 2);
  });
  kit.box('black', 0, 8.7, z + 0.02, 8.6, 2.4, 0.3);        // sign box
  sign(group, `${number} ${place}`, 8.2, 0, 9.85, z + 0.4);
}

// The back end is what the camera sees most, so it carries the colours and the number too.
function tail(kit, group, color, z, number) {
  kit.box('white', 0, 2.6, z + 0.2, 9.1, 7.8, 0.4);
  kit.box(color, 0, 2, z, 9.3, 4.2, 0.5);
  kit.box('black', 0, 1.6, z - 0.2, 9.4, 1, 0.5);
  kit.box('blue', -0.6, 2.4, z - 0.3, 1.4, 3.8, 0.2, 0, 0, -0.6);
  kit.box('yellow', 1, 2.4, z - 0.35, 0.9, 3.8, 0.2, 0, 0, -0.6);
  kit.box('black', 0, 6.6, z - 0.1, 7.8, 2.4, 0.3);
  [-3.7, 3.7].forEach((x) => { kit.box('red', x, 3.6, z - 0.35, 1, 1.2, 0.3); kit.box('orange', x, 4.8, z - 0.35, 1, 0.6, 0.3); });
  kit.box(color, 0, 10.6, z + 1.2, 9.3, 0.7, 2.4);
  sign(group, number, 4, 0, 9.8, z - 0.12, Math.PI);
}

// A coloured line along both roof edges.
function roofline(kit, color, z0, z1) {
  [-4.5, 4.5].forEach((x) => kit.box(color, x, 10.6, (z0 + z1) / 2, 0.3, 0.4, z1 - z0));
}

export function bus(kit, color = 'red', group) {
  const route = anyRoute();
  shell(kit, -13, 11, [-8, 7], [1]);
  nose(kit, group, color, 13, route);
  roofline(kit, color, -11, 11);
  tail(kit, group, color, -13, route[0]);
}

export function bendybus(kit, color = 'red', group) {
  const route = anyRoute();
  shell(kit, 1.2, 15, [2.8, 12], [7.4]);
  nose(kit, group, color, 17, route);
  roofline(kit, color, 1.2, 15);
  const back = new THREE.Group(), own = createKit({ layered: true });
  back.userData.trailer = true;
  shell(own, -17, -1.2, [-11], [-5]);
  tail(own, back, color, -17, route[0]);
  [-4.6, 4.6].forEach((x) => {
    own.box('yellow', x * 1.02, 2.7, -13, 0.35, 3.8, 0.9, 0.5);
    own.box(color, x, 2.6, -15.4, 0.35, 3.4, 3.4);
  });
  roofline(own, color, -15, -1.2);
  own.build(back);
  group.add(back);
  // The concertina: even dark folds round the hinge.
  for (let i = -3; i <= 3; i++) kit.box(i % 2 ? 'black' : 'dark', 0, 2.2, i * 0.38, i % 2 ? 8.4 : 9, i % 2 ? 8.6 : 9, 0.38);
}
