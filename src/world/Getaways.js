// Glenelg, Dino Island and the Toy Room, built like the themed towns (world/Themes.js reads this).
// Each draws its own blocks; boxes and cylinders only, so they stay light to draw.
import { THEMES, hash } from './Layout.js';
import { isCanalLine } from './Canals.js';
import { n, sides, pick, slab, gable, door, tree, car, lamp, palm } from './Cities.js';

const at = (id) => THEMES.find((t) => t.id === id);
// Four spots in a block, clear of the roads round it.
const spots = (x, z, f) => [-13, 13].forEach((u) => [-11, 13].forEach((v, j) => f(x + u, z + v, hash(x + u, z + v), j)));

// ---- Glenelg: the jetty runs out to sea from Jetty Road, past the sand. The tram runs up to it.
const cottage = (k, x, z, r) => { slab(k, pick(['white', 'sand', 'tan', 'pink'], r * 9), x, 0, z, 14, 10, 11); gable(k, pick(['brick', 'blue', 'dark'], r * 5), x, 10, z, 16, 13); door(k, x, z + 5.6, 'blue'); };
const shops = (k, x, z, r) => { slab(k, pick(['white', 'sand'], r * 3), x, 0, z, 15, 16, 12); n(5, (i) => k.box(i % 2 ? 'white' : pick(['red', 'blue', 'green'], r * 7), x - 5.6 + i * 2.8, 6.4, z + 7.2, 2.8, 0.5, 3.6)); k.box('brick', x, 16, z, 16, 1.4, 13); };
const flats = (k, x, z, r) => { const h = 22 + Math.floor(r * 40) % 18; slab(k, 'white', x, 0, z, 13, h, 12, 'blue'); k.box('sand', x, h, z, 14, 1.4, 13); };
const umbrella = (k, x, z) => { k.box('white', x, 0, z, 0.5, 6, 0.5); n(3, (i) => k.cyl(i % 2 ? 'white' : 'red', x, 6 + i * 0.6, z, 4.4 - i * 1.4, 0.6)); k.box('blue', x + 4, 0.2, z + 2, 3, 0.3, 6); };
const castle = (k, x, z) => { k.box('tan', x, 0, z, 7, 2.4, 7); sides((s) => sides((t) => { k.cyl('tan', x + s * 3, 2.4, z + t * 3, 1.3, 3); k.cyl('tan', x + s * 3, 4.4, z + t * 3, 0.8, 1); })); k.box('red', x + 0.8, 5.6, z, 1.8, 1.2, 0.2); k.box('black', x, 2.4, z, 0.2, 4.4, 0.2); };
const tram = (k, x, z) => { k.box('white', x, 1.2, z, 30, 7, 7); k.box('glass', x, 4, z, 30.4, 3, 7.3); k.box('yellow', x, 2.2, z, 30.6, 1.2, 7.5); k.box('black', x, 8.2, z, 8, 0.4, 0.6); n(4, (i) => sides((s) => k.cyl('black', x - 11 + i * 7.4, 1.2, z + s * 2.6, 1.2, 0.8, 'z'))); };
const clockTower = (k, x, z) => { slab(k, 'sand', x, 0, z, 26, 18, 18); slab(k, 'sand', x, 18, z, 8, 18, 8); k.box('white', x, 36, z, 10, 6, 10); sides((s) => k.box('black', x, 37, z + s * 5.1, 4, 4, 0.3)); n(3, (i) => k.cyl('dark', x, 43 + i * 2, z, 4.5 - i * 1.4, 2)); };
const wheel = (k, x, z) => { sides((s) => k.box('white', x + s * 6, 0, z, 1.4, 22, 1.4, 0, 0, s * 0.27)); n(16, (i) => { const a = (i / 16) * Math.PI * 2; k.box('white', x + Math.cos(a) * 17, 22 + Math.sin(a) * 17, z, 7, 0.8, 1, 0, 0, a + Math.PI / 2); if (i % 2 === 0) k.box(pick(['red', 'blue', 'yellow', 'lime'], i / 8), x + Math.cos(a) * 17, 20 + Math.sin(a) * 17, z, 4, 3.4, 3.4); }); };
function glenelg(kit, x, z, put) {
  const t = at('glenelg'), dx = x - t.x, dz = z - t.z;
  if (dx === 150 && dz === 30) return put(x, z, 26, 22, 22, () => clockTower(kit, x, z));
  if (dx === 90 && dz === -90) return put(x, z, 30, 8, 30, () => wheel(kit, x, z));
  if (dz === 30 && dx < 150) {   // Jetty Road: the tramline down the middle of this row
    [-3, 3].forEach((o) => put(x, z - 12 + o, 60, 1, 0, () => kit.box('grey', x, 0.3, z - 12 + o, 60, 0.3, 0.7)));
    if (dx === -90) put(x, z - 12, 30, 7, 9, () => tram(kit, x, z - 12));
    return spots(x, z, (px, pz, r, j) => { if (j) put(px, pz, 15, 12, 16, () => shops(kit, px, pz, r)); });
  }
  if (dx >= 210) {   // the beach
    put(x, z, 60, 60, 0, () => kit.box('tan', x, 0.15, z, 60, 0.12, 44));
    return spots(x, z, (px, pz, r) => {
      if (r > 0.7) put(px, pz, 5, 5, 6, () => umbrella(kit, px, pz));
      else if (r > 0.6) put(px, pz, 8, 8, 5, () => castle(kit, px, pz));
      else if (r > 0.52) put(px, pz, 3, 3, 10, () => palm(kit, px, pz));
    });
  }
  spots(x, z, (px, pz, r, j) => {
    if (r > 0.6) return r > 0.82 ? put(px, pz, 3, 3, 10, () => palm(kit, px, pz)) : undefined;
    put(px, pz, 15, 12, 14, () => (j && r < 0.12 ? flats : cottage)(kit, px, pz, hash(pz, px)));
  });
}

// ---- Dino Island: a volcano in the middle of the jungle, water all round. The dinosaurs walk
// (world/Townsfolk.js). The water is painted on, so nothing gets stuck in it.
const fern = (k, x, z) => { n(6, (i) => { const a = i * 1.047; k.box(i % 2 ? 'leaf' : 'green', x + Math.cos(a) * 2.6, 2, z - Math.sin(a) * 2.6, 6, 0.6, 1.6, 0, a, 0.35); }); };
const rock = (k, x, z) => { k.box('grey', x, 0, z, 9, 5, 8); k.box('dark', x + 1.5, 5, z - 1, 5, 3, 5); };
const nest = (k, x, z) => { k.cyl('brown', x, 0.8, z, 5, 1.6); [[-1.6, 0], [1.4, 1], [0.4, -1.8]].forEach(([u, v]) => { k.cyl('white', x + u, 2.8, z + v, 1.2, 2.4); k.cyl('lime', x + u, 3.2, z + v, 1.25, 0.6); }); };
const bones = (k, x, z) => { n(5, (i) => sides((s) => k.box('white', x - 8 + i * 4, 0, z + s * 3, 0.8, 6 - Math.abs(i - 2), 0.8, s * -0.35))); k.box('white', x, 5.4, z, 20, 0.9, 0.9); k.box('white', x + 11.5, 3, z, 5, 4, 4); sides((s) => k.box('black', x + 12, 5, z + s * 2.05, 1, 1, 0.2)); };
const volcano = (k, x, z) => {
  n(9, (i) => k.cyl(i % 3 === 2 ? 'dark' : 'brown', x, 4 + i * 8, z, 56 - i * 5, 8));
  k.cyl('neonOrange', x, 72.6, z, 13, 1.4);
  n(5, (i) => { const a = i * 1.3; k.box('neonOrange', x + Math.cos(a) * 26, 36, z + Math.sin(a) * 26, 3, 34, 3, Math.sin(a) * 0.55, 0, -Math.cos(a) * 0.55); });
  n(4, (i) => k.cyl('grey', x + i * 4, 82 + i * 11, z + i * 2, 6 + i * 2.4, 7));
};
const gate = (k, x, z) => { sides((s) => { k.box('brown', x + s * 12, 0, z, 4, 20, 4); k.cyl('neonOrange', x + s * 12, 21.6, z, 1.6, 3); }); k.box('brown', x, 17, z, 30, 4, 3); k.box('tan', x, 17.6, z + 1.7, 18, 2.8, 0.4); };
function dino(kit, x, z, put) {
  const t = at('dinoisle'), dx = x - t.x, dz = z - t.z;
  if (Math.max(Math.abs(dx), Math.abs(dz)) >= 330) return put(x, z, 60, 60, 0, () => kit.box('blue', x, 0.18, z, 60, 0.12, 60));
  if (dx === 30 && dz === 90) return put(x, z, 56, 56, 70, () => volcano(kit, x, z));
  // A gate over the road you arrive by.
  if (dx === -30 && dz === -30) sides((s) => put(x + 30 + s * 12, z + 8, 4, 4, 20, () => (s < 0 ? gate(kit, x + 30, z + 8) : 0)));
  if (Math.abs(dx) <= 90 && dz >= 30 && dz <= 150) return;   // clear ground round the volcano
  if (Math.max(Math.abs(dx), Math.abs(dz)) === 270) put(x, z, 60, 60, 0, () => kit.box('tan', x, 0.15, z, 60, 0.12, 60));
  spots(x, z, (px, pz, r) => {
    if (r < 0.34) put(px, pz, 3, 3, 9, () => palm(kit, px, pz));
    else if (r < 0.52) put(px, pz, 8, 8, 0, () => fern(kit, px, pz));
    else if (r < 0.6) put(px, pz, 9, 8, 8, () => rock(kit, px, pz));
    else if (r < 0.64) put(px, pz, 10, 10, 5, () => nest(kit, px, pz));
    else if (r < 0.66) put(px, pz, 24, 8, 7, () => bones(kit, px, pz));
  });
}

// ---- Toy Room: a giant's bedroom, and you are toy-sized. Floorboards, walls, and huge toys.
const block = (k, x, z, r) => { const c = pick(['red', 'blue', 'yellow', 'green', 'orange', 'purple'], r * 11); k.box(c, x, 0, z, 16, 16, 16); n(3, (i) => k.box('white', x - 3 + i * 3, 3 + (i === 1 ? 8 : 0), z - 8.2, 2.4, 3, 0.4)); k.box('white', x, 8, z - 8.2, 7, 2, 0.4); };
const stack = (k, x, z, r) => { block(k, x, z, r); k.box(pick(['yellow', 'red', 'blue'], r * 17), x + 2, 16, z, 10, 10, 10); };
const ball = (k, x, z, r) => { const c = pick(['red', 'blue', 'orange'], r * 13); n(7, (i) => { const a = (i - 3) * 0.42; k.cyl(i === 3 ? 'white' : c, x, 9 + Math.sin(a) * 9, z, 9 * Math.cos(a), 2.7); }); };
const pencil = (k, x, z, r) => { const c = pick(['red', 'blue', 'green', 'purple'], r * 19); k.cyl(c, x, 2, z, 2, 26, 'x'); k.cyl('tan', x + 14.5, 2, z, 1.3, 3, 'x'); k.cyl('black', x + 16.6, 2, z, 0.5, 1.2, 'x'); k.cyl('pink', x - 14.5, 2, z, 2, 3, 'x'); };
const books = (k, x, z) => { ['red', 'blue', 'green'].forEach((c, i) => { k.box(c, x + i, i * 4, z, 24 - i * 2, 4, 16); k.box('white', x + i + 0.4, i * 4 + 0.6, z - 0.4, 23 - i * 2, 2.8, 16); }); };
const rings = (k, x, z) => { n(5, (i) => k.cyl(pick(['red', 'orange', 'yellow', 'green', 'blue'], i / 5), x, 2 + i * 4, z, 9 - i * 1.5, 4)); k.cyl('red', x, 23, z, 2, 4); };
const bed = (k, x, z) => { sides((s) => sides((u) => k.box('brown', x + s * 24, 0, z + u * 50, 6, 30, 6))); k.box('brown', x, 26, z, 56, 5, 106); k.box('white', x, 31, z, 52, 10, 102); k.box('blue', x, 33, z - 14, 54, 9, 76); k.box('white', x, 41, z + 38, 36, 7, 20); k.box('brown', x, 30, z + 52, 56, 30, 4); };
const teddy = (k, x, z) => { sides((s) => { k.box('brown', x + s * 9, 0, z - 9, 10, 9, 22); k.cyl('tan', x + s * 9, 4.5, z - 20.4, 4, 0.6, 'z'); k.box('brown', x + s * 17, 12, z, 8, 20, 9, 0, 0, s * 0.3); k.cyl('brown', x + s * 10, 58, z, 6, 7, 'z'); }); k.box('brown', x, 3, z, 28, 32, 20); k.box('tan', x, 8, z - 10.3, 18, 20, 0.6); k.box('brown', x, 35, z, 24, 22, 18); k.box('tan', x, 38, z - 10, 12, 8, 3); k.box('black', x, 43, z - 11.8, 4, 3, 1); sides((s) => k.box('black', x + s * 5, 49, z - 9.2, 2.6, 2.6, 0.6)); };
const chair = (k, x, z) => { sides((s) => sides((u) => k.box('tan', x + s * 16, 0, z + u * 16, 4, 34, 4))); k.box('tan', x, 34, z, 38, 4, 38); sides((s) => k.box('tan', x + s * 16, 38, z + 16, 4, 34, 4)); n(2, (i) => k.box('tan', x, 52 + i * 14, z + 16, 30, 7, 3)); };
function toys(kit, x, z, put) {
  const t = at('toys'), dx = x - t.x, dz = z - t.z;
  // Skirting and wall round the edge, with gaps at the roads to drive in and out.
  [[dx, 330, (s) => [x + s * 28, z, 4, 44]], [dz, 330, (s) => [x, z + s * 28, 44, 4]]].forEach(([d, edge, where], i) => {
    if (Math.abs(d) !== edge) return;
    const [wx, wz, w, deep] = where(Math.sign(d));
    put(wx, wz, w, deep, 60, () => { kit.box(i ? 'sand' : 'tan', wx, 0, wz, w, 60, deep); kit.box('white', wx, 0, wz, w + 0.6, 5, deep + 0.6); });
  });
  // The big furniture.
  if (dx === 90 && dz === 90) return put(x, z, 40, 44, 40, () => teddy(kit, x, z));
  if (dx === -150 && dz === 90) return [-1, 1].forEach((s) => sides((u) => put(x + s * 24, z + u * 24, 6, 6, 30, () => (s < 0 && u < 0 ? bed(kit, x, z) : 0))));
  if (dx === -150 && dz === 30) return;
  if (dx === 150 && dz === -90) return sides((s) => sides((u) => put(x + s * 16, z + u * 16, 4, 4, 34, () => (s < 0 && u < 0 ? chair(kit, x, z) : 0))));
  const r = hash(x, z), px = x + (hash(z, x) - 0.5) * 10, pz = z + 4;
  const toy = [[0.14, block, 16, 16], [0.24, stack, 16, 28], [0.34, ball, 16, 18], [0.46, pencil, 34, 5], [0.54, books, 25, 13], [0.62, rings, 18, 24]].find(([odds]) => r < odds);
  if (toy) put(px, pz, toy[2], toy[1] === pencil ? 5 : 16, toy[3], () => toy[1](kit, px, pz, hash(x + 3, z)));
}

// ---- Venice: pastel palaces along the canals, with St Mark's tower, the domed church and the
// white bridge you glide under.
const palazzo = (k, x, z, r) => { const h = 16 + Math.floor(r * 30) % 12; slab(k, pick(['pink', 'orange', 'tan', 'white', 'yellow', 'brick'], r * 13), x, 0, z, 24, h, 20, 'dark'); gable(k, 'brick', x, h, z, 26, 21); [-7, 0, 7].forEach((u) => { k.box('white', x + u, 0, z - 10.2, 4.4, 6, 0.5); k.box('dark', x + u, 0, z - 10.5, 3, 5, 0.4); }); };
const campanile = (k, x, z) => { slab(k, 'brick', x, 0, z, 12, 52, 12, 'brick'); k.box('white', x, 52, z, 14, 9, 14); [-3.5, 3.5].forEach((u) => k.box('dark', x + u, 53, z - 7.2, 3, 6, 0.4)); k.box('brick', x, 61, z, 12, 7, 12); n(5, (i) => k.box('green', x, 68 + i * 3, z, 11 - i * 2.4, 3, 11 - i * 2.4)); k.box('yellow', x, 83, z, 1, 4, 1); };
const basilica = (k, x, z) => { k.box('white', x, 0, z, 30, 16, 22); [-9, 0, 9].forEach((u) => { k.box('dark', x + u, 0, z - 11.2, 6, 9, 0.4); k.cyl('yellow', x + u, 9, z - 11.2, 3, 0.6, 'z'); n(4, (i) => k.cyl('grey', x + u, 17 + i * 2 + (u ? 0 : 4), z, (u ? 5.4 : 7.4) * Math.cos(i * 0.38), 2)); k.box('yellow', x + u, u ? 25 : 31, z, 0.6, 3, 0.6); }); };
const rialto = (k, x, z) => { [-1, 1].forEach((s) => { k.box('white', x + s * 17, 0, z, 4, 13, 12); n(3, (i) => k.box('white', x + s * (13 - i * 4), 13 + i * 2.2, z, 4.4, 2.4, 12)); }); k.box('white', x, 18, z, 8, 2.4, 12); k.box('brick', x, 20.4, z, 16, 4, 7); k.box('brick', x, 24.4, z, 18, 1.4, 9); };
const pole = (k, x, z) => { for (let i = 0; i < 6; i++) k.box(i % 2 ? 'white' : 'red', x, i * 1.6, z, 1, 1.6, 1); k.box('yellow', x, 9.6, z, 1.4, 1, 1.4); };
function venice(kit, x, z, put) {
  const t = at('venice'), dx = x - t.x, dz = z - t.z;
  const west = isCanalLine(dx - 30), south = isCanalLine(dz - 30);
  if (west) put(x - 30, z, 28, 60, 0, () => kit.box('blue', x - 30, 0.2, z, 28, 0.14, 60));
  if (south) put(x, z - 30, 60, 28, 0, () => kit.box('blue', x, 0.22, z - 30, 60, 0.14, 28));
  if (Math.max(Math.abs(dx), Math.abs(dz)) > 270) return;
  if (dx === 30 && dz === 90) put(t.x, z, 4, 12, 0, () => rialto(kit, t.x, z));
  // The buildings keep to the side of the block away from the water.
  const px = x + (west ? 6 : -6), pz = z + (south ? 6 : -6);
  if (dx === 30 && dz === 30) return put(px, pz, 14, 14, 80, () => campanile(kit, px, pz));
  if (dx === -30 && dz === 30) return put(px, pz, 30, 22, 26, () => basilica(kit, px, pz));
  if (west) put(x - 14, z - 4, 2, 2, 0, () => pole(kit, x - 14.5, z - 4));
  put(px, pz, 24, 20, 20, () => palazzo(kit, px, pz, hash(x, z)));
}

export const GETAWAYS = {
  venice: { ground: 0xd8cbb0, road: 0xa89a86, block: venice },
  glenelg: { ground: 0x9ccc80, road: 0x5c6168, block: glenelg },
  dinoisle: { ground: 0x3f7d33, road: 0x8a6f4d, block: dino },
  toys: { ground: 0xc89a64, road: 0x6b7fd7, block: toys },
};
