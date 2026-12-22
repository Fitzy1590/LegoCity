import { Group } from 'three';
import { createKit } from '../gfx/Kit.js';
import { prop } from './Planes.js';

// Four more aircraft, told apart by shape, in our own paint: no airline or maker markings.
// Same conventions as the other models: face +z, ground at y 0.

// A round-nosed body from z0 to z1 with its belly at y, one window row per entry of rows.
function body(kit, color, stripe, w, h, y, z0, z1, rows) {
  const len = z1 - z0, mid = (z0 + z1) / 2;
  kit.box(color, 0, y, mid, w, h, len);
  kit.box(color, 0, y + 0.5, z1 + 1, w - 1.4, h - 1.4, 2);
  kit.box('dark', 0, y + h * 0.3, z1 + 2.2, w - 3, h * 0.35, 0.5);
  kit.box('glass', 0, y + h - 2.2, z1 + 1.2, w - 1.2, 1.4, 2);
  kit.box(color, 0, y + h * 0.3, z0 - 2, w - 1.6, h * 0.6, 4);
  kit.box(color, 0, y + h * 0.5, z0 - 5, w - 3, h * 0.4, 2);
  kit.studs(color, 0, y + h, mid, w - 1, len);
  [-1, 1].forEach((s) => {
    rows.forEach((r) => { for (let z = z0 + 1.5; z < z1 - 1; z += 2.4) kit.box('glass', s * (w / 2 + 0.05), y + r, z, 0.2, 1.1, 1.2); });
    kit.box(stripe, s * (w / 2 + 0.08), y + 0.8, mid, 0.2, 0.8, len);
  });
}

// Swept wings with engine pods, and the tail.
function flying(kit, color, stripe, { span, chord, y, z = 0, sweep = 0.34, engines, pod, tailAt, fin }) {
  const half = span / 2;
  [-1, 1].forEach((s) => {
    kit.box(color, s * half / 2, y, z - Math.tan(sweep) * half / 2, half / Math.cos(sweep), 0.8, chord, 0, s * sweep, 0);
    engines.forEach((x) => {
      const ez = z - Math.tan(sweep) * x + chord * 0.35;
      kit.cyl(stripe, s * x, y - pod, ez, pod, pod * 3.4, 'z');
      kit.cyl('dark', s * x, y - pod, ez + pod * 1.75, pod * 0.75, 0.4, 'z');
    });
    kit.box(color, s * span * 0.09, y + 1, tailAt - 1.5, span * 0.19, 0.6, chord * 0.55, 0, s * sweep, 0);
  });
  for (let i = 0; i < 4; i++) kit.box(stripe, 0, y + 1 + i * fin, tailAt - i * 1.1, 0.9, fin, 6 - i * 0.8);
}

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

export function b737(kit, color = 'white', group) {
  body(kit, color, 'green', 5, 5, 3.4, -14, 14, [2.4]);
  flying(kit, color, 'green', { span: 30, chord: 5, y: 4.4, engines: [6], pod: 1.5, tailAt: -16, fin: 2 });
  gear(group, [[-3, -1, 3.6], [3, -1, 3.6], [0, 12, 3.6]], 1.4);
}

export function b747(kit, color = 'white', group) {
  body(kit, color, 'purple', 7, 6.4, 3.8, -23, 23, [3]);
  // The hump: an upper deck behind the cockpit.
  kit.brick(color, 0, 10.2, 15, 5.4, 2.6, 16);
  kit.box(color, 0, 10.2, 6, 4, 1.4, 2);
  kit.box('glass', 0, 11, 23.2, 4.6, 1.3, 0.6);
  [-2.75, 2.75].forEach((x) => { for (let z = 9; z <= 21; z += 2.3) kit.box('glass', x, 11, z, 0.2, 1, 1.1); });
  flying(kit, color, 'purple', { span: 54, chord: 8, y: 5, z: 4, sweep: 0.55, engines: [10, 18], pod: 1.6, tailAt: -26, fin: 3 });
  gear(group, [[-3.6, -2, 4], [3.6, -2, 4], [-3.6, 2, 4], [3.6, 2, 4], [0, 20, 4]], 1.7);
}

export function a380(kit, color = 'white', group) {
  body(kit, color, 'orange', 8.4, 10, 3.8, -23, 23, [2.8, 6.8]);
  flying(kit, color, 'orange', { span: 62, chord: 10, y: 6, z: 6, sweep: 0.5, engines: [12, 22], pod: 2.2, tailAt: -26, fin: 3.6 });
  gear(group, [[-4.4, -3, 4], [4.4, -3, 4], [-4.4, 1, 4], [4.4, 1, 4], [0, 20, 4]], 1.7);
}

export function orion(kit, color = 'grey', group) {
  body(kit, color, 'blue', 4.6, 4.6, 3.4, -9, 9, [2.4]);
  flying(kit, color, 'blue', { span: 34, chord: 5, y: 5, sweep: 0.06, engines: [], pod: 1, tailAt: -11, fin: 2 });
  [-11, -6, 6, 11].forEach((x) => {
    kit.cyl(color, x, 4.7, 2.4, 1.1, 4.6, 'z');
    prop(group, x, 4.7, 5.2, 2.5);
  });
  // The short, slim tail boom, tapering in the body colour.
  kit.box(color, 0, 5.3, -16, 1, 1, 3);
  kit.box(color, 0, 5.5, -18.2, 0.6, 0.6, 1.6);
  gear(group, [[-6, -1, 4.6], [6, -1, 4.6], [0, 8, 3.6]], 1.3);
}
