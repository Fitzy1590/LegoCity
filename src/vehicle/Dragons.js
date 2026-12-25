// Rideable dragons and wyverns: our own brick designs, flown like the helicopter (GO flies and
// climbs, let go to hover, down arrow lands). Few boxes and no studs, to stay light on phones.
// +z forward, ground at y 0.
import { Group } from 'three';
import { createKit } from '../gfx/Kit.js';

// pace: speed against the helicopter. flame: the colours of its fire.
const HOT = [0xff7a1a, 0xf2cd37, 0xc91a09];
export const DRAGONS = {
  skydragon: { body: 'purple', belly: 'yellow', wing: 'orange', horn: 'white', pace: 1.3, flame: HOT },
  firedragon: { body: 'red', belly: 'orange', wing: 'black', horn: 'tan', pace: 1.3, flame: HOT },
  icedragon: { body: 'white', belly: 'blue', wing: 'glass', horn: 'blue', pace: 1.3, flame: [0x7fd0ff, 0xd8f3ff, 0x2f9be8] },
  wyvern: { body: 'green', belly: 'lime', wing: 'olive', horn: 'white', pace: 1.7, flame: HOT, small: true },
  nightwyvern: { body: 'black', belly: 'purple', wing: 'pink', horn: 'grey', pace: 1.7, flame: [0xb070ff, 0xff5ad0, 0xffffff], small: true },
};

// A wing hinged at the shoulder. The vehicle flaps anything marked userData.flap (1 right, -1 left).
function wing(group, side, y, z, span, d) {
  const kit = createKit(), g = new Group();
  kit.box(d.body, side * span * 0.5, 0, 1.6, span, 0.7, 0.8);   // the bone along the front
  [0, 1, 2].forEach((i) => kit.box(d.wing, side * span * (i + 0.5) / 3, 0.15, -1.4 + i * 0.6, span / 3, 0.4, 5.6 - i * 1.3));
  kit.box(d.horn, side * span, 0, 2.2, 0.6, 0.6, 1.4);   // claw at the tip
  kit.build(g);
  g.position.set(side * 1.6, y, z);
  g.userData.flap = side;
  group.add(g);
}

function dragon(d) {
  return (kit, color, group) => {
    const body = color || d.body, small = !!d.small, w = small ? 2.8 : 4;
    const box = (c, x, y, z, bw, h, l) => kit.box(c, x, y, z, bw, h, l);
    box(body, 0, 3, 0, w, small ? 2.6 : 3.4, 7);
    box(d.belly, 0, 2.6, 0.4, w * 0.6, 0.8, 6);
    // Neck, head, jaw, horns and eyes.
    [0, 1, 2].forEach((i) => box(body, 0, 4.8 + i * 1.6, 3.6 + i * 1.1, w * 0.45, 2, 2));
    box(body, 0, 9.4, 7.6, w * 0.65, 2.2, 3);
    box(d.belly, 0, 9, 8.2, w * 0.5, 0.6, 2.4);
    [-1, 1].forEach((x) => {
      box('yellow', x * w * 0.34, 10.6, 8.2, 0.3, 0.6, 0.6);
      box(d.horn, x * w * 0.22, 11.6, 6.4, 0.5, small ? 1.4 : 2.2, 0.5);
    });
    // Tail with an arrow tip, and spikes down the back.
    for (let i = 0; i < 4; i++) box(body, 0, 3.6 - i * 0.3, -4.4 - i * 2.2, w * (0.55 - i * 0.1), 1.6 - i * 0.25, 2.4);
    box(d.horn, 0, 2.6, -13.2, small ? 2.4 : 3, 0.6, 1.6);
    [-3, -5.8].forEach((z) => box(d.horn, 0, z > -4 ? 6.2 : 4.6, z, 0.5, 1.2, 1));
    // Legs: wyverns have two, dragons four.
    (small ? [[-1.8, 1]] : [[2.2, 1.3], [-2.2, 1.3]]).forEach(([z, t]) => [-1, 1].forEach((x) => {
      box(body, x * w * 0.4, 0.6, z, t, 3, t);
      box(d.horn, x * w * 0.4, 0, z + 0.5, t * 1.1, 0.7, t * 1.6);
    }));
    [-1, 1].forEach((side) => wing(group, side, small ? 5.2 : 6, 1, small ? 10 : 13, { ...d, body }));
  };
}

export const DRAGON_MODELS = Object.fromEntries(Object.entries(DRAGONS).map(([t, d]) => [t, dragon(d)]));

// Flap the wings: slow and small on the ground, big beats in the air, quicker on boost.
export function flap(group, dt, airborne, boost) {
  group.children.forEach((o) => {
    if (!o.userData.flap) return;
    o.userData.beat = (o.userData.beat || 0) + dt * (boost ? 11 : airborne ? 7 : 2.5);
    o.rotation.z = o.userData.flap * (airborne ? 0.12 + 0.55 * Math.sin(o.userData.beat) : 0.25 + 0.12 * Math.sin(o.userData.beat));
  });
}
