// BOOST on anything that flies: flames roar out of its own engines.
import * as THREE from 'three';
import { FLIERS } from '../vehicle/Plane.js';

// Where each craft's exhausts are, in its own space: [x, y, z, size].
const NOZZLES = {
  plane: [[-7.5, 4, 0, 1.2], [7.5, 4, 0, 1.2]], prop: [[0, 4, -8, 1]], seaplane: [[0, 5.5, -10, 1]],
  jet: [[-1.3, 4.2, -10, 1.1], [1.3, 4.2, -10, 1.1]],
  airliner: [[-16, 3.6, 0, 1.2], [-8.5, 3.6, 0, 1.2], [8.5, 3.6, 0, 1.2], [16, 3.6, 0, 1.2]],
  b737: [[-6, 2.9, -2.5, 1.2], [6, 2.9, -2.5, 1.2]],
  b747: [[-17, 3.4, -6, 1.2], [-9, 3.4, -2, 1.2], [9, 3.4, -2, 1.2], [17, 3.4, -6, 1.2]],
  a380: [[-20, 3.8, -5, 1.6], [-11, 3.8, -1, 1.6], [11, 3.8, -1, 1.6], [20, 3.8, -5, 1.6]],
  orion: [[-12, 4.7, -1, 0.9], [-6, 4.7, -1, 0.9], [6, 4.7, -1, 0.9], [12, 4.7, -1, 0.9]],
  rescue: [[-1.6, 4.5, -4.5, 0.9], [1.6, 4.5, -4.5, 0.9]],
  heli: [[-1.6, 4.5, -4.5, 0.9], [1.6, 4.5, -4.5, 0.9]],
  xwing: [[-2.6, 3.8, -7.4, 0.9], [2.6, 3.8, -7.4, 0.9], [-2.6, 6, -7.4, 0.9], [2.6, 6, -7.4, 0.9]],
  tie: [[-1.2, 5.9, -3, 1], [1.2, 5.9, -3, 1]], falcon: [[-3, 4.3, -9, 1.4], [0, 4.3, -9, 1.4], [3, 4.3, -9, 1.4]],
};

export function createBoosters(scene) {
  const root = new THREE.Group();
  scene.add(root);
  // A cone with its wide end at the nozzle, pointing back.
  const cone = (radius, length) => new THREE.ConeGeometry(radius, length, 10).rotateX(-Math.PI / 2).translate(0, 0, -length / 2);
  const shapes = [[cone(1.3, 8), 0xff6a12, 0.85], [cone(0.7, 5), 0xffe45c, 1]].map(([geometry, color, opacity]) =>
    [geometry, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false })]);
  const flames = Array.from({ length: 4 }, () => {
    const g = new THREE.Group();
    shapes.forEach(([geometry, material]) => {
      const m = new THREE.Mesh(geometry, material);
      m.userData.debris = true;
      g.add(m);
    });
    root.add(g);
    return g;
  });
  root.visible = false;

  function update(car, on) {
    const nozzles = on && FLIERS[car.state.type] && NOZZLES[car.state.type];
    root.visible = !!nozzles;
    if (!nozzles) return;
    root.position.copy(car.group.position);
    root.quaternion.copy(car.group.quaternion);
    root.scale.copy(car.group.scale);
    flames.forEach((g, i) => {
      g.visible = i < nozzles.length;
      if (!g.visible) return;
      const [x, y, z, size] = nozzles[i];
      g.position.set(x, y, z);
      g.scale.set(size, size, size * (0.75 + Math.random() * 0.6));
    });
  }
  return { update };
}
