import * as THREE from 'three';
import { createKit } from '../gfx/Kit.js';

// The bouncy car: a little body riding high on four fat yellow springs. The body is its own group
// so it can bob and squash (userData.body); the springs stretch with it (userData.springs).
export function bouncy(kit, color = 'lime', group) {
  const body = new THREE.Group(), own = createKit({ layered: true });
  body.userData.body = true;
  own.box('dark', 0, 7.2, 0, 6, 1, 13);
  own.box(color, 0, 8.6, 0, 7, 2.4, 13);
  own.box(color, 0, 10.2, 4, 5.4, 1.4, 4);
  own.box('white', 0, 8.6, 6.7, 7.2, 1, 0.4);
  [-1.8, 1.8].forEach((x) => { own.cyl('white', x, 10.8, 6.2, 1.3, 1, 'z'); own.cyl('black', x, 10.8, 6.9, 0.6, 0.5, 'z'); });
  own.brick('red', 0, 10, -5, 7, 0.8, 2.4);
  own.build(body);
  group.add(body);
  const springs = new THREE.Group(), coil = new THREE.TorusGeometry(1.5, 0.38, 8, 16).rotateX(Math.PI / 2);
  const yellow = new THREE.MeshStandardMaterial({ color: 0xf2cd37, roughness: 0.3 });
  springs.userData.springs = true;
  springs.position.y = 3;
  [-4.4, 4.4].forEach((x) => [-5, 5].forEach((z) => {
    for (let i = 0; i < 5; i++) {
      const ring = new THREE.Mesh(coil, yellow);
      ring.position.set(x, 0.5 + i, z);
      springs.add(ring);
    }
    kit.wheel(x * 1.1, 3, z, 3, 2.4);
    kit.box(color, x * 0.9, 8.2, z, 3.4, 1, 3.4);
  }));
  group.add(springs);
}
