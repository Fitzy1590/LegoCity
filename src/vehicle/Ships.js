// Batmobile, helicopter and three starfighters, built from our own bricks. All face +z.
import * as THREE from 'three';
import { createKit } from '../gfx/Kit.js';

export function batmobile(kit, color = 'black') {
  kit.box('dark', 0, 1.4, 0, 6, 1, 16);
  kit.box(color, 0, 2.4, 0, 7.4, 1.8, 16);
  kit.box(color, 0, 4.2, 4.5, 4.4, 1, 7);              // long bonnet
  kit.box('glass', 0, 4.2, -0.6, 4, 1.8, 4);
  kit.brick(color, 0, 6, -1, 4.4, 0.6, 3.4);
  kit.cyl('dark', 0, 3.6, 8.6, 1.4, 1.4, 'z');
  kit.cyl('yellow', 0, 3.6, 9.4, 0.7, 0.3, 'z');
  [-1, 1].forEach((s) => {
    // Swept fins that step up to a point at the back.
    for (let i = 0; i < 5; i++) kit.box(color, s * 3.4, 4.2 + i * 1.1, -4 - i * 1.1, 0.6, 1.1, 5 - i * 0.9);
    kit.box('lamp', s * 2.6, 2.8, 8.1, 1.4, 0.6, 0.4);
    [-5, 5].forEach((z) => { kit.wheel(s * 4.6, 2.4, z, 2.4, 2.2); kit.box(color, s * 4.4, 4.6, z, 2.8, 0.8, 5.4); });
  });
  kit.cyl('grey', 0, 3.8, -8.6, 1.6, 1.4, 'z');
  kit.cyl('orange', 0, 3.8, -9.4, 1.1, 0.4, 'z');
}

export function heli(kit, color = 'red', group) {
  kit.box(color, 0, 3, 1, 6, 5, 10);
  kit.box('glass', 0, 4, 7, 5.4, 3.6, 2.4);
  kit.box('white', 0, 4.6, 1, 6.2, 1, 10.2);
  kit.box(color, 0, 5.4, -8.5, 1.6, 1.6, 10);
  kit.brick(color, 0, 7, -12.6, 1.2, 3.4, 2);
  kit.brick(color, 0, 8, 1, 4, 0.8, 5);
  kit.cyl('grey', 0, 9.6, 1, 0.7, 1.8);
  [-3, 3].forEach((x) => { kit.box('dark', x, 0.4, 1, 0.8, 0.8, 12); [-3, 4].forEach((z) => kit.box('dark', x, 1.2, z + 0.5, 0.6, 1.8, 0.6)); });
  group.add(rotor(0, 10.8, 1, 'y', 22));
  group.add(rotor(1.1, 8.8, -12.6, 'x', 6));
}

// A spinning part: the vehicle turns anything marked with userData.spin.
function rotor(x, y, z, axis, span) {
  const kit = createKit(), g = new THREE.Group();
  if (axis === 'y') { kit.box('dark', 0, 0, 0, span, 0.3, 1.2); kit.box('dark', 0, 0, 0, 1.2, 0.3, span); }
  else { kit.box('dark', 0, -span / 2, 0, 0.3, span, 0.8); kit.box('dark', 0, -0.4, 0, 0.3, 0.8, span); }
  kit.build(g);
  g.position.set(x, y, z);
  g.userData.spin = axis;
  return g;
}

export function xwing(kit, color = 'white') {
  kit.box(color, 0, 3.6, 0, 3, 2.6, 12);
  kit.box(color, 0, 4, 8.5, 2.2, 1.8, 6);
  kit.box('red', 0, 4.3, 12, 1.4, 1.2, 1.4);
  kit.box('glass', 0, 6.2, 1.5, 2, 1.4, 4);
  kit.brick('grey', 0, 6.2, -2.5, 2.4, 1, 3);
  [-1, 1].forEach((s) => [-1, 1].forEach((up) => {
    // Four wings spread in an X, each with an engine and a long cannon.
    const tilt = s * up * 0.28, y = 4.6 + up * 2.2;
    kit.box(color, s * 6.5, y, -3, 11, 0.5, 4, 0, 0, tilt);
    kit.box('red', s * 7.5, y + up * 0.3, -2.6, 3, 0.6, 1, 0, 0, tilt);
    kit.cyl('grey', s * 2.6, 4.9 + up * 1.1, -4.4, 1.1, 5, 'z');
    kit.cyl('orange', s * 2.6, 4.9 + up * 1.1, -7.1, 0.8, 0.5, 'z');
    kit.cyl('dark', s * 11.8, 4.9 + up * 3.7, 0, 0.3, 11, 'z');
    kit.box('red', s * 11.8, 4.6 + up * 3.7, 5.6, 0.6, 0.6, 0.8);
  }));
}

export function tie(kit, color = 'dark') {
  kit.box('grey', 0, 3.4, 0, 5, 5, 5);
  kit.box('grey', 0, 2.8, 0, 3.8, 6.2, 3.8);
  kit.cyl('black', 0, 5.9, 2.7, 1.7, 0.4, 'z');
  kit.cyl('glass', 0, 5.9, 2.9, 1, 0.3, 'z');
  [-1, 1].forEach((s) => {
    kit.cyl('grey', s * 4, 5.9, 0, 0.9, 4, 'x');
    kit.box(color, s * 6.4, -0.2, 0, 0.8, 12.2, 9);
    kit.box('black', s * 6.9, 1, 0, 0.2, 9.8, 7);
    for (const z of [-4.6, 0, 4.6]) kit.box('grey', s * 7.1, -0.2, z, 0.3, 12.2, 0.5);
    kit.cyl('lime', s * 1.2, 3.6, 2.9, 0.3, 0.8, 'z');
  });
}

export function falcon(kit, color = 'grey') {
  kit.cyl(color, 0, 4, -1, 7.5, 2.4);
  kit.cyl('dark', 0, 4, -1, 7.7, 0.6);
  kit.cyl(color, 0, 5.6, -1, 4, 1);
  [-2.6, 2.6].forEach((x) => kit.box(color, x, 3.2, 8, 2.6, 1.8, 7));
  kit.box(color, 7, 3.4, 2.5, 4, 1.8, 2.4);
  kit.cyl('glass', 8.6, 4.4, 4.4, 1.2, 2, 'z');       // side cockpit
  kit.cyl('white', -3, 7.2, 1, 1.8, 0.5);              // dish
  kit.cyl('dark', -3, 6.4, 1, 0.3, 1.4);
  kit.box('glass', 0, 3.6, -8.6, 9, 1.4, 0.6);         // engine glow
  kit.studs(color, 0, 6.1, -1, 5, 5);
}
