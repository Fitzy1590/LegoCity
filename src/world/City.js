import * as THREE from 'three';
import { createKit, S } from '../gfx/Kit.js';
import { createStudTexture } from '../gfx/Textures.js';
import { JUMPS, apex, inJumpLane, local } from './Jumps.js';
import { trex } from './Trex.js';

// The big outer city: districts built in 120-unit chunks as the car gets near, plus the airport and
// landmarks. Everything goes straight into the scene so it can all be smashed.
export const EDGE = 1110;
const CORE = 240;          // District.js owns everything inside this half size
const CHUNK = 120;
const SHOW = 440;          // chunks further than this from the car are hidden
const ROAD = 0x666c74;

const hash = (x, z) => Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1;
const pick = (list, r) => list[Math.floor(r * list.length) % list.length];

function districtAt(x, z) {
  if (z > 780) return 'snow';
  if (z < -780) return 'forest';
  if (x > 780) return 'fair';
  if (x < -780) return 'canyon';
  if (z > 260 && z < 700 && Math.abs(x) < 540) return 'airport';
  if (x < -600 && Math.abs(z) < 270) return 'sea';
  if (x < -270 && Math.abs(z) < 270) return 'harbour';
  if (x > 270 && Math.abs(z) < 270) return 'downtown';
  if (x < -270 && z < -270) return 'dino';
  if (z < -270 && x < 270) return 'desert';
  if (z < -270) return 'kingdom';
  if (z > 700) return 'country';
  return 'suburb';
}

const GROUND = { sea: 0x0f7fd6, dino: 0x2f7d32, desert: 0xd9b56c, kingdom: 0x4a9e45, suburb: 0x3f9b3f, country: 0x6aa33a,
  snow: 0xeef4fa, forest: 0x256b2e, fair: 0x8a5fc0, canyon: 0xc0683a };

// Window bands and ledges: far cheaper than the detailed buildings near the start.
function tower(kit, x, z, w, d, floors, wall, trim) {
  for (let L = 0; L < floors; L++) {
    const y = L * 7;
    kit.box(wall, x, y, z, w, 3, d);
    kit.box('glass', x, y + 3, z, w - 0.6, 3.2, d - 0.6);
    kit.box(trim, x, y + 6.2, z, w + 0.8, 0.8, d + 0.8);
  }
  [-1, 1].forEach((sx) => [-1, 0, 1].forEach((sz) => kit.box(trim, x + sx * w / 2, 0, z + sz * d / 2, 1, floors * 7, 1)));
  kit.brick(trim, x, floors * 7, z, w - 4, 1.2, d - 4);
}

function house(kit, x, z, wall, roof) {
  kit.box(wall, x, 0, z, 16, 8, 14);
  for (let i = 0; i < 4; i++) kit.brick(roof, x, 8 + i * 1.5, z, 18 - i * 4, 1.5, 16);
  kit.box('brown', x, 0, z + 7.1, 3, 5, 0.4);
  [-5, 5].forEach((dx) => [z + 7.1, z - 7.1].forEach((zz) => kit.box('glass', x + dx, 2.5, zz, 3.4, 3, 0.4)));
  kit.box('brick', x + 5, 10, z - 3, 2, 5, 2);
}

function pine(kit, x, z) {
  kit.cyl('brown', x, 2, z, 0.8, 4);
  [8, 6, 4, 2].forEach((w, i) => kit.brick('green', x, 3 + i * 1.8, z, w, 1.8, w));
}

function palm(kit, x, z) {
  for (let i = 0; i < 6; i++) kit.cyl(i % 2 ? 'brown' : 'tan', x + i * 0.2, 1 + i * 2, z, 0.8, 2);
  [[4, 0], [-4, 0], [0, 4], [0, -4]].forEach(([dx, dz]) => kit.box('green', x + 1 + dx / 2, 12, z + dz / 2, Math.abs(dx) + 1.6, 0.6, Math.abs(dz) + 1.6));
  kit.cyl('lime', x + 1, 12.8, z, 1, 1);
}

// Containers, crane or boat shed: the harbour.
function harbour(kit, x, z, r, put) {
  if (r < 0.25) {
    put(x, z, 14, 14, 30, () => {
      [-6, 6].forEach((dx) => [-6, 6].forEach((dz) => kit.box('yellow', x + dx, 0, z + dz, 1.6, 30, 1.6)));
      kit.brick('yellow', x, 30, z, 16, 2.4, 16);
      kit.box('yellow', x - 14, 32, z, 44, 2, 3);
      kit.box('dark', x - 32, 16, z, 0.4, 16, 0.4);
      kit.brick('red', x - 32, 12, z, 6, 4, 4);
      kit.brick('white', x, 32.4, z, 6, 5, 6);
    });
    return;
  }
  [-12, 0, 12].forEach((dz, i) => {
    const h = 1 + Math.floor(hash(x + i, z) * 3);
    put(x, z + dz, 20, 9, h * 7, () => {
      for (let L = 0; L < h; L++) {
        const c = pick(['red', 'blue', 'orange', 'green', 'grey', 'yellow'], hash(x + dz, z + L));
        kit.brick(c, x, L * 7, z + dz, 20, 6.6, 8);
        for (let u = -8; u <= 8; u += 4) kit.box('dark', x + u, L * 7 + 0.5, z + dz + 4.1, 0.6, 5.6, 0.2);
      }
    });
  });
}

function snowman(kit, x, z, k = 1) {
  [[0, 7], [6, 5], [10.5, 3.6]].forEach(([y, w]) => kit.brick('white', x, y * k, z, w * k, (y ? (w - 0.5) : 6) * k, w * k));
  kit.box('orange', x, 12 * k, z + 2.6 * k, 0.8 * k, 0.8 * k, 2.4 * k);
  [-0.9, 0.9].forEach((d) => kit.box('black', x + d * k, 13 * k, z + 1.85 * k, 0.6 * k, 0.6 * k, 0.3 * k));
  kit.cyl('black', x, 14.7 * k, z, 2.4 * k, 0.5 * k);
  kit.cyl('black', x, 16 * k, z, 1.6 * k, 2.4 * k);
}

function snowPine(kit, x, z) {
  pine(kit, x, z);
  kit.brick('white', x, 10.2, z, 2, 0.8, 2);
}

// Striped circus tent.
function tent(kit, x, z, colour) {
  kit.box('white', x, 0, z, 16, 6, 16);
  [-6, -2, 2, 6].forEach((d) => { kit.box(colour, x + d, 0, z, 2, 6.1, 16.2); kit.box(colour, x, 0, z + d, 16.2, 6.1, 2); });
  for (let i = 0; i < 5; i++) kit.brick(i % 2 ? 'white' : colour, x, 6 + i * 1.6, z, 18 - i * 3.6, 1.6, 18 - i * 3.6);
  kit.cyl('yellow', x, 16, z, 0.4, 4);
  kit.box('red', x + 1.5, 16.6, z, 3, 1.6, 0.2);
}

// Pavement clutter for the town districts: crossing stripes, a traffic light, hydrant, bench and walker.
function streetDetail(kit, x, z) {
  for (let o = -6; o <= 6; o += 3) {
    kit.box('white', x - 18, 0.22, z - 30 + o, 5, 0.12, 1.5);
    kit.box('white', x - 30 + o, 0.22, z - 18, 1.5, 0.12, 5);
  }
  const cx = x - 20.5, cz = z - 20.5;
  kit.cyl('dark', cx, 4, cz, 0.35, 8);
  kit.box('black', cx, 8, cz, 1.2, 3.4, 1.2);
  ['red', 'yellow', 'green'].forEach((c, i) => kit.box(c, cx, 10.3 - i, cz - 0.65, 0.7, 0.7, 0.15));
  kit.cyl('red', x + 20.5, 1, z - 20.5, 0.6, 2);
  kit.cyl('yellow', x + 20.5, 2.2, z - 20.5, 0.45, 0.5);
  kit.box('brown', x, 1.2, z - 20.8, 6, 0.4, 1.6);
  kit.box('brown', x, 1.6, z - 20.1, 6, 1.4, 0.3);
  [-2.6, 2.6].forEach((d) => kit.box('dark', x + d, 0, z - 20.8, 0.4, 1.2, 1.4));
  const shirt = pick(['red', 'blue', 'green', 'orange', 'purple'], hash(x, z + 7));
  kit.box('dark', x + 8, 0.2, z - 21, 1.6, 1.7, 0.9);
  kit.box(shirt, x + 8, 1.9, z - 21, 2, 1.8, 1.1);
  kit.cyl('yellow', x + 8, 4.4, z - 21, 0.7, 1.3);
  kit.stud('brown', x + 8, 5.2, z - 21);
}

// One 60-unit block of the given district, centred at (x, z).
function block(kit, type, x, z, put) {
  const r = hash(x, z);
  if (type === 'sea') {
    if (r > 0.8) put(x, z, 26, 10, 10, () => {
      kit.box('red', x, 0, z, 26, 3, 10);
      kit.brick('white', x - 3, 3, z, 12, 4, 7);
      kit.cyl('dark', x - 5, 9, z, 1.4, 5);
    });
  } else if (type === 'harbour') {
    harbour(kit, x, z, r, put);
  } else if (type === 'downtown') {
    [-11, 11].forEach((dx, i) => {
      const floors = 3 + Math.floor(hash(x + dx, z) * 7);
      put(x + dx, z, 18, 36, floors * 7, () => tower(kit, x + dx, z, 18, 36, floors,
        pick(['white', 'sand', 'dark', 'brick', 'tan', 'blue'], hash(z, x + i)), i ? 'grey' : 'white'));
    });
  } else if (type === 'suburb') {
    [[-11, -11], [11, -11], [-11, 11], [11, 11]].forEach(([dx, dz], i) => {
      if (hash(x + dx, z + dz) > 0.8) put(x + dx, z + dz, 4, 4, 11, () => pine(kit, x + dx, z + dz));
      else put(x + dx, z + dz, 18, 16, 14, () => house(kit, x + dx, z + dz,
        pick(['white', 'tan', 'yellow', 'sand', 'lime'], hash(x + i, z)), pick(['red', 'blue', 'brown', 'dark'], hash(z + i, x))));
    });
  } else if (type === 'country') {
    if (r > 0.75) put(x, z, 24, 18, 16, () => house(kit, x, z, 'red', 'dark'));
    else if (r > 0.4) {
      for (let i = 0; i < 5; i++) {
        const dx = -14 + i * 7, dz = -10 + hash(x, i) * 20;
        put(x + dx, z + dz, 4, 4, 4, () => kit.cyl('yellow', x + dx, 2, z + dz, 2.2, 4, 'x'));
      }
    } else for (let i = 0; i < 6; i++) {
      const dx = (hash(x, i) - 0.5) * 36, dz = (hash(z, i) - 0.5) * 36;
      put(x + dx, z + dz, 4, 4, 11, () => pine(kit, x + dx, z + dz));
    }
  } else if (type === 'dino') {
    for (let i = 0; i < 5; i++) {
      const dx = (hash(x, i) - 0.5) * 38, dz = (hash(z, i) - 0.5) * 38;
      put(x + dx, z + dz, 4, 4, 14, () => (i % 2 ? palm(kit, x + dx, z + dz) : pine(kit, x + dx, z + dz)));
    }
    if (r > 0.6) put(x, z, 8, 8, 5, () => [[0, 0, 8], [1, 3, 5]].forEach(([d, y, w]) => kit.brick('dark', x + d, y, z, w, 3, w)));
  } else if (type === 'desert') {
    if (r > 0.55) put(x, z, 5, 5, 13, () => palm(kit, x, z));
    if (r < 0.2) for (let i = 0; i < 3; i++) put(x - 10 + i * 10, z + 8, 4, 4, 10, () => {
      kit.cyl('tan', x - 10 + i * 10, 4.5, z + 8, 1.8, 9);
      kit.box('brown', x - 10 + i * 10, 9, z + 8, 4.4, 1, 4.4);
    });
  } else if (type === 'snow') {
    if (r > 0.82) put(x, z, 8, 8, 16, () => snowman(kit, x, z));
    else if (r > 0.6) put(x, z, 18, 16, 14, () => house(kit, x, z, 'brick', 'white'));
    else for (let i = 0; i < 4; i++) {
      const dx = (hash(x, i) - 0.5) * 36, dz = (hash(z, i) - 0.5) * 36;
      put(x + dx, z + dz, 4, 4, 11, () => snowPine(kit, x + dx, z + dz));
    }
  } else if (type === 'forest') {
    for (let i = 0; i < 7; i++) {
      const dx = (hash(x, i) - 0.5) * 38, dz = (hash(z, i) - 0.5) * 38;
      put(x + dx, z + dz, 4, 4, 11, () => pine(kit, x + dx, z + dz));
    }
  } else if (type === 'fair') {
    if (r > 0.5) put(x, z, 18, 18, 17, () => tent(kit, x, z, pick(['red', 'blue', 'green', 'orange'], hash(z, x))));
    else for (let i = 0; i < 3; i++) put(x - 14 + i * 14, z, 8, 8, 8, () => {
      const c = pick(['red', 'yellow', 'blue', 'lime'], hash(x, z + i));
      kit.box('white', x - 14 + i * 14, 0, z, 7, 4, 7);
      kit.brick(c, x - 14 + i * 14, 6, z, 9, 1.2, 9);
      [-3, 3].forEach((d) => kit.box('grey', x - 14 + i * 14 + d, 4, z + d, 0.5, 2, 0.5));
    });
  } else if (type === 'canyon') {
    if (r > 0.45) put(x, z, 24, 22, 24, () => {
      const n = 2 + Math.floor(hash(z, x) * 4);
      for (let i = 0; i < n; i++) kit.brick(i % 2 ? 'brick' : 'orange', x, i * 4.5, z, 24 - i * 3.5, 4.5, 22 - i * 3.5);
    });
    else if (r < 0.25) put(x, z, 7, 4, 12, () => {
      kit.cyl('green', x, 6, z, 1.4, 12);
      [-1, 1].forEach((s) => { kit.box('green', x + s * 2, 5 + s, z, 2.6, 1.6, 1.6); kit.box('green', x + s * 3, 5 + s, z, 1.6, 5, 1.6); });
    });
  } else if (type === 'kingdom') {
    if (r > 0.6) put(x, z, 16, 14, 14, () => house(kit, x, z, 'tan', 'brick'));
    for (let i = 0; i < 3; i++) {
      const dx = -18 + i * 18;
      put(x + dx, z + 18, 4, 4, 11, () => pine(kit, x + dx, z + 18));
    }
  }
}

// A brick airliner, fuselage along z (or x when turned).
function plane(kit, x, z, turned, stripe) {
  const b = (c, u, y, v, w, h, d) => kit.box(c, turned ? x + v : x + u, y, turned ? z + u : z + v, turned ? d : w, h, turned ? w : d);
  b('white', 0, 5, 0, 8, 8, 48);
  b('white', 0, 6, 27, 6, 6, 6);
  b('white', 0, 7, 32, 4, 4, 4);
  b('glass', 0, 11, 28, 5, 2, 3);
  b(stripe, 0, 8, 0, 8.4, 1.6, 48);
  [-1, 1].forEach((s) => {
    for (let i = 0; i < 4; i++) b('grey', s * (7 + i * 6), 6.5, 2 - i * 3, 6, 1.4, 14 - i * 2.4);
    b('dark', s * 12, 3, 4, 3.6, 3.6, 8);
    b('grey', s * 8, 9, -24, 9, 1, 6);
    b('dark', s * 3, 0, -4, 1.6, 5, 3);
  });
  for (let i = 0; i < 4; i++) b(stripe, 0, 13 + i * 2.5, -21 - i * 1.6, 1.4, 2.5, 9 - i * 1.6);
  b('dark', 0, 0, 20, 1.6, 5, 3);
  for (let v = -18; v <= 20; v += 4) [-4.1, 4.1].forEach((u) => b('glass', u, 10.4, v, 0.2, 1.4, 2));
}

// Scales a kit about (ox, oz), so one figure can be built at any size.
const scaled = (kit, ox, oz, k) => ({
  box: (c, x, y, z, w, h, d, ...r) => kit.box(c, ox + x * k, y * k, oz + z * k, w * k, h * k, d * k, ...r),
  brick: (c, x, y, z, w, h, d) => kit.brick(c, ox + x * k, y * k, oz + z * k, w * k, h * k, d * k),
});

// Long-necked plant eater, facing +z.
function brachio(kit) {
  [-3.5, 3.5].forEach((x) => [-5, 5].forEach((z) => kit.box('sand', x, 0, z, 3, 8, 3.4)));
  kit.brick('sand', 0, 7, 0, 10, 7, 15);
  for (let i = 0; i < 9; i++) kit.box(i % 2 ? 'sand' : 'blue', 0, 12 + i * 2.2, 7 + i * 0.9, 4, 2.4, 4);
  kit.brick('sand', 0, 31, 17, 5, 3.6, 7);
  [-2.6, 2.6].forEach((x) => kit.box('black', x, 33, 19, 0.3, 0.8, 0.8));
  for (let i = 0; i < 5; i++) kit.box('sand', 0, 10 - i * 1.6, -9 - i * 3.2, 5 - i * 0.8, 3, 3.6);
}

function landmarks(makeKit, solid, ground) {
  const land = (x, z, w, d, top, draw) => {
    const kit = makeKit();
    draw(kit);
    kit.build();
    solid(x, z, w, d, top);
  };
  // Each sits under the top of its own jump.
  const under = (i) => {
    const j = JUMPS[i], d = j.len + apex(j);
    return [j.x + j.dir[0] * d, j.z + j.dir[1] * d];
  };

  let [x, z] = under(1);
  land(x, z, 14, 46, 30, (k) => trex(k, x, z, 1.15));
  [x, z] = under(2);
  const bx = x, bz = z;
  land(bx, bz, 16, 24, 40, (k) => brachio(scaled(k, bx, bz, 1.2)));

  [x, z] = under(3);
  const px = x, pz = z;
  land(px, pz, 48, 48, 32, (k) => {
    for (let i = 0; i < 12; i++) k.brick(i === 11 ? 'yellow' : i % 2 ? 'tan' : 'sand', px, i * 2.6, pz, 48 - i * 4, 2.6, 48 - i * 4);
  });

  [x, z] = under(4);
  const tx = x, tz = z;
  land(tx, tz, 16, 16, 52, (k) => {
    k.box('tan', tx, 0, tz, 14, 36, 14);
    for (let y = 3; y < 34; y += 5) [-7.1, 7.1].forEach((o) => { k.box('brown', tx + o, y, tz, 0.3, 3, 8); k.box('brown', tx, y, tz + o, 8, 3, 0.3); });
    k.brick('brown', tx, 36, tz, 16, 8, 16);
    [-8.2, 8.2].forEach((o) => {
      k.box('white', tx + o, 37, tz, 0.4, 6, 6);
      k.box('black', tx + o * 1.04, 40, tz, 0.3, 2.6, 0.6);
      k.box('white', tx, 37, tz + o, 6, 6, 0.4);
      k.box('black', tx, 40, tz + o * 1.04, 0.6, 2.6, 0.3);
    });
    for (let i = 0; i < 4; i++) k.brick('dark', tx, 44 + i * 2.6, tz, 13 - i * 3, 2.6, 13 - i * 3);
  });

  [x, z] = under(5);
  const cx = x, cz = z;
  land(cx, cz, 40, 36, 30, (k) => {
    k.box('grey', cx, 0, cz, 30, 14, 26);
    k.box('brown', cx - 15.2, 0, cz, 0.4, 9, 7);
    for (let u = -14; u <= 14; u += 4) [-13, 13].forEach((s) => { k.brick('grey', cx + u, 14, cz + s, 2, 2, 2); k.brick('grey', cx + s * 1.15, 14, cz + u * 0.85, 2, 2, 2); });
    [-17, 17].forEach((dx) => [-15, 15].forEach((dz) => {
      k.cyl('grey', cx + dx, 10, cz + dz, 4, 20);
      for (let i = 0; i < 3; i++) k.cyl('red', cx + dx, 21 + i * 2, cz + dz, 4.6 - i * 1.4, 2);
      k.box('yellow', cx + dx, 27, cz + dz, 0.4, 3, 3);
    }));
  });

  farLandmarks(land, under);

  // The ship under the harbour jump, in its own dock.
  [x, z] = under(6);
  const sx = x, sz = z;
  ground(0x0f7fd6, sx, sz, 40, 70, 0.34);
  land(sx, sz, 16, 46, 22, (k) => {
    k.box('red', sx, 0, sz, 14, 4, 44);
    k.box('white', sx, 4, sz, 15, 3, 46);
    k.brick('white', sx, 7, sz - 8, 11, 7, 16);
    k.cyl('red', sx, 18, sz - 10, 2.4, 8);
    for (let v = 4; v <= 18; v += 7) k.brick(pick(['blue', 'orange', 'green'], v / 21), sx, 7, sz + v, 10, 5, 6);
  });
}

// The far ring's four big things to fly over.
function farLandmarks(land, under) {
  let [x, z] = under(8);
  const fx = x, fz = z;
  land(fx, fz, 8, 44, 48, (k) => {
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * Math.PI * 2;
      k.box(i % 2 ? 'white' : 'red', fx, 24 + Math.sin(a) * 21 - 1.5, fz + Math.cos(a) * 21, 2, 3, 3.4);
      if (i % 4) continue;
      k.brick(pick(['yellow', 'blue', 'lime', 'orange'], i / 16), fx, 24 + Math.sin(a) * 21 - 6, fz + Math.cos(a) * 21, 6, 4, 4);
      for (let r = 2; r < 20; r += 3) k.box('grey', fx, 24 + Math.sin(a) * r - 0.6, fz + Math.cos(a) * r, 0.8, 1.2, 1.2);
    }
    [-5, 5].forEach((dx) => [-1, 1].forEach((s) => k.box('blue', fx + dx, 0, fz + s * 7, 1.6, 27, 1.6, -s * 0.29)));
    k.cyl('yellow', fx, 24, fz, 3, 12, 'x');
  });

  [x, z] = under(9);
  const rx = x, rz = z;
  land(rx, rz, 14, 14, 52, (k) => {
    k.brick('dark', rx, 0, rz, 20, 2, 20);
    for (let i = 0; i < 5; i++) k.brick(i === 2 ? 'red' : 'white', rx, 6 + i * 7, rz, 8, 7, 8);
    for (let i = 0; i < 4; i++) k.brick('red', rx, 41 + i * 2.6, rz, 7 - i * 1.8, 2.6, 7 - i * 1.8);
    k.box('glass', rx, 29, rz + 4.1, 3, 3, 0.3);
    [[6, 0], [-6, 0], [0, 6], [0, -6]].forEach(([dx, dz]) => k.box('red', rx + dx, 2, rz + dz, dx ? 4 : 1.4, 11, dz ? 4 : 1.4));
    [-12, 12].forEach((d) => k.box('yellow', rx, 0, rz + d, 1.4, 34, 1.4));
  });

  [x, z] = under(10);
  const sx = x, sz = z;
  land(sx, sz, 16, 16, 36, (k) => snowman(k, sx, sz, 2.2));

  [x, z] = under(11);
  const vx = x, vz = z;
  land(vx, vz, 44, 44, 30, (k) => {
    for (let i = 0; i < 9; i++) k.brick(i > 6 ? 'dark' : 'brown', vx, i * 3.2, vz, 46 - i * 4, 3.2, 46 - i * 4);
    k.box('orange', vx, 28.8, vz, 9, 1.6, 9);
    [[4, 1], [-4, -2], [1, -4], [-2, 4]].forEach(([dx, dz], i) => k.box(i % 2 ? 'orange' : 'red', vx + dx * 2.4, 14, vz + dz * 2.4, 2, 14, 2));
  });
}

function airport(makeKit, solid, ground) {
  const Z = 480;
  ground(0x8d9298, 0, Z, 1060, 420, 0.3);          // apron
  ground(0x3c4046, 0, Z, 1040, 70, 0.4);           // runway
  const paint = makeKit();
  for (let x = -500; x <= 500; x += 24) paint.box('white', x, 0.4, Z, 12, 0.1, 1.4);
  for (let x = -510; x <= 510; x += 20) [-33, 33].forEach((o) => paint.cyl('lamp', x, 1, Z + o, 0.6, 1.4));
  [-505, 505].forEach((x) => { for (let o = -24; o <= 24; o += 6) paint.box('white', x, 0.4, Z + o, 24, 0.1, 3); });
  paint.build();

  // Terminal, control tower and hangars along the far side.
  let kit = makeKit();
  tower(kit, 0, 610, 150, 30, 2, 'white', 'blue');
  for (let x = -60; x <= 60; x += 30) kit.box('grey', x, 5, 585, 5, 4, 20);
  kit.build();
  solid(0, 610, 150, 30, 16);
  [-60, -20, 20, 60].forEach((x, i) => {
    const k = makeKit();
    plane(k, x * 2.2, 555, false, pick(['red', 'blue', 'green', 'orange'], i / 4));
    k.build();
    solid(x * 2.2, 555, 14, 52, 18);
  });
  kit = makeKit();
  kit.cyl('white', 140, 24, 620, 5, 48);
  kit.box('glass', 140, 48, 620, 18, 7, 18);
  kit.brick('red', 140, 55, 620, 20, 2, 20);
  kit.cyl('grey', 140, 63, 620, 0.5, 12);
  kit.build();
  solid(140, 620, 11, 11, 57);
  [-440, -340, -240, 240, 340, 440].forEach((x, i) => {
    const k = makeKit();
    [-28, 28].forEach((dx) => k.box('grey', x + dx, 0, 610, 4, 18, 44));
    k.box('grey', x, 0, 632, 56, 18, 2);
    for (let n = 0; n < 4; n++) k.brick(i % 2 ? 'blue' : 'red', x, 18 + n * 2, 610, 60 - n * 12, 2, 46);
    k.build();
    [-28, 28].forEach((dx) => solid(x + dx, 610, 4, 44, 26));
    solid(x, 632, 56, 4, 26);
  });
  // Jumbo jets parked across the runway, under the two airport jumps.
  [0, 7].forEach((i) => {
    const j = JUMPS[i], x = j.x + j.dir[0] * (j.len + apex(j));
    const k = makeKit();
    plane(k, x, Z, false, i ? 'blue' : 'red');
    k.build();
    solid(x, Z, 14, 52, 20);
  });
  // Luggage carts and fuel trucks to plough through.
  kit = makeKit();
  for (let i = 0; i < 24; i++) {
    const x = -230 + i * 20 + (i % 3) * 3, z = 420 + (i % 2) * 14;
    if (inJumpLane(x, z, 10, 6)) continue;
    kit.brick(pick(['yellow', 'orange', 'white'], (i % 3) / 3), x, 1, z, 8, 3, 5);
    [-3, 3].forEach((dx) => kit.cyl('black', x + dx, 1, z, 1.1, 5.6, 'z'));
    solid(x, z, 8, 5, 5);
  }
  kit.build();
}

// Closed loops of road-centre corners for the traffic: one round every other 120-unit square that
// has road on all four sides and nothing standing in it, plus the airport's service road.
function roadLoops(colliders) {
  const onRoad = (x, z) => {
    if (Math.abs(x) > EDGE - 12 || Math.abs(z) > EDGE - 12) return false;
    if (colliders.some((c) => c.top > 3 && x > c.minX - 6 && x < c.maxX + 6 && z > c.minZ - 6 && z < c.maxZ + 6)) return false;
    if (JUMPS.some((j) => { const { u, v } = local(j, x, z); return u > -6 && u < j.len + 6 && Math.abs(v) < 16; })) return false;
    return !['airport', 'sea'].includes(districtAt(x, z));
  };
  const loops = [[[-500, 320], [500, 320], [500, 380], [-500, 380]]];
  for (let x = -1080; x <= 960; x += 120) {
    for (let z = -1080; z <= 960; z += 120) {
      if (x >= -240 && x < 240 && z >= -240 && z < 240) continue;   // start area: see below
      const loop = [[x, z], [x + 120, z], [x + 120, z + 120], [x, z + 120]];
      const clear = loop.every(([ax, az], i) => {
        const [bx, bz] = loop[(i + 1) % 4];
        for (let t = 0; t < 1; t += 0.05) if (!onRoad(ax + (bx - ax) * t, az + (bz - az) * t)) return false;
        return true;
      });
      if (clear) loops.push((x + z) % 240 ? loop : loop.reverse());
    }
  }
  const square = (r, way) => [[-r, -r], [way * r, -way * r], [r, r], [-way * r, way * r]];
  return loops.concat([square(60, 1), square(60, -1), square(120, 1), square(120, -1), square(240, 1)]);
}

export function createCity(scene, colliders) {
  const solid = (x, z, w, d, top) =>
    colliders[colliders.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, top }) - 1];
  const textures = new Map(), plane1 = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  function ground(color, x, z, w, d, y) {
    let map = null;
    if (color !== ROAD) {
      const key = `${color}/${w}/${d}`;
      if (!textures.has(key)) {
        const t = createStudTexture(color);
        t.repeat.set(w / S, d / S);
        t.anisotropy = 4;
        textures.set(key, t);
      }
      map = textures.get(key);
    }
    const m = new THREE.Mesh(plane1, new THREE.MeshStandardMaterial(map ? { map, roughness: 0.75 } : { color, roughness: 0.7 }));
    m.scale.set(w, 1, d);
    m.position.set(x, y, z);
    m.receiveShadow = true;
    scene.add(m);
    return m;
  }
  // A kit whose build() adds straight to the scene.
  const makeKit = () => {
    const kit = createKit(), build = kit.build;
    kit.build = () => build(scene);
    return kit;
  };

  ground(0xb9bdc0, 0, 0, 2 * EDGE + 8, 2 * EDGE + 8, -0.12);
  landmarks(makeKit, solid, ground);
  airport(makeKit, solid, ground);

  // City wall.
  const rim = makeKit();
  for (let t = -EDGE, i = 0; t < EDGE; t += 12, i++) {
    const c = i % 2 ? 'white' : 'red';
    [-EDGE, EDGE].forEach((e) => { rim.box(c, t + 6, 0, e, 12, 4, 2); rim.box(c, e, 0, t + 6, 2, 4, 12); });
  }
  rim.build();
  [-EDGE, EDGE].forEach((e) => { solid(0, e, 2 * EDGE, 2, 6).wall = true; solid(e, 0, 2, 2 * EDGE, 6).wall = true; });

  // Chunks, built the first time the car comes near.
  const chunks = [];
  for (let i = -10; i <= 9; i++) {
    for (let j = -10; j <= 9; j++) chunks.push({ x: i * CHUNK + 60, z: j * CHUNK + 60, meshes: null });
  }

  function buildChunk(c) {
    const before = scene.children.length;
    const kit = makeKit();
    [-30, 30].forEach((dx) => [-30, 30].forEach((dz) => {
      const x = c.x + dx, z = c.z + dz;
      if ((Math.abs(x) < CORE && Math.abs(z) < CORE) || Math.abs(x) > EDGE || Math.abs(z) > EDGE) return;
      const type = districtAt(x, z);
      if (type === 'airport') return;
      if (GROUND[type]) ground(GROUND[type], x, z, type === 'sea' ? 60 : 44, type === 'sea' ? 60 : 44, 0.12);
      if (type !== 'sea') {
        // Each block draws its lower and left road.
        ground(ROAD, x, z - 30, 60, 16, 0.24);
        ground(ROAD, x - 30, z, 16, 60, 0.23);
        for (let t = -12; t <= 12; t += 12) {
          kit.box('white', x + t, 0.2, z - 30, 5, 0.1, 0.7);
          kit.box('white', x - 30, 0.2, z + t, 0.7, 0.1, 5);
        }
      }
      if (['downtown', 'suburb', 'kingdom', 'snow', 'fair'].includes(type) && !inJumpLane(x, z, 40, 40)) streetDetail(kit, x, z);
      block(kit, type, x, z, (px, pz, w, d, top, draw) => {
        if (inJumpLane(px, pz, w, d)) return;
        draw();
        solid(px, pz, w, d, top);
      });
    }));
    kit.build();
    c.meshes = scene.children.slice(before);
    api.onBuild?.(c.meshes);
  }

  // Call each frame: builds at most one chunk and hides the far ones.
  function update(x, z) {
    let next = null, best = SHOW;
    for (const c of chunks) {
      const d = Math.hypot(c.x - x, c.z - z);
      if (c.meshes) c.meshes.forEach((m) => { m.visible = d < SHOW + 40; });
      else if (d < best) { best = d; next = c; }
    }
    if (next) buildChunk(next);
  }
  // After a jump-to: build what is around the new spot before it is shown.
  function warp(x, z) {
    for (const c of chunks) if (!c.meshes && Math.hypot(c.x - x, c.z - z) < 260) buildChunk(c);
  }

  const api = { update, warp, onBuild: null, lanes: roadLoops(colliders) };
  return api;
}
