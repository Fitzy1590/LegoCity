// Famous tanks as brick models, all from one table: the shape, and what each one needs for its
// size, gun, horn and engine. No insignia. Plain boxes rather than studded bricks, to keep the
// triangle count low on phones.
import { tracks } from './Tank.js';

// x: track offset; len/h: hull length and height; turret: arrow (Leopard 2), flat (Abrams),
// round (cast), box (slab sided), dome (low Soviet); tz: turret centre; tw/tl/th: turret size;
// gun: barrel length; fat: barrel radius. shot: [seconds between, ball size, speed, damage].
const t = (name, o) => ({ name, x: 4.6, len: 18, h: 2.6, tz: -1, tw: 8, tl: 8, th: 2.8, gun: 11, fat: 0.7, color: 'green', camo: null, ...o });
export const MORE_TANKS = {
  leopard2: t('Leopard 2', { turret: 'arrow', camo: ['brown', 'black'], color: 'army', skirt: 1, tw: 8.6, tl: 8, gun: 13, metres: 7.7, shot: [0.85, 1.8, 180, 2] }),
  abrams: t('Abrams', { turret: 'flat', color: 'tan', skirt: 1, x: 4.9, len: 19, tw: 10, tl: 9, th: 2.6, gun: 11, rack: 1, flash: 1, metres: 7.9, shot: [1, 2.3, 170, 2.5] }),
  abramsnet: t('Net Abrams', { turret: 'flat', color: 'army', camo: ['brown', 'black'], net: 1, skirt: 1, x: 4.9, len: 19, tw: 10, tl: 9, th: 2.6, metres: 7.9, shot: [0.95, 2.1, 165, 2.5] }),
  centurion: t('Centurion', { turret: 'round', color: 'army', skirt: 2, tw: 7.6, tl: 8.4, gun: 12, fat: 0.6, metres: 7.6, shot: [0.75, 1.6, 145, 2] }),
  challenger2: t('Challenger 2', { turret: 'arrow', color: 'grey', skirt: 1, x: 5, len: 20, tw: 9, tl: 10, th: 3, gun: 12, metres: 8.3, shot: [1.1, 2.4, 150, 3] }),
  leclerc: t('Leclerc', { turret: 'box', color: 'sage', camo: ['brown', 'black'], skirt: 1, tw: 8, tl: 10, th: 2.4, gun: 12, metres: 6.9, shot: [0.55, 1.5, 175, 1.5] }),
  merkava: t('Merkava', { turret: 'arrow', color: 'sage', skirt: 1, x: 4.9, len: 19, tz: -3.5, tw: 7.4, tl: 11, th: 2.4, gun: 14, chains: 1, metres: 7.6, shot: [0.9, 1.9, 160, 2] }),
  k2panther: t('Black Panther', { turret: 'box', color: 'olive', camo: ['tan', 'black'], skirt: 1, tw: 8.4, tl: 10, th: 2.6, gun: 14, metres: 7.5, shot: [0.6, 1.6, 190, 1.5] }),
  type10: t('Type 10', { turret: 'arrow', color: 'green', camo: ['brown'], skirt: 1, x: 4.3, len: 16, tw: 7.6, tl: 7.6, gun: 10, metres: 6.9, shot: [0.45, 1.3, 185, 1.2] }),
  t72: t('T-72', { turret: 'dome', color: 'olive', skirt: 1, len: 17, h: 2.2, tw: 9, th: 2.2, gun: 14, drums: 1, era: 1, metres: 6.9, shot: [1.2, 2.5, 140, 2.5] }),
  t90: t('T-90', { turret: 'dome', color: 'sage', camo: ['green', 'brown'], skirt: 1, len: 17.5, h: 2.2, tw: 9.4, th: 2.4, gun: 14, drums: 1, era: 2, metres: 6.9, shot: [1.05, 2.2, 155, 2.5] }),
  t34: t('T-34', { turret: 'dome', color: 'fern', len: 16, tz: 1, tw: 7, th: 3, gun: 8, drums: 1, metres: 6.1, shot: [0.7, 1.5, 120, 1.5] }),
  sherman: t('Sherman', { turret: 'round', color: 'olive', len: 16, h: 3.6, x: 4.2, tw: 7, tl: 7, th: 3.2, gun: 7, metres: 5.8, shot: [0.6, 1.4, 115, 1.2] }),
  tiger: t('Tiger', { turret: 'box', color: 'tan', camo: ['brown', 'green'], x: 5.4, len: 18, h: 3, tw: 8, tl: 8, th: 3.6, gun: 12, fat: 0.85, brake: 1, metres: 6.3, shot: [1.4, 2.8, 130, 3] }),
  panther: t('Panther', { turret: 'round', color: 'tan', camo: ['green', 'brown'], x: 5, len: 18.5, h: 2.8, tw: 7, tl: 8, gun: 14, brake: 1, metres: 6.9, shot: [0.8, 1.7, 185, 2] }),
  churchill: t('Churchill', { turret: 'box', color: 'green', x: 5.2, len: 21, h: 3.6, tw: 6.4, tl: 7, th: 3, gun: 6, fat: 0.8, horns: 1, metres: 7.4, shot: [1.3, 2.6, 90, 2] }),
  maus: t('Maus', { turret: 'box', color: 'dark', x: 6.4, len: 22, h: 3.6, tz: -4, tw: 9.4, tl: 10, th: 5, gun: 14, fat: 1.2, brake: 1, skirt: 2, metres: 10.2, shot: [2, 3.8, 90, 4] }),
};

function build(kit, c, spec) {
  const { x, len, h, tz, tw, tl, th, gun, fat, turret, camo } = spec;
  const top = 2 + h, w = x * 2 + 2.6, front = len / 2;
  tracks(kit, x, len, h + 0.2);
  kit.box(c, 0, 2, 0, x * 2 - 2.8, h, len);
  kit.box(c, 0, top, -1, w, 1.2, len - 3);                             // deck
  kit.box(c, 0, top - 0.5, front - 1.4, w - 1, 1, 3.6, 0.35);          // sloped nose
  const roof = top + 1.2, mid = roof + th / 2;
  if (turret === 'arrow') {
    kit.box(c, 0, roof, tz - 0.5, tw, th, tl - 1);
    [-1, 1].forEach((s) => kit.box(c, s * tw * 0.23, roof + 0.05, tz + tl / 2 - 0.2, tw * 0.56, th - 0.1, 2.4, 0, s * 0.55));
  } else if (turret === 'flat') {
    kit.box(c, 0, roof, tz - 1, tw, th, tl - 1);
    [-1, 1].forEach((s) => kit.box(c, s * tw * 0.3, roof + 0.05, tz + tl / 2 - 0.6, tw * 0.42, th - 0.4, 3.2, 0, s * 0.3));
  } else if (turret === 'round') {
    kit.cyl(c, 0, mid, tz + 0.5, tw / 2, th);
    kit.box(c, 0, roof + 0.1, tz - tl / 3, tw - 1.4, th - 0.3, tl / 2);
    kit.box(c, 0, roof + 0.4, tz + tw / 2 + 0.2, 3.4, th - 0.8, 1.2);   // mantlet
  } else if (turret === 'dome') {
    kit.cyl(c, 0, roof + th * 0.35, tz, tw / 2, th * 0.7);
    kit.cyl(c, 0, roof + th * 0.85, tz, tw * 0.36, th * 0.35);
  } else kit.box(c, 0, roof, tz, tw, th, tl);
  const deck = roof + (turret === 'dome' ? th * 1.02 : th);
  kit.cyl('dark', -1.6, deck + 0.4, tz - 1, 1.3, 0.9);                  // hatch
  kit.box('black', 1.8, deck, tz - 0.5, 0.8, 1.2, 1.2);                 // sight
  kit.box('black', 1.8, deck + 0.9, tz + 0.9, 0.35, 0.35, 2.6);         // roof gun
  kit.box('dark', -tw / 3, deck, tz - tl / 3, 0.2, 5, 0.2);             // aerial
  const gy = roof + th * 0.55, from = tz + tl / 2 - 0.5;
  kit.cyl(spec.camo ? c : 'dark', 0, gy, from + gun / 2, fat, gun, 'z');
  kit.cyl('dark', 0, gy, from + gun * 0.62, fat * 1.35, 1.8, 'z');
  if (spec.brake) kit.cyl('black', 0, gy, from + gun - 0.6, fat * 1.7, 1.4, 'z');
  else kit.cyl('black', 0, gy, from + gun, fat * 1.1, 0.3, 'z');
  if (spec.skirt) [-1, 1].forEach((s) => {
    const n = spec.skirt === 2 ? 3 : 5, step = (len - 1) / n;
    for (let i = 0; i < n; i++) kit.box(c, s * (x + 1.75), 2.4, -len / 2 + 0.5 + step * (i + 0.5), 0.4, h - 0.2, step - 0.25);
  });
  // Camouflage: flat patches a little proud of the hull and turret.
  camo?.forEach((shade, k) => [-1, 1].forEach((s) => {
    kit.box(shade, s * (x + (spec.skirt ? 2 : 1.5)), 2.8 + k * 0.3, (k ? -4 : 4) * s, 0.15, h - 1.2, 3.2);
    kit.box(shade, s * (tw / 2 - 1.6), deck + 0.02 + k * 0.01, tz - 2 + k * 3.4, 2.4, 0.15, 2.2, 0, 0.5 * s);
    kit.box(shade, s * w / 4, roof, front - 5 - k * 2, 2.6, 0.15, 2);
  }));
  if (spec.rack) {   // stowage basket and boxes behind the turret
    const z = tz - tl / 2 - 1.4;
    [0.2, 1.6].forEach((y) => kit.box('dark', 0, roof + y, z - 0.9, tw, 0.25, 0.25));
    [-tw / 2, -tw / 6, tw / 6, tw / 2].forEach((px) => kit.box('dark', px, roof, z - 0.9, 0.25, 1.8, 0.25));
    [['tan', -2.6], ['olive', 0], ['brown', 2.6]].forEach(([s, px]) => kit.box(s, px, roof + 0.2, z, 2.2, 1.4, 1.6));
    kit.box('yellow', 3.4, roof + 1.6, z, 0.9, 1.1, 0.9);
  }
  if (spec.net) {   // a camouflage-netted roof over the crew, and netting round the barrel
    [-1, 1].forEach((s) => [-1, 1].forEach((e) => kit.box('dark', s * (tw / 2 - 0.4), deck, tz - 1 + e * 3, 0.3, 4.2, 0.3)));
    kit.box('army', 0, deck + 4.2, tz - 1, tw, 0.5, 7);
    for (let i = 0; i < 18; i++) {
      const px = ((i % 3) - 1) * tw / 3.2, pz = tz - 4 + Math.floor(i / 3) * 1.25;
      kit.box(['brown', 'olive', 'black'][(i + Math.floor(i / 3)) % 3], px, deck + 4.7, pz, 2.2, 0.35, 1.1, 0, (i % 5) * 0.4);
    }
    [-1, 1].forEach((s) => kit.box('olive', s * (tw / 2 + 0.1), deck + 2.6, tz - 1, 0.25, 1.8, 6.8));
    for (let z = 2; z < gun - 1.5; z += 2) kit.box(z % 4 ? 'olive' : 'brown', 0, gy - fat - 0.3, from + z, fat * 2.6, fat * 2.6, 1.5, 0, 0, 0.2);
  }
  if (spec.drums) [-2.4, 2.4].forEach((px) => kit.cyl('dark', px, top + 1.6, -front - 0.6, 1.3, 3.6, 'x'));
  if (spec.era) [-1, 0, 1].forEach((i) => {
    for (let k = 0; k < spec.era; k++) kit.box('dark', i * 2.4, roof + 0.3 + k * 0.9, tz + tw / 2 - Math.abs(i) * 1.1 + 0.2, 2, 0.7, 0.8);
  });
  if (spec.chains) for (let px = -3; px <= 3; px += 1.5) {
    kit.box('dark', px, roof - 0.2, tz - tl / 2, 0.2, 1.2, 0.2);
    kit.cyl('black', px, roof - 0.4, tz - tl / 2, 0.45, 0.7, 'x');
  }
  if (spec.horns) [-1, 1].forEach((s) => kit.box(c, s * (x + 0.2), top, front - 0.4, 2.4, 1.4, 3, 0.4));
}

export const MORE_TANK_MODELS = Object.fromEntries(Object.entries(MORE_TANKS).map(([type, spec]) =>
  [type, (kit, color = spec.color) => build(kit, color, spec)]));

// Where the gun ends, how high the turret roof is, and the widest point: in the model's own units.
export function measures(spec) {
  const roof = 2 + spec.h + 1.2, muzzle = spec.tz + spec.tl / 2 - 0.5 + spec.gun;
  return { roof, muzzle, gunY: roof + spec.th * 0.55, width: spec.x * 2 + 3.6, length: Math.max(muzzle, spec.len / 2) + spec.len / 2, deck: roof + spec.th };
}
