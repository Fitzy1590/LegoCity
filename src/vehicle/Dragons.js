// Rideable dragons and wyverns: our own brick designs, flown like the helicopter (GO flies and
// climbs, let go to hover, down arrow lands). Few boxes and no studs, to stay light on phones.
// +z forward, ground at y 0.
import { Group } from 'three';
import { createKit } from '../gfx/Kit.js';

// pace: speed against the helicopter. flame: the colours of its fire.
// Shapes: heads (how many), long (serpent), pairs (of wings), crown, club (tail), glow (back colours).
const HOT = [0xff7a1a, 0xf2cd37, 0xc91a09], COLD = [0x7fd0ff, 0xd8f3ff, 0x2f9be8], VIOLET = [0xb070ff, 0xff5ad0, 0xffffff];
export const DRAGONS = {
  skydragon: { body: 'purple', belly: 'yellow', wing: 'orange', horn: 'white', pace: 1.3, flame: HOT },
  firedragon: { body: 'red', belly: 'orange', wing: 'black', horn: 'tan', pace: 1.3, flame: HOT },
  icedragon: { body: 'white', belly: 'blue', wing: 'glass', horn: 'blue', pace: 1.3, flame: COLD },
  hydra: { body: 'green', belly: 'tan', wing: 'leaf', horn: 'yellow', pace: 1.2, flame: [0x7dff4a, 0xf2cd37, 0x2f9b3a], heads: 3 },
  golddragon: { body: 'yellow', belly: 'white', wing: 'orange', horn: 'red', pace: 1.4, flame: [0xffffff, 0xffe53b, 0xff8a1e], crown: true },
  lavadragon: { body: 'black', belly: 'orange', wing: 'rust', horn: 'dark', pace: 1.2, flame: HOT, club: true, glow: ['neonOrange', 'neonRed'] },
  stormdragon: { body: 'blue', belly: 'white', wing: 'neonCyan', horn: 'neonYellow', pace: 1.6, flame: [0x00f2fe, 0xffffff, 0x3a6bff], long: true, pairs: 2 },
  rainbowdragon: { body: 'pink', belly: 'white', wing: 'purple', horn: 'yellow', pace: 1.5, flame: [0xc91a09, 0xf2cd37, 0x0055bf], pairs: 2,
    glow: ['red', 'orange', 'yellow', 'lime', 'blue', 'purple'] },
  wyvern: { body: 'green', belly: 'lime', wing: 'olive', horn: 'white', pace: 1.7, flame: HOT, small: true },
  nightwyvern: { body: 'black', belly: 'purple', wing: 'pink', horn: 'grey', pace: 1.7, flame: VIOLET, small: true },
};
export const DRAGON_TYPES = Object.keys(DRAGONS);

// Where each head's fire comes out.
export const mouths = (d) => (d.heads === 3 ? [-4.5, 0, 4.5] : [0]).map((x) => [x, 10, 11]);

// One stretch of wing: a bone along the front, then skin in strips of uneven length for a scalloped edge.
function skin(kit, d, side, span, chord) {
  kit.box(d.body, side * span * 0.5, 0, 1.6, span, 0.7, 0.8);
  [1, 0.72, 0.9].forEach((c, i) => {
    const deep = chord * c;
    kit.box(d.wing, side * span * (i + 0.5) / 3, 0.15, 1.4 - deep / 2, span / 3, 0.35, deep);
    kit.box(d.horn, side * span * (i + 1) / 3, 0.1, 1.4 - deep / 2, 0.3, 0.4, deep);   // finger bone
  });
}

// A wing hinged at the shoulder with an elbow. The vehicle flaps anything marked userData.flap
// (1 right, -1 left), and the tip follows a little behind.
function wing(group, side, y, z, span, d, lag = 0) {
  const g = new Group(), tip = new Group();
  const inner = createKit();
  skin(inner, d, side, span * 0.5, 6.4);
  inner.build(g);
  const outer = createKit();
  skin(outer, d, side, span * 0.55, 5);
  outer.box(d.horn, side * span * 0.56, 0, 2.3, 0.6, 0.6, 1.8);   // claw at the tip
  outer.build(tip);
  tip.position.x = side * span * 0.5;
  g.add(tip);
  g.position.set(side * 1.6, y, z);
  g.userData.flap = side;
  g.userData.beat = -lag;
  group.add(g);
}

function head(box, d, body, x, y, z, w) {
  box(body, x, y, z, w * 0.65, 2.2, 3);
  box(body, x, y + 0.6, z + 2, w * 0.45, 1.2, 1.8);        // snout
  box(d.belly, x, y - 0.7, z + 1.2, w * 0.5, 0.6, 3.2);    // jaw, open
  box('neonOrange', x, y - 0.1, z + 1.4, w * 0.3, 0.4, 2);  // fire in the mouth
  [-1, 1].forEach((s) => {
    box('white', x + s * w * 0.18, y + 0.1, z + 2.7, 0.25, 0.6, 0.25);   // fang
    box('neonYellow', x + s * w * 0.34, y + 1.2, z + 0.6, 0.35, 0.7, 0.7);
    box(d.horn, x + s * w * 0.22, y + 2.4, z - 1.4, 0.5, d.small ? 1.6 : 2.6, 0.5, -0.7);
  });
  if (d.crown) [-1, 0, 1].forEach((s) => box('red', x + s * 0.7, y + 2.2, z + 0.2, 0.4, s ? 1 : 1.6, 0.4));
}

function dragon(d) {
  return (kit, color, group) => {
    const body = color || d.body, small = !!d.small, w = small ? 2.8 : d.long ? 3 : 4;
    const box = (c, x, y, z, bw, h, l, rx, ry, rz) => kit.box(c, x, y, z, bw, h, l, rx, ry, rz);
    const spike = (i) => (d.glow ? d.glow[i % d.glow.length] : d.horn);
    box(body, 0, 3, 0, w, small || d.long ? 2.6 : 3.4, d.long ? 9 : 7);
    box(d.belly, 0, 2.6, 0.4, w * 0.6, 0.8, d.long ? 8 : 6);
    // Chest, then necks curving up to the heads.
    box(body, 0, 3.4, 3.4, w * 0.85, 2.8, 2, -0.3);
    for (const [x] of mouths(d)) {
      [0, 1, 2].forEach((i) => box(body, x * (i + 1) / 3, 4.8 + i * 1.5, 3.8 + i * 1.1, w * 0.4, 2, 2.2, -0.5));
      head(box, d, body, x, 9.2, 7.6, w);
    }
    // Tail, waving for a serpent, with an arrow tip or a club.
    const links = d.long ? 8 : 4, step = d.long ? 1.9 : 2.2;
    let end = null;
    for (let i = 0; i < links; i++) {
      const k = i / links, wave = d.long ? Math.sin(i * 0.9) * 1.6 : 0;
      end = [wave, 3.6 - i * (1.2 / links), -(d.long ? 5.4 : 4.4) - i * step];
      box(body, ...end, w * (0.55 - k * 0.38), 1.6 - k, 2.4);
      if (i % 2 === 0) box(spike(i / 2 + 2), end[0], end[1] + 1.6 - k, end[2], 0.4, 1, 0.9, -0.5);
    }
    if (d.club) {
      box(d.horn, end[0], 2, end[2] - 2, 2.6, 2.6, 2.6);
      [-1, 1].forEach((s) => box('neonOrange', end[0] + s * 1.6, 2.9, end[2] - 2, 0.8, 0.8, 0.8));
    } else box(d.horn, end[0], end[1], end[2] - 2, small ? 2.4 : 3, 0.6, 1.6, 0, Math.PI / 4);
    // Plates down the back.
    [2, 0, -2, -4].forEach((z, i) => box(spike(i), 0, small || d.long ? 5.6 : 6.4, z, 0.5, 1.4, 1.1, -0.5));
    // Legs: wyverns have two, the others four.
    (small ? [[-1.8, 1]] : [[2.2, 1.3], [-2.2, 1.3]]).forEach(([z, t]) => [-1, 1].forEach((x) => {
      box(body, x * w * 0.45, 1.8, z, t * 1.2, 2.2, t * 1.4, 0.3);
      box(body, x * w * 0.45, 0.4, z + 0.3, t, 1.8, t);
      box(d.horn, x * w * 0.45, 0, z + 0.8, t * 1.1, 0.6, t * 1.8);
    }));
    const span = small ? 11 : d.long ? 11 : 15;
    [-1, 1].forEach((side) => {
      wing(group, side, small || d.long ? 5.2 : 6, 1.4, span, { ...d, body });
      if (d.pairs === 2) wing(group, side, 4.6, -5, span * 0.65, { ...d, body }, 1.3);
    });
  };
}

export const DRAGON_MODELS = Object.fromEntries(Object.entries(DRAGONS).map(([t, d]) => [t, dragon(d)]));

// Flap the wings: slow and small on the ground, big beats in the air, quicker on boost.
export function flap(group, dt, airborne, boost) {
  for (const o of group.children) {
    if (!o.userData.flap) continue;
    o.userData.beat = (o.userData.beat || 0) + dt * (boost ? 11 : airborne ? 7 : 2.5);
    const side = o.userData.flap, beat = o.userData.beat, tip = o.children[o.children.length - 1];
    o.rotation.z = side * (airborne ? 0.12 + 0.55 * Math.sin(beat) : 0.25 + 0.12 * Math.sin(beat));
    if (tip?.isGroup) tip.rotation.z = side * (airborne ? 0.45 * Math.sin(beat - 1) : -0.5);
  }
}
