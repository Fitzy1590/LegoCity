// Real cities of the world, built the same way as the themed towns (world/Themes.js reads this):
// ground, roads, buildings, two big sights and things dotted about. Our own brick versions, boxes
// and cylinders only, no studs, so they stay light to draw.
import { BUILD } from './Wonders.js';

export const n = (count, f) => { for (let i = 0; i < count; i++) f(i); };
export const sides = (f) => { f(-1); f(1); };
export const pick = (list, r) => list[Math.floor(r * list.length) % list.length];
export const gable = (k, c, x, y, z, w, d) => n(3, (i) => k.box(c, x, y + i * 1.6, z, w - i * w * 0.3, 1.6, d));
const spire = (k, c, x, y, z, r, h) => n(4, (i) => k.cyl(c, x, y + (i + 0.5) * h / 4, z, r * (1 - i * 0.24), h / 4));
const dome = (k, c, x, y, z, r) => n(4, (i) => k.cyl(c, x, y + i * r * 0.24 + r * 0.12, z, r * Math.cos(i * 0.38), r * 0.24));
export const door = (k, x, z, c = 'brown') => k.box(c, x, 0, z, 3.4, 5.4, 0.5);
// Bands of windows round a block, one brick a floor.
const floors = (k, x, z, w, d, y, h, c = 'glass', step = 6) => { for (let v = y + 2.4; v + 2.4 < y + h; v += step) k.box(c, x, v, z, w + 0.3, 2.4, d + 0.3); };
// Posts of wall up the bands turn them into separate windows: three bricks a block, whatever its height.
// Each goes right through the block, so none may sit at an edge, where it would cover a whole face.
const posts = (k, c, x, y, z, w, h, d) => {
  [-w / 6, w / 6].forEach((u) => k.box(c, x + u, y, z, 1.2, h - 0.1, d + 0.5));
  k.box(c, x, y, z, w + 0.5, h - 0.1, 1.2);
};
export const slab = (k, c, x, y, z, w, h, d, glass, step) => { k.box(c, x, y, z, w, h, d); floors(k, x, z, w, d, y, h, glass, step); posts(k, c, x, y, z, w, h, d); };
export const columns = (k, c, x, y, z, w, count, h) => n(count, (i) => k.cyl(c, x - w / 2 + i * (w / (count - 1)), y + h / 2, z, 0.8, h));
export const tree = (k, x, z, c = 'green') => { k.box('brown', x, 0, z, 1.2, 4, 1.2); k.cyl(c, x, 6.5, z, 3.4, 5); };
export const palm = (k, x, z) => { n(4, (i) => k.cyl(i % 2 ? 'brown' : 'tan', x + i * 0.3, 1.4 + i * 2.8, z, 0.8, 2.8)); n(5, (i) => { const a = i * 1.257; k.box(i % 2 ? 'leaf' : 'green', x + 1.2 + Math.cos(a) * 2.8, 11.2, z - Math.sin(a) * 2.8, 5.6, 0.5, 1.6, 0, a, -0.25); }); };
export const car = (k, x, z, c) => { k.box(c, x, 1, z, 9, 2.4, 4.4); k.box('glass', x - 0.6, 3.4, z, 4.6, 2, 4.2); sides((s) => k.cyl('black', x + s * 2.8, 1, z, 1.1, 5, 'z')); };
export const lamp = (k, x, z) => { k.box('black', x, 0, z, 0.6, 9, 0.6); k.cyl('lamp', x, 10, z, 1.2, 1.8); };

// A big landmark from world/Wonders.js, shrunk to fit one block.
function small(kit, x, z, kind, size) {
  const box = (c, px, y, pz, w, h, d, ...turn) => kit.box(c, x + (px - x) * size, y * size, z + (pz - z) * size, w * size, h * size, d * size, ...turn);
  const cyl = (c, px, y, pz, r, len, axis) => kit.cyl(c, x + (px - x) * size, y * size, z + (pz - z) * size, r * size, len * size, axis);
  BUILD[kind]({ box, cyl, brick: box, stud() {}, studs() {} }, x, z, () => {});
}

export const CITIES = {
  newyork: {
    ground: 0xb4b8bd, road: 0x4b5058,
    houses: [
      function glassTower(k, x, z, r) { const h = 34 + Math.floor(r * 40) % 28; slab(k, pick(['blue', 'dark', 'grey'], r * 7), x, 0, z, 14, h, 12); k.box('white', x, h, z, 10, 2, 9); },
      function brownstone(k, x, z) { slab(k, 'brick', x, 0, z, 15, 22, 12, 'lamp'); k.box('dark', x, 22, z, 16, 1.4, 13); k.box('grey', x, 0, z + 7.4, 5, 1.6, 2.4); door(k, x, z + 6.1); },
      function deco(k, x, z) { slab(k, 'tan', x, 0, z, 15, 20, 13); slab(k, 'tan', x, 20, z, 11, 16, 10); slab(k, 'tan', x, 36, z, 7, 10, 7); k.box('grey', x, 46, z, 1, 8, 1); },
    ],
    sight(k, x, z) { slab(k, 'sand', x, 0, z, 28, 26, 22); slab(k, 'sand', x, 26, z, 18, 44, 14); slab(k, 'sand', x, 70, z, 12, 14, 10); k.box('grey', x, 84, z, 7, 8, 7); spire(k, 'grey', x, 92, z, 3, 16); k.cyl('red', x, 110, z, 0.5, 4); },  // Empire State
    second(k, x, z) { small(k, x, z, 'liberty', 0.42); },
    props: [(k, x, z) => car(k, x, z, 'yellow'), (k, x, z) => { k.box('red', x, 0, z, 6, 5, 4); n(3, (i) => k.box(i % 2 ? 'white' : 'red', x - 2 + i * 2, 5, z + 2.6, 2, 0.5, 2)); k.cyl('yellow', x, 8, z, 3, 0.8); }, (k, x, z) => tree(k, x, z), lamp],
  },
  paris: {
    ground: 0xd9d2c3, road: 0x6c6a68,
    houses: [
      function haussmann(k, x, z) { slab(k, 'tan', x, 0, z, 15, 20, 12, 'glass'); k.box('dark', x, 20, z, 14, 4, 11); k.box('grey', x, 24, z, 10, 1.4, 8); sides((s) => k.box('brick', x + s * 4, 24, z, 1.6, 4, 1.6)); n(2, (i) => k.box('black', x, 7.4 + i * 6, z + 6.6, 14, 0.4, 0.8)); door(k, x, z + 6.1, 'blue'); },
      function cafe(k, x, z) { slab(k, 'white', x, 0, z, 14, 16, 11); n(5, (i) => k.box(i % 2 ? 'white' : 'red', x - 5.6 + i * 2.8, 6.4, z + 7.2, 2.8, 0.5, 3.6)); sides((s) => { k.cyl('white', x + s * 4, 2.4, z + 9, 1.8, 0.3); k.box('black', x + s * 4, 0, z + 9, 0.4, 2.4, 0.4); }); gable(k, 'dark', x, 16, z, 15, 12); },
      function bakery(k, x, z) { slab(k, 'sand', x, 0, z, 15, 14, 12); k.box('brown', x, 14, z, 17, 1.4, 13); k.box('brown', x, 6, z + 6.2, 12, 2.2, 0.4); k.box('tan', x, 6.6, z + 6.6, 7, 1, 1, 0, 0, 0.15); door(k, x, z + 6.1); },
    ],
    sight(k, x, z) { small(k, x, z, 'eiffel', 0.55); },
    second(k, x, z) { sides((s) => { k.box('tan', x + s * 11, 0, z, 10, 24, 14); k.box('white', x + s * 11, 8, z + 7.2, 6, 10, 0.4); }); k.box('tan', x, 24, z, 32, 10, 14); k.box('white', x, 34, z, 34, 2, 16); k.box('tan', x, 36, z, 30, 4, 13); n(7, (i) => k.box('brown', x - 12 + i * 4, 27, z + 7.2, 2, 4, 0.4)); },  // Arc de Triomphe
    props: [(k, x, z) => tree(k, x, z), lamp, (k, x, z) => { n(5, (i) => { const w = 7 - i * 1.4; k.box('glass', x, i * 1.3, z, w, 1.3, w); }); k.box('white', x, 6.5, z, 0.6, 1, 0.6); }, (k, x, z) => { k.box('brown', x, 0, z, 5, 3, 3); n(3, (i) => k.cyl(['red', 'pink', 'yellow'][i], x - 1.6 + i * 1.6, 3.8, z, 0.8, 1.6)); }],
  },
  rome: {
    ground: 0xdcc39a, road: 0x8a7b68,
    houses: [
      function villa(k, x, z, r) { slab(k, pick(['orange', 'tan', 'brick'], r * 5), x, 0, z, 15, 16, 12, 'brown'); gable(k, 'brick', x, 16, z, 17, 13); door(k, x, z + 6.1, 'green'); },
      function trattoria(k, x, z) { slab(k, 'yellow', x, 0, z, 15, 12, 12, 'brown'); gable(k, 'brick', x, 12, z, 17, 13); n(5, (i) => k.box(['green', 'white', 'red'][i % 3], x - 5.6 + i * 2.8, 6, z + 7.4, 2.8, 0.5, 4)); door(k, x, z + 6.1); },
      function ruin(k, x, z) { k.box('tan', x, 0, z, 16, 1.6, 12); n(4, (i) => { const h = [10, 14, 6, 12][i]; k.cyl('white', x - 6 + i * 4, 1.6 + h / 2, z, 1.1, h); }); k.box('white', x - 4, 15.6, z, 6, 1.6, 3); },
    ],
    sight(k, x, z) { small(k, x, z, 'colosseum', 0.25); },
    second(k, x, z) { k.cyl('tan', x, 9, z - 4, 14, 18); dome(k, 'grey', x, 18, z - 4, 14); k.box('tan', x, 0, z + 11, 26, 2, 8); columns(k, 'white', x, 2, z + 14, 22, 7, 13); k.box('white', x, 15, z + 11, 26, 2.4, 9); gable(k, 'tan', x, 17.4, z + 11, 26, 9); },  // Pantheon
    props: [(k, x, z) => { k.cyl('white', x, 1, z, 6, 2); k.cyl('glass', x, 2.2, z, 5, 0.5); k.cyl('white', x, 4.4, z, 1, 4); k.cyl('glass', x, 6.6, z, 2, 0.6); }, (k, x, z) => { k.box('brown', x, 0, z, 1, 5, 1); spire(k, 'green', x, 4, z, 2.6, 12); }, (k, x, z) => { k.box('brick', x, 1.4, z, 4, 2, 1.8); sides((s) => k.cyl('black', x + s * 2.2, 1.1, z, 1.1, 0.8, 'z')); k.box('black', x + 2, 3, z, 0.4, 2, 1.4); }, (k, x, z) => { k.box('grey', x, 0, z, 3, 3, 3); k.box('white', x, 3, z, 1.8, 5, 1.4); k.cyl('white', x, 9, z, 0.9, 1.8); }],
  },
  london: {
    ground: 0xa8b0a4, road: 0x44484e,
    houses: [
      function terrace(k, x, z) { slab(k, 'brick', x, 0, z, 16, 18, 11, 'white'); gable(k, 'dark', x, 18, z, 17, 12); n(3, (i) => k.box('brick', x - 6 + i * 6, 19, z, 1.6, 5, 1.6)); door(k, x - 3, z + 5.6, 'blue'); door(k, x + 4, z + 5.6, 'red'); },
      function pub(k, x, z) { k.box('black', x, 0, z, 15, 7, 12); slab(k, 'white', x, 7, z, 15, 9, 12); gable(k, 'dark', x, 16, z, 17, 13); k.box('yellow', x, 5.4, z + 6.2, 12, 1.4, 0.4); door(k, x, z + 6.1, 'green'); },
      function office(k, x, z) { slab(k, 'white', x, 0, z, 14, 30, 12, 'blue'); k.box('grey', x, 30, z, 10, 2, 8); },
    ],
    sight(k, x, z) { small(k, x, z, 'bigben', 0.6); },
    second(k, x, z) { k.box('glass', x, 0.2, z, 46, 0.4, 20); sides((s) => { slab(k, 'sand', x + s * 11, 0, z, 9, 34, 10); spire(k, 'blue', x + s * 11, 34, z, 6, 10); }); k.box('blue', x, 26, z, 14, 2, 6); k.box('grey', x, 9, z, 46, 1.6, 7); sides((s) => n(5, (i) => k.box('blue', x + s * (14 + i * 2.6), 10, z + 3, 0.8, 14 - i * 2.6, 0.8))); },  // Tower Bridge
    props: [(k, x, z) => { k.box('red', x, 1.4, z, 10, 9, 4.6); floors(k, x, z, 10, 4.6, 1.4, 9, 'glass', 4); sides((s) => k.cyl('black', x + s * 3, 1.4, z, 1.3, 5.2, 'z')); }, (k, x, z) => { k.box('red', x, 0, z, 3, 8, 3); k.box('glass', x, 2, z, 3.2, 4.6, 3.2); k.box('red', x, 8, z, 3.4, 0.8, 3.4); }, (k, x, z) => tree(k, x, z), lamp],
  },
  singapore: {
    ground: 0x6dbf77, road: 0x565c63,
    houses: [
      function hdb(k, x, z, r) { slab(k, 'white', x, 0, z, 16, 28, 9, 'glass', 5); k.box(pick(['orange', 'blue', 'lime', 'pink'], r * 9), x, 0, z + 4.7, 3, 28, 0.4); k.box('grey', x, 28, z, 17, 1.4, 10); },
      function shophouse(k, x, z, r) { const c = pick(['pink', 'lime', 'yellow', 'blue', 'orange'], r * 11); k.box(c, x, 0, z, 14, 13, 11); gable(k, 'brick', x, 13, z, 16, 12); n(3, (i) => k.box('white', x - 4 + i * 4, 7, z + 5.6, 2.2, 4, 0.4)); door(k, x, z + 5.6, 'green'); },
      function glassy(k, x, z) { n(3, (i) => k.cyl('glass', x, 6 + i * 11, z, 7 - i, 10)); n(3, (i) => k.cyl('white', x, 11.6 + i * 11, z, 7.6 - i, 1.2)); },
    ],
    sight(k, x, z) { n(3, (i) => slab(k, 'white', x - 13 + i * 13, 0, z, 7, 40, 10)); k.box('grey', x + 3, 40, z, 44, 3, 12); k.box('glass', x + 3, 43, z, 40, 0.6, 7); n(5, (i) => palm(k, x - 14 + i * 8, z - 4)); },  // Marina Bay Sands
    second(k, x, z) { k.box('grey', x, 0, z, 12, 5, 10); k.cyl('white', x, 12, z, 4.4, 14); k.box('white', x, 19, z, 9, 9, 9); k.box('white', x, 19, z + 5.4, 5, 5, 3); sides((s) => k.box('black', x + s * 2, 25, z + 4.7, 1.4, 1.4, 0.3)); k.box('glass', x, 4, z + 12, 3, 17, 2, 0.6); k.box('glass', x, 0.2, z + 18, 24, 0.5, 14); },  // Merlion
    props: [(k, x, z) => { k.cyl('purple', x, 7, z, 1.4, 14); n(6, (i) => { const a = i * 1.047; k.box(i % 2 ? 'pink' : 'purple', x + Math.cos(a) * 3, 14, z + Math.sin(a) * 3, 6, 0.6, 1.2, 0, -a, 0.4); }); }, palm, (k, x, z) => { n(3, (i) => k.cyl('pink', x - 2 + i * 2, 1 + i % 2, z, 1.2, 2 + 2 * (i % 2))); }],
  },
  manila: {
    ground: 0x74b85a, road: 0x77695a,
    houses: [
      function nipaHut(k, x, z) { sides((s) => sides((t) => k.box('brown', x + s * 6, 0, z + t * 4.4, 0.8, 4, 0.8))); k.box('tan', x, 4, z, 14, 7, 11); gable(k, 'sand', x, 11, z, 18, 14); door(k, x, z + 5.6); },
      function bahayNaBato(k, x, z) { k.box('grey', x, 0, z, 15, 6, 12); k.box('brown', x, 6, z, 16, 7, 13); n(5, (i) => k.box('white', x - 6 + i * 3, 7.6, z + 6.7, 2, 4, 0.3)); gable(k, 'brick', x, 13, z, 18, 14); door(k, x, z + 6.1); },
      function sariSari(k, x, z, r) { const c = pick(['lime', 'orange', 'blue', 'yellow'], r * 6); k.box(c, x, 0, z, 13, 10, 10); k.box('grey', x, 10, z, 15, 0.8, 12); k.box('black', x, 3, z + 5.2, 9, 5, 0.3); n(4, (i) => k.box(['red', 'yellow', 'white', 'green'][i], x - 3 + i * 2, 3.4, z + 5.6, 1.4, 2, 0.6)); },
    ],
    sight(k, x, z) { n(9, (i) => k.cyl(i > 6 ? 'grey' : 'leaf', x, 2.5 + i * 5, z, 22 - i * 2.3, 5)); k.cyl('neonOrange', x, 46, z, 2, 2); n(3, (i) => k.cyl('grey', x + i * 2, 50 + i * 5, z - i, 2 + i, 3)); },  // Mayon volcano
    second(k, x, z) { k.box('grey', x, 0, z, 18, 3, 14); k.box('white', x, 3, z, 10, 6, 8); n(4, (i) => k.box('white', x, 9 + i * 7, z, 6 - i * 1.2, 7, 6 - i * 1.2)); spire(k, 'yellow', x, 37, z, 2, 5); person2(k, x, z + 6); sides((s) => { k.box('grey', x + s * 14, 0, z, 0.6, 24, 0.6); k.box('blue', x + s * 14 + 4, 20, z, 7, 2, 0.3); k.box('red', x + s * 14 + 4, 18, z, 7, 2, 0.3); palm(k, x + s * 18, z + 6); }); },  // Rizal monument
    props: [(k, x, z) => { car(k, x, z, 'grey'); k.box('red', x - 0.6, 5.4, z, 8, 1, 4.6); k.box('yellow', x, 2, z + 2.3, 8, 0.8, 0.2); k.box('blue', x + 4, 3.4, z, 1.6, 1, 4.4); }, palm, (k, x, z) => { n(3, (i) => dome(k, 'brown', x - 4 + i * 4, 0, z + (i % 2) * 3, 3 + (i % 2))); }],
  },
  sydney: {
    ground: 0xc9c2b0, road: 0x555a60,
    houses: [
      function terrace(k, x, z, r) { slab(k, pick(['white', 'tan', 'sand'], r * 4), x, 0, z, 15, 15, 12, 'brown'); gable(k, 'brick', x, 15, z, 17, 13); k.box('black', x, 7, z + 6.6, 14, 0.6, 1.4); door(k, x, z + 6.1); },
      function tower(k, x, z) { slab(k, 'white', x, 0, z, 13, 32, 12, 'blue'); k.box('grey', x, 32, z, 8, 2, 8); },
      function surfClub(k, x, z) { k.box('yellow', x, 0, z, 15, 8, 11); gable(k, 'red', x, 8, z, 17, 13); door(k, x, z + 5.6, 'white'); },
    ],
    sight(k, x, z) { small(k, x, z, 'opera', 0.32); },
    second(k, x, z) { k.box('glass', x, 0.2, z, 50, 0.4, 24); sides((s) => k.box('tan', x + s * 22, 0, z, 6, 18, 9)); k.box('dark', x, 9, z, 50, 1.6, 8); n(15, (i) => { const u = -21 + i * 3, y = 10 + 22 * (1 - (u / 22) ** 2); k.box('grey', x + u, y, z + 4, 3.6, 1.4, 1, 0, 0, -Math.atan((2 * 22 * u) / (22 * 22))); k.box('grey', x + u, 10, z + 4, 0.5, y - 10, 0.5); }); },  // Harbour Bridge
    props: [palm, (k, x, z) => tree(k, x, z), (k, x, z) => { k.box('white', x, 0, z, 9, 1.6, 4); k.box('white', x, 2, z, 0.4, 9, 0.4); k.box('red', x + 2.2, 4, z, 4, 5, 0.3); }],
  },
  dubai: {
    ground: 0xe3c58c, road: 0x6b6258,
    houses: [
      function needle(k, x, z, r) { const h = 30 + Math.floor(r * 50) % 24; slab(k, 'glass', x, 0, z, 11, h, 11, 'white', 7); spire(k, 'grey', x, h, z, 4, 10); },
      function sail(k, x, z) { n(8, (i) => k.box(i % 2 ? 'glass' : 'white', x - i * 0.6, i * 4, z, 14 - i * 1.5, 4, 9)); k.box('grey', x + 7, 0, z, 1, 38, 1); },
      function souk(k, x, z) { k.box('tan', x, 0, z, 16, 9, 12); dome(k, 'sand', x - 4, 9, z, 3.6); dome(k, 'sand', x + 4, 9, z, 3.6); n(3, (i) => k.box('brown', x - 5 + i * 5, 0, z + 6.1, 3, 6, 0.4)); },
    ],
    sight(k, x, z) { n(10, (i) => { const w = 20 - i * 1.8; slab(k, 'grey', x, i * 11, z, w, 11, w, 'glass', 5); }); spire(k, 'white', x, 110, z, 2, 26); },  // Burj Khalifa
    second(k, x, z) { k.box('tan', x, 0, z, 30, 12, 18); dome(k, 'white', x, 12, z, 9); sides((s) => { dome(k, 'white', x + s * 11, 12, z, 5); k.cyl('white', x + s * 18, 18, z, 1.6, 36); spire(k, 'yellow', x + s * 18, 36, z, 2.4, 6); }); door(k, x, z + 9.2); },
    props: [palm, (k, x, z) => { sides((s) => sides((t) => k.box('tan', x + s * 2.4, 0, z + t * 0.9, 0.8, 4, 0.8))); k.box('tan', x, 4, z, 6.4, 2.6, 2.6); k.box('tan', x - 0.6, 6.4, z, 2.4, 1.6, 2); k.box('tan', x + 3.4, 5, z, 1.2, 4, 1.2); k.box('tan', x + 4.4, 8, z, 2.6, 1.4, 1.4); }, (k, x, z) => { car(k, x, z, 'white'); }],
  },
  rio: {
    ground: 0x4e9d4a, road: 0x6a6258,
    houses: [
      function favela(k, x, z, r) { n(3, (i) => k.box(pick(['orange', 'blue', 'pink', 'yellow', 'lime', 'red'], r * 13 + i * 0.37), x - 4 + i * 4, i * 5, z - i * 2, 8, 6, 8)); n(3, (i) => k.box('white', x - 4 + i * 4, i * 5 + 2, z - i * 2 + 4.1, 2.4, 2.4, 0.3)); },
      function beachFlat(k, x, z) { slab(k, 'white', x, 0, z, 14, 24, 11, 'glass', 5); k.box('lime', x, 24, z, 16, 1.4, 12); },
      function casa(k, x, z, r) { k.box(pick(['yellow', 'pink', 'orange'], r * 3), x, 0, z, 14, 9, 11); gable(k, 'brick', x, 9, z, 16, 12); door(k, x, z + 5.6, 'blue'); },
    ],
    sight(k, x, z) { n(5, (i) => k.cyl(i % 2 ? 'green' : 'leaf', x, 3 + i * 6, z, 22 - i * 4, 6)); k.box('white', x, 30, z, 5, 3, 5); k.box('white', x, 33, z, 3.4, 14, 2.6); k.box('white', x, 43, z, 20, 2.4, 2); k.box('white', x, 47, z, 2.8, 3.4, 2.4); },  // Christ the Redeemer
    second(k, x, z) { dome(k, 'brown', x - 8, 0, z, 10); n(6, (i) => k.cyl('brown', x + 9, 3 + i * 6, z, 9 - i * 1.1, 6)); k.box('black', x, 30, z, 20, 0.3, 0.3, 0, 0, 0.5); k.box('red', x, 27, z, 4, 3, 3); },  // Sugarloaf and its cable car
    props: [palm, (k, x, z) => { n(5, (i) => k.box(['red', 'yellow', 'blue', 'lime', 'pink'][i], x, 6 + i * 0.3, z, 7, 1, 1, 0, i * 0.628, 0.3)); k.box('brown', x, 0, z, 0.8, 6, 0.8); }, (k, x, z) => { k.cyl('white', x, 2, z, 2, 4); k.box('black', x, 1.4, z, 4.2, 1, 4.2); }],
  },
  india: {
    ground: 0xd8b57a, road: 0x84705c,
    houses: [
      function haveli(k, x, z, r) { slab(k, pick(['pink', 'orange', 'yellow', 'tan'], r * 8), x, 0, z, 15, 15, 12, 'white'); dome(k, 'white', x - 5, 15, z, 2.4); dome(k, 'white', x + 5, 15, z, 2.4); door(k, x, z + 6.1, 'blue'); },
      function bazaar(k, x, z) { k.box('brick', x, 0, z, 15, 8, 11); n(5, (i) => k.box(['red', 'orange', 'purple', 'lime', 'pink'][i], x - 5.6 + i * 2.8, 5, z + 7.4, 2.8, 0.5, 4)); n(4, (i) => k.cyl(['yellow', 'red', 'orange', 'green'][i], x - 4.5 + i * 3, 1, z + 8, 1.2, 2)); },
      function temple(k, x, z) { k.box('orange', x, 0, z, 13, 8, 11); n(4, (i) => k.box(i % 2 ? 'yellow' : 'brick', x, 8 + i * 3, z, 11 - i * 2.4, 3, 9 - i * 2)); spire(k, 'yellow', x, 20, z, 1.6, 5); door(k, x, z + 5.6, 'black'); },
    ],
    sight(k, x, z) { k.box('white', x, 0, z, 40, 4, 30); k.box('white', x, 4, z, 22, 18, 18); k.box('dark', x, 4, z + 9.2, 8, 13, 0.4); sides((s) => k.box('dark', x + s * 8, 5, z + 9.2, 3, 7, 0.4)); k.cyl('white', x, 24, z, 7, 4); dome(k, 'white', x, 26, z, 9.4); spire(k, 'yellow', x, 35, z, 1.2, 6); sides((s) => sides((t) => { k.cyl('white', x + s * 18, 18, z + t * 13, 1.4, 28); dome(k, 'white', x + s * 18, 32, z + t * 13, 2.4); })); },  // Taj Mahal
    second(k, x, z) { k.box('glass', x, 0.3, z, 10, 0.5, 40); sides((s) => n(5, (i) => { k.box('brown', x + s * 9, 0, z - 16 + i * 8, 0.8, 3, 0.8); spire(k, 'green', x + s * 9, 2, z - 16 + i * 8, 2.2, 8); })); k.cyl('white', x, 1.4, z, 4, 2.8); k.cyl('white', x, 5, z, 1, 4); },
    props: [palm, (k, x, z) => { car(k, x, z, 'yellow'); k.box('green', x, 1, z, 9.2, 1.2, 4.6); }, (k, x, z) => { sides((s) => sides((t) => k.box('grey', x + s * 2.4, 0, z + t * 1.6, 1.6, 4, 1.6))); k.box('grey', x, 4, z, 7, 4.4, 4.4); k.box('grey', x + 4.4, 5, z, 3, 3.4, 3.4); k.box('grey', x + 6, 1.6, z, 1, 4.6, 1); k.box('red', x, 8.4, z, 4, 0.6, 4.6); }],
  },
};

// The statue on the Rizal monument.
function person2(k, x, z) {
  sides((s) => k.box('dark', x + s * 0.8, 3, z, 1.2, 3, 1.4));
  k.box('dark', x, 6, z, 3, 4, 1.8);
  k.cyl('dark', x, 11, z, 1.1, 2);
}
