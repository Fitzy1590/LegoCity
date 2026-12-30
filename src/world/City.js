import * as THREE from 'three';
import { ULTRA } from '../gfx/Ultra.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createKit, S } from '../gfx/Kit.js';
import { createStudTexture, groundDetail } from '../gfx/Textures.js';
import { ripple } from '../gfx/Water.js';
import { BOOSTS, JUMPS, addBoost, apex, inJumpLane, local } from './Jumps.js';
import { AIRPORT, AIRPORT2, CORE, EDGE, LANDMARKS, districtAt, hash, roadsAt, onBridge, FREEWAY, RIVER } from './Layout.js';
import { trex } from './Trex.js';
import { RAIL } from './Train.js';
import { buildRail, liveCrossings, nearRail, railBlocked } from './Rail.js';
import { siteAt } from './Sites.js';
import { buildPlace, placeAt } from './Town.js';
import { inOcean } from './Ocean.js';
import { adelaideBlock, adelaideWater } from './AdelaideMap.js';
import { adelaideLandmarks } from './Adelaide.js';
import { sfGround } from './SanFran.js';
import { parafield } from './Parafield.js';
import { buildWonders } from './Wonders.js';
import { lighthouse, mansion, shipyard } from './Estates.js';
import { neonBlock, nearNeon } from './Neon.js';
import { LOTS, cityAt, lotAt, special } from './Buildings.js';
import { createFarCity } from './FarCity.js';
import { themeBlock, themeGround, themeRoad } from './Themes.js';

// The big outer world. It is built in 120-unit chunks around the car and taken down again behind it, so
// its size costs nothing per frame. Layout.js decides what goes where, differently every load.
const CHUNK = 120;
const SHOW = ULTRA ? 660 : 440;   // chunks are built inside this distance from the car
const DROP = ULTRA ? 840 : 620;          // and taken down beyond this
const ROAD = 0x666c74;

const pick = (list, r) => list[Math.floor(r * list.length) % list.length];

const GROUND = { neon: 0x14122b, mansions: 0x58ab41, danger: 0x9a7b55, park: 0x4a9e45, paving: 0xc9c2b0, river: 0x0f7fd6, freeway: 0x3f9b3f, mountain: 0x4b9444, sea: 0x0f7fd6, lake: 0x0f7fd6, dino: 0x2f7d32, desert: 0xd9b56c, kingdom: 0x4a9e45, suburb: 0x3f9b3f, country: 0x6aa33a,
  parafield: 0x7cae55, snow: 0xd6e5f6, forest: 0x256b2e, fair: 0x8a5fc0, canyon: 0xc0683a, ...themeGround };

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
  // Window frames run the whole height, so each costs one brick however tall the tower is.
  const H = floors * 7;
  for (let u = -w / 2 + 4; u <= w / 2 - 4; u += 4) [-1, 1].forEach((s) => kit.box(trim, x + u, 3, z + s * (d / 2 - 0.2), 0.3, H - 3, 0.2));
  for (let u = -d / 2 + 4; u <= d / 2 - 4; u += 4) [-1, 1].forEach((s) => kit.box(trim, x + s * (w / 2 - 0.2), 3, z + u, 0.2, H - 3, 0.3));
  // Front door with a porch, and plant on the roof.
  kit.box('dark', x, 0, z + d / 2 + 0.15, 4.4, 5.4, 0.3);
  kit.box('glass', x, 0.2, z + d / 2 + 0.35, 3.6, 4.6, 0.2);
  kit.box(trim, x, 5.6, z + d / 2 + 1, 6, 0.5, 2.2);
  kit.box('grey', x - w / 5, H + 1.2, z - d / 6, 3.4, 1.8, 3);
  kit.box('dark', x - w / 5, H + 3, z - d / 6, 2.4, 0.3, 2);
  kit.cyl('dark', x + w / 5, H + 4.2, z + d / 6, 0.15, 6);
  kit.cyl('red', x + w / 5, H + 7.4, z + d / 6, 0.35, 0.5);
}

function house(kit, x, z, wall, roof) {
  kit.box(wall, x, 0, z, 16, 8, 14);
  for (let i = 0; i < 4; i++) kit.brick(roof, x, 8 + i * 1.5, z, 18 - i * 4, 1.5, 16);
  kit.box('brown', x, 0, z + 7.1, 3, 5, 0.4);
  [-5, 5].forEach((dx) => [z + 7.1, z - 7.1].forEach((zz) => kit.box('glass', x + dx, 2.5, zz, 3.4, 3, 0.4)));
  kit.box('brick', x + 5, 10, z - 3, 2, 5, 2);
  kit.box('dark', x + 5, 15, z - 3, 2.4, 0.4, 2.4);
  // Window frames and sills, a door step and knob, and flowers out front.
  [-5, 5].forEach((dx) => [1, -1].forEach((s) => {
    kit.box('white', x + dx, 3.9, z + s * 7.35, 3.4, 0.2, 0.15);
    kit.box('white', x + dx, 2.5, z + s * 7.35, 0.2, 3, 0.15);
    kit.box('white', x + dx, 5.5, z + s * 7.3, 4, 0.35, 0.5);
    kit.box('white', x + dx, 2.15, z + s * 7.4, 4, 0.35, 0.8);
  }));
  kit.box('yellow', x + 0.9, 2.4, z + 7.4, 0.35, 0.35, 0.2);
  kit.box('grey', x, 0, z + 8, 4.4, 0.4, 1.8);
  kit.box('white', x, 5.2, z + 7.8, 4.6, 0.4, 1.6);
  [-6, -4.6, -3.2, 3.2, 4.6, 6].forEach((dx, i) => {
    kit.box('fern', x + dx, 0, z + 8, 1.2, 0.8, 1.2);
    kit.stud(i % 2 ? 'red' : 'yellow', x + dx, 1, z + 8);
  });
}

function pine(kit, x, z) {
  kit.cyl('brown', x, 2, z, 0.8, 4);
  [4.2, 3.4, 2.6, 1.8, 1].forEach((r, i) => {
    const y = 3.7 + i * 1.6;
    kit.cyl(i % 2 ? 'green' : 'leaf', x, y, z, r, 1.2);
    kit.cyl('fern', x, y + 0.75, z, r * 0.72, 0.4);
  });
  kit.stud('fern', x, 11.2, z);
}

function palm(kit, x, z) {
  for (let i = 0; i < 6; i++) kit.cyl(i % 2 ? 'brown' : 'tan', x + i * 0.2, 1 + i * 2, z, 0.8, 2);
  // Six fronds, each rising from the crown and then drooping.
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3, c = Math.cos(a), n = -Math.sin(a), leaf = i % 2 ? 'fern' : 'green';
    kit.box(leaf, x + 1 + c * 1.6, 12.2, z + n * 1.6, 3.4, 0.4, 1.8, 0, a, 0.25);
    kit.box(leaf, x + 1 + c * 4.2, 11.7, z + n * 4.2, 2.8, 0.35, 1.2, 0, a, -0.45);
  }
  [-0.6, 0.6].forEach((d) => kit.cyl('brown', x + 1 + d, 11.9, z + 0.7, 0.5, 0.8));   // coconuts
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

// Pavement clutter for the town districts: crossing stripes, hydrant, bench and walker.
// (Working traffic lights and signs are in Signs.js.)
function streetDetail(kit, x, z) {
  for (let o = -6; o <= 6; o += 3) {
    kit.box('white', x - 18, 0.22, z - 30 + o, 5, 0.12, 1.5);
    kit.box('white', x - 30 + o, 0.22, z - 18, 1.5, 0.12, 5);
  }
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

function cactus(kit, x, z) {
  kit.cyl('green', x, 6, z, 1.4, 12);
  [-1, 1].forEach((s) => { kit.box('green', x + s * 2, 5 + s, z, 2.6, 1.6, 1.6); kit.box('green', x + s * 3, 5 + s, z, 1.6, 5, 1.6); });
}

// One 60-unit length of bridge deck along z: kerbs, and a tall red arch over the middle of the river.
const DECK = 13;
// One block of bridge along x (or along z): a deck, low white sides, and on the river's main
// bridges (every RIVER.every) the red towers.
function bridge(kit, x, z, alongZ) {
  if (alongZ) { kit.box('grey', x, 0.04, z, DECK * 2, 0.16, 60); [-DECK, DECK].forEach((o) => kit.box('white', x + o, 0, z, 1, 1.4, 60)); return; }
  kit.box('grey', x, 0.04, z, 60, 0.16, DECK * 2);
  [-DECK, DECK].forEach((o) => kit.box('white', x, 0, z + o, 60, 1.4, 1));
  if (x > RIVER.x0 && x < RIVER.x0 + 60 && onBridge(z)) {
    const mid = (RIVER.x0 + RIVER.x1) / 2;
    [-DECK - 2, DECK + 2].forEach((o) => kit.box('red', mid, 0, z + o, 3, 24, 3));
    kit.box('red', mid, 24, z, 3, 3, DECK * 2 + 7);
    // Stepped cables down to each bank.
    [-DECK - 2, DECK + 2].forEach((o) => { for (let i = 1; i < 6; i++) [-1, 1].forEach((s) => kit.box('white', mid + s * i * 10, 0, z + o, 0.6, 24 - i * 4, 0.6)); });
  }
}

// The freeway's paint, lamps and verges beside one block; a green sign arch every so often.
function freeway(kit, x, z) {
  const side = Math.sign(x - FREEWAY.x), line = FREEWAY.x;
  if (side > 0) for (let t = -20; t <= 20; t += 20) {
    kit.box('yellow', line, 0.3, z + t, 0.8, 0.1, 20);
    [-9, 9].forEach((o) => kit.box('white', line + o, 0.3, z + t, 0.6, 0.1, 9));
  }
  kit.cyl('grey', line + side * 21, 6, z, 0.4, 12);
  kit.box('yellow', line + side * 19.5, 12, z, 3, 0.8, 1.6);
  pine(kit, x + side * 12, z + 15);
  if (Math.abs(Math.floor(z / 60)) % 8 === 4) {
    kit.box('grey', line + side * 20, 0, z + 22, 1.6, 15, 1.6);
    if (side > 0) { kit.box('grey', line, 14, z + 22, 42, 1.4, 1.2); kit.box('green', line, 15, z + 22, 16, 6, 0.8); }
  }
}

// One 60-unit block of the given district, centred at (x, z).
function block(kit, type, x, z, put) {
  const r = hash(x, z);
  if (type === 'lake') return;   // open water
  const place = placeAt(x, z);
  if (place) return buildPlace(place, kit, x, z, put);
  if (type === 'parafield') return;   // open grass: world/Parafield.js
  if (themeGround[type]) return themeBlock(kit, type, x, z, put);
  if (type === 'sea') {
    if (r > 0.8) put(x, z, 26, 10, 10, () => {
      kit.box('red', x, 0, z, 26, 3, 10);
      kit.brick('white', x - 3, 3, z, 12, 4, 7);
      kit.cyl('dark', x - 5, 9, z, 1.4, 5);
    });
  } else if (type === 'harbour') {
    if (r > 0.9) lighthouse(kit, x, z, put);
    else if (r > 0.7) shipyard(kit, x, z, put);
    else harbour(kit, x, z, r, put);
  } else if (type === 'neon') {
    neonBlock(kit, x, z, put);
  } else if (type === 'mansions') {
    mansion(kit, x, z, put);
  } else if (type === 'downtown' || type === 'midtown') {
    const tall = type === 'downtown';
    if (r > 0.86) {
      // A plaza: fountain and trees, so the towers have somewhere to breathe.
      put(x, z, 12, 12, 8, () => {
        kit.cyl('grey', x, 1, z, 7, 2);
        kit.cyl('glass', x, 2.2, z, 6, 0.6);
        kit.cyl('white', x, 4, z, 1, 6);
        kit.cyl('glass', x, 7.4, z, 2.2, 0.8);
      });
      [[-16, -16], [16, -16], [-16, 16], [16, 16]].forEach(([dx, dz]) => put(x + dx, z + dz, 4, 4, 11, () => pine(kit, x + dx, z + dz)));
      return;
    }
    if (special(x, z)) {   // most blocks: one of many different buildings
      const b = cityAt(x, z);
      return put(x, z, b.w, b.d, b.h, () => b.draw(kit));
    }
    [-11, 11].forEach((dx, i) => {
      const floors = tall ? 5 + Math.floor(hash(x + dx, z) * 8) : 2 + Math.floor(hash(x + dx, z) * 4);
      const wall = pick(['white', 'sand', 'dark', 'brick', 'tan', 'blue', 'grey'], hash(z, x + i));
      put(x + dx, z, 18, 36, floors * 7, () => {
        tower(kit, x + dx, z, 18, 36, floors, wall, i ? 'grey' : 'white');
        if (!tall) return;
        const top = floors * 7 + 1.2;
        if (hash(x, z + i) > 0.5) {
          kit.brick(wall, x + dx, top, z, 10, 8, 18);
          kit.cyl('grey', x + dx, top + 14, z, 0.4, 12);
        } else {
          [-8, 6].forEach((dz) => kit.brick('dark', x + dx, top, z + dz, 7, 3, 7));
          kit.cyl('brown', x + dx, top + 3, z, 3, 4);
        }
      });
    });
  } else if (type === 'suburb') {
    LOTS.forEach(([dx, dz], i) => {
      if (hash(x + dx, z + dz) > 0.8) put(x + dx, z + dz, 4, 4, 11, () => pine(kit, x + dx, z + dz));
      else put(x + dx, z + dz, 18, 16, 16, () => {
        const lot = lotAt(x, z, dx, dz, i);
        (lot.draw || house)(kit, x + dx, z + dz, lot.wall, lot.top);
      });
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
    // Dunes, cacti and red rocks, with the odd oasis and ruin.
    const dune = (dx, dz, w) => [0, 1, 2].forEach((i) => kit.brick('tan', x + dx, i * 0.9, z + dz, w - i * 5, 0.9, (w - i * 5) * 0.6));
    if (r > 0.9) {
      put(x, z, 5, 5, 13, () => { palm(kit, x, z); palm(kit, x + 9, z - 7); palm(kit, x - 8, z + 8); });
      kit.cyl('glass', x + 6, 0.3, z + 8, 7, 0.3);
    } else if (r > 0.8) {
      put(x, z, 24, 24, 16, () => { for (let i = 0; i < 6; i++) kit.brick(i % 2 ? 'tan' : 'sand', x, i * 2.6, z, 24 - i * 4, 2.6, 24 - i * 4); });
    } else if (r > 0.45) {
      dune(-8 + hash(z, x) * 16, -8 + hash(x, z + 3) * 16, 22);
    }
    for (let i = 0; i < 2; i++) {
      const dx = (hash(x, i) - 0.5) * 40, dz = (hash(z, i) - 0.5) * 40;
      if (hash(x + i, z - i) > 0.55) put(x + dx, z + dz, 7, 4, 12, () => cactus(kit, x + dx, z + dz));
      else if (hash(x - i, z) > 0.6) put(x + dx, z + dz, 7, 7, 6, () => [0, 1].forEach((n) => kit.brick('brick', x + dx, n * 2.4, z + dz, 7 - n * 3, 2.4, 6 - n * 2)));
    }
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
    else if (r < 0.25) put(x, z, 7, 4, 12, () => cactus(kit, x, z));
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
  ground(0x8d9298, sx, sz, 30, 60, 0.34);   // a dry dock: the ship up on its blocks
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

// jumps: the home airport has two stunt ramps with jumbos under them; the far one is left clear.
function airport(makeKit, solid, ground, at, jumps) {
  const X = at.x, Z = at.z;
  ground(0x8d9298, X, Z, 1060, 408, 0.3);          // apron, stopping short of the town railway
  ground(0x3c4046, X, Z, 1040, 70, 0.4);           // runway
  const paint = makeKit();
  for (let x = -500; x <= 500; x += 24) paint.box('white', X + x, 0.4, Z, 12, 0.1, 1.4);
  for (let x = -510; x <= 510; x += 20) [-33, 33].forEach((o) => paint.cyl('lamp', X + x, 1, Z + o, 0.6, 1.4));
  [-505, 505].forEach((x) => { for (let o = -24; o <= 24; o += 6) paint.box('white', X + x, 0.4, Z + o, 24, 0.1, 3); });
  paint.build();

  // Terminal, control tower and hangars along the far side.
  let kit = makeKit();
  tower(kit, X, Z + 130, 150, 30, 2, 'white', 'blue');
  for (let x = -60; x <= 60; x += 30) kit.box('grey', X + x, 5, Z + 105, 5, 4, 20);
  kit.build();
  solid(X, Z + 130, 150, 30, 16);
  [-60, -20, 20, 60].forEach((x, i) => {
    const k = makeKit();
    plane(k, X + x * 2.2, Z + 75, false, pick(['red', 'blue', 'green', 'orange'], i / 4));
    k.build();
    solid(X + x * 2.2, Z + 75, 14, 52, 18);
  });
  kit = makeKit();
  kit.cyl('white', X + 140, 24, Z + 140, 5, 48);
  kit.box('glass', X + 140, 48, Z + 140, 18, 7, 18);
  kit.brick('red', X + 140, 55, Z + 140, 20, 2, 20);
  kit.cyl('grey', X + 140, 63, Z + 140, 0.5, 12);
  kit.build();
  solid(X + 140, Z + 140, 11, 11, 57);
  [-440, -340, -240, 240, 340, 440].map((v) => X + v).forEach((x, i) => {
    const k = makeKit();
    [-28, 28].forEach((dx) => k.box('grey', x + dx, 0, Z + 130, 4, 18, 44));
    k.box('grey', x, 0, Z + 152, 56, 18, 2);
    for (let n = 0; n < 4; n++) k.brick(i % 2 ? 'blue' : 'red', x, 18 + n * 2, Z + 130, 60 - n * 12, 2, 46);
    k.build();
    [-28, 28].forEach((dx) => solid(x + dx, Z + 130, 4, 44, 26));
    solid(x, Z + 152, 56, 4, 26);
  });
  // Jumbo jets parked across the runway, under the two airport jumps.
  (jumps ? [0, 7] : []).forEach((i) => {
    const j = JUMPS[i], x = j.x + j.dir[0] * (j.len + apex(j));
    const k = makeKit();
    plane(k, x, Z, false, i ? 'blue' : 'red');
    k.build();
    solid(x, Z, 14, 52, 20);
  });
  // Luggage carts and fuel trucks to plough through.
  kit = makeKit();
  for (let i = 0; i < 24; i++) {
    const x = X - 230 + i * 20 + (i % 3) * 3, z = Z - 60 + (i % 2) * 14;
    if (inJumpLane(x, z, 10, 6)) continue;
    kit.brick(pick(['yellow', 'orange', 'white'], (i % 3) / 3), x, 1, z, 8, 3, 5);
    [-3, 3].forEach((dx) => kit.cyl('black', x + dx, 1, z, 1.1, 5.6, 'z'));
    solid(x, z, 8, 5, 5);
  }
  kit.build();
}

const square = (r, way) => [[-r, -r], [way * r, -way * r], [r, r], [-way * r, way * r]];

export function createCity(scene, colliders) {
  const solid = (x, z, w, d, top) =>
    colliders[colliders.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, top }) - 1];
  const materials = new Map(), plane1 = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  let batch = null;   // while a chunk is built: its patches by material, to be drawn as one mesh each
  // One patch of ground. The stud picture repeats through the patch's own UVs, so one material does every size.
  function ground(color, x, z, w, d, y) {
    if (!materials.has(color)) {
      const map = color === ROAD ? null : createStudTexture(color);
      const material = new THREE.MeshStandardMaterial(map ? { map, roughness: 0.75 } : { color, roughness: 0.7 });
      materials.set(color, color === GROUND.river ? ripple(material) : groundDetail(material, ...(map ? [] : [0.16, 0.3])));
    }
    const geometry = plane1.clone(), uv = geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (w / S), uv.getY(i) * (d / S));
    const material = materials.get(color);
    if (batch) {
      if (!batch.has(material)) batch.set(material, []);
      batch.get(material).push(geometry.scale(w, 1, d).translate(x, y, z));
      return null;
    }
    const m = new THREE.Mesh(geometry.scale(w, 1, d), material);
    m.position.set(x, y, z);
    m.receiveShadow = true;
    scene.add(m);
    return m;
  }
  function layBatch() {
    batch.forEach((list, material) => {
      const m = new THREE.Mesh(mergeGeometries(list), material);
      list.forEach((g) => g.dispose());
      m.receiveShadow = true;
      m.userData.own = true;   // its geometry goes when the chunk does
      scene.add(m);
    });
    batch = null;
  }
  // A kit whose build() adds straight to the scene.
  const makeKit = () => {
    const kit = createKit(), build = kit.build;
    kit.build = () => build(scene);
    return kit;
  };

  // One baseplate that travels with the car, in whole studs so its pattern never slides.
  const base = ground(0xb9bdc0, 0, 0, 4400, 4400, -0.12);
  landmarks(makeKit, solid, ground);
  airport(makeKit, solid, ground, AIRPORT, true);
  airport(makeKit, solid, ground, AIRPORT2);
  adelaideLandmarks(scene, makeKit, solid);
  sfGround(scene);
  parafield(scene, makeKit, solid);
  buildWonders(scene, makeKit, solid, LANDMARKS);
  // Edge of the world: the sea beyond, so the map is an island and never runs out into bare board.
  [-1, 1].forEach((s) => {
    ground(GROUND.river, 0, s * (EDGE + 2000), 2 * EDGE + 8000, 4000, 0.14);
    ground(GROUND.river, s * (EDGE + 2000), 0, 4000, 2 * EDGE, 0.14);
  });
  [-EDGE, EDGE].forEach((e) => { solid(0, e, 2 * EDGE, 2, 6).wall = true; solid(e, 0, 2, 2 * EDGE, 6).wall = true; });
  const standing = colliders.slice();   // what never goes away: the start area, landmarks and airport

  // Can traffic drive here?
  const onRoad = (x, z, alongX) => {
    if (Math.max(Math.abs(x), Math.abs(z)) > EDGE) return false;
    const bx = Math.floor(x / 60) * 60 + 30, bz = Math.floor(z / 60) * 60 + 30;
    if (!(alongX ? roadsAt(x % 60 ? bx : x + 30, z + 30)[0] : roadsAt(x + 30, z % 60 ? bz : z + 30)[1])) return false;
    if (standing.some((c) => c.top > 3 && x > c.minX - 6 && x < c.maxX + 6 && z > c.minZ - 6 && z < c.maxZ + 6)) return false;
    return !JUMPS.some((j) => { const { u, v } = local(j, x, z); return u > -6 && u < j.len + 6 && Math.abs(v) < 16; });
  };
  // The loop round one chunk, when all four sides are clear road.
  function loopRound(x, z) {
    if (x >= -CORE && x < CORE && z >= -CORE && z < CORE) return null;
    const loop = [[x, z], [x + 120, z], [x + 120, z + 120], [x, z + 120]];
    const clear = loop.every(([ax, az], i) => {
      const [bx, bz] = loop[(i + 1) % 4];
      for (let t = 0.02; t < 1; t += 0.06) if (!onRoad(ax + (bx - ax) * t, az + (bz - az) * t, az === bz)) return false;
      return true;
    });
    return clear ? (hash(x, z) > 0.5 ? loop : loop.reverse()) : null;
  }

  // A boost ramp on a road through the middle of a chunk, where no traffic loop runs, with clear
  // road for the run-up and the landing.
  function boostFor(i, j) {
    const cx = i * CHUNK + 60, cz = j * CHUNK + 60;
    if (Math.max(Math.abs(cx), Math.abs(cz)) > EDGE - 400 || hash(cx + 7, cz - 3) > 0.6 || siteAt(cx, cz) || districtAt(cx, cz) === 'adelaide' || nearNeon(cx, cz)) return null;   // a ramp would grab cars on the highway above
    const alongX = hash(cz, cx) > 0.5, way = hash(cx - 1, cz + 1) > 0.5 ? 1 : -1;
    for (let d = -40; d <= 140; d += 10) {
      const x = alongX ? cx + way * d : cx, z = alongX ? cz : cz + way * d;
      if ((Math.abs(x) < CORE && Math.abs(z) < CORE) || !onRoad(x, z, alongX) || nearRail(x, z, 14)) return null;
    }
    const kit = makeKit(), before = scene.children.length;
    const ramp = addBoost(kit, cx - (alongX ? way * 8 : 0), cz - (alongX ? 0 : way * 8), alongX ? [way, 0] : [0, way]);
    kit.build();
    scene.children.slice(before).forEach((m) => { m.userData.debris = true; });
    return ramp;
  }
  // Three on the start area's own outer roads, so there are some straight away.
  const home = makeKit(), first = scene.children.length;
  addBoost(home, 180, -60, [0, 1]);
  addBoost(home, -60, 180, [1, 0]);
  addBoost(home, 60, -180, [-1, 0]);
  home.build();
  scene.children.slice(first).forEach((m) => { m.userData.debris = true; });

  // Traffic loops and gold trails that are always there, plus those of the chunks now standing.
  const { x: ax, z: az } = AIRPORT;
  const fixedLoops = [square(60, 1), square(60, -1), square(120, 1), square(120, -1), square(240, 1),
    [[ax - 500, az - 160], [ax + 500, az - 160], [ax + 500, az - 100], [ax - 500, az - 100]]];
  const lanes = fixedLoops.slice();
  lanes.version = 1;

  const chunks = new Map();
  let version = 0;
  const farCity = createFarCity(scene, chunks, GROUND, ROAD);

  // One block of Adelaide: its ground, its streets and whatever stands there.
  function adelaide(kit, x, z, put) {
    const what = adelaideBlock(x, z), [low, left] = roadsAt(x, z);
    if (what === 'water') ground(GROUND.river, x, z, 60, 60, 0.12);
    else if (what !== 'oval') ground(what === 'downtown' || what === 'midtown' ? GROUND.paving : GROUND.park, x, z, 60, 60, 0.12);
    if (low) ground(ROAD, x, z - 30, 60, 16, 0.24);
    if (left) ground(ROAD, x - 30, z, 16, 60, 0.23);
    for (let t = -12; t <= 12; t += 12) {
      if (low) kit.box('white', x + t, 0.2, z - 30, 5, 0.1, 0.7);
      if (left) kit.box('white', x - 30, 0.2, z + t, 0.7, 0.1, 5);
    }
    if (what === 'water') {
      if (low) [-9, 9].forEach((o) => kit.box('white', x, 0, z - 30 + o, 60, 1.4, 1));
      if (left) [-9, 9].forEach((o) => kit.box('white', x - 30 + o, 0, z, 1, 1.4, 60));
    } else if (what === 'park' || what === 'green') {
      [[-14, -12], [12, 14]].forEach(([dx, dz]) => { if (hash(x + dx, z + dz) > 0.35) put(x + dx, z + dz, 4, 4, 11, () => pine(kit, x + dx, z + dz)); });
    } else if (what === 'downtown' || what === 'midtown' || what === 'suburb') {
      if (what !== 'suburb') streetDetail(kit, x, z);
      block(kit, what, x, z, put);
    }
  }

  function buildChunk(i, j) {
    const before = scene.children.length, first = colliders.length;
    const kit = makeKit();
    batch = new Map();
    const cx = i * CHUNK + 60, cz = j * CHUNK + 60;
    [-30, 30].forEach((dx) => [-30, 30].forEach((dz) => {
      const x = cx + dx, z = cz + dz;
      if ((Math.abs(x) < CORE && Math.abs(z) < CORE) || Math.abs(x) > EDGE || Math.abs(z) > EDGE) return;
      const type = districtAt(x, z);
      if (type === 'airport') {   // only the street round the outside
        const [low, left] = roadsAt(x, z);
        if (low) ground(ROAD, x, z - 30, 60, 16, 0.24);
        if (left) ground(ROAD, x - 30, z, 16, 60, 0.23);
        return;
      }
      if (siteAt(x, z)) {   // a voted place stands here: only the roads round its edge
        const [low, left] = roadsAt(x, z);
        if (low && dz < 0) ground(ROAD, x, z - 30, 60, 16, 0.24);
        if (left && dx < 0) ground(ROAD, x - 30, z, 16, 60, 0.23);
        return;
      }
      // The ring of blocks the railway runs through stays open grass.
      const railway = Math.max(Math.abs(x), Math.abs(z)) === RAIL;
      if (type === 'adelaide') {
        adelaide(kit, x, z, (px, pz, w, d, top, draw) => { draw(); solid(px, pz, w, d, top); });
        return;
      }
      if (type === 'landmark') {   // its square is always standing; only the road round it here
        const [low, left] = roadsAt(x, z);
        if (low) ground(ROAD, x, z - 30, 60, 16, 0.24);
        if (left) ground(ROAD, x - 30, z, 16, 60, 0.23);
        return;
      }
      if (GROUND[type]) {
        const size = themeGround[type] || ['sea', 'desert', 'river', 'freeway', 'mountain', 'danger', 'parafield', 'lake'].includes(type) ? 60 : 44;
        ground(GROUND[type], x, z, size, size, 0.12);
      }
      // Each block draws its lower and left road.
      const [low, left] = roadsAt(x, z), road = themeRoad[type] || ROAD;
      if (low) ground(road, x, z - 30, 60, 16, 0.24);
      if (left) ground(road, x - 30, z, 16, 60, 0.23);
      for (let t = -12; t <= 12; t += 12) {
        if (low) kit.box('white', x + t, 0.2, z - 30, 5, 0.1, 0.7);
        if (left) kit.box('white', x - 30, 0.2, z + t, 0.7, 0.1, 5);
      }
      if (type === 'river') { if (low) bridge(kit, x, z - 30); return; }
      if (type === 'sea') {   // every road that reaches the sea carries on across it
        if (low) bridge(kit, x, z - 30);
        if (left) bridge(kit, x - 30, z, true);
      }
      if (type === 'freeway') {
        if (x > FREEWAY.x) ground(ROAD, FREEWAY.x, z, 36, 60, 0.25);
        if (!railBlocked(x, z, 30, 60)) freeway(kit, x, z);
        return;
      }
      if (railway || type === 'mountain') return;
      if (['downtown', 'midtown', 'suburb', 'kingdom', 'snow', 'fair', 'mansions'].includes(type) && !inJumpLane(x, z, 40, 40) && !railBlocked(x, z, 40, 40)) streetDetail(kit, x, z);
      block(kit, type, x, z, (px, pz, w, d, top, draw) => {
        if (inJumpLane(px, pz, w, d) || railBlocked(px, pz, w, d)) return;
        draw();
        if (top) solid(px, pz, w, d, top);   // 0: drawn only where clear, nothing to hit
      });
    }));
    layBatch();
    kit.build();
    const boost = boostFor(i, j);
    const rail = buildRail(scene, i, j);
    const chunk = { x: cx, z: cz, meshes: scene.children.slice(before), solids: colliders.slice(first), loop: null, boost, rail };
    if ((i + j) % 2 === 0) chunk.loop = loopRound(i * CHUNK, j * CHUNK);
    if (chunk.loop) { lanes.push(chunk.loop); lanes.version++; }
    chunks.set(`${i},${j}`, chunk);
    version++;
    api.onBuild?.(chunk);
  }

  function dropChunk(key, chunk) {
    api.onDrop?.(chunk);
    scene.remove(...chunk.meshes);
    chunk.meshes.forEach((m) => { if (m.isInstancedMesh) m.dispose(); else if (m.userData.own) m.geometry.dispose(); });
    const gone = new Set(chunk.solids);
    for (let k = colliders.length - 1; k >= 0; k--) if (gone.has(colliders[k])) colliders.splice(k, 1);
    if (chunk.loop) { lanes.splice(lanes.indexOf(chunk.loop), 1); lanes.version++; }
    BOOSTS.delete(chunk.boost);
    chunk.rail?.jumps.forEach((r) => BOOSTS.delete(r));
    chunk.rail?.crossings.forEach((c) => liveCrossings.delete(c));
    chunks.delete(key);
    version++;
  }

  // Builds the missing chunks within reach, nearest first, at most `limit` of them.
  function fill(x, z, reach, limit) {
    const missing = [];
    for (let i = Math.floor((x - reach) / CHUNK); i <= Math.floor((x + reach) / CHUNK); i++) {
      for (let j = Math.floor((z - reach) / CHUNK); j <= Math.floor((z + reach) / CHUNK); j++) {
        const d = Math.hypot(i * CHUNK + 60 - x, j * CHUNK + 60 - z);
        const atSea = Math.max(Math.abs(i * CHUNK + 60), Math.abs(j * CHUNK + 60)) > EDGE + CHUNK;   // world/Ocean.js
        if (d < reach && !atSea && !chunks.has(`${i},${j}`)) missing.push([d, i, j]);
      }
    }
    missing.sort((a, b) => a[0] - b[0]).slice(0, limit).forEach(([, i, j]) => buildChunk(i, j));
  }

  // Call each frame: builds at most one chunk and takes down the far ones.
  function update(x, z) {
    base.position.set(Math.round(x / S) * S, -0.12, Math.round(z / S) * S);
    chunks.forEach((c, key) => { if (Math.hypot(c.x - x, c.z - z) > DROP) dropChunk(key, c); });
    fill(x, z, SHOW, 1);
    farCity(x, z, version);
  }
  // After a jump-to: build what is around the new spot before it is shown.
  function warp(x, z) {
    fill(x, z, 260, Infinity);
    farCity(x, z, version);
  }

  // Where things are, for vehicles and missions. All work anywhere, built or not.
  const centre = (v) => Math.floor(v / 60) * 60 + 30;
  function isWater(x, z) {
    if (inOcean(x, z)) return true;
    if (Math.abs(x) < CORE && Math.abs(z) < CORE) {
      return (x > 128 && x < 172 && z > -112 && z < -8) || (x > -188 && x < -172 && Math.abs(z) < 8);
    }
    const type = districtAt(x, z);
    if (type === 'adelaide') return adelaideWater(x, z);
    const wet = type === 'river' ? x > RIVER.x0 + 9 && x < RIVER.x1 - 9 : ['sea', 'lake'].includes(districtAt(centre(x), centre(z)));
    return wet && !onDeck(x, z);
  }
  // A road over water is a bridge, dry a little wider than the road so big cars do not catch its edges.
  function onDeck(x, z) {
    const lz = Math.round(z / 60) * 60, lx = Math.round(x / 60) * 60;
    return (Math.abs(z - lz) <= DECK && roadsAt(centre(x), lz + 30)[0]) || (Math.abs(x - lx) <= DECK && roadsAt(lx + 30, centre(z))[1]);
  }
  // Nearest open sea block to (x, z), with sea all round it, or null.
  function waterSpot(x = 0, z = 0) {
    for (let r = 0; r < 60; r++) {
      let best = null, near = Infinity;
      for (let i = -r; i <= r; i++) {
        for (let k = -r; k <= r; k++) {
          if (Math.max(Math.abs(i), Math.abs(k)) !== r) continue;
          const bx = centre(x) + i * 60, bz = centre(z) + k * 60;
          if (Math.hypot(bx - x, bz - z) < near && [[0, 0], [60, 0], [-60, 0], [0, 60], [0, -60]].every(([a, b]) => isWater(bx + a, bz + b))) {
            near = Math.hypot(bx - x, bz - z);
            best = { x: bx, z: bz };
          }
        }
      }
      if (best) return best;
    }
    return null;
  }
  // Nearest clear point in the middle of a road to (x, z): { x, z, heading }.
  function roadPoint(x = 0, z = 0) {
    for (let r = 0; r < 40; r++) {
      let best = null, near = Infinity;
      const consider = (px, pz, alongX) => {
        const d = Math.hypot(px - x, pz - z);
        const core = Math.abs(px) < CORE && Math.abs(pz) < CORE;
        if (d < near && (core || onRoad(px, pz, alongX))) { near = d; best = { x: px, z: pz, heading: alongX ? Math.PI / 2 : 0 }; }
      };
      if (Math.abs(x) < CORE && Math.abs(z) < CORE) {
        const to = (v, m) => Math.max(-m, Math.min(m, v));
        [-60, 60].forEach((v) => { consider(to(x, 90), v, true); consider(v, to(z, 50), false); });
        [-180, 180].forEach((v) => { consider(to(x, 170), v, true); consider(v, to(z, 170), false); });
        consider(0, to(z, 40), false);
      } else {
        for (let i = -r; i <= r; i++) {
          for (let k = -r; k <= r; k++) {
            if (Math.max(Math.abs(i), Math.abs(k)) !== r) continue;
            const bx = centre(x) + i * 60, bz = centre(z) + k * 60;
            consider(bx, bz - 30, true);
            consider(bx - 30, bz, false);
          }
        }
      }
      if (best) return best;
    }
    return { x: 0, z: 0, heading: 0 };
  }

  // The nearest 'fire', 'police', 'hospital', 'school', 'petrol' or 'shops' block to (x, z):
  // { x, z } of its middle and `door`, a road point beside it. Null if none within 40 blocks.
  function findPlace(kind, x = 0, z = 0) {
    for (let r = 0; r < 40; r++) {
      let best = null, near = Infinity;
      for (let i = -r; i <= r; i++) {
        for (let k = -r; k <= r; k++) {
          if (Math.max(Math.abs(i), Math.abs(k)) !== r) continue;
          const bx = centre(x) + i * 60, bz = centre(z) + k * 60, d = Math.hypot(bx - x, bz - z);
          if (d >= near || (Math.abs(bx) < CORE && Math.abs(bz) < CORE) || inJumpLane(bx, bz, 34, 30) || railBlocked(bx, bz, 34, 30) || siteAt(bx, bz) || districtAt(bx, bz) === 'lake' || Math.max(Math.abs(bx), Math.abs(bz)) === RAIL || placeAt(bx, bz) !== kind) continue;
          near = d;
          best = { x: bx, z: bz };
        }
      }
      if (best) return { ...best, door: roadPoint(best.x, best.z + 30) };
    }
    return null;
  }

  const runway = { x: AIRPORT.x - 500, z: AIRPORT.z, heading: Math.PI / 2, length: 1000, width: 70 };
  const runway2 = { ...runway, x: AIRPORT2.x - 500, z: AIRPORT2.z };
  const api = { drivable: onRoad, update, warp, onBuild: null, onDrop: null, lanes, fixedLoops, runway, runway2, isWater, waterSpot, roadPoint, findPlace };
  return api;
}
