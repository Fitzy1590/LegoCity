import { Group } from 'three';
import { createKit } from '../gfx/Kit.js';

// More things to fly, small and big, plus the motorbike. Same conventions as the other
// models: face +z, ground at y 0.

// Wheels in their own group, so they can fold away in flight.
export function gear(group, points, r) {
  const own = createKit(), g = new Group();
  g.userData.gear = true;
  points.forEach(([x, z, top]) => {
    own.box('grey', x, r, z, 0.7, top - r, 0.7);
    own.wheel(x, r, z, r, r);
  });
  own.build(g);
  group.add(g);
}

// A propeller: a red hub with two crossed blades. The vehicle turns anything marked userData.spin.
export function prop(group, x, y, z, r) {
  const kit = createKit(), g = new Group();
  kit.cyl('red', 0, 0, 0, r * 0.22, 1.2, 'z');
  kit.box('grey', 0, -0.3, 0.7, r * 2, 0.6, 0.3);
  kit.box('grey', 0, -r, 0.7, 0.6, r * 2, 0.3);
  kit.build(g);
  g.position.set(x, y, z);
  g.userData.spin = 'z';
  group.add(g);
}

// Little high-wing propeller plane.
export function propPlane(kit, color = 'yellow', group) {
  kit.box(color, 0, 3, -0.5, 4, 3.8, 10);
  kit.box(color, 0, 3.4, -6.5, 2.4, 2.4, 3);
  kit.box('glass', 0, 6.8, 1.5, 3.6, 1.8, 3.4);
  kit.brick(color, 0, 8.6, 1, 18, 0.8, 4);
  kit.brick(color, 0, 5, -7.4, 8, 0.6, 2.4);
  kit.box('red', 0, 5.6, -7.6, 0.8, 4, 2.4);
  prop(group, 0, 4.9, 4.8, 3.2);
  [-2.8, 2.8].forEach((x) => { kit.box('dark', x, 1.4, 1.5, 0.5, 2, 0.5); kit.wheel(x, 1.4, 1.5, 1.4, 1); });
  kit.wheel(0, 0.9, -6, 0.9, 0.7);
  kit.box('dark', 0, 1.2, -6, 0.4, 2.4, 0.4);
}

// Fast jet: pointed nose, swept wings, two tails.
export function jet(kit, color = 'grey', group) {
  kit.box(color, 0, 3, -1, 4.4, 2.8, 15);
  kit.box(color, 0, 3.4, 7.8, 3, 2, 3);
  kit.box('dark', 0, 3.8, 10, 1.6, 1.2, 2);
  kit.box('glass', 0, 5.8, 3.5, 2.6, 1.6, 4.5);
  [[5, 13, -1.5], [8, -4, 3], [4, -7, 16]].forEach(([, z, w], i) =>
    kit.brick(color, 0, 3.6, [1, -2.2, -5][i], [9, 15, 21][i], 0.7, 3.4));
  [-2.6, 2.6].forEach((x) => {
    kit.box('red', x, 5.6, -7.4, 0.6, 4.4, 3);
    kit.cyl('dark', x * 0.5, 4.2, -9, 1.1, 1.4, 'z');
    kit.cyl('lamp', x * 0.5, 4.2, -9.8, 0.7, 0.3, 'z');
  });
  gear(group, [[-2.4, -2, 3.2], [2.4, -2, 3.2], [0, 6, 3.2]], 1.2);
}

// Big airliner: long white body, rows of windows, four engines.
export function airliner(kit, color = 'white', group) {
  kit.box(color, 0, 4, 0, 7, 6.4, 30);
  kit.box(color, 0, 4.6, 16.5, 5.6, 5, 3);
  kit.box('glass', 0, 8.2, 16.6, 4.6, 1.6, 3.2);
  kit.box(color, 0, 5.4, -17, 4.6, 4, 4);
  [-3.55, 3.55].forEach((x) => {
    for (let z = -12; z <= 12; z += 2.4) kit.box('glass', x, 7.6, z, 0.2, 1.3, 1.3);
    kit.box('blue', x, 6, 0, 0.2, 0.9, 30);
  });
  kit.brick(color, 0, 5, 1, 44, 0.9, 7);
  [-16, -8.5, 8.5, 16].forEach((x) => {
    kit.cyl('blue', x, 3.6, 3, 1.5, 5.4, 'z');
    kit.cyl('dark', x, 3.6, 5.8, 1.15, 0.4, 'z');
  });
  kit.brick(color, 0, 7.6, -16, 18, 0.8, 4.4);
  kit.box('blue', 0, 9.4, -16.4, 1, 9, 5);
  kit.box('red', 0, 15, -16.4, 1.2, 2, 5.2);
  gear(group, [[-3, -1, 4.2], [3, -1, 4.2], [0, 13, 4.2]], 1.6);
}

// Seaplane: high wing on two floats.
export function seaplane(kit, color = 'orange', group) {
  [-4, 4].forEach((x) => {
    kit.box('white', x, 0, 0, 2.6, 2, 15);
    kit.box('red', x, 0.3, 8, 2, 1.4, 1.6);
    kit.box('dark', x * 0.7, 2, 3, 0.5, 3, 0.5);
    kit.box('dark', x * 0.7, 2, -3, 0.5, 3, 0.5);
  });
  kit.box(color, 0, 4.6, -0.5, 4.4, 4, 12);
  kit.box(color, 0, 5, -8, 2.6, 2.4, 4);
  kit.box('glass', 0, 8.6, 2.4, 4, 1.8, 3.6);
  kit.brick(color, 0, 10.4, 1.5, 24, 0.8, 4.4);
  kit.brick('white', 0, 7, -9.2, 9, 0.6, 2.6);
  kit.box('white', 0, 7.4, -9.4, 0.8, 4.4, 2.6);
  prop(group, 0, 6.6, 5.8, 3.4);
}

export function motorbike(kit, color = 'red', group) {
  [-4.6, 4.6].forEach((z) => kit.wheel(0, 2.4, z, 2.4, 1.6));
  kit.box('dark', 0, 2.2, 0, 1.6, 1.6, 8);
  kit.box('grey', 0, 1.6, 0, 2.4, 2, 3.2);
  kit.box(color, 0, 3.8, 1.4, 2.6, 2, 3.6);
  kit.box('black', 0, 4, -2, 2.2, 1.2, 4);
  kit.brick(color, 0, 4.8, -4.8, 2.2, 0.8, 2);
  kit.box('grey', 0, 2.4, 4.8, 0.8, 4.8, 0.8);
  kit.box('dark', 0, 7, 4, 5.4, 0.6, 0.6);
  kit.box('lamp', 0, 5.6, 5.3, 1.6, 1.4, 0.6);
  kit.cyl('grey', 1.4, 2, -3.6, 0.6, 5, 'z');
  // Rider with a helmet, on separate meshes so a chosen driver can take the seat.
  const own = createKit(), before = group.children.length;
  [-1, 1].forEach((s) => own.box('blue', s * 1.3, 3.4, -0.6, 0.9, 3, 1.4));
  own.box('white', 0, 5.2, -1, 3, 3.4, 2);
  [-1.9, 1.9].forEach((x) => own.box('white', x, 6.4, 1, 0.8, 0.8, 4));
  own.cyl('yellow', 0, 9.4, -0.8, 1.2, 1.8);
  own.cyl('red', 0, 10.5, -0.9, 1.45, 0.9);
  own.build(group);
  group.children.slice(before).forEach((m) => { m.userData.rider = true; });
}
