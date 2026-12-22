// Shopping streets and the town's landmark buildings. No words on anything: each place has a big
// brick picture on its roof, so it can be told apart without reading. Buildings face +z and -z.
import { districtAt, hash } from './Layout.js';

// What stands on the block centred at (x, z), or null for the district's ordinary buildings.
export function placeAt(x, z) {
  const type = districtAt(x, z);
  if (!['downtown', 'midtown', 'suburb'].includes(type)) return null;
  const r = hash(x * 3.1, z * 1.7);
  const civic = ['fire', 'police', 'hospital', 'school', 'petrol'][Math.floor(r / 0.035)];
  if (civic) return civic;
  // Every fourth street is a shopping street.
  return type !== 'downtown' && ((Math.floor(z / 60) % 4) + 4) % 4 === 1 ? 'shops' : null;
}

// Both street faces of a building w wide and d deep: fn(z, outward).
const faces = (z, d, fn) => [-1, 1].forEach((s) => fn(z + s * d / 2, s));
const windows = (kit, x, z, w, d, y) => faces(z, d, (fz, s) => {
  for (let u = -w / 2 + 3; u <= w / 2 - 3; u += 4.5) kit.box('glass', x + u, y, fz + s * 0.15, 2.6, 3, 0.3);
});

// The pictures on the shop roofs.
const ICONS = {
  bakery: (k, x, y, z) => { k.box('brown', x, y, z, 5, 2, 5); k.cyl('tan', x, y + 3, z, 3, 2); k.cyl('pink', x, y + 4.5, z, 2.4, 1.4); k.cyl('red', x, y + 6, z, 0.8, 1.4); },
  icecream: (k, x, y, z) => { [1, 2, 3].forEach((i) => k.box('tan', x, y + (i - 1) * 1.5, z, i * 1.2, 1.5, i * 1.2)); k.brick('pink', x, y + 4.5, z, 4.4, 2.4, 4.4); k.brick('white', x, y + 6.9, z, 3, 2, 3); k.cyl('red', x, y + 9.8, z, 0.6, 1); },
  toys: (k, x, y, z) => { k.brick('red', x - 2.2, y, z, 4, 3, 4); k.brick('blue', x + 2.2, y, z, 4, 3, 4); k.brick('yellow', x, y + 3.4, z, 4, 3, 4); k.brick('lime', x, y + 6.8, z, 3, 2.4, 3); },
  pizza: (k, x, y, z) => { k.cyl('tan', x, y + 4, z, 4, 1, 'z'); k.cyl('yellow', x, y + 4, z, 3.3, 1.3, 'z'); [[1.4, 1], [-1.6, 0.4], [0.2, -1.7], [-0.4, 2]].forEach(([u, v]) => k.cyl('red', x + u, y + 4 + v, z, 0.6, 1.7, 'z')); },
  flowers: (k, x, y, z) => { k.box('green', x, y, z, 0.8, 5, 0.8); [[0, 5], [1.8, 5], [-1.8, 5], [0, 6.8], [0, 3.2]].forEach(([u, v]) => k.box('purple', x + u, y + v, z, 1.6, 1.6, 1.2)); k.box('yellow', x, y + 5.1, z, 1.2, 1.2, 1.8); },
  market: (k, x, y, z) => { k.box('grey', x, y + 2.4, z, 6, 3, 4); [['red', -1.8], ['lime', 0], ['orange', 1.8]].forEach(([c, u]) => k.brick(c, x + u, y + 5.4, z, 1.6, 1.6, 2)); [-2.2, 2.2].forEach((u) => k.cyl('black', x + u, y + 1.2, z, 1, 4.6, 'z')); },
};
const SHOPS = [['bakery', 'tan', 'red'], ['icecream', 'white', 'pink'], ['toys', 'yellow', 'blue'], ['pizza', 'brick', 'green'],
  ['flowers', 'sand', 'purple'], ['market', 'white', 'orange']];

function shop(kit, x, z, [icon, wall, awning]) {
  kit.box(wall, x, 0, z, 12, 12, 30);
  faces(z, 30, (fz, s) => {
    kit.box('glass', x - 2, 0.6, fz + s * 0.15, 6, 5, 0.3);
    kit.box('brown', x + 3.6, 0, fz + s * 0.15, 3, 5.4, 0.3);
    for (let u = -5; u <= 5; u += 2) kit.box((u + 5) % 4 ? 'white' : awning, x + u, 6, fz + s * 1.1, 2, 0.6, 2.4);
  });
  windows(kit, x, z, 12, 30, 8);
  kit.brick(awning, x, 12, z, 12.4, 1, 30.4);
  [-9, 9].forEach((dz) => ICONS[icon](kit, x, 13, z + dz));
}

// Builds one place; put(x, z, w, d, top, draw) is the block's own helper.
export function buildPlace(kind, kit, x, z, put) {
  if (kind === 'shops') {
    [-13.5, 0, 13.5].forEach((dx, i) => {
      const style = SHOPS[Math.floor(hash(x + dx, z + i) * SHOPS.length)];
      put(x + dx, z, 12, 30, 20, () => shop(kit, x + dx, z, style));
    });
  } else if (kind === 'fire') {
    put(x, z, 34, 26, 22, () => {
      kit.box('red', x, 0, z, 26, 13, 24);
      faces(z, 24, (fz, s) => [-8, 0, 8].forEach((u) => { kit.box('white', x + u, 0, fz + s * 0.15, 6.6, 8.6, 0.3); for (let y = 2; y < 8; y += 2) kit.box('grey', x + u, y, fz + s * 0.35, 6.2, 0.3, 0.2); }));
      kit.brick('dark', x, 13, z, 27, 1.2, 25);
      kit.box('red', x + 15, 0, z, 6, 22, 8);
      kit.brick('white', x + 15, 22, z, 7, 1.4, 9);
      kit.box('yellow', x, 14.2, z, 3, 3, 3);
      kit.box('red', x, 17.2, z, 1.8, 4, 1.8);
    });
  } else if (kind === 'police') {
    put(x, z, 30, 24, 20, () => {
      kit.box('blue', x, 0, z, 28, 12, 22);
      faces(z, 22, (fz, s) => kit.box('white', x, 0, fz + s * 0.15, 6, 7, 0.3));
      windows(kit, x - 9, z, 10, 22, 6);
      windows(kit, x + 9, z, 10, 22, 6);
      kit.brick('white', x, 12, z, 29, 1.4, 23);
      kit.cyl('yellow', x, 17, z, 3.4, 1, 'z');
      [-10, 10].forEach((u) => { kit.box('red', x + u, 13.4, z, 2.4, 2.4, 2.4); kit.box('blue', x + u, 15.8, z, 2.4, 2.4, 2.4); });
    });
  } else if (kind === 'hospital') {
    put(x, z, 34, 26, 28, () => {
      kit.box('white', x, 0, z, 34, 22, 24);
      for (let y = 3; y < 20; y += 6) windows(kit, x, z, 34, 24, y);
      kit.brick('grey', x, 22, z, 35, 1.2, 25);
      faces(z, 24, (fz, s) => { kit.box('red', x, 15, fz + s * 0.45, 2.6, 7, 0.4); kit.box('red', x, 17.2, fz + s * 0.5, 7, 2.6, 0.4); });
      kit.box('red', x, 23.2, z, 3, 1, 10);
      kit.box('red', x, 23.2, z, 10, 1, 3);
    });
  } else if (kind === 'school') {
    put(x, z, 34, 20, 24, () => {
      kit.box('brick', x, 0, z, 34, 12, 18);
      windows(kit, x, z, 34, 18, 2);
      windows(kit, x, z, 34, 18, 7);
      for (let i = 0; i < 3; i++) kit.brick('dark', x, 12 + i * 1.6, z, 35 - i * 4, 1.6, 19 - i * 5);
      kit.box('brick', x, 12, z, 7, 9, 7);
      faces(z, 7, (fz, s) => { kit.box('white', x, 16, fz + s * 0.15, 4, 4, 0.3); kit.box('black', x, 18, fz + s * 0.35, 0.4, 1.6, 0.2); });
      for (let i = 0; i < 3; i++) kit.brick('red', x, 21 + i * 1.4, z, 8 - i * 2.6, 1.4, 8 - i * 2.6);
    });
  } else if (kind === 'petrol') {
    put(x, z - 12, 30, 12, 8, () => {
      kit.box('white', x, 0, z - 12, 30, 8, 10);
      kit.box('glass', x, 1, z - 6.8, 18, 4.5, 0.3);
      kit.brick('lime', x, 8, z - 12, 31, 1.2, 11);
    });
    put(x, z + 8, 30, 14, 12, () => {
      [-13, 13].forEach((u) => kit.box('white', x + u, 0, z + 8, 1.4, 10, 1.4));
      kit.brick('lime', x, 10, z + 8, 32, 1.4, 16);
      [-7, 0, 7].forEach((u) => { kit.box('red', x + u, 0, z + 8, 2, 4, 2); kit.box('black', x + u + 1.2, 1.4, z + 8, 0.4, 2.2, 0.4); kit.box('white', x + u, 4, z + 8, 2.4, 1, 2.4); });
    });
  }
}
