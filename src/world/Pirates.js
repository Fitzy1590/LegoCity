// The pirate islands: big ones out at sea with a jetty to moor at, then explored on foot. Each has
// coins to follow, chests to open and pirates to see off with a sword. Nothing here hurts the player.
// The islands are terraced: groundAt() reads the same circles that are drawn.
import * as THREE from 'three';
import { createKit } from '../gfx/Kit.js';
import { createStudTexture } from '../gfx/Textures.js';
import { PALETTE } from '../gfx/LegoMaterials.js';
import { OCEAN, PORTS, inOcean } from './Ocean.js';
import { clip } from '../fx/Clips.js';
import { note } from '../fx/Sound.js';
import { MOMENTS } from '../fx/Voices.js';

const BEACH = 5;            // height of the sand: above the highest wave
const PIER = 46, WIDE = 7;  // the jetty: how far past the shore, and half its width
const SEE = 1000;           // islands further off than this are not drawn
const SWORD_REACH = 12, OPEN_AT = 7;

// Each island is laid out looking from its jetty: v is across, u is towards the jetty.
// hills: [v, u, radius, height above the sand, colour]. chests: [v, u]. huts: [v, u, colour].
const LAYOUT = {
  skull: {
    hills: [[0, -40, 92, 3, 'lime'], [-10, -70, 58, 6, 'green'], [-10, -95, 30, 9, 'grey'], [85, 20, 34, 3, 'tan'], [-90, 30, 30, 3, 'lime']],
    huts: [[40, 60, 'red'], [62, 40, 'blue'], [46, 26, 'yellow'], [-48, 66, 'orange']],
    chests: [[-10, -95], [88, 22], [-92, 32], [52, 50], [-60, -30], [70, -80]],
    palms: 34, rocks: 14,
  },
  jungle: {
    hills: [[0, -50, 70, 3, 'green'], [0, -50, 52, 6, 'tan'], [0, -50, 36, 9, 'tan'], [0, -50, 20, 12, 'tan'], [-80, 40, 36, 3, 'lime'], [80, 0, 40, 4, 'lime']],
    huts: [[55, 62, 'brown'], [-55, 66, 'brown']],
    chests: [[0, -50], [-82, 42], [82, -2], [40, -105], [-60, -70], [30, 40]],
    palms: 62, rocks: 10,
  },
  fort: {
    hills: [[0, -48, 74, 3, 'grey'], [0, -68, 34, 6, 'grey'], [-92, 10, 28, 4, 'lime'], [90, 24, 30, 3, 'lime']],
    huts: [[58, 68, 'red'], [-60, 62, 'blue'], [-86, -40, 'yellow']],
    chests: [[0, -68], [-40, -40], [40, -40], [-94, 12], [92, 24], [0, -115]],
    palms: 20, rocks: 18, fort: true,
  },
};
const GUARDED = 3, GUARDS = 3, PIRATES = 9, COINS = 44;

// The same scatter every time.
function seeded(seed) {
  let a = seed;
  return () => (a = (a * 16807) % 2147483647) / 2147483647;
}

// A shared box shape: n figures, each made of the same parts, drawn in one call.
// parts: [colour, x, y, z, w, h, d, tag]. tag 'l'/'r' is a leg, 'arm' swings the sword.
function crowd(group, parts, n, cast = true) {
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.3 }), n * parts.length);
  const tint = new THREE.Color();
  for (let i = 0; i < mesh.count; i++) mesh.setColorAt(i, tint.set(parts[i % parts.length][0]));
  mesh.frustumCulled = false;
  mesh.castShadow = cast;
  mesh.userData.debris = true;
  group.add(mesh);
  const d = new THREE.Object3D();
  d.rotation.order = 'YXZ';
  function set(k, x, y, z, turn, scale, step = 0, swing = 0) {
    const sin = Math.sin(turn), cos = Math.cos(turn);
    parts.forEach(([, px, py, pz, w, h, l, tag], p) => {
      let oy = py, oz = pz, tilt = 0;
      if (tag === 'l') oz += step; else if (tag === 'r') oz -= step;
      else if (tag === 'arm' && swing) { tilt = swing; oy = 3 + (py - 3) * Math.cos(swing) - pz * Math.sin(swing); oz = (py - 3) * Math.sin(swing) + pz * Math.cos(swing); }
      d.position.set(x + (px * cos + oz * sin) * scale, y + oy * scale, z + (oz * cos - px * sin) * scale);
      d.rotation.set(tilt, turn, 0);
      d.scale.set(w, h, l).multiplyScalar(scale);
      d.updateMatrix();
      mesh.setMatrixAt(k * parts.length + p, d.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }
  return { mesh, set, hide: (k) => set(k, 0, -99, 0, 0, 0) };
}

const P = PALETTE;
const man = (shirt, hat) => [
  [P.black, -0.55, 0.9, 0, 1, 1.8, 1.1, 'l'], [P.black, 0.55, 0.9, 0, 1, 1.8, 1.1, 'r'],
  [shirt, 0, 2.85, 0, 2.4, 2.1, 1.3], [P.white, 0, 2.85, 0, 2.5, 0.5, 1.4],
  [P.yellow, 0, 4.7, 0, 1.8, 1.6, 1.7], [P.black, -0.35, 4.9, 0.9, 0.55, 0.45, 0.15], [P.black, 0.4, 4.9, 0.9, 0.25, 0.3, 0.1],
  [P.brown, 0, 4.15, 0.9, 1.2, 0.45, 0.15], [hat, 0, 5.65, 0, 2.9, 0.4, 2], [hat, 0, 6.2, 0, 1.8, 0.9, 1.6],
  [shirt, 1.55, 2.95, 0.2, 0.6, 1.7, 0.8, 'arm'], [P.grey, 1.7, 3.4, 1.2, 0.3, 3.4, 0.45, 'arm'], [P.brown, 1.7, 1.8, 1.2, 1.1, 0.3, 0.6, 'arm'],
];
const MEN = man(P.red, P.black);
const CAPTAIN = [...man(P.blue, P.red), [P.yellow, 0, 6.85, 0, 0.8, 0.5, 0.8], [P.black, 0, 3.8, 0.9, 1.6, 1.4, 0.4]];
const BOX = [[P.brown, 0, 1.3, 0, 5, 2.6, 3.4], [P.yellow, -1.6, 1.3, 0, 0.5, 2.8, 3.6], [P.yellow, 1.6, 1.3, 0, 0.5, 2.8, 3.6], [P.dark, 0, 2, 1.8, 0.9, 1, 0.3]];
const LID = [[P.brown, 0, 0.6, 1.7, 5.2, 1.2, 3.6], [P.yellow, 0, 0.7, 1.7, 0.6, 1.4, 3.8]];
const GOLD = [[0xffd21f, 0, 2.5, 0, 4, 1.2, 2.6], [0xffd21f, 1, 3.2, 0.3, 1.4, 1, 1.4], [0xffd21f, -1.1, 3.1, -0.3, 1.2, 0.8, 1.2]];

export function createPirates(scene, { burst, gold }) {
  const all = new THREE.Group();
  all.visible = false;
  scene.add(all);
  const studTex = {};
  const floor = (colour, radius) => {
    const map = createStudTexture(P[colour], 256);
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(radius / 6, radius / 6);
    map.anisotropy = 4;
    return new THREE.MeshStandardMaterial({ map, roughness: 0.6 });
  };
  const side = (colour) => (studTex[colour] ||= new THREE.MeshStandardMaterial({ color: P[colour], roughness: 0.55 }));
  function terrace(group, x, z, radius, y0, y1, colour) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, y1 - y0, 40), [side(colour), floor(colour, radius), side(colour)]);
    m.position.set(x, (y0 + y1) / 2, z);
    m.receiveShadow = true;
    m.userData.debris = true;
    group.add(m);
  }

  const isles = PORTS.map(([px, pz, r, name], n) => {
    const x = OCEAN.x + px, z = OCEAN.z + pz;
    const len = Math.hypot(px, pz), uz = -pz / len, ux = -px / len;   // towards the middle of the sea
    const at = (v, u) => ({ x: x + ux * u + uz * v, z: z + uz * u - ux * v });
    const lay = LAYOUT[name], group = new THREE.Group();
    all.add(group);
    const hills = lay.hills.map(([v, u, rad, h, colour]) => ({ ...at(v, u), rad, y: BEACH + h, colour }));
    const groundAt = (px2, pz2) => {
      let y = BEACH;
      for (const h of hills) if (h.y > y && (px2 - h.x) ** 2 + (pz2 - h.z) ** 2 < h.rad * h.rad) y = h.y;
      return y;
    };
    terrace(group, x, z, r, -2, BEACH, 'tan');
    for (const h of [...hills].sort((a, b) => a.y - b.y)) terrace(group, h.x, h.z, h.rad, BEACH - 1, h.y, h.colour);

    const colliders = [], kit = createKit(), rand = seeded(97 + n * 31);
    // A solid block: what is seen is what stops you.
    const solid = (cx, cz, half, top) => colliders.push({ minX: cx - half, maxX: cx + half, minZ: cz - half, maxZ: cz + half, top: groundAt(cx, cz) + top });
    const spots = lay.chests.map(([v, u]) => at(v, u));
    const clear = (p, gap) => spots.every((c) => Math.hypot(c.x - p.x, c.z - p.z) > gap);
    const scatter = (count, gap, place) => {
      for (let i = 0, tries = 0; i < count && tries < count * 20; tries++) {
        const a = rand() * Math.PI * 2, d = Math.sqrt(rand()) * (r - 8);
        const p = { x: x + Math.sin(a) * d, z: z + Math.cos(a) * d };
        const along = (p.x - x) * ux + (p.z - z) * uz, across = (p.x - x) * uz - (p.z - z) * ux;
        if (!clear(p, gap) || (along > 20 && Math.abs(across) < 20)) continue;   // the way up from the jetty stays open
        i++;
        place(p, groundAt(p.x, p.z));
      }
    };
    // The jetty, on posts.
    const deck = new THREE.Mesh(new THREE.BoxGeometry(WIDE * 2 + 1, 1.2, PIER + 8), side('brown'));
    const mid = at(0, r + PIER / 2 - 3);
    deck.position.set(mid.x, BEACH - 0.55, mid.z);
    deck.rotation.y = Math.atan2(ux, uz);
    deck.receiveShadow = true;
    group.add(deck);
    for (let u = r; u <= r + PIER; u += 9) {
      for (const v of [-WIDE, WIDE]) { const q = at(v, u); kit.box('dark', q.x, -1, q.z, 1.2, BEACH + 2.5, 1.2); }
    }
    for (const v of [-WIDE - 5, WIDE + 5]) {   // a flag either side of the end, and a lamp to steer for
      const p = at(v, r + PIER);
      kit.box('dark', p.x, -1, p.z, 0.8, 24, 0.8);
      kit.box('black', p.x + 2.6, BEACH + 14, p.z, 4.4, 3.6, 0.4);
      kit.box('white', p.x + 2.6, BEACH + 15.2, p.z, 1.4, 1.4, 0.6);
      kit.cyl('lamp', p.x, BEACH + 21, p.z, 1.3, 2.4);
    }
    for (const [v, u, colour] of lay.huts) {
      const p = at(v, u), y = groundAt(p.x, p.z);
      kit.brick(colour, p.x, y, p.z, 10, 7, 10);
      kit.brick('brown', p.x, y + 7, p.z, 13, 1.6, 13);
      kit.brick('tan', p.x, y + 8.6, p.z, 8, 1.6, 8);
      kit.box('dark', p.x, y, p.z + 5.1, 3, 4.4, 0.4);
      kit.box('dark', p.x, y, p.z - 5.1, 3, 4.4, 0.4);
      solid(p.x, p.z, 5.2, 7);
    }
    if (lay.fort) {
      // A ring of wall with its gate towards the jetty.
      for (let i = 0; i < 40; i++) {
        const a = i / 40 * Math.PI * 2, v = Math.sin(a) * 66, u = -48 + Math.cos(a) * 66;
        if (Math.cos(a) > 0.93) continue;
        const p = at(v, u), y = groundAt(p.x, p.z), tower = i % 5 === 0;
        kit.brick('grey', p.x, y, p.z, 10, tower ? 16 : 8 + (i % 2) * 1.6, 10);
        if (tower) kit.box('red', p.x, y + 17, p.z, 5, 3.4, 0.6);
        solid(p.x, p.z, 5, tower ? 16 : 9);
      }
    }
    if (name === 'skull') {
      // The great skull on the hill, seen from the sea.
      const p = at(-10, -112), y = groundAt(p.x, p.z) - 1;
      kit.brick('white', p.x, y, p.z, 26, 8, 18);
      kit.brick('white', p.x, y + 8, p.z, 34, 22, 24);
      for (const v of [-8, 8]) { const e = at(-10 + v, -99); kit.box('black', e.x, y + 15, e.z, 7, 8, 3); }
      const nose = at(-10, -99);
      kit.box('black', nose.x, y + 9, nose.z, 3, 3.6, 3);
      for (let v = -9; v <= 9; v += 4.5) { const t = at(-10 + v, -102); kit.box('dark', t.x, y, t.z, 1.2, 6, 2); }
      solid(p.x, p.z, 16, 30);
      // A wreck on the beach.
      const w = at(110, 70);
      kit.brick('brown', w.x, BEACH, w.z, 14, 5, 30);
      kit.brick('rust', w.x, BEACH + 5, w.z - 8, 12, 4, 10);
      kit.box('dark', w.x, BEACH + 5, w.z + 3, 1.4, 20, 1.4);
      kit.box('white', w.x + 1, BEACH + 14, w.z + 3, 0.5, 9, 12);
      solid(w.x, w.z, 9, 9);
    }
    if (name === 'jungle') {
      // A golden idol at the top of the stepped temple.
      const p = at(0, -64), y = groundAt(p.x, p.z);
      kit.brick('yellow', p.x, y, p.z, 7, 4, 6);
      kit.brick('yellow', p.x, y + 4, p.z, 10, 8, 7);
      for (const dx of [-2.4, 2.4]) kit.box('black', p.x + dx, y + 8, p.z + 3.6, 1.6, 1.6, 0.4);
      solid(p.x, p.z, 5, 12);
    }
    scatter(lay.palms, 9, (p, y) => {
      for (let i = 0; i < 6; i++) kit.box('brown', p.x + i * 0.4, y + i * 2, p.z, 2, 2.2, 2);
      for (const [dx, dz] of [[5, 0], [-5, 0], [0, 5], [0, -5]]) kit.box('green', p.x + 2.4 + dx * 0.8, y + 12, p.z + dz * 0.8, dx ? 7 : 3, 0.8, dz ? 7 : 3);
      solid(p.x + 0.8, p.z, 1.2, 12);
    });
    scatter(lay.rocks, 10, (p, y) => {
      const s = 3 + rand() * 5;
      kit.brick(rand() < 0.5 ? 'grey' : 'dark', p.x, y, p.z, s, s * 0.6, s);
      solid(p.x, p.z, s / 2, s * 0.6);
    });
    for (const [v, u] of [[26, 92], [-70, -10]]) {   // campfires
      const p = at(v, u), y = groundAt(p.x, p.z);
      for (const [dx, dz] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) kit.box('dark', p.x + dx, y, p.z + dz, 1.4, 1, 1.4);
      kit.box('orange', p.x, y, p.z, 2, 2.4, 2);
      kit.box('lamp', p.x, y + 2.4, p.z, 1, 1.4, 1);
    }
    kit.build(group);

    // The cannon towers that guard the shore, knocked down in the raid.
    const towers = [[-38, r - 12], [38, r - 12], [-92, r * 0.62]].map(([v, u]) => {
      const p = at(v, u), y = groundAt(p.x, p.z), g = new THREE.Group(), k = createKit();
      k.brick('grey', 0, 0, 0, 9, 12, 9);
      k.brick('dark', 0, 12, 0, 11, 2, 11);
      k.cyl('black', 0, 15.6, 3, 1.8, 8, 'z');
      k.box('red', 0, 18, -3, 0.8, 7, 0.8);
      k.build(g);
      g.position.set(p.x, y, p.z);
      g.rotation.y = Math.atan2(ux, uz);
      g.visible = false;
      g.traverse((o) => { o.userData.debris = true; });
      group.add(g);
      return { ...p, y, g, hp: 0, wait: 0, shot: 1 };
    });
    group.traverse((o) => { o.userData.debris = true; });

    // Walking on this island: the same shape of world the walker knows from the city.
    const world = { groundAt, colliders, isWater: () => false, hill: () => true };
    const chests = spots.map((p) => ({ ...p, y: groundAt(p.x, p.z), open: 0, lid: 0 }));
    // Coins in trails from the landing to the chests near it, then wherever there is room.
    const coins = [];
    const coin = (p) => coins.push({ x: p.x, z: p.z, y: groundAt(p.x, p.z), gone: 0 });
    const landing = at(0, r - 4);
    for (const c of chests.slice(0, GUARDED)) {
      for (let t = 0.12; t < 0.9 && coins.length < COINS - 8; t += 0.07) coin({ x: landing.x + (c.x - landing.x) * t, z: landing.z + (c.z - landing.z) * t });
    }
    scatter(COINS - coins.length, 8, coin);
    const posts = [...chests.slice(0, GUARDED).flatMap((c) => Array.from({ length: GUARDS }, (_, i) => ({ x: c.x + Math.sin(i * 2.1) * 11, z: c.z + Math.cos(i * 2.1) * 11 }))),
      ...chests.slice(GUARDED)].slice(0, PIRATES + 3);
    const pirates = posts.slice(0, Math.max(PIRATES, GUARDED * GUARDS)).map((p, i) => ({
      hx: p.x, hz: p.z, x: p.x, z: p.z, turn: i, hp: 1, away: 0, swing: 0, chest: i < GUARDED * GUARDS ? Math.floor(i / GUARDS) : -1,
    }));
    const boss = { ...at(0, 8), turn: Math.atan2(ux, uz), hp: 0, swing: 0 };
    return { n, name, x, z, r, ux, uz, at, group, world, towers, chests, coins, pirates, boss, landing };
  });

  // Everything that moves, shared by the island you are at.
  const men = crowd(all, MEN, PIRATES);
  const captain = crowd(all, CAPTAIN, 1);
  const boxes = crowd(all, BOX, 6);
  const lids = crowd(all, LID, 6, false);
  const piles = crowd(all, GOLD, 6, false);
  const coinMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(1.5, 1.5, 0.5, 12).rotateX(Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0xffd21f, emissive: 0x6a4a00, roughness: 0.3 }), COINS);
  coinMesh.frustumCulled = false;
  coinMesh.userData.debris = true;
  all.add(coinMesh);
  const balls = crowd(all, [[P.black, 0, 0, 0, 2.6, 2.6, 2.6]], 3, false);
  const dummy = new THREE.Object3D();

  let here = null, raid = null, time = 0;

  const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const pieces = (x, y, z, colors, n = 14) => burst.shatter(Array.from({ length: n }, (_, i) => ({
    x: x + Math.random() * 6 - 3, y: y + Math.random() * 6, z: z + Math.random() * 6 - 3, w: 1.4, h: 1, d: 1.4, color: colors[i % colors.length],
  })), 0, 0);
  const chime = () => [1175, 1568].forEach((f, i) => note(f, i * 0.06, 0.1, 'triangle', 0.09));

  // The island whose jetty a boat at (x, z) has reached, if any.
  const portNear = (x, z, reach = 34) => isles.find((i) => { const p = i.at(0, i.r + PIER - 6); return Math.hypot(p.x - x, p.z - z) < reach + 18; }) || null;
  const nearest = (x, z) => [...isles].sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0];
  // Where the boat waits, and where you step ashore.
  const berth = (i, hull = 8) => ({ ...i.at(WIDE + hull + 2, i.r + PIER - 8), heading: Math.atan2(-i.ux, -i.uz) });
  const step = (i) => ({ ...i.at(0, i.r + PIER - 8), y: BEACH, heading: Math.atan2(-i.ux, -i.uz) });

  // Keeps a walker on the sand or the jetty.
  function clamp(i, s) {
    const dx = s.x - i.x, dz = s.z - i.z, d = Math.hypot(dx, dz), edge = i.r - 3;
    if (d <= edge) return;
    const u = dx * i.ux + dz * i.uz, v = dx * i.uz - dz * i.ux;
    if (u > i.r - 14 && Math.abs(v) < WIDE + 4) {
      const p = i.at(Math.max(-WIDE + 1, Math.min(WIDE - 1, v)), Math.min(i.r + PIER, u));
      s.x = p.x; s.z = p.z;
      return;
    }
    s.x = i.x + dx / d * edge;
    s.z = i.z + dz / d * edge;
  }

  // Start the raid on an island (null to go back to free roaming).
  function setRaid(i) {
    raid = i ? { i, stage: 'towers' } : null;
    for (const isle of isles) {
      for (const t of isle.towers) { t.hp = isle === i ? 2 : 0; t.g.visible = isle === i; t.g.scale.setScalar(1); }
      for (const c of isle.chests) Object.assign(c, { open: 0, lid: 0 });
      for (const p of isle.pirates) Object.assign(p, { x: p.hx, z: p.hz, hp: 1, away: 0 });
      for (const c of isle.coins) c.gone = 0;
      isle.boss.hp = 0;
    }
    return raid && { isle: i };
  }
  const towersLeft = () => (raid ? raid.i.towers.filter((t) => t.hp > 0).length : 0);
  const guards = (i, chest) => i.pirates.filter((p) => p.chest === chest && !p.away).length;

  // A sword swing: everyone close by is knocked flying. Returns how many were hit.
  function swing(s) {
    const i = here;
    if (!i) return 0;
    note(500, 0, 0.14, 'sawtooth', 0.07, 1400);
    let hits = 0, turn = null;
    for (const p of [...i.pirates, ...(i.boss.hp > 0 ? [i.boss] : [])]) {
      if (p.away || p.hp <= 0) continue;
      const big = p === i.boss, d = flat(p, s);
      if (d > SWORD_REACH + (big ? 4 : 0)) continue;
      hits++;
      turn = Math.atan2(p.x - s.x, p.z - s.z);
      p.hp--;
      const y = i.world.groundAt(p.x, p.z);
      if (p.hp > 0) {   // the captain staggers back
        p.x += (p.x - s.x) / (d || 1) * 7; p.z += (p.z - s.z) / (d || 1) * 7;
        clamp(i, p);
        pieces(p.x, y + 6, p.z, [P.red, P.yellow], 6);
        clip('jump-cartoon', 0.5);
        note(180, 0, 0.2, 'square', 0.08, 90);
        continue;
      }
      pieces(p.x, y + 2, p.z, [P.red, P.black, P.yellow, 0xffd21f], big ? 50 : 16);
      note(700, 0, 0.18, 'square', 0.07, 120);
      gold(big ? 50 : 5);
      if (!big) p.away = raid ? Infinity : 40;
      else MOMENTS.fanfare(0.4);
    }
    if (turn !== null) s.heading = turn;
    return hits;
  }

  // Cannon balls from the ship against the raid's towers. shots: [{ x, z, r }].
  function shell(shots) {
    let fell = 0;
    if (!raid) return fell;
    for (const t of raid.i.towers) {
      if (t.hp <= 0 || t.wait > 0 || !shots.some((h) => Math.hypot(h.x - t.x, h.z - t.z) < h.r + 7)) continue;
      t.wait = 0.8;
      t.hp--;
      t.g.scale.set(1, t.hp ? 0.65 : 0, 1);
      t.g.visible = t.hp > 0;
      pieces(t.x, t.y + 6, t.z, [P.grey, P.dark, P.red], t.hp ? 14 : 40);
      note(90, 0, 0.35, 'sawtooth', 0.14, 40);
      if (!t.hp) { fell++; gold(10); chime(); }
    }
    return fell;
  }

  // player: where the boat or the walker is. ashore: the island being walked on, or null.
  function update(dt, player, ashore) {
    all.visible = inOcean(player.x, player.z);
    if (!all.visible) { here = null; return; }
    time += dt;
    for (const i of isles) i.group.visible = Math.hypot(i.x - player.x, i.z - player.z) < SEE + i.r;
    const i = ashore || nearest(player.x, player.z);
    here = i;
    const walking = !!ashore;

    for (let k = 0; k < PIRATES; k++) {
      const p = i.pirates[k];
      if (p.away) {
        p.away -= dt;
        if (p.away <= 0) Object.assign(p, { away: 0, hp: 1, x: p.hx, z: p.hz });
        if (p.away) { men.hide(k); continue; }
      }
      const d = walking ? flat(p, player) : Infinity;
      let tx = p.hx + Math.sin(time * 0.4 + k * 2) * 9, tz = p.hz + Math.cos(time * 0.33 + k) * 9, speed = 4;
      if (d < 34 && Math.hypot(player.x - p.hx, player.z - p.hz) < 50) { tx = player.x; tz = player.z; speed = d > 7 ? 8 : 0; }
      const dx = tx - p.x, dz = tz - p.z, far = Math.hypot(dx, dz);
      if (speed && far > 0.5) { p.x += dx / far * Math.min(far, speed * dt); p.z += dz / far * Math.min(far, speed * dt); }
      if (far > 0.5) p.turn = Math.atan2(dx, dz);
      p.swing = d < 12 ? -0.9 - Math.sin(time * 6 + k) * 0.7 : 0;
      men.set(k, p.x, i.world.groundAt(p.x, p.z), p.z, p.turn, 1, speed ? Math.sin(time * 9 + k) * 0.6 : 0, p.swing);
    }

    const boss = i.boss;
    if (boss.hp > 0) {
      const d = walking ? flat(boss, player) : Infinity;
      if (d < 60) {
        boss.turn = Math.atan2(player.x - boss.x, player.z - boss.z);
        if (d > 11) { boss.x += Math.sin(boss.turn) * 6 * dt; boss.z += Math.cos(boss.turn) * 6 * dt; clamp(i, boss); }
      }
      captain.set(0, boss.x, i.world.groundAt(boss.x, boss.z), boss.z, boss.turn, 2.2, d > 11 && d < 60 ? Math.sin(time * 7) * 0.6 : 0, d < 18 ? -0.9 - Math.sin(time * 4) * 0.7 : 0);
    } else captain.hide(0);

    i.chests.forEach((c, k) => {
      const locked = raid?.i === i && k < GUARDED && guards(i, k) > 0;
      if (c.open > 0) {
        c.open -= dt;
        if (c.open <= 0 && !raid) c.open = c.lid = 0;
      } else if (walking && !locked && !c.lid && flat(c, player) < OPEN_AT && Math.abs(player.y - c.y) < 8) {
        c.open = 90;
        c.lid = 0.01;
        gold(10);
        MOMENTS.treasure(0.5);
        pieces(c.x, c.y + 4, c.z, [0xffd21f, 0xfff1a0], 22);
      }
      if (c.lid) c.lid = Math.min(1, c.lid + dt * 3);
      const turn = Math.atan2(i.ux, i.uz);
      boxes.set(k, c.x, c.y, c.z, turn, 1);
      const back = 1.7;
      lids.set(k, c.x - Math.sin(turn) * back, c.y + 2.6 + c.lid * 2.2, c.z - Math.cos(turn) * back - c.lid * 1.2 * Math.cos(turn), turn, 1);
      if (c.lid) piles.set(k, c.x, c.y, c.z, turn, c.lid); else piles.hide(k);
    });

    i.coins.forEach((c, k) => {
      if (c.gone) c.gone = raid ? c.gone : Math.max(0, c.gone - dt);
      else if (walking && flat(c, player) < 5.5 && Math.abs(player.y - c.y) < 8) { c.gone = 60; gold(1); chime(); }
      dummy.position.set(c.x, c.y + 2.4 + Math.sin(time * 3 + k) * 0.4, c.z);
      dummy.rotation.y = time * 2.5 + k;
      dummy.scale.setScalar(c.gone ? 0 : 1);
      dummy.updateMatrix();
      coinMesh.setMatrixAt(k, dummy.matrix);
    });
    coinMesh.instanceMatrix.needsUpdate = true;

    // The towers fire back: slow black balls that only ever splash short.
    i.towers.forEach((t, k) => {
      t.wait = Math.max(0, t.wait - dt);
      if (t.hp <= 0 || flat(t, player) > 190) return balls.hide(k);
      t.shot += dt / (2.6 + k * 0.4);
      if (t.shot >= 1) {
        t.shot = 0;
        t.to = { x: player.x + (Math.random() < 0.5 ? -1 : 1) * (12 + Math.random() * 14), z: player.z + Math.random() * 30 - 15 };
        note(120, 0, 0.18, 'square', 0.06, 60);
      }
      if (!t.to) return balls.hide(k);
      const f = t.shot / 0.7;
      if (f >= 1) {
        pieces(t.to.x, 1, t.to.z, [0xffffff, 0x7fc4ea], 8);
        t.to = null;
        return balls.hide(k);
      }
      balls.set(k, t.x + (t.to.x - t.x) * f, t.y + 16 + (2 - t.y - 16) * f + Math.sin(f * Math.PI) * 24, t.z + (t.to.z - t.z) * f, 0, 1);
    });
  }

  return { isles, group: all, update, portNear, nearest, berth, step, clamp, swing, shell, setRaid, towersLeft, guards, GUARDED, get here() { return here; } };
}
