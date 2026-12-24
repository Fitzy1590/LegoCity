// Twelve themed towns out beyond the city, each a 720-unit square with its own ground, roads,
// buildings, townsfolk and one big sight in the middle. Boxes and cylinders only, no studs, so a
// town costs less to draw than a street of towers. Layout.js says which blocks are theirs.
import { THEMES, hash } from './Layout.js';

const n = (count, f) => { for (let i = 0; i < count; i++) f(i); };
const sides = (f) => { f(-1); f(1); };
const pick = (list, r) => list[Math.floor(r * list.length) % list.length];
const gable = (k, c, x, y, z, w, d) => n(3, (i) => k.box(c, x, y + i * 1.6, z, w - i * w * 0.3, 1.6, d));
const spire = (k, c, x, y, z, r, h) => n(4, (i) => k.cyl(c, x, y + (i + 0.5) * h / 4, z, r * (1 - i * 0.24), h / 4));
const door = (k, x, z, c = 'brown') => k.box(c, x, 0, z, 3.4, 5.4, 0.5);
const panes = (k, x, y, z, c = 'glass') => sides((s) => k.box(c, x + s * 4.6, y, z, 3, 3.4, 0.4));

// ---- A brick person, facing +z. hat: cowboy, cap, tall, horns, helmet, sombrero or none.
function person(k, x, z, shirt, legs, hat, hc = 'brown') {
  sides((s) => k.box(legs, x + s * 0.7, 0, z, 1.2, 2.4, 1.3));
  k.box(shirt, x, 2.4, z, 2.8, 2.8, 1.6);
  sides((s) => k.box(shirt, x + s * 1.8, 2.8, z, 0.8, 2.2, 1));
  k.cyl('yellow', x, 6.1, z, 1.1, 1.8);
  sides((s) => k.box('black', x + s * 0.45, 6.2, z + 1.05, 0.3, 0.4, 0.2));
  if (hat === 'cowboy' || hat === 'sombrero') { k.cyl(hc, x, 7.2, z, hat === 'sombrero' ? 2.9 : 2.1, 0.4); k.cyl(hc, x, 8, z, 1.1, 1.3); }
  else if (hat === 'cap') k.cyl(hc, x, 7.3, z, 1.2, 0.7);
  else if (hat === 'tall') spire(k, hc, x, 7, z, 1.4, 3.2);
  else if (hat === 'horns') { k.cyl('grey', x, 7.3, z, 1.25, 0.9); sides((s) => k.box('white', x + s * 1.5, 7.3, z, 0.5, 1.8, 0.5)); }
  else if (hat === 'helmet') { k.cyl('white', x, 7.4, z, 1.5, 0.8); k.box('glass', x, 5.5, z + 1.2, 1.8, 1.4, 0.3); }
}
function horse(k, x, z, c) {
  sides((s) => sides((t) => k.box(c, x + s * 2.2, 0, z + t * 0.8, 0.8, 3, 0.8)));
  k.box(c, x, 3, z, 6, 2.6, 2.4);
  k.box(c, x + 3, 4.6, z, 1.6, 3, 1.6);
  k.box(c, x + 4, 6.8, z, 2.6, 1.4, 1.4);
  k.box('black', x - 3.2, 2.8, z, 0.5, 2.6, 0.8);
}
const cactus = (k, x, z) => { k.box('green', x, 0, z, 2, 11, 2); sides((s) => { k.box('green', x + s * 2, 3 + s, z, 2.4, 1.6, 1.6); k.box('green', x + s * 3, 3 + s, z, 1.4, 4.4, 1.6); }); };
const palm = (k, x, z) => { n(5, (i) => k.cyl(i % 2 ? 'brown' : 'tan', x + i * 0.3, 1.2 + i * 2.4, z, 0.8, 2.4)); n(5, (i) => { const a = i * 1.257; k.box(i % 2 ? 'leaf' : 'green', x + 1.4 + Math.cos(a) * 2.8, 11.8, z - Math.sin(a) * 2.8, 5.6, 0.5, 1.6, 0, a, -0.25); }); };
const fir = (k, x, z, snow) => { k.cyl('brown', x, 1.5, z, 0.8, 3); n(4, (i) => k.cyl(snow && i % 2 ? 'white' : 'green', x, 3.6 + i * 2.4, z, 4.4 - i, 2.4)); };
const lantern = (k, x, z, c) => { k.box('black', x, 0, z, 0.6, 7, 0.6); k.cyl(c, x, 8, z, 1.2, 2); };
const boulder = (k, x, z, c) => { k.box(c, x, 0, z, 6, 3, 5, 0, 0.5); k.box(c, x + 1, 3, z, 3.4, 2, 3, 0, 1); };
const crates = (k, x, z) => { k.box('brown', x, 0, z, 3, 3, 3); k.box('tan', x + 3.3, 0, z, 3, 3, 3, 0, 0.3); k.cyl('brick', x + 0.5, 4.5, z, 1.4, 3); };

// ---- Each town: houses (16 wide, 14 deep), the big sight, things dotted about, and who lives there.
const TOWNS = {
  west: {
    ground: 0xd29a5c, road: 0x9c6b3f,
    houses: [
      function saloon(k, x, z) { k.box('brown', x, 0, z, 16, 12, 12); k.box('tan', x, 12, z + 5.4, 16, 6, 1.4); k.box('red', x, 13.5, z + 6.2, 10, 3, 0.3); k.box('tan', x, 7.5, z + 8.5, 17, 0.6, 5); sides((s) => k.box('brown', x + s * 7.8, 0, z + 10.6, 0.7, 7.5, 0.7)); sides((s) => k.box('tan', x + s * 1.4, 2, z + 6.2, 2.4, 2.8, 0.3)); panes(k, x, 2, z + 6.2); },
      function sheriff(k, x, z) { k.box('tan', x, 0, z, 16, 10, 12); gable(k, 'brick', x, 10, z, 17, 13); k.box('yellow', x, 7.2, z + 6.2, 3, 3, 0.3, 0, 0, 0.78); door(k, x, z + 6.1); panes(k, x, 2.5, z + 6.2, 'black'); },
      function store(k, x, z) { k.box('brick', x, 0, z, 16, 11, 12); k.box('brown', x, 11, z + 5.4, 14, 4, 1.4); n(5, (i) => k.box(i % 2 ? 'white' : 'blue', x - 6.4 + i * 3.2, 7, z + 8, 3.2, 0.5, 4)); door(k, x, z + 6.1); panes(k, x, 2, z + 6.2); },
    ],
    sight(k, x, z) { sides((s) => sides((t) => k.box('brown', x + s * 8, 0, z + t * 8, 1.6, 24, 1.6, -t * 0.08, 0, s * 0.08))); k.cyl('brick', x, 31, z, 10, 14); spire(k, 'brown', x, 38, z, 11, 8); k.box('white', x, 30, z + 10, 10, 4, 0.5); sides((s) => horse(k, x + s * 10, z + 16, s > 0 ? 'brown' : 'white')); },
    props: [cactus, crates, (k, x, z) => horse(k, x, z, 'brown'), (k, x, z) => boulder(k, x, z, 'brick')],
    folk: [['red', 'blue', 'cowboy', 'brown'], ['tan', 'brown', 'cowboy', 'black'], ['blue', 'blue', 'cowboy', 'tan']],
  },
  beach: {
    ground: 0xf0d79a, road: 0xb9a27a,
    houses: [
      function hut(k, x, z, r) { sides((s) => sides((t) => k.box('brown', x + s * 6, 0, z + t * 5, 0.8, 4, 0.8))); k.box(pick(['blue', 'pink', 'lime', 'orange'], r), x, 4, z, 14, 8, 12); gable(k, 'white', x, 12, z, 16, 13); door(k, x, z + 6.1, 'white'); },
      function surfShop(k, x, z) { k.box('white', x, 0, z, 16, 9, 12); k.box('blue', x, 9, z, 17, 1.4, 13); panes(k, x, 2.5, z + 6.2); ['red', 'yellow', 'lime'].forEach((c, i) => k.box(c, x - 4 + i * 4, 0, z + 7.6, 2.2, 8.5, 0.6, -0.15)); },
      function iceStand(k, x, z) { k.box('pink', x, 0, z, 10, 6, 8); n(5, (i) => k.box(i % 2 ? 'white' : 'red', x - 4.8 + i * 2.4, 9, z, 2.4, 0.6, 11)); sides((s) => k.box('white', x + s * 4.6, 6, z, 0.6, 3, 0.6)); spire(k, 'tan', x, 9.6, z, 2.4, 4); k.cyl('pink', x, 15, z, 2.6, 2.6); },
    ],
    sight(k, x, z) { n(6, (i) => k.cyl(i % 2 ? 'white' : 'red', x, 3.5 + i * 7, z, 7 - i * 0.6, 7)); k.cyl('black', x, 43, z, 6, 2); k.cyl('lamp', x, 46, z, 3.6, 4); spire(k, 'red', x, 48, z, 5, 6); sides((s) => palm(k, x + s * 14, z + 8)); },
    props: [palm, (k, x, z) => { k.box('white', x, 0, z, 0.5, 8, 0.5); k.cyl('red', x, 8, z, 5, 0.8); k.cyl('yellow', x, 8.8, z, 2.5, 0.8); k.box('blue', x + 4, 0.2, z + 3, 4, 0.3, 7); }, (k, x, z) => { n(3, (i) => k.box('tan', x, i * 1.6, z, 7 - i * 2, 1.6, 7 - i * 2)); k.box('red', x, 5, z, 1.6, 1, 0.2); }],
    folk: [['red', 'yellow', 'none'], ['blue', 'yellow', 'cap', 'white'], ['pink', 'yellow', 'none']],
  },
  pirate: {
    ground: 0xc9a566, road: 0x6f5335,
    houses: [
      function tavern(k, x, z) { k.box('brown', x, 0, z, 16, 10, 12); gable(k, 'black', x, 10, z, 18, 14); door(k, x, z + 6.1, 'tan'); panes(k, x, 3, z + 6.2, 'lamp'); },
      function watch(k, x, z) { k.cyl('grey', x, 9, z, 6, 18); n(6, (i) => { const a = i * 1.047; k.box('grey', x + Math.cos(a) * 5, 18, z + Math.sin(a) * 5, 2.2, 2.4, 2.2); }); door(k, x, z + 6); k.box('black', x, 18, z, 0.4, 10, 0.4); k.box('black', x + 2.6, 25, z, 5, 3, 0.2); k.box('white', x + 2.6, 26, z + 0.2, 1.4, 1.4, 0.1); },
      function fort(k, x, z) { k.box('tan', x, 0, z, 16, 7, 12); n(4, (i) => k.box('tan', x - 6 + i * 4, 7, z + 5, 2.4, 2, 2)); sides((s) => k.cyl('black', x + s * 4, 2.6, z + 7, 1.2, 4, 'z')); },
    ],
    sight(k, x, z) { k.box('brown', x, 0, z, 36, 7, 14); k.box('brown', x + 14, 7, z, 8, 5, 14); k.box('tan', x, 7, z, 34, 0.6, 13); k.box('brown', x - 21, 4, z, 8, 3, 6); sides((s) => { k.box('brown', x + s * 8, 7, z, 1.4, 34, 1.4); k.box('white', x + s * 8, 16, z, 1, 18, 17); k.box('red', x + s * 8, 26, z + 0.1, 1.2, 4, 17.2); k.box('black', x + s * 8 + 3, 38, z, 6, 3.6, 0.3); }); n(5, (i) => sides((s) => k.cyl('black', x - 12 + i * 6, 3.5, z + s * 7.4, 0.9, 2, 'z'))); },
    props: [palm, crates, (k, x, z) => { k.box('brown', x, 0, z, 5, 3, 3.4); k.box('yellow', x, 3, z, 5.2, 0.6, 3.6); k.box('yellow', x, 3.6, z, 3, 1, 2); }],
    folk: [['red', 'black', 'cowboy', 'black'], ['white', 'brown', 'cap', 'red'], ['blue', 'black', 'cowboy', 'black']],
  },
  candy: {
    ground: 0xf7b6d2, road: 0x8a4a62,
    houses: [
      function gingerbread(k, x, z) { k.box('brick', x, 0, z, 16, 10, 12); gable(k, 'white', x, 10, z, 19, 14); door(k, x, z + 6.1, 'pink'); panes(k, x, 2.5, z + 6.2, 'lime'); n(5, (i) => k.cyl(i % 2 ? 'red' : 'lime', x - 6 + i * 3, 8.6, z + 6.2, 0.8, 0.6, 'z')); },
      function cupcake(k, x, z, r) { k.cyl('tan', x, 4, z, 7, 8); n(4, (i) => k.cyl(pick(['pink', 'white', 'purple'], r), x, 9 + i * 2.2, z, 8.4 - i * 2, 2.2)); k.cyl('red', x, 18.4, z, 1.4, 2); door(k, x, z + 7); },
      function jellyHouse(k, x, z, r) { k.box(pick(['lime', 'orange', 'purple', 'blue'], r), x, 0, z, 14, 11, 12); k.cyl('yellow', x, 12, z, 7, 2); k.cyl('pink', x, 14.5, z, 5, 3); door(k, x, z + 6.1, 'white'); panes(k, x, 4, z + 6.2, 'white'); },
    ],
    sight(k, x, z) { k.cyl('white', x, 16, z, 1.6, 32); n(5, (i) => k.cyl(i % 2 ? 'white' : 'red', x, 40, z + i * 0.3, 15 - i * 3, 3, 'z')); sides((s) => n(7, (i) => k.cyl(i % 2 ? 'white' : 'red', x + s * 15, 1.5 + i * 3, z + 6, 1.8, 3))); },
    props: [(k, x, z) => { k.box('white', x, 0, z, 0.8, 8, 0.8); k.cyl('red', x, 11, z, 3.4, 1.2, 'z'); k.cyl('white', x, 11, z, 2, 1.4, 'z'); k.cyl('pink', x, 11, z, 0.9, 1.6, 'z'); }, (k, x, z) => { k.box('brown', x, 0, z, 1.4, 4, 1.4); k.cyl('pink', x, 6.5, z, 3.8, 5); k.cyl('pink', x, 10, z, 2.4, 2); }, (k, x, z) => { n(3, (i) => k.cyl(['lime', 'purple', 'orange'][i], x + i * 3 - 3, 1.2, z + (i % 2) * 2, 1.6, 2.4)); }],
    folk: [['pink', 'white', 'tall', 'pink'], ['lime', 'purple', 'cap', 'red'], ['yellow', 'pink', 'none']],
  },
  viking: {
    ground: 0x6f8f5a, road: 0x5b5048,
    houses: [
      function longhouse(k, x, z) { k.box('brown', x, 0, z, 16, 6, 14); gable(k, 'tan', x, 6, z, 19, 15); gable(k, 'dark', x, 10.8, z, 6, 16); door(k, x, z + 7.1, 'black'); sides((s) => { k.cyl('red', x + s * 5, 3.6, z + 7.4, 2, 0.5, 'z'); k.cyl('yellow', x + s * 5, 3.6, z + 7.8, 0.7, 0.4, 'z'); k.box('brown', x + s * 3, 11, z + 7.5, 0.8, 7, 0.8, 0, 0, -s * 0.6); }); },
      function forge(k, x, z) { k.box('grey', x, 0, z - 2, 14, 9, 9); gable(k, 'dark', x, 9, z - 2, 16, 11); k.box('dark', x + 5, 9, z - 4, 3, 9, 3); k.box('orange', x - 3, 1, z + 2.8, 4, 3, 0.4); k.box('black', x + 4, 0, z + 5, 4, 2.4, 2); },
      function barn(k, x, z) { k.box('red', x, 0, z, 14, 8, 12); gable(k, 'brown', x, 8, z, 16, 13); door(k, x, z + 6.1, 'white'); },
    ],
    sight(k, x, z) { k.box('brown', x, 3, z, 34, 4, 9); k.box('brown', x, 0, z, 28, 3, 6); sides((s) => { k.box('brown', x + s * 18, 5, z, 3, 12, 3, 0, 0, -s * 0.3); k.box('yellow', x + s * 20.4, 16, z, 5, 3, 3); n(5, (i) => k.cyl(i % 2 ? 'yellow' : 'red', x - 12 + i * 6, 6, z + s * 5, 2.4, 0.6, 'z')); }); k.box('brown', x, 7, z, 1.4, 30, 1.4); n(5, (i) => k.box(i % 2 ? 'white' : 'red', x - 8 + i * 4, 16, z + 1, 4, 18, 0.5)); },
    props: [(k, x, z) => fir(k, x, z), (k, x, z) => boulder(k, x, z, 'grey'), crates, (k, x, z) => { k.cyl('grey', x, 0.6, z, 3, 1.2); spire(k, 'orange', x, 1.2, z, 2, 4.4); }],
    folk: [['grey', 'brown', 'horns'], ['red', 'brown', 'horns'], ['green', 'black', 'horns']],
  },
  sakura: {
    ground: 0x8fbf6a, road: 0x77706a,
    houses: [
      function teaHouse(k, x, z) { k.box('white', x, 0, z, 14, 7, 11); k.box('black', x, 7, z, 19, 1, 15); gable(k, 'red', x, 8, z, 15, 12); door(k, x, z + 5.6, 'dark'); panes(k, x, 1.6, z + 5.7, 'tan'); },
      function shrine(k, x, z) { k.box('grey', x, 0, z, 16, 2, 13); k.box('red', x, 2, z, 12, 7, 9); n(2, (i) => { k.box('dark', x, 9 + i * 6, z, 18 - i * 5, 1.2, 14 - i * 4); if (!i) k.box('red', x, 10.2, z, 8, 4.8, 6); }); k.cyl('yellow', x, 18, z, 0.6, 4); door(k, x, z + 4.6, 'black'); },
      function noodleShop(k, x, z) { k.box('tan', x, 0, z, 15, 9, 11); k.box('dark', x, 9, z, 17, 1.4, 13); n(4, (i) => k.box('red', x - 5.4 + i * 3.6, 5, z + 5.7, 3, 3, 0.3)); sides((s) => k.cyl('red', x + s * 7, 7.4, z + 6.6, 1.2, 2.4)); },
    ],
    sight(k, x, z) { n(5, (i) => { const w = 24 - i * 3.5; k.box('white', x, i * 9, z, w - 6, 7, w - 6); k.box(i % 2 ? 'red' : 'dark', x, i * 9 + 7, z, w, 2, w); }); k.cyl('yellow', x, 49, z, 0.8, 8); sides((s) => { k.box('red', x + s * 9, 0, z + 18, 1.6, 12, 1.6); }); k.box('red', x, 12, z + 18, 24, 1.8, 2); k.box('black', x, 13.8, z + 18, 27, 1.2, 2.4); },
    props: [(k, x, z) => { k.box('brown', x, 0, z, 1.6, 6, 1.6); k.cyl('pink', x, 8, z, 5, 3.6); k.cyl('pink', x + 1.5, 11, z - 1, 3.4, 2.6); }, (k, x, z) => lantern(k, x, z, 'red'), (k, x, z) => { k.cyl('glass', x, 0.3, z, 6, 0.4); k.box('orange', x - 2, 0.6, z, 2, 0.3, 0.8, 0, 0.5); k.box('white', x + 2, 0.6, z + 2, 2, 0.3, 0.8, 0, 2); }],
    folk: [['red', 'black', 'cap', 'black'], ['white', 'dark', 'sombrero', 'tan'], ['pink', 'purple', 'none']],
  },
  space: {
    ground: 0x8b8fa8, road: 0x3d4160,
    houses: [
      function habitat(k, x, z) { k.cyl('white', x, 3.5, z, 8, 7); n(3, (i) => k.cyl(i ? 'glass' : 'white', x, 8 + i * 2, z, 7 - i * 2, 2)); door(k, x, z + 8, 'blue'); k.box('lamp', x, 14, z, 1, 1, 1); },
      function lab(k, x, z) { k.box('grey', x, 0, z, 16, 8, 12); k.box('blue', x, 8, z, 17, 1, 13); panes(k, x, 2.5, z + 6.2, 'lamp'); door(k, x, z + 6.1, 'white'); k.box('grey', x + 4, 9, z, 0.6, 5, 0.6); k.cyl('white', x + 4, 15, z, 4, 1, 'z'); },
      function panel(k, x, z) { sides((s) => { k.box('grey', x + s * 5, 0, z, 0.8, 5, 0.8); k.box('blue', x + s * 5, 6, z, 8, 0.5, 11, -0.5); }); },
    ],
    sight(k, x, z) { k.box('dark', x, 0, z, 30, 2, 30); k.cyl('white', x, 24, z, 6, 36); k.cyl('red', x, 30, z, 6.2, 3); spire(k, 'red', x, 42, z, 6, 14); sides((s) => { k.box('red', x + s * 8, 2, z, 4, 14, 1.4); k.box('red', x, 2, z + s * 8, 1.4, 14, 4); }); k.box('orange', x + 14, 2, z - 10, 3, 48, 3); n(5, (i) => k.box('orange', x + 10, 10 + i * 9, z - 10, 6, 0.8, 2)); },
    props: [(k, x, z) => boulder(k, x, z, 'dark'), (k, x, z) => { sides((s) => sides((t) => k.cyl('black', x + s * 3, 1.2, z + t * 2, 1.2, 1, 'z'))); k.box('grey', x, 1.8, z, 7, 1.6, 3.4); k.box('glass', x + 1.5, 3.4, z, 2.4, 2, 2.6); k.box('yellow', x - 2, 3.4, z, 0.3, 4, 0.3); }, (k, x, z) => { sides((s) => k.box('grey', x + s * 2, 0, z, 0.6, 4, 0.6, 0, 0, s * 0.4)); k.cyl('white', x, 5.5, z, 4, 1.4); k.cyl('glass', x, 7, z, 2, 1.6); k.box('lime', x, 5.2, z + 4, 1, 0.8, 0.3); }],
    folk: [['white', 'white', 'helmet'], ['orange', 'white', 'helmet'], ['lime', 'lime', 'none']],
  },
  jungle: {
    ground: 0x2c7a3b, road: 0x7a5a36,
    houses: [
      function treeHouse(k, x, z) { k.cyl('brown', x, 8, z, 2.4, 16); k.box('tan', x, 13, z, 13, 1, 11); k.box('brown', x, 14, z, 9, 6, 8); gable(k, 'leaf', x, 20, z, 12, 10); n(5, (i) => k.box('tan', x, 2 + i * 2.2, z + 6, 4, 0.5, 0.8)); },
      function hutRound(k, x, z) { k.cyl('tan', x, 3.5, z, 7, 7); spire(k, 'brown', x, 7, z, 9.4, 9); door(k, x, z + 7, 'black'); },
      function ruin(k, x, z) { sides((s) => { k.box('grey', x + s * 6, 0, z, 3.4, 9 + s * 3, 3.4); k.box('leaf', x + s * 6, 9 + s * 3, z, 4, 1, 4); }); k.box('grey', x, 0, z - 3, 8, 3, 2); },
    ],
    sight(k, x, z) { n(6, (i) => k.box(i % 2 ? 'tan' : 'grey', x, i * 4.4, z, 36 - i * 5.4, 4.4, 36 - i * 5.4)); k.box('grey', x, 26.4, z, 8, 6, 6); door(k, x, z + 3.2, 'black'); n(12, (i) => k.box('dark', x, i * 2.2, z + 18.5 - i * 1.3, 6, 0.5, 1.4)); k.box('yellow', x, 32.4, z, 3, 3, 3, 0, 0.78); },
    props: [palm, (k, x, z) => { n(4, (i) => k.box(i % 2 ? 'leaf' : 'green', x, 1 + i * 0.4, z, 8, 0.5, 2, 0, i * 0.785, 0.2)); k.box('red', x, 2.4, z, 1.6, 1.6, 1.6); }, (k, x, z) => { k.box('brown', x, 0, z, 2.4, 5, 2); k.box('brown', x, 5, z, 2.8, 2.6, 2.4); k.box('tan', x, 5.4, z + 1.3, 1.8, 1.6, 0.3); sides((s) => k.box('brown', x + s * 2, 2, z, 1, 4, 1, 0, 0, s * 0.5)); }],
    folk: [['tan', 'tan', 'cowboy', 'sand'], ['green', 'brown', 'cap', 'tan'], ['orange', 'brown', 'none']],
  },
  fiesta: {
    ground: 0xe0b070, road: 0x8d6a55,
    houses: [
      function casa(k, x, z, r) { const c = pick(['orange', 'pink', 'yellow', 'lime', 'purple'], r); k.box(c, x, 0, z, 16, 10, 12); k.box('brick', x, 10, z, 17, 1.6, 13); door(k, x, z + 6.1, 'blue'); panes(k, x, 3, z + 6.2, 'blue'); sides((s) => k.box('red', x + s * 4.6, 2, z + 6.6, 3.4, 1, 1)); },
      function cantina(k, x, z) { k.box('tan', x, 0, z, 16, 9, 12); k.box('tan', x, 9, z + 5, 8, 4, 2); n(6, (i) => k.box(['red', 'white', 'green'][i % 3], x - 6.5 + i * 2.6, 6.6, z + 8, 2.6, 0.5, 4)); door(k, x, z + 6.1); panes(k, x, 2, z + 6.2); },
      function market(k, x, z) { sides((s) => sides((t) => k.box('brown', x + s * 6, 0, z + t * 4, 0.6, 7, 0.6))); k.box('red', x, 7, z, 14, 0.8, 10); k.box('brown', x, 0, z, 12, 3, 7); n(8, (i) => k.box(['orange', 'lime', 'red', 'yellow'][i % 4], x - 5 + i * 1.45, 3, z + (i % 2) * 2 - 1, 1.3, 1.3, 1.3)); },
    ],
    sight(k, x, z) { k.box('white', x, 0, z, 22, 18, 16); sides((s) => { k.box('white', x + s * 14, 0, z, 7, 30, 7); k.box('black', x + s * 14, 22, z + 3.6, 3, 4, 0.3); spire(k, 'orange', x + s * 14, 30, z, 5.4, 8); }); gable(k, 'orange', x, 18, z, 22, 17); k.cyl('glass', x, 12, z + 8.2, 3, 0.4, 'z'); k.box('brown', x, 0, z + 8.2, 6, 8, 0.5); n(9, (i) => k.box(['red', 'yellow', 'lime', 'blue', 'pink'][i % 5], x - 20 + i * 5, 14 - Math.sin((i / 8) * Math.PI) * 4, z + 16, 2.4, 2.4, 0.3)); },
    props: [cactus, (k, x, z) => { k.box('grey', x, 0, z, 0.5, 9, 0.5); n(3, (i) => k.box(['pink', 'yellow', 'blue'][i], x, 7 + i * 0.3, z, 5, 3, 2, 0, 0, i * 1.05)); }, (k, x, z) => { k.cyl('brick', x, 1.5, z, 2, 3); k.cyl('red', x, 4, z, 2.4, 2); }],
    folk: [['red', 'black', 'sombrero', 'tan'], ['green', 'white', 'sombrero', 'yellow'], ['pink', 'pink', 'none']],
  },
  santa: {
    ground: 0xe8f1fb, road: 0x7b8798,
    houses: [
      function cabin(k, x, z) { k.box('brown', x, 0, z, 14, 8, 11); gable(k, 'white', x, 8, z, 17, 13); k.box('brick', x + 4, 9, z - 2, 2.4, 6, 2.4); door(k, x, z + 5.6, 'red'); panes(k, x, 2.6, z + 5.7, 'lamp'); },
      function toyShop(k, x, z) { k.box('red', x, 0, z, 16, 10, 12); gable(k, 'green', x, 10, z, 18, 13); n(5, (i) => k.box('white', x - 7 + i * 3.5, 8.4, z + 6.2, 2, 1.6, 0.4)); door(k, x, z + 6.1, 'green'); panes(k, x, 2.5, z + 6.2, 'lamp'); },
      function iglooHut(k, x, z) { n(4, (i) => k.cyl('white', x, 1.2 + i * 2.2, z, 7.4 - i * i * 0.6, 2.4)); door(k, x, z + 7.4, 'black'); },
    ],
    sight(k, x, z) { k.cyl('brown', x, 3, z, 3, 6); n(7, (i) => k.cyl('green', x, 8 + i * 5, z, 16 - i * 2, 5)); n(18, (i) => { const a = i * 2.4, h = 8 + i * 1.8, q = 15 - i * 0.7; k.box(['red', 'yellow', 'blue', 'pink'][i % 4], x + Math.cos(a) * q, h, z + Math.sin(a) * q, 2, 2, 2); }); k.box('yellow', x, 43, z, 4, 4, 1, 0, 0, 0.78); sides((s) => { k.box('red', x + s * 14, 0, z + 16, 6, 5, 6); k.box('yellow', x + s * 14, 5, z + 16, 1.2, 1, 6.4); }); },
    props: [(k, x, z) => fir(k, x, z, true), (k, x, z) => { k.cyl('white', x, 2.4, z, 2.8, 4.8); k.cyl('white', x, 6.4, z, 2, 3.2); k.cyl('white', x, 9.2, z, 1.4, 2.4); k.box('orange', x, 9.2, z + 1.8, 0.5, 0.5, 1.4); k.cyl('black', x, 11.2, z, 1, 1.6); }, (k, x, z) => lantern(k, x, z, 'lamp')],
    folk: [['red', 'red', 'tall', 'red'], ['green', 'red', 'tall', 'green'], ['blue', 'dark', 'cap', 'white']],
  },
  spooky: {
    ground: 0x4b3f5e, road: 0x2a2433,
    houses: [
      function manor(k, x, z) { k.box('dark', x, 0, z, 15, 13, 11); gable(k, 'black', x, 13, z, 17, 13); k.box('dark', x + 5, 13, z, 5, 7, 5); spire(k, 'purple', x + 5, 20, z, 4.2, 7); door(k, x, z + 5.6, 'black'); panes(k, x, 7, z + 5.7, 'orange'); },
      function witchHut(k, x, z) { k.box('brown', x, 0, z, 11, 8, 10); spire(k, 'purple', x, 8, z, 9, 12); door(k, x, z + 5.1, 'black'); k.box('lime', x + 3.4, 3, z + 5.1, 2.4, 2.4, 0.4); },
      function graves(k, x, z) { n(6, (i) => { const u = x - 5 + (i % 3) * 5, v = z - 3 + Math.floor(i / 3) * 7; k.box('grey', u, 0, v, 3, 4, 1, 0, 0, (i % 2) * 0.12); k.box('dark', u, 2.4, v + 0.6, 1.6, 0.4, 0.2); }); },
    ],
    sight(k, x, z) { k.box('dark', x, 0, z, 24, 22, 18); sides((s) => sides((t) => { k.cyl('dark', x + s * 13, 15, z + t * 9, 4, 30); spire(k, 'purple', x + s * 13, 30, z + t * 9, 5.4, 12); })); k.box('black', x, 0, z + 9.2, 8, 11, 0.5); sides((s) => k.box('orange', x + s * 7, 13, z + 9.2, 3, 5, 0.4)); k.cyl('lamp', x, 38, z, 7, 1.4, 'z'); },
    props: [(k, x, z) => { k.cyl('orange', x, 2, z, 2.6, 4); k.box('green', x, 4, z, 0.8, 1.4, 0.8); sides((s) => k.box('black', x + s * 1, 2.4, z + 2.6, 0.8, 0.8, 0.2)); k.box('black', x, 1, z + 2.6, 2.4, 0.6, 0.2); }, (k, x, z) => { k.box('black', x, 0, z, 1.4, 10, 1.4); sides((s) => { k.box('black', x + s * 2.4, 5 + s, z, 5, 0.8, 0.8, 0, 0, s * 0.6); }); }, (k, x, z) => { k.box('white', x, 3, z, 3.4, 4, 2); k.cyl('white', x, 8, z, 1.7, 2); sides((s) => k.box('black', x + s * 0.7, 7.8, z + 1.7, 0.5, 0.8, 0.2)); }],
    folk: [['purple', 'black', 'tall', 'black'], ['orange', 'black', 'none'], ['white', 'white', 'none']],
  },
  greek: {
    ground: 0xd8cfae, road: 0x9a9282,
    houses: [
      function temple(k, x, z) { k.box('white', x, 0, z, 17, 1.4, 14); sides((t) => n(4, (i) => k.cyl('white', x - 6 + i * 4, 6.4, z + t * 5.4, 0.9, 10))); k.box('white', x, 11.4, z, 17, 2, 14); gable(k, 'sand', x, 13.4, z, 17, 14); },
      function villa(k, x, z) { k.box('white', x, 0, z, 15, 9, 12); k.box('blue', x, 9, z, 16, 1.2, 13); k.cyl('blue', x - 3, 11.6, z, 4, 3); k.cyl('blue', x - 3, 13.8, z, 2.2, 1.6); door(k, x, z + 6.1, 'blue'); panes(k, x, 3, z + 6.2, 'blue'); },
      function statue(k, x, z) { k.box('grey', x, 0, z, 6, 4, 6); person(k, x, z, 'white', 'white', 'none'); k.box('white', x, 4, z, 3, 8, 1.6); k.cyl('white', x, 13, z, 1.6, 2); k.box('yellow', x + 3, 6, z, 0.5, 10, 0.5); },
    ],
    sight(k, x, z) { n(3, (i) => k.box('white', x, i * 1.6, z, 40 - i * 3, 1.6, 30 - i * 3)); sides((t) => n(7, (i) => k.cyl('white', x - 15 + i * 5, 14.8, z + t * 10, 1.3, 20))); sides((s) => n(2, (i) => k.cyl('white', x + s * 15, 14.8, z - 3.3 + i * 6.6, 1.3, 20))); k.box('white', x, 24.8, z, 36, 3, 24); gable(k, 'tan', x, 27.8, z, 37, 25); k.box('yellow', x, 4.8, z, 4, 12, 3); },
    props: [(k, x, z) => { k.box('brown', x, 0, z, 1.2, 4, 1.2); n(3, (i) => k.cyl('fern', x, 5 + i * 2.4, z, 3 - i * 0.7, 2.6)); }, (k, x, z) => { k.cyl('white', x, 4, z, 1.2, 8); k.box('white', x, 8, z, 3.4, 1, 3.4); }, (k, x, z) => { k.cyl('brick', x, 2.4, z, 2, 4.8); k.cyl('black', x, 5.2, z, 1, 0.8); }],
    folk: [['white', 'white', 'none'], ['blue', 'white', 'none'], ['red', 'tan', 'horns']],
  },
};

export const themeGround = Object.fromEntries(Object.entries(TOWNS).map(([id, t]) => [id, t.ground]));
export const themeRoad = Object.fromEntries(Object.entries(TOWNS).map(([id, t]) => [id, t.road]));

// One 60-unit block of a themed town, centred at (x, z). put as in City.js.
export function themeBlock(kit, type, x, z, put) {
  const town = TOWNS[type], at = THEMES.find((t) => t.id === type);
  // The big sight stands in one block by the middle; you drive in beside it.
  if (x === at.x + 30 && z === at.z + 30) return put(x, z, 36, 30, 30, () => town.sight(kit, x, z));
  // Two buildings side by side, the odd gap left for things to drive among.
  [-10, 10].forEach((dx, i) => {
    const r = hash(x + dx, z);
    if (r > 0.82) return put(x + dx, z - 6, 7, 6, 8, () => pick(town.props, hash(z, x + i))(kit, x + dx, z - 6));
    put(x + dx, z - 6, 16, 14, 14, () => pick(town.houses, hash(x + i * 7, z + 3))(kit, x + dx, z - 6, r));
  });
  // Someone out front and something beside them: drawn only, nothing to snag a car on.
  const r = hash(z, x), px = x - 12 + hash(x, z + 5) * 24;
  const [shirt, legs, hat, hc] = pick(town.folk, r);
  put(px, z + 12, 4, 3, 0, () => person(kit, px, z + 12, shirt, legs, hat, hc));
  if (r > 0.45) put(x + (px > x ? -13 : 13), z + 16, 8, 7, 8, () => pick(town.props, hash(x + 9, z))(kit, x + (px > x ? -13 : 13), z + 16));
}
