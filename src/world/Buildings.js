// One-of-a-kind buildings, so streets rarely repeat. Boxes and cylinders with hardly any studs:
// each costs fewer triangles than the pair of towers it stands in for.
import { hash } from './Layout.js';
import { HOMES, CIVIC } from './Estates.js';

const pick = (list, r) => list[Math.floor(r * list.length) % list.length];
const n = (count, f) => { for (let i = 0; i < count; i++) f(i); };
const sides = (f) => { f(-1); f(1); };
const bands = (k, x, y, z, w, d, h, step = 6) => { for (let v = y + 2; v + 2.4 <= y + h; v += step) k.box('glass', x, v, z, w + 0.3, 2.4, d + 0.3); };
const block = (k, c, x, y, z, w, h, d) => { k.box(c, x, y, z, w, h, d); bands(k, x, y, z, w, d, h); };
const dome = (k, c, x, y, z, r) => n(4, (i) => k.cyl(c, x, y + i * r * 0.22 + r * 0.11, z, r * Math.cos(i * 0.36), r * 0.22));
const spire = (k, c, x, y, z, r, h) => n(4, (i) => k.cyl(c, x, y + (i + 0.5) * h / 4, z, r * (1 - i * 0.24), h / 4));
const gable = (k, c, x, y, z, w, d) => n(3, (i) => k.box(c, x, y + i * 1.4, z, w - i * w * 0.3, 1.4, d));
const door = (k, x, z, w = 4, h = 6, c = 'brown') => k.box(c, x, 0, z, w, h, 0.5);
const pane = (k, x, y, z, w, h) => k.box('glass', x, y, z, w, h, 0.4);
const post = (k, c, x, z, h, r = 0.4) => k.cyl(c, x, h / 2, z, r, h);

// ---- City blocks: [width, depth, height, draw(kit, x, z, random)].
export const CITY_TYPES = [
  ...CIVIC,
  [32, 32, 78, function glassPyramid(k, x, z) { n(9, (i) => { const w = 32 - i * 3.4; k.box(i % 2 ? 'white' : 'glass', x, i * 8, z, w, 8, w); }); k.cyl('yellow', x, 75, z, 0.5, 6); }],
  [30, 16, 76, function twins(k, x, z) { sides((s) => { block(k, 'grey', x + s * 9, 0, z, 11, 60, 14); spire(k, 'blue', x + s * 9, 60, z, 6, 16); }); k.box('white', x, 36, z, 8, 3, 6); }],
  [16, 16, 66, function clock(k, x, z) { k.box('tan', x, 0, z, 14, 46, 14); k.box('white', x, 46, z, 16, 10, 16); sides((s) => { k.cyl('yellow', x, 51, z + s * 8.2, 4, 0.5, 'z'); k.box('black', x, 51, z + s * 8.6, 0.5, 3, 0.2); k.cyl('yellow', x + s * 8.2, 51, z, 4, 0.5, 'x'); }); spire(k, 'dark', x, 56, z, 9, 10); }],
  [30, 30, 58, function pagoda(k, x, z) { n(5, (i) => { const w = 22 - i * 3; k.box('red', x, i * 11, z, w, 8, w); k.box('dark', x, i * 11 + 8, z, w + 8, 1.4, w + 8); k.box('yellow', x, i * 11 + 9.4, z, w + 2, 1.6, w + 2); }); k.cyl('yellow', x, 56, z, 0.8, 6); }],
  [36, 36, 42, function lOffice(k, x, z) { block(k, 'sand', x - 10, 0, z, 14, 42, 34); block(k, 'sand', x + 7, 0, z - 11, 20, 24, 12); k.box('lime', x + 7, 0, z + 7, 16, 0.6, 16); post(k, 'brown', x + 7, z + 7, 7, 1); k.cyl('leaf', x + 7, 9, z + 7, 4.5, 5); }],
  [28, 28, 70, function lookout(k, x, z) { k.cyl('white', x, 27, z, 3.5, 54); k.cyl('grey', x, 55, z, 13, 2); k.cyl('glass', x, 59, z, 12, 6); k.cyl('red', x, 63, z, 14, 2); spire(k, 'white', x, 64, z, 4, 8); }],
  [34, 24, 54, function slabs(k, x, z, r) { const c = pick(['blue', 'white', 'brick'], r); n(8, (i) => { k.box(c, x + (i % 2 ? 4 : -4), i * 6.6, z, 26, 4, 20); k.box('glass', x + (i % 2 ? 4 : -4), i * 6.6 + 4, z, 25, 2.6, 19); }); }],
  [36, 18, 58, function archTower(k, x, z) { sides((s) => block(k, 'dark', x + s * 12, 0, z, 10, 46, 16)); block(k, 'white', x, 46, z, 34, 12, 16); }],
  [28, 28, 70, function twist(k, x, z) { n(11, (i) => k.box(i % 2 ? 'glass' : 'white', x, i * 6.4, z, 19, 6.4, 19, 0, i * 0.14, 0)); post(k, 'grey', x, z, 76, 0.4); }],
  [36, 30, 28, function museum(k, x, z) { k.box('white', x, 0, z - 3, 34, 14, 22); n(7, (i) => post(k, 'tan', x - 15 + i * 5, z + 12, 14, 1)); k.box('white', x, 14, z + 10, 36, 2, 8); dome(k, 'lime', x, 16, z - 3, 10); door(k, x, z + 8.2, 6, 9, 'dark'); }],
  [38, 36, 18, function arena(k, x, z) { sides((s) => { k.box('white', x, 0, z + s * 16, 36, 10, 4); k.box('red', x + s * 16, 0, z, 4, 10, 28); sides((t) => { post(k, 'grey', x + s * 18, z + t * 17, 18); k.box('lamp', x + s * 18, 18, z + t * 17, 4, 2, 1); }); }); k.box('green', x, 0.2, z, 28, 0.3, 28); k.box('white', x, 0.5, z, 28, 0.1, 0.8); }],
  [34, 26, 22, function police(k, x, z) { block(k, 'blue', x, 0, z, 32, 16, 20); k.box('white', x, 16, z, 34, 2, 22); k.box('red', x - 3, 18, z, 4, 2.4, 3); k.box('lamp', x + 3, 18, z, 4, 2.4, 3); door(k, x, z + 10.3, 6, 7, 'white'); }],
  [36, 26, 24, function library(k, x, z) { k.box('brick', x, 0, z, 34, 18, 22); n(6, (i) => pane(k, x - 13 + i * 5.2, 4, z + 11.2, 3, 10)); gable(k, 'dark', x, 18, z, 36, 24); n(5, (i) => k.box(pick(['red', 'blue', 'yellow', 'green', 'purple'], i / 5), x - 6 + i * 3, 22.2, z, 2.4, 6 - (i % 2) * 2, 6)); }],
  [32, 32, 30, function opera(k, x, z) { k.cyl('purple', x, 8, z, 15, 16); k.cyl('yellow', x, 16.5, z, 16, 1); dome(k, 'white', x, 17, z, 14); post(k, 'yellow', x, z, 34); door(k, x, z + 15, 7, 8, 'dark'); }],
  [28, 28, 34, function observatory(k, x, z) { k.cyl('grey', x, 9, z, 12, 18); dome(k, 'white', x, 18, z, 13); k.box('dark', x, 24, z + 6, 3, 3, 14, -0.6); door(k, x, z + 12, 5, 7); }],
  [36, 28, 46, function factory(k, x, z) { k.box('brick', x, 0, z + 3, 34, 14, 20); n(3, (i) => gable(k, 'grey', x - 11 + i * 11, 14, z + 3, 11, 20)); sides((s) => { k.cyl('dark', x + s * 9, 20, z - 10, 2.6, 40); k.cyl('red', x + s * 9, 40, z - 10, 3, 3); k.cyl('white', x + s * 9, 44, z - 10, 2, 4); }); n(5, (i) => pane(k, x - 13 + i * 6.5, 4, z + 13.2, 4, 5)); }],
  [36, 32, 20, function carPark(k, x, z) { n(4, (i) => { k.box('grey', x, i * 5.4, z, 34, 1.2, 28); n(5, (j) => k.box(pick(['red', 'blue', 'yellow', 'lime', 'white'], (i + j) / 5), x - 12 + j * 6, i * 5.4 + 1.2, z + 10, 4, 2, 6)); }); sides((s) => sides((t) => post(k, 'dark', x + s * 16, z + t * 13, 17, 0.8))); k.box('blue', x, 18, z + 14, 8, 6, 1); }],
  [38, 30, 26, function mall(k, x, z) { sides((s) => { k.box('tan', x + s * 12, 0, z, 13, 16, 28); n(3, (i) => pane(k, x + s * 12, 3, z - 9 + i * 9, 13.4, 5)); }); k.box('glass', x, 0, z - 2, 11, 18, 22); gable(k, 'glass', x, 18, z - 2, 12, 22); k.box('red', x, 14, z + 12, 16, 4, 1); }],
  [34, 30, 50, function domes(k, x, z) { k.box('white', x, 0, z, 26, 16, 22); dome(k, 'yellow', x, 16, z, 10); post(k, 'yellow', x, z, 30); sides((s) => sides((t) => { post(k, 'white', x + s * 15, z + t * 13, 38, 1.6); dome(k, 'yellow', x + s * 15, 38, z + t * 13, 2.6); })); door(k, x, z + 11.2, 6, 10, 'dark'); }],
  [24, 24, 44, function waterTower(k, x, z) { sides((s) => sides((t) => post(k, 'dark', x + s * 8, z + t * 8, 28, 0.9))); k.cyl('blue', x, 34, z, 12, 14); spire(k, 'grey', x, 41, z, 13, 6); }],
  [36, 24, 40, function silos(k, x, z, r) { n(3, (i) => { k.cyl(pick(['grey', 'white', 'tan'], r + i / 3), x - 12 + i * 12, 15, z, 5.6, 30); dome(k, 'dark', x - 12 + i * 12, 30, z, 5.6); }); k.box('yellow', x, 33, z, 30, 1, 2); }],
  [34, 26, 20, function glasshouse(k, x, z) { k.box('white', x, 0, z, 34, 2, 24); k.box('glass', x, 2, z, 32, 9, 22); gable(k, 'glass', x, 11, z, 32, 22); n(5, (i) => k.box('white', x - 16 + i * 8, 2, z, 0.8, 10, 22.6)); n(4, (i) => k.box('leaf', x - 12 + i * 8, 2, z + 11.4, 4, 4 + (i % 2) * 2, 1)); }],
  [36, 28, 24, function aquarium(k, x, z) { k.box('blue', x, 0, z, 34, 12, 24); n(6, (i) => k.cyl(i % 2 ? 'glass' : 'blue', x - 14 + i * 5.6, 12 + (i % 2) * 2, z, 4, 24, 'z')); k.box('orange', x, 4, z + 12.4, 10, 5, 0.6); k.box('orange', x + 7, 5, z + 12.4, 4, 3, 0.6); k.box('black', x - 3, 7, z + 12.8, 1, 1, 0.2); }],
  [28, 28, 46, function iceCream(k, x, z) { k.box('lime', x, 0, z, 22, 12, 20); door(k, x, z + 10.2); n(5, (i) => k.cyl('tan', x, 14 + i * 4, z, 2 + i * 1.6, 4)); dome(k, 'brick', x - 3, 32, z, 7); dome(k, 'white', x + 4, 34, z, 6); dome(k, 'red', x, 41, z, 3); }],
  [30, 26, 40, function donut(k, x, z) { k.box('white', x, 0, z, 28, 12, 22); k.box('red', x, 12, z, 30, 2, 24); post(k, 'grey', x, z, 22, 1); n(14, (i) => { const a = i * 0.449; k.box(i % 2 ? 'brick' : 'tan', x + Math.cos(a) * 9, 28 + Math.sin(a) * 9 - 2.5, z, 5, 5, 5, 0, 0, a); }); pane(k, x, 3, z + 11.2, 22, 6); }],
  [30, 30, 30, function burger(k, x, z) { k.box('white', x, 0, z, 24, 8, 22); door(k, x, z + 11.2); k.cyl('tan', x, 11, z, 13, 6); k.cyl('green', x, 15, z, 14.5, 2); k.cyl('brick', x, 18, z, 13.5, 4); k.cyl('yellow', x, 20.6, z, 14, 1.2); dome(k, 'tan', x, 21, z, 13); }],
  [30, 30, 64, function rocketMuseum(k, x, z) { k.box('grey', x, 0, z, 28, 8, 28); k.cyl('white', x, 30, z, 5, 44); spire(k, 'red', x, 52, z, 5, 12); k.cyl('glass', x, 40, z + 4.6, 2, 1, 'z'); sides((s) => { k.box('red', x + s * 7, 8, z, 4, 12, 1.4); k.box('red', x, 8, z + s * 7, 1.4, 12, 4); }); }],
  [24, 24, 88, function mast(k, x, z) { n(8, (i) => { const w = 16 - i * 1.6; k.box(i % 2 ? 'white' : 'red', x, i * 10, z, w, 1, w); sides((s) => sides((t) => k.box(i % 2 ? 'white' : 'red', x + s * w / 2, i * 10, z + t * w / 2, 0.8, 10, 0.8))); }); k.cyl('red', x, 84, z, 0.8, 8); k.cyl('white', x + 4, 62, z, 4, 1, 'x'); }],
  [36, 30, 32, function waterPark(k, x, z) { k.box('white', x, 0.1, z + 4, 34, 1, 20); k.box('glass', x, 1.1, z + 4, 30, 0.4, 16); k.box('grey', x - 13, 0, z - 10, 5, 24, 5); n(9, (i) => k.box(i % 2 ? 'yellow' : 'orange', x - 9 + i * 2.8, 23 - i * 2.6, z - 10 + i * 1.4, 5, 1.4, 5)); k.cyl('red', x - 13, 29, z - 10, 5, 2); }],
  [38, 26, 24, function station(k, x, z) { k.box('brick', x, 0, z - 6, 36, 12, 12); n(5, (i) => pane(k, x - 14 + i * 7, 3, z + 0.2, 3.6, 6)); gable(k, 'dark', x, 12, z - 6, 38, 14); k.box('tan', x, 12, z - 4, 8, 10, 8); k.cyl('white', x, 18, z + 0.2, 3, 0.4, 'z'); k.box('green', x, 8, z + 7, 36, 1, 12); n(4, (i) => post(k, 'grey', x - 15 + i * 10, z + 12, 8)); }],
  [32, 28, 36, function gallery(k, x, z) { [['red', -7, 0, 2, 16], ['white', 5, 12, -2, 18], ['blue', -5, 23, 0, 12], ['yellow', 8, 0, 6, 12]].forEach(([c, u, y, v, w]) => { k.box(c, x + u, y, z + v, w, 11, w); pane(k, x + u, y + 3, z + v + w / 2 + 0.2, w - 5, 5); }); }],
  [30, 30, 44, function fortOffice(k, x, z) { k.box('grey', x, 0, z, 22, 26, 22); bands(k, x, 0, z, 22, 22, 26, 8); sides((s) => sides((t) => { post(k, 'tan', x + s * 12, z + t * 12, 34, 3.4); spire(k, 'red', x + s * 12, 34, z + t * 12, 4.4, 10); })); door(k, x, z + 11.3, 6, 9); }],
  [34, 34, 40, function drum(k, x, z, r) { const c = pick(['orange', 'blue', 'green'], r); n(6, (i) => { k.cyl(c, x, i * 6.5 + 1, z, 16, 2); k.cyl('glass', x, i * 6.5 + 4.2, z, 14.5, 4.4); }); k.cyl('white', x, 40, z, 16, 2); }],
  [36, 24, 50, function wave(k, x, z) { n(7, (i) => { const h = 24 + Math.round(Math.sin(i * 1.1) * 14) + 12; k.box(i % 2 ? 'white' : 'glass', x - 15 + i * 5, 0, z + Math.sin(i * 1.1) * 4, 5, h, 14); }); }],
  [34, 30, 34, function fire(k, x, z) { k.box('red', x - 4, 0, z, 26, 14, 22); n(3, (i) => k.box('white', x - 12 + i * 8, 0, z + 11.2, 6, 9, 0.4)); k.box('dark', x - 4, 14, z, 28, 1.4, 24); k.box('red', x + 13, 0, z - 4, 8, 30, 8); gable(k, 'dark', x + 13, 30, z - 4, 10, 10); k.box('yellow', x - 4, 10, z + 11.3, 22, 2, 0.3); }],
];

// ---- Single lots (up to 16 x 15, 18 tall): draw(kit, x, z, wall, roof).
export const LOT_TYPES = [
  ...HOMES,
  null,   // the plain house
  function cottage(k, x, z, wall) { k.box('white', x, 0, z, 13, 6, 11); gable(k, 'brick', x, 6, z, 16, 13); k.box('brick', x + 4, 8, z - 2, 2, 5, 2); door(k, x, z + 5.7, 3, 4.6, wall); sides((s) => pane(k, x + s * 4, 2, z + 5.7, 2.6, 2.6)); },
  function logCabin(k, x, z) { n(5, (i) => k.box(i % 2 ? 'brown' : 'tan', x, i * 1.6, z, 14 + (i % 2), 1.6, 11 + (i % 2))); gable(k, 'dark', x, 8, z, 16, 13); door(k, x, z + 6.2, 3, 5, 'dark'); k.box('grey', x - 6, 0, z, 3, 13, 3); },
  function windmill(k, x, z) { n(4, (i) => k.cyl('white', x, 2 + i * 3.6, z, 4.6 - i * 0.7, 3.6)); spire(k, 'red', x, 14.4, z, 3.2, 4); k.box('brown', x, 12, z + 4, 13, 1.2, 0.4, 0, 0, 0.8); k.box('brown', x, 12, z + 4.4, 13, 1.2, 0.4, 0, 0, -0.8); door(k, x, z + 4.5, 2.4, 4); },
  function chapel(k, x, z) { k.box('white', x, 0, z - 1, 10, 8, 12); gable(k, 'dark', x, 8, z - 1, 12, 13); k.box('white', x, 0, z + 5, 4, 15, 4); spire(k, 'dark', x, 15, z + 5, 2.8, 5); door(k, x, z + 7.2, 2.4, 4.6); },
  function cafe(k, x, z, wall) { k.box(wall, x, 0, z - 2, 15, 8, 10); pane(k, x, 1.6, z + 3.2, 12, 4.4); n(5, (i) => k.box(i % 2 ? 'white' : 'red', x - 6 + i * 3, 7, z + 4.6, 3, 0.5, 3.4)); k.cyl('white', x, 11, z - 2, 2.6, 4); k.cyl('brown', x, 13.2, z - 2, 2, 0.4); sides((s) => { post(k, 'grey', x + s * 5, z + 6, 2.4); k.cyl('yellow', x + s * 5, 2.6, z + 6, 2, 0.3); }); },
  function bakery(k, x, z) { k.box('tan', x, 0, z, 14, 9, 11); k.box('brick', x, 9, z, 15, 1.2, 12); k.cyl('yellow', x, 13, z, 3.4, 10, 'x'); n(3, (i) => k.box('brown', x - 3 + i * 3, 16.2, z, 1, 0.6, 5)); pane(k, x - 2.5, 2, z + 5.7, 7, 4); door(k, x + 4.5, z + 5.7); },
  function florist(k, x, z) { k.box('lime', x, 0, z - 2, 14, 8, 9); gable(k, 'green', x, 8, z - 2, 15, 10); pane(k, x, 2, z + 2.7, 10, 4); n(6, (i) => { k.box('brown', x - 6.2 + i * 2.5, 0, z + 5, 1.8, 1.4, 1.8); k.box(pick(['red', 'yellow', 'purple'], i / 3), x - 6.2 + i * 2.5, 1.4, z + 5, 1.4, 1.2, 1.4); }); },
  function igloo(k, x, z) { dome(k, 'white', x, 0, z, 8); k.cyl('white', x, 1.6, z + 7, 3, 5, 'z'); door(k, x, z + 9.6, 3, 3.4, 'dark'); },
  function treeHouse(k, x, z, wall, top) { post(k, 'brown', x, z, 9, 2); k.box('tan', x, 8, z, 11, 0.8, 10); k.box(wall, x, 8.8, z, 8, 5, 7); gable(k, top, x, 13.8, z, 10, 8); k.box('brown', x + 5, 0, z + 4, 1.6, 8.4, 0.6, 0, 0, 0.2); k.cyl('leaf', x - 5, 14, z - 3, 3.4, 4); },
  function barn(k, x, z) { k.box('red', x, 0, z, 14, 9, 12); gable(k, 'grey', x, 9, z, 16, 13); door(k, x, z + 6.2, 7, 7, 'white'); k.box('red', x, 0.4, z + 6.5, 9, 0.7, 0.2, 0, 0, 0.75); k.box('red', x, 0.4, z + 6.5, 9, 0.7, 0.2, 0, 0, -0.75); },
  function mushroom(k, x, z) { k.cyl('white', x, 4.5, z, 4.4, 9); k.cyl('red', x, 10, z, 8, 2); dome(k, 'red', x, 11, z, 7); sides((s) => { k.box('white', x + s * 3, 13, z + 4, 2, 2, 2); pane(k, x + s * 2.4, 4, z + 4.2, 1.8, 2); }); door(k, x, z + 4.5, 2.4, 3.6); },
  function domeHouse(k, x, z, wall) { k.cyl(wall, x, 2.5, z, 7.5, 5); dome(k, 'white', x, 5, z, 7.5); k.cyl('glass', x, 12, z, 2, 1.4); door(k, x, z + 7.5, 3, 4.4); },
  function towerHouse(k, x, z, wall, top) { k.box(wall, x, 0, z, 8, 16, 8); n(3, (i) => pane(k, x, 3 + i * 4.4, z + 4.2, 4, 2.6)); spire(k, top, x, 16, z, 6, 6); k.box(wall, x + 6, 0, z, 4, 6, 7); },
  function farmhouse(k, x, z) { k.box('yellow', x, 0, z - 1, 14, 8, 10); gable(k, 'brown', x, 8, z - 1, 16, 11); k.box('white', x, 4.6, z + 5.5, 15, 0.6, 3); n(4, (i) => post(k, 'white', x - 6.6 + i * 4.4, z + 6.6, 4.6, 0.3)); door(k, x, z + 4.2, 3, 4.4, 'red'); },
  function adobe(k, x, z) { k.box('orange', x - 2, 0, z, 12, 7, 12); k.box('tan', x + 4, 0, z + 1, 7, 5, 9); k.box('tan', x - 3, 7, z - 1, 7, 4, 7); n(4, (i) => k.cyl('brown', x - 6 + i * 2.6, 6, z + 6.6, 0.4, 1.4, 'z')); door(k, x - 2, z + 6.2, 3, 4.4); },
  function beachHut(k, x, z, wall) { n(5, (i) => k.box(i % 2 ? 'white' : wall, x - 5 + i * 2.5, 2, z, 2.5, 7, 9)); gable(k, 'blue', x, 9, z, 14, 10); sides((s) => sides((t) => post(k, 'brown', x + s * 5, z + t * 3.5, 2))); door(k, x, z + 4.7, 3, 5, 'blue'); },
  function caravan(k, x, z, wall) { k.box('white', x, 2, z, 14, 7, 8); k.box(wall, x, 4, z, 14.3, 1.6, 8.3); k.cyl('black', x, 1.6, z + 4, 1.6, 1, 'z'); k.cyl('black', x, 1.6, z - 4, 1.6, 1, 'z'); pane(k, x - 3, 5.8, z + 4.2, 4, 2.4); door(k, x + 4, z + 4.2, 2.6, 5); k.box('grey', x + 8, 2, z, 3, 0.6, 1); },
  function garage(k, x, z, wall, top) { k.box(wall, x - 3, 0, z - 2, 10, 9, 10); gable(k, top, x - 3, 9, z - 2, 11, 11); k.box('grey', x + 5, 4.6, z, 7, 0.6, 9); post(k, 'grey', x + 7.6, z + 4, 4.6, 0.3); k.box('blue', x + 5, 0.8, z, 4.4, 1.6, 8); k.box('glass', x + 5, 2.4, z, 4, 1.4, 4); },
  function playground(k, x, z) { k.box('tan', x, 0.1, z, 16, 0.3, 14); k.box('red', x - 4, 4, z - 2, 4, 0.6, 4); sides((s) => post(k, 'blue', x - 4 + s * 1.6, z - 2, 7)); gable(k, 'yellow', x - 4, 7, z - 2, 6, 5); k.box('yellow', x - 4, 0.2, z + 3, 2.4, 0.4, 7, 0.55); sides((s) => post(k, 'grey', x + 4 + s * 3, z, 7)); k.box('grey', x + 4, 7, z, 7, 0.5, 0.5); k.box('green', x + 4, 2, z, 3, 0.4, 1.4); },
  function gazebo(k, x, z, wall, top) { k.cyl('white', x, 0.6, z, 7, 1.2); n(6, (i) => post(k, 'white', x + Math.cos(i * 1.047) * 6, z + Math.sin(i * 1.047) * 6, 8, 0.4)); spire(k, top, x, 8, z, 8, 5); k.cyl(wall, x, 2.4, z, 2, 2.4); },
  function stand(k, x, z) { k.box('white', x, 0, z, 9, 4, 6); sides((s) => post(k, 'grey', x + s * 4, z, 9, 0.3)); n(5, (i) => k.box(i % 2 ? 'white' : 'blue', x - 4.4 + i * 2.2, 9, z, 2.2, 0.8, 8)); k.cyl('tan', x, 11, z, 1, 2.4); dome(k, 'red', x, 12, z, 2); },
  function tepee(k, x, z, wall) { n(6, (i) => k.cyl(i === 2 ? wall : 'tan', x, 1 + i * 2, z, 7 - i * 1.1, 2)); sides((s) => k.box('brown', x + s, 11, z, 0.4, 5, 0.4, 0, 0, -s * 0.4)); door(k, x, z + 6.6, 2.6, 4, 'dark'); },
  function flatRoof(k, x, z, wall) { block(k, wall, x, 0, z, 14, 12, 11); k.box('white', x, 12, z, 15, 0.8, 12); k.cyl('red', x + 3, 14.6, z, 2.4, 0.4); post(k, 'grey', x + 3, z, 14.4, 0.2); k.box('leaf', x - 3, 12.8, z, 5, 1.4, 5); },
];

// Which building stands where: shared with the distant city, so it keeps its shape as you get near.
export const special = (x, z) => hash(z + 3, x - 1) < 0.75;   // a city block with one big building
export function cityAt(x, z) {
  const [w, d, h, draw] = CITY_TYPES[Math.floor(hash(x + 5, z - 9) * CITY_TYPES.length) % CITY_TYPES.length];
  return { w, d, h, draw: (k) => draw(k, x, z, hash(z, x + 4)) };
}
export const LOTS = [[-11, -11], [11, -11], [-11, 11], [11, 11]];
// The house (or null for the plain one) on lot i of a suburb block, with its colours.
export function lotAt(x, z, dx, dz, i) {
  const draw = LOT_TYPES[Math.floor(hash(x + dz, z - dx) * LOT_TYPES.length) % LOT_TYPES.length];
  return {
    draw, wall: pick(['white', 'tan', 'yellow', 'sand', 'lime'], hash(x + i, z)),
    top: pick(['red', 'blue', 'brown', 'dark'], hash(z + i, x)),
  };
}

// The two biggest pieces of a building, for its distant stand-in: [colour, x, y, z, w, h, d].
export function outline(draw) {
  const parts = [];
  const box = (c, x, y, z, w, h, d) => parts.push([c, x, y, z, w, h, d]);
  const cyl = (c, x, y, z, r, len, axis = 'y') => box(c, x, y - (axis === 'y' ? len : 2 * r) / 2, z,
    axis === 'x' ? len : 1.7 * r, axis === 'y' ? len : 2 * r, axis === 'z' ? len : 1.7 * r);
  draw({ box, cyl, brick: box, stud() {}, studs() {} });
  return parts.sort((a, b) => b[4] * b[5] * b[6] - a[4] * a[5] * a[6]).slice(0, 2);
}
