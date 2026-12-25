import * as THREE from 'three';
import { castle, dragon } from './Castle.js';
import { buildCoaster, coasterPark } from './Coaster.js';

// Famous places, each on its own open square with a road round it (LANDMARKS in Layout.js):
// the pyramids and Sphinx, Uluru, the Colosseum, the Eiffel Tower, the Sydney Opera House,
// Big Ben and the Statue of Liberty. Our own brick versions.

const FLOOR = { pyramids: 0xd9b56c, uluru: 0xc8763a, colosseum: 0xc9b99a, eiffel: 0x3f9b3f, opera: 0x0f7fd6, bigben: 0xc9c2b0, liberty: 0x0f7fd6, castle: 0x58ab41, coaster: 0xe4cd9e };

export const BUILD = {
  castle,
  coaster: coasterPark,
  pyramids(k, x, z, solid) {
    [[-42, 28, 88], [44, 40, 68], [46, -46, 52]].forEach(([dx, dz, base]) => {
      const steps = Math.floor(base / 6);
      for (let i = 0; i < steps; i++) {
        const w = base - i * 6;
        k.brick(i === steps - 1 ? 'yellow' : i % 4 === 3 ? 'white' : 'tan', x + dx, i * 3.4, z + dz, w, 3.4, w);
      }
      solid(x + dx, z + dz, base * 0.8, base * 0.8, steps * 3.4);
    });
    // The Sphinx, lying down and looking south at whoever drives up.
    const sx = x - 40, sz = z - 56;
    k.brick('tan', sx, 0, sz + 6, 18, 10, 34);
    [-6, 6].forEach((u) => k.brick('tan', sx + u, 0, sz - 18, 5, 4, 16));
    k.brick('tan', sx, 10, sz - 8, 12, 10, 10);
    k.box('yellow', sx, 10, sz - 6, 17, 12, 4);
    [-2.6, 2.6].forEach((u) => k.box('black', sx + u, 16, sz - 13.2, 2, 1.4, 0.3));
    solid(sx, sz - 3, 20, 44, 22);
  },
  uluru(k, x, z, solid) {
    [[180, 96, 0], [164, 84, 9], [150, 72, 18], [120, 58, 27], [70, 36, 36]].forEach(([w, d, y], i) => {
      k.brick(i % 2 ? 'brick' : 'orange', x + (i % 3) * 4 - 4, y, z, w, 9, d);
    });
    for (let u = -70; u <= 70; u += 20) k.box('brown', x + u, 0, z - 48.4, 2.4, 14 + ((u + 70) % 3) * 3, 0.6);
    solid(x, z, 176, 92, 45);
  },
  colosseum(k, x, z, solid) {
    for (let i = 0; i < 40; i++) {
      const t = ((i + 0.5) / 40) * Math.PI * 2;
      if (Math.abs(Math.sin(2 * t)) < 0.3 && Math.sin(t) < 0.5) continue;   // ways in: south, east and west
      const c = Math.cos(t), s = Math.sin(t), px = x + c * 80, pz = z + s * 64, turn = Math.atan2(c / 80, s / 64);
      const wide = Math.hypot(80 * s, 64 * c) * (Math.PI * 2 / 40) + 1;
      // The far side still stands its full height; part of the near wall has fallen.
      const floors = s > -0.2 ? 4 : 3 - (i % 3 === 0 ? 1 : 0);
      for (let f = 0; f < floors; f++) {
        k.box('tan', px, f * 9, pz, wide, 2, 8, 0, turn);
        k.box(f % 2 ? 'white' : 'tan', px + Math.cos(t) * 0.2, f * 9 + 2, pz, wide * 0.4, 7, 7, 0, turn);
        k.box('brown', px - Math.sin(turn) * 3, f * 9 + 2, pz - Math.cos(turn) * 3, wide * 0.55, 6, 0.6, 0, turn);
      }
      k.box('tan', px, floors * 9, pz, wide, 2.4, 9, 0, turn);
      solid(px, pz, 11, 11, floors * 9);
    }
  },
  eiffel(k, x, z, solid) {
    // Four legs leaning in, two platforms and the mast. You can drive right under it.
    for (let i = 0; i < 12; i++) {
      const o = 40 - i * 2.3, y = i * 4;
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([u, v]) => k.box('brown', x + u * o, y, z + v * o, 9 - i * 0.4, 4.2, 9 - i * 0.4));
    }
    k.brick('tan', x, 22, z, 62, 2.4, 62);
    k.brick('tan', x, 48, z, 34, 2.4, 34);
    for (let i = 0; i < 12; i++) k.box('brown', x, 50 + i * 6, z, 18 - i * 1.3, 6.2, 18 - i * 1.3);
    k.cyl('grey', x, 128, z, 1, 14);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([u, v]) => solid(x + u * 38, z + v * 38, 9, 9, 22));
  },
  opera(k, x, z, solid) {
    k.brick('tan', x, 0, z, 150, 6, 100);
    // Rows of white sails, each a fan of thin slices getting taller then leaning over.
    [[-34, 1], [8, 1.3], [46, 0.8]].forEach(([dx, size]) => {
      [-18, 18].forEach((dz) => {
        for (let i = 0; i < 9; i++) {
          const t = i / 8, h = Math.sin(t * Math.PI * 0.62) * 34 * size;
          k.box('white', x + dx + (i - 4) * 3 * size, 6, z + dz, 3 * size + 0.3, h + 2, (22 - i * 1.8) * size);
        }
      });
    });
    solid(x, z, 150, 100, 30);
  },
  bigben(k, x, z, solid) {
    k.brick('tan', x, 0, z, 26, 66, 26);
    for (let y = 8; y < 60; y += 9) [-13.2, 13.2].forEach((o) => { k.box('brown', x + o, y, z, 0.4, 6, 16); k.box('brown', x, y, z + o, 16, 6, 0.4); });
    k.brick('tan', x, 66, z, 30, 22, 30);
    [-15.3, 15.3].forEach((o) => {
      k.box('white', x + o, 69, z, 0.5, 16, 16);
      k.box('black', x + o * 1.02, 77, z, 0.4, 7, 1.2);
      k.box('white', x, 69, z + o, 16, 16, 0.5);
      k.box('black', x, 77, z + o * 1.02, 1.2, 7, 0.4);
    });
    for (let i = 0; i < 5; i++) k.brick(i === 4 ? 'yellow' : 'dark', x, 88 + i * 4, z, 26 - i * 5.5, 4, 26 - i * 5.5);
    k.brick('tan', x + 52, 0, z, 76, 24, 34);   // the parliament beside it
    k.brick('dark', x + 52, 24, z, 70, 6, 28);
    solid(x, z, 30, 30, 90);
    solid(x + 52, z, 76, 34, 30);
  },
  liberty(k, x, z, solid) {
    k.brick('tan', x, 0, z, 56, 8, 56);
    k.brick('tan', x, 8, z, 30, 24, 30);
    k.brick('tan', x, 32, z, 36, 4, 36);
    for (let i = 0; i < 9; i++) k.box('lime', x, 36 + i * 4, z, 18 - i * 0.9, 4.2, 16 - i * 0.8);
    k.box('lime', x, 72, z, 8, 8, 8);
    [-6, -3, 0, 3, 6].forEach((u) => k.box('lime', x + u, 80, z, 1, 5 - Math.abs(u) * 0.3, 1));
    [-2, 2].forEach((u) => k.box('black', x + u, 76, z - 4.2, 1.4, 1.2, 0.3));
    k.box('lime', x + 10, 62, z, 4, 30, 4);   // the arm with the torch
    k.box('yellow', x + 10, 92, z, 7, 3, 7);
    k.box('orange', x + 10, 95, z, 4, 7, 4);
    k.box('tan', x - 9, 54, z - 8, 7, 12, 2);
    solid(x, z, 56, 56, 40);
  },
};

export function buildWonders(scene, makeKit, solid, landmarks) {
  const floor = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  for (const { kind, x, z } of landmarks) {
    const ground = new THREE.Mesh(floor, new THREE.MeshStandardMaterial({ color: FLOOR[kind], roughness: 0.8 }));
    ground.scale.set(220, 1, 220);
    ground.position.set(x, 0.13, z);
    ground.receiveShadow = true;
    ground.userData.debris = true;
    scene.add(ground);
    const kit = makeKit(), before = scene.children.length;
    BUILD[kind](kit, x, z, solid);
    kit.build();
    scene.children.slice(before).forEach((m) => { m.userData.debris = true; });   // landmarks never smash
    if (kind === 'castle') dragon(scene, x, z);
    if (kind === 'coaster') buildCoaster(scene, x, z, solid);
  }
}
