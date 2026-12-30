// Mawson Lakes, Adelaide: the university campus, Mawson Central, the Interchange and homes round
// the lakes (Layout.js).
import { THEMES, hash } from './Layout.js';
import { n, sides, pick, slab, gable, door, columns, tree, car, lamp } from './Cities.js';

const AT = THEMES.find((t) => t.id === 'mawson');
const gum = (k, x, z) => { k.box('white', x, 0, z, 1, 6, 1); k.cyl('leaf', x - 1.4, 7, z, 2.6, 3); k.cyl('green', x + 1.6, 8.6, z, 2.4, 3); };
const homes = [
  function townhouses(k, x, z, r) { sides((s) => { slab(k, pick(s < 0 ? ['tan', 'white'] : ['brick', 'sand'], r * 9), x + s * 3.8, 0, z, 7.4, 12, 11); gable(k, 'dark', x + s * 3.8, 12, z, 7.8, 12); door(k, x + s * 3.8, z + 5.6); }); },
  function apartments(k, x, z, r) { const h = 20 + (Math.floor(r * 30) % 3) * 6; slab(k, pick(['sand', 'white', 'tan'], r * 5), x, 0, z, 15, h, 12); k.box('brick', x, h, z, 16, 1.4, 13); n(Math.floor(h / 6), (i) => k.box('grey', x, 6 + i * 6, z + 6.6, 14, 0.5, 1.2)); },
  function lakeHouse(k, x, z) { slab(k, 'white', x, 0, z, 14, 10, 11); gable(k, 'brick', x, 10, z, 16, 13); door(k, x - 3, z + 5.6, 'blue'); k.box('glass', x + 3, 3, z + 5.8, 6, 4, 0.3); },
];
const props = [gum, (k, x, z) => tree(k, x, z), lamp, (k, x, z) => car(k, x, z, 'red'), (k, x, z) => { n(2, (i) => k.cyl('black', x - 2 + i * 4, 1.2, z, 1.2, 0.4, 'z')); k.box('red', x, 1.6, z, 4, 0.4, 0.4); }];
// UniSA's campus: low modern buildings with coloured fins.
const campus = (k, x, z, r) => { slab(k, r < 0.5 ? 'white' : 'sand', x, 0, z, 30, 18, 16, 'blue'); n(6, (i) => k.box(pick(['red', 'orange', 'yellow', 'lime', 'blue', 'purple'], i / 6), x - 12.5 + i * 5, 2, z - 8.4, 1, 17, 1)); k.box('grey', x, 18, z, 22, 2, 10); };
// Mawson Central: a long low centre with a glass front and trolleys.
const central = (k, x, z) => { k.box('sand', x, 0, z, 34, 12, 20); k.box('glass', x, 0, z - 10.2, 22, 7, 0.4); k.box('red', x, 8, z - 10.6, 24, 3, 0.8); columns(k, 'white', x, 0, z - 13, 24, 5, 7); k.box('white', x, 7, z - 12, 28, 0.8, 5); k.box('blue', x - 13, 12, z, 4, 9, 4); k.box('white', x - 13, 21, z, 6, 4, 1); };
// The Interchange: a wavy roof over the bus and train stops, and a bus waiting.
const interchange = (k, x, z) => { n(5, (i) => { k.box('grey', x - 14 + i * 7, 0, z - 4, 0.8, 9, 0.8); k.box(i % 2 ? 'white' : 'blue', x - 14 + i * 7, 9 + (i % 2) * 1.4, z - 3, 7.4, 0.8, 9); }); k.box('lime', x, 1.4, z + 8, 20, 7, 5); k.box('glass', x, 4, z + 8, 20.4, 2.8, 5.2); sides((s) => k.cyl('black', x + s * 6, 1.4, z + 8, 1.5, 5.8, 'z')); };

// One 60-unit block, centred at (x, z). put as in City.js.
function block(kit, x, z, put) {
  const dx = x - AT.x, dz = z - AT.z;
    if (dx === -30 && dz === -30) return put(x, z - 4, 34, 22, 22, () => central(kit, x, z - 4));
  if (dx === 90 && dz === 210) return put(x, z, 32, 20, 10, () => interchange(kit, x, z));
  if (dx <= -150 && dx >= -270 && dz >= -150 && dz <= 90) return put(x, z - 4, 30, 16, 20, () => campus(kit, x, z - 4, hash(x, z)));
  [-13, 13].forEach((u) => [-11, 13].forEach((v, j) => {
    const px = x + u, pz = z + v, r = hash(px, pz);
    if (r > 0.62) return put(px, pz, 8, 6, 8, () => pick(props, hash(pz, px))(kit, px, pz));
    if (j && r < 0.3) return;   // room to drive among them
    put(px, pz, 16, 13, 14, () => pick(homes, hash(px + 7, pz + 3))(kit, px, pz, r));
  }));
}

export const MAWSON = { ground: 0x8fbf6a, road: 0x6a6e74, block };
