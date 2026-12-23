// More kinds of building for the city streets, the mansion quarter and the ship yards.
// Each fills (at most) the middle 40 x 40 of a block, and draws with a brick kit k.
import { hash } from './Layout.js';

const pick = (list, r) => list[Math.floor(r * list.length) % list.length];
const panes = (k, x, y, z, w, n, face) => { for (let i = 0; i < n; i++) k.box('glass', x + (i - (n - 1) / 2) * (w / n), y, z + face * 0.2, w / n - 1.4, 3.2, 0.4); };
const roof = (k, color, x, y, z, w, d, n = 3) => { for (let i = 0; i < n; i++) k.brick(color, x, y + i * 1.5, z, w - i * 3.5, 1.5, d - i * (d / (n + 0.6))); };
const bush = (k, x, z, s = 2.4) => { k.box('leaf', x, 0, z, s, s * 0.8, s); k.stud('green', x, s * 0.8, z); };
const columns = (k, x, z, n, gap, h) => { for (let i = 0; i < n; i++) k.cyl('white', x + (i - (n - 1) / 2) * gap, h / 2, z, 0.8, h); };

// ---- City centre: one big building to a block, [width, depth, height, draw].
const CIVIC = [
  [34, 26, 22, function bank(k, x, z) {
    k.box('tan', x, 0, z, 34, 16, 22);
    columns(k, x, z + 13, 6, 6, 14);
    k.box('white', x, 14, z + 12, 34, 2, 4);
    roof(k, 'grey', x, 16, z + 1, 34, 24);
    k.box('dark', x, 0, z + 11.2, 5, 8, 0.4);
    k.cyl('yellow', x, 22, z + 12.8, 2, 0.8, 'z');
  }],
  [24, 36, 52, function church(k, x, z) {
    k.box('sand', x, 0, z - 4, 20, 16, 28);
    roof(k, 'brick', x, 16, z - 4, 22, 30, 4);
    k.box('sand', x, 0, z + 14, 9, 30, 9);
    [0, 1, 2, 3, 4].forEach((i) => k.box('brick', x, 30 + i * 3, z + 14, 9 - i * 1.8, 3, 9 - i * 1.8));
    k.box('yellow', x, 45, z + 14, 0.8, 5, 0.8);
    k.box('yellow', x, 47.4, z + 14, 3, 0.8, 0.8);
    k.cyl('glass', x, 24, z + 18.7, 2, 0.4, 'z');
    [-9, -1, 7].forEach((u) => [-10.2, 10.2].forEach((s) => k.box('glass', x + s, 5, z - 4 + u, 0.4, 7, 3)));
    k.box('brown', x, 0, z + 18.6, 4, 7, 0.4);
  }],
  [34, 20, 46, function hotel(k, x, z, r) {
    const wall = pick(['red', 'blue', 'tan', 'white'], r);
    for (let f = 0; f < 6; f++) {
      k.box(wall, x, f * 6.5, z, 32, 6.1, 18);
      panes(k, x, f * 6.5 + 1.6, z + 9, 30, 6, 1);
      k.box('white', x, f * 6.5, z + 10, 32, 0.6, 2.4);
    }
    k.box('dark', x, 39, z, 34, 1.4, 20);
    for (let i = 0; i < 5; i++) k.box('lamp', x - 10 + i * 5, 41, z + 9, 3, 4, 0.6);
    k.box('red', x, 7, z + 13, 12, 0.8, 7);
    [-5.5, 5.5].forEach((u) => k.cyl('yellow', x + u, 3.5, z + 16, 0.4, 7));
  }],
  [36, 28, 26, function hospital(k, x, z) {
    k.box('white', x, 0, z, 36, 22, 18);
    k.box('white', x, 0, z + 11, 14, 12, 8);
    [6, 12, 17].forEach((y) => panes(k, x, y, z - 9, 34, 7, -1));
    k.box('red', x, 15, z + 9.3, 2.4, 7, 0.5);
    k.box('red', x, 17.3, z + 9.3, 7, 2.4, 0.5);
    k.box('glass', x, 0, z + 15.2, 7, 7, 0.4);
    k.box('grey', x, 22, z, 16, 0.6, 16);
    k.box('red', x, 22.6, z, 2, 0.3, 9);
    [-3.5, 3.5].forEach((u) => k.box('red', x + u, 22.6, z, 2, 0.3, 9));
  }],
  [38, 30, 16, function school(k, x, z) {
    k.box('orange', x, 0, z - 6, 36, 12, 14);
    [-14, 14].forEach((u) => k.box('orange', x + u, 0, z + 6, 8, 12, 12));
    roof(k, 'dark', x, 12, z - 6, 38, 16, 2);
    panes(k, x, 4, z + 1, 20, 4, 1);
    k.cyl('white', x, 11, z + 1.4, 2.2, 0.6, 'z');
    k.cyl('grey', x + 8, 8, z + 12, 0.3, 16);
    k.box('blue', x + 10.5, 13, z + 12, 5, 3, 0.3);
  }],
  [34, 24, 24, function cinema(k, x, z) {
    k.box('dark', x, 0, z - 2, 32, 20, 18);
    k.box('red', x, 7, z + 10, 34, 2, 8);
    for (let u = -15; u <= 15; u += 3) k.box(u % 2 ? 'lamp' : 'yellow', x + u, 9, z + 13.8, 1.2, 1.2, 0.5);
    ['red', 'yellow', 'blue', 'lime'].forEach((c, i) => k.box(c, x - 11 + i * 7.3, 11, z + 7.2, 5, 7, 0.4));
    k.box('white', x, 20, z + 6, 16, 4, 1);
    panes(k, x, 0.4, z + 7, 20, 4, 1);
  }],
  [34, 30, 12, function petrol(k, x, z) {
    k.box('white', x, 0, z - 10, 30, 9, 9);
    panes(k, x, 2, z - 5.5, 26, 5, 1);
    k.box('red', x, 10, z + 5, 30, 1.6, 16);
    [-13, 13].forEach((u) => k.box('grey', x + u, 0, z + 5, 1.4, 10, 1.4));
    [-6, 6].forEach((u) => { k.box('yellow', x + u, 0, z + 5, 2.4, 5, 1.6); k.box('black', x + u, 3, z + 5.9, 1.4, 1.2, 0.2); });
  }],
  [38, 28, 16, function market(k, x, z, r) {
    const c = pick(['green', 'blue', 'red', 'orange'], r);
    k.box('white', x, 0, z - 2, 36, 12, 22);
    k.box(c, x, 12, z - 2, 37, 3, 23);
    panes(k, x, 1.4, z + 9, 32, 6, 1);
    for (let u = -16; u <= 16; u += 4) k.box(u % 8 ? c : 'white', x + u, 6, z + 10.6, 4, 0.6, 3.4);
    k.box('yellow', x, 15, z + 8, 10, 3, 1);
  }],
  [36, 20, 38, function flats(k, x, z, r) {
    const wall = pick(['sand', 'lime', 'tan', 'brick'], r);
    for (let f = 0; f < 6; f++) {
      k.box(wall, x, f * 6, z, 34, 5.6, 16);
      [-12, -4, 4, 12].forEach((u) => {
        k.box('glass', x + u, f * 6 + 1, z + 8.2, 5, 4, 0.4);
        k.box(f % 2 ? 'white' : 'dark', x + u, f * 6, z + 9.4, 6.4, 1.4, 2.4);
      });
    }
    k.brick('dark', x, 36, z, 34, 1, 16);
  }],
  [24, 24, 80, function roundTower(k, x, z, r) {
    const c = pick(['glass', 'white', 'glass'], r);
    for (let f = 0; f < 11; f++) { k.cyl(c, x, f * 7 + 3, z, 11, 6); k.cyl(f % 2 ? 'blue' : 'white', x, f * 7 + 6.5, z, 11.8, 1); }
    k.cyl('grey', x, 80, z, 4, 4);
    k.cyl('red', x, 86, z, 0.5, 9);
  }],
  [32, 32, 78, function steps(k, x, z, r) {
    const wall = pick(['dark', 'blue', 'tan', 'white'], r);
    let y = 0;
    [[32, 24], [24, 22], [17, 18], [10, 12]].forEach(([w, h]) => {
      k.box(wall, x, y, z, w, h, w);
      for (let v = y + 3; v < y + h - 2; v += 6) k.box('glass', x, v, z, w + 0.3, 2.6, w + 0.3);
      k.box('white', x, y + h, z, w + 1, 0.8, w + 1);
      y += h;
    });
    k.cyl('yellow', x, y + 6, z, 0.6, 11);
  }],
  [38, 16, 22, function terraces(k, x, z, r) {
    ['red', 'yellow', 'blue', 'lime', 'white'].forEach((c, i) => {
      const u = x - 15.2 + i * 7.6, h = 13 + ((i + Math.floor(r * 5)) % 3) * 3;
      k.box(c, u, 0, z, 7.4, h, 14);
      roof(k, 'dark', u, h, z, 8, 15, 2);
      k.box('brown', u - 1.4, 0, z + 7.2, 2.4, 5, 0.4);
      for (let y = 6.5; y < h - 2; y += 4.5) k.box('glass', u, y, z + 7.2, 4.6, 3, 0.4);
    });
  }],
];
export function civic(k, x, z, put) {
  const [w, d, h, draw] = CIVIC[Math.floor(hash(x + 5, z - 9) * CIVIC.length) % CIVIC.length];
  put(x, z, w, d, h, () => draw(k, x, z, hash(z, x + 4)));
}

// ---- Suburb houses, for one 20 x 20 lot.
export const HOMES = [
  function modern(k, x, z, wall) {
    k.box('white', x, 0, z, 16, 6, 13);
    k.box(wall, x - 3, 6, z - 1, 11, 6, 11);
    k.box('glass', x + 3, 1, z + 6.7, 8, 4, 0.4);
    k.box('glass', x - 3, 7, z + 4.7, 8, 4, 0.4);
    k.box('dark', x - 3, 12, z - 1, 12, 0.6, 12);
    k.box('brown', x - 4, 0, z + 6.7, 3, 4.6, 0.4);
  },
  function townhouse(k, x, z, wall, top) {
    k.box(wall, x, 0, z, 12, 15, 12);
    roof(k, top, x, 15, z, 14, 14, 3);
    [3, 9].forEach((y) => [-3, 3].forEach((u) => k.box('glass', x + u, y + 1.5, z + 6.2, 3.4, 3.4, 0.4)));
    k.box('brown', x, 0, z + 6.2, 2.6, 4, 0.4);
    bush(k, x - 7.5, z + 6);
    bush(k, x + 7.5, z + 6);
  },
  function bungalow(k, x, z, wall, top) {
    k.box(wall, x - 2, 0, z, 13, 7, 12);
    roof(k, top, x - 2, 7, z, 15, 14, 2);
    k.box('grey', x + 7, 0, z, 6, 5.4, 10);
    k.box('white', x + 7, 0, z + 5.2, 4.6, 4.2, 0.4);
    panes(k, x - 4, 2, z + 6, 8, 2, 1);
    k.box('brown', x + 2, 0, z + 6.2, 2.4, 5, 0.4);
  },
  function aframe(k, x, z, wall, top) {
    k.box(wall, x, 0, z, 14, 4, 13);
    for (let i = 0; i < 6; i++) k.box(top, x, 4 + i * 2, z, 15 - i * 2.5, 2, 14);
    k.box('glass', x, 2, z + 7.2, 6, 7, 0.4);
    k.box('brown', x - 5, 0, z + 6.7, 2.4, 4, 0.4);
  },
];

// ---- The mansion quarter: one great house to a block, with its grounds.
function grounds(k, x, z) {
  [-21, 21].forEach((u) => k.box('leaf', x + u, 0, z, 2, 3, 42));
  k.box('leaf', x, 0, z - 21, 42, 3, 2);
  [-13.5, 13.5].forEach((u) => k.box('leaf', x + u, 0, z + 21, 15, 3, 2));
  [-6, 6].forEach((u) => { k.box('white', x + u, 0, z + 21, 2, 6, 2); k.box('lamp', x + u, 6, z + 21, 1.4, 1.4, 1.4); });
  k.box('tan', x, 0.15, z + 12, 8, 0.2, 18);
}
const MANSIONS = [
  function manor(k, x, z, wall) {
    k.box(wall, x, 0, z - 8, 22, 15, 13);
    roof(k, 'dark', x, 15, z - 8, 24, 15);
    [-14.5, 14.5].forEach((u) => { k.box(wall, x + u, 0, z - 8, 8, 11, 15); roof(k, 'dark', x + u, 11, z - 8, 9, 17); });
    columns(k, x, z + 0.5, 4, 4.6, 11);
    k.box('white', x, 11, z - 0.5, 17, 1.4, 4);
    roof(k, 'white', x, 12.4, z - 0.5, 15, 4, 2);
    [3, 9].forEach((y) => [-15, -8, 8, 15].forEach((u) => k.box('glass', x + u, y, z + (Math.abs(u) > 11 ? -0.3 : -1.3), 3, 3.4, 0.4)));
    k.box('brown', x, 0, z - 1.3, 4, 7, 0.4);
    [-7, 7].forEach((u) => k.box('brick', x + u, 17, z - 10, 2, 6, 2));
    k.cyl('white', x + 12, 0.8, z + 11, 5, 1.6);
    k.cyl('glass', x + 12, 1.7, z + 11, 4.2, 0.4);
    k.cyl('white', x + 12, 3.6, z + 11, 0.6, 4);
    [-16, -12, -8].forEach((u) => ['red', 'yellow', 'purple'].forEach((c, i) => k.box(c, x + u, 0, z + 8 + i * 4, 2.6, 1, 2.6)));
  },
  function villa(k, x, z, wall) {
    k.box('white', x - 4, 0, z - 9, 30, 8, 13);
    k.box(wall, x - 9, 8, z - 10, 18, 8, 11);
    k.box('glass', x - 4, 1.4, z - 2.3, 24, 5, 0.4);
    k.box('glass', x - 9, 9.4, z - 4.3, 14, 5, 0.4);
    k.box('dark', x - 9, 16, z - 10, 20, 0.8, 13);
    k.box('white', x + 6, 8, z - 3, 10, 1.4, 1);
    k.box('white', x + 4, 0.15, z + 9, 22, 0.3, 14);
    k.box('glass', x + 4, 0.35, z + 9, 18, 0.2, 10);
    [[-6, 'red'], [14, 'yellow']].forEach(([u, c]) => { k.cyl('grey', x + u, 3, z + 3, 0.25, 6); k.cyl(c, x + u, 6.2, z + 3, 3, 0.6); });
    k.box('red', x - 15, 0.6, z + 9, 5, 1.8, 9);
    k.box('black', x - 15, 2.4, z + 9, 4, 1.4, 4);
  },
  function chateau(k, x, z, wall) {
    k.box(wall, x, 0, z - 8, 28, 16, 12);
    roof(k, 'blue', x, 16, z - 8, 30, 14, 4);
    [-16, 16].forEach((u) => {
      k.cyl('tan', x + u, 11, z - 4, 4.6, 22);
      for (let i = 0; i < 5; i++) k.cyl('blue', x + u, 23 + i * 2.2, z - 4, 5.6 - i * 1.15, 2.2);
      k.box('yellow', x + u, 33, z - 4, 0.6, 4, 0.6);
    });
    [3, 10].forEach((y) => [-9, -3, 3, 9].forEach((u) => k.box('glass', x + u, y, z - 1.8, 2.8, 4, 0.4)));
    k.box('brown', x, 0, z - 1.6, 4, 7, 0.5);
    [-13, -8, 8, 13].forEach((u) => [8, 15].forEach((v) => bush(k, x + u, z + v, 3)));
    k.cyl('white', x, 0.8, z + 10, 5, 1.6);
    k.cyl('glass', x, 1.7, z + 10, 4.2, 0.4);
  },
];
export function mansion(k, x, z, put) {
  const wall = pick(['white', 'tan', 'yellow', 'sand', 'brick'], hash(z - 3, x));
  put(x, z - 8, 34, 16, 24, () => MANSIONS[Math.floor(hash(x, z + 11) * 3) % 3](k, x, z, wall));
  put(x, z, 42, 42, 0, () => grounds(k, x, z));
}

// ---- Light towers: a striped lighthouse, or a floodlight mast.
export function lighthouse(k, x, z, put) {
  put(x, z, 14, 14, 56, () => {
    k.cyl('grey', x, 1.5, z, 9, 3);
    for (let i = 0; i < 7; i++) k.cyl(i % 2 ? 'white' : 'red', x, 6 + i * 6, z, 6.4 - i * 0.45, 6);
    k.cyl('dark', x, 45.5, z, 5, 1);
    k.cyl('lamp', x, 49, z, 2.8, 6);
    k.cyl('red', x, 53, z, 3.8, 2);
    k.cyl('red', x, 55, z, 1.6, 2);
    [-1, 1].forEach((s) => { k.box('lamp', x + s * 9, 48.4, z, 12, 1.2, 1.2); });
    k.box('brown', x, 3, z + 6.2, 2.6, 5, 0.6);
  });
}
function floodlight(k, x, z, put) {
  put(x, z, 3, 3, 44, () => {
    k.box('grey', x, 0, z, 1.6, 40, 1.6);
    k.box('dark', x, 40, z, 10, 5, 1.4);
    [-3, 0, 3].forEach((u) => [41, 43].forEach((y) => k.box('lamp', x + u, y, z + 0.9, 2, 1.4, 0.5)));
  });
}

// ---- Ship yards: dry docks, gantry cranes, stacked containers, sheds, lighthouses and lights.
function dock(k, x, z, put) {
  k.box('blue', x, 0.14, z, 40, 0.2, 22);
  [-13, 13].forEach((s) => k.box('grey', x, 0, z + s, 42, 2.4, 3));
  const hull = hash(x, z + 2) > 0.5 ? 'red' : 'dark';
  put(x, z, 34, 14, 20, () => {
    k.box(hull, x - 2, 1, z, 28, 4, 12);
    k.box(hull, x + 14, 1, z, 5, 4, 8);
    k.box(hull, x + 18, 1, z, 3, 4, 4);
    k.box('white', x - 2, 5, z, 28, 2, 12.4);
    k.box('white', x - 10, 7, z, 9, 7, 9);
    k.box('glass', x - 10, 11, z, 9.4, 2, 9.4);
    k.cyl('orange', x - 12, 17, z, 1.8, 6);
    for (let u = 0; u <= 12; u += 4) k.box('grey', x + u, 7, z, 0.6, 5, 11);   // ribs still going on
  });
  [-19, 19].forEach((s) => floodlight(k, x + s, z - 19, put));
}
function gantry(k, x, z, put) {
  [-18, 18].forEach((u) => [-8, 8].forEach((v) => put(x + u, z + v, 2.4, 2.4, 30, () => k.box('yellow', x + u, 0, z + v, 2, 30, 2))));
  put(x, z, 40, 18, 0, () => {   // the beams only where the legs can stand
    [-8, 8].forEach((v) => k.box('yellow', x, 30, z + v, 40, 2.4, 2));
    k.box('yellow', x + 4, 32.4, z, 4, 2, 20);
    k.box('dark', x + 4, 22, z, 0.5, 10.4, 0.5);
    k.brick(pick(['red', 'blue', 'green'], hash(x, z)), x + 4, 17, z, 12, 5, 6);
  });
  [-10, 0, 10].forEach((u, i) => {
    const n = 1 + Math.floor(hash(x + u, z) * 3);
    put(x + u, z + 14 - (i % 2) * 28, 9, 7, n * 5, () => {
      for (let L = 0; L < n; L++) k.box(pick(['red', 'blue', 'orange', 'green'], hash(x + u, z + L)), x + u, L * 5, z + 14 - (i % 2) * 28, 9, 4.8, 7);
    });
  });
}
function shed(k, x, z, put) {
  put(x, z - 4, 38, 24, 18, () => {
    k.box('grey', x, 0, z - 4, 36, 12, 24);
    for (let i = 0; i < 3; i++) for (let n = 0; n < 3; n++) k.box('dark', x - 12 + i * 12 - n * 1.5, 12 + n * 1.6, z - 4, 9 - n * 3, 1.6, 24);
    [-10, 10].forEach((u) => k.box('blue', x + u, 0, z + 8.2, 10, 9, 0.4));
    k.box('yellow', x, 9.6, z + 8.3, 30, 0.8, 0.4);
  });
  for (let u = -14; u <= 14; u += 7) k.cyl('black', x + u, 1.2, z + 17, 1, 2.4);
}
export function shipyard(k, x, z, put) {
  const r = hash(x + 2, z - 5);
  if (r < 0.34) dock(k, x, z, put);
  else if (r < 0.6) gantry(k, x, z, put);
  else if (r < 0.82) shed(k, x, z, put);
  else {
    lighthouse(k, x, z, put);
    [[-17, -17], [17, 17]].forEach(([u, v]) => floodlight(k, x + u, z + v, put));
  }
}
