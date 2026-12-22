// The open sea: its own stretch of water beyond the edge of the map, shared by the boats and the
// submarine. Boats own the surface and above; anything under it can go down to floorY.
import * as THREE from 'three';
import { createKit } from '../gfx/Kit.js';
import { createStudTexture } from '../gfx/Textures.js';

export const OCEAN = { x: 14000, z: 0, radius: 1200, surfaceY: 0.2, floorY: -60 };
export const inOcean = (x, z) => Math.hypot(x - OCEAN.x, z - OCEAN.z) < OCEAN.radius + 200;

// Islands, from the middle of the sea: [x, z, radius, what stands on it]. Boats bump off them.
export const ISLANDS = [
  [-90, 190, 34, 'palms'], [60, 300, 26, 'lighthouse'], [-320, -60, 46, 'fort'], [260, -210, 30, 'palms'],
  [40, -430, 40, 'lighthouse'], [-260, 480, 30, 'palms'], [520, 160, 44, 'fort'], [-560, -420, 36, 'palms'],
].map(([x, z, r, kind]) => ({ x: OCEAN.x + x, z: OCEAN.z + z, r, kind }));

const PLANE = 2600, TILE = 40, WAVES = 90, SPREAD = 360;

function island(kit, { x, z, r, kind }) {
  kit.cyl('tan', x, 1, z, r, 2);
  kit.cyl('lime', x, 2.6, z, r * 0.7, 1.4);
  const palm = (px, pz) => {
    for (let i = 0; i < 6; i++) kit.box('brown', px + i * 0.4, 3 + i * 2, pz, 2, 2.2, 2);
    [[5, 0], [-5, 0], [0, 5], [0, -5]].forEach(([dx, dz]) =>
      kit.brick('green', px + 2.4 + dx * 0.8, 15, pz + dz * 0.8, dx ? 7 : 3, 0.8, dz ? 7 : 3));
  };
  if (kind === 'lighthouse') {
    for (let i = 0; i < 6; i++) kit.cyl(i % 2 ? 'red' : 'white', x, 5.5 + i * 5, z, 6 - i * 0.5, 5);
    kit.cyl('lamp', x, 35.5, z, 3, 4);
    kit.cyl('dark', x, 38.5, z, 4, 2);
  } else if (kind === 'fort') {
    for (let a = 0; a < 8; a++) {
      const px = x + Math.cos(a * Math.PI / 4) * r * 0.45, pz = z + Math.sin(a * Math.PI / 4) * r * 0.45;
      kit.brick('grey', px, 3, pz, 8, a % 2 ? 8 : 14, 8);
    }
    kit.box('dark', x, 3, z, 1, 30, 1);
    kit.box('red', x + 5, 27, z, 9, 6, 0.6);
    palm(x + r * 0.7, z);
  } else {
    palm(x - r * 0.3, z);
    palm(x + r * 0.25, z + r * 0.3);
    kit.brick('yellow', x, 3, z - r * 0.4, 5, 3, 3);   // treasure chest
  }
}

export function createOcean(scene) {
  const group = new THREE.Group();
  group.visible = false;
  scene.add(group);

  const tex = createStudTexture(0x0f7fd6);
  tex.repeat.set(PLANE / 2, PLANE / 2);
  tex.anisotropy = 4;
  const water = new THREE.Mesh(new THREE.PlaneGeometry(PLANE, PLANE),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.3, side: THREE.DoubleSide }));
  water.rotation.x = -Math.PI / 2;
  water.position.y = OCEAN.surfaceY;
  water.receiveShadow = true;
  group.add(water);

  const land = new THREE.Group();
  const kit = createKit();
  ISLANDS.forEach((i) => island(kit, i));
  // A ring of red and white buoys marks the edge of the sea.
  for (let a = 0; a < 90; a++) {
    const bx = OCEAN.x + Math.cos(a / 90 * Math.PI * 2) * OCEAN.radius, bz = OCEAN.z + Math.sin(a / 90 * Math.PI * 2) * OCEAN.radius;
    kit.cyl('red', bx, 2.5, bz, 3, 5);
    kit.cyl('white', bx, 7, bz, 1.6, 4);
  }
  kit.build(land);
  group.add(land);

  // Little white wave caps, rolling round the boat.
  const caps = new THREE.InstancedMesh(new THREE.BoxGeometry(5, 0.7, 1.4), new THREE.MeshStandardMaterial({ color: 0xbfe6ff }), WAVES);
  caps.frustumCulled = false;
  group.add(caps);
  const spots = Array.from({ length: WAVES }, (_, i) => [(i * 97.3) % SPREAD, (i * 211.7) % SPREAD, i * 1.7]);
  const dummy = new THREE.Object3D();
  // Giant ducks to bump into or blast: each is a body, a head and a beak in one shared mesh.
  const PARTS = [[0xf2cd37, 0, 2, 0, 6, 4, 8], [0xf2cd37, 0, 5.6, 2.4, 4, 3.6, 4], [0xfe8a18, 0, 5.4, 5.4, 2, 1.2, 2.4]];
  const ducks = Array.from({ length: 36 }, (_, i) => {
    const a = i * 2.4, r = i < 4 ? 80 + i * 25 : 90 + ((i * 173) % (OCEAN.radius - 160));
    return { x: OCEAN.x + Math.sin(a) * r, z: OCEAN.z + Math.cos(a) * r, turn: a * 3, gone: 0 };
  }).filter((d) => ISLANDS.every((i) => Math.hypot(d.x - i.x, d.z - i.z) > i.r + 12));
  const flock = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.3 }), ducks.length * PARTS.length);
  const tint = new THREE.Color();
  for (let i = 0; i < flock.count; i++) flock.setColorAt(i, tint.set(PARTS[i % PARTS.length][0]));
  flock.frustumCulled = false;
  group.add(flock);
  group.traverse((o) => { o.userData.debris = true; });

  const wrap = (v, around) => around + ((((v - around) % SPREAD) + SPREAD * 1.5) % SPREAD) - SPREAD / 2;
  let time = 0;
  // hits: circles [{ x, z, r }] that pop ducks. Returns the ducks popped this frame.
  function update(dt, x, z, hits = []) {
    const popped = [];
    group.visible = inOcean(x, z);
    if (!group.visible) return popped;
    time += dt;
    // Moves in whole tiles, so the studs stay put.
    water.position.x = Math.round(x / TILE) * TILE;
    water.position.z = Math.round(z / TILE) * TILE;
    spots.forEach(([sx, sz, phase], i) => {
      dummy.position.set(wrap(sx + time * 4, x), OCEAN.surfaceY + 0.2, wrap(sz, z));
      dummy.scale.setScalar(Math.max(0, Math.sin(time * 1.4 + phase)));
      dummy.updateMatrix();
      caps.setMatrixAt(i, dummy.matrix);
    });
    caps.instanceMatrix.needsUpdate = true;
    ducks.forEach((d, n) => {
      d.gone = Math.max(0, d.gone - dt);
      if (!d.gone && hits.some((h) => Math.hypot(d.x - h.x, d.z - h.z) < h.r)) { d.gone = 25; popped.push(d); }
      const bob = Math.sin(time * 2 + n) * 0.5, sin = Math.sin(d.turn), cos = Math.cos(d.turn);
      PARTS.forEach(([, px, py, pz, w, h, l], k) => {
        dummy.position.set(d.x + px * cos + pz * sin, py + bob - 1, d.z + pz * cos - px * sin);
        dummy.rotation.y = d.turn;
        dummy.scale.set(w, h, l).multiplyScalar(d.gone ? 0 : 1);
        dummy.updateMatrix();
        flock.setMatrixAt(n * PARTS.length + k, dummy.matrix);
      });
    });
    dummy.rotation.y = 0;
    flock.instanceMatrix.needsUpdate = true;
    return popped;
  }
  return { update, group, water };
}
