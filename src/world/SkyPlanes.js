import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Planes passing over the city in the background: one small mesh each, no shadows.
// They fly above most roofs, well ahead of the player so the chase camera still catches them.
const COUNT = 3, HEIGHT = 75, SPEED = 26, SPAN = 140;

export function createSkyPlanes(scene) {
  const part = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
  const body = mergeGeometries([part(2, 2, 12, 0, 0, 0), part(14, 0.4, 2.6, 0, 0, 1), part(5, 0.4, 1.6, 0, 0.4, -5), part(0.4, 3, 1.8, 0, 1.6, -5)]);
  const spinner = mergeGeometries([part(6, 0.6, 0.3, 0, 0, 0), part(0.6, 6, 0.3, 0, 0, 0)]);
  const planes = [0xf4f4f4, 0xf2cd37, 0x2f9be8].map((color, i) => {
    const mesh = new THREE.Mesh(body, new THREE.MeshLambertMaterial({ color }));
    mesh.scale.setScalar(0.7);
    const blade = new THREE.Mesh(spinner, new THREE.MeshLambertMaterial({ color: 0x333333 }));
    blade.position.z = 6.4;
    mesh.add(blade);
    scene.add(mesh);
    return { mesh, blade, along: (i / COUNT) * SPAN * 2 - SPAN, ahead: 90 + i * 45, way: i % 2 ? -1 : 1, x: 0, z: 0, placed: false };
  });
  function update(dt, player) {
    for (const [i, p] of planes.entries()) {
      p.along += SPEED * dt;
      p.blade.rotation.z += dt * 22;
      // A new pass starts across the street ahead of wherever the player now is.
      if (!p.placed || p.along > SPAN) {
        p.along = p.placed ? -SPAN / 2 : p.along;
        p.x = player.x + Math.sin(player.heading) * p.ahead;
        p.z = player.z + Math.cos(player.heading) * p.ahead;
        p.dir = player.heading + (p.way * Math.PI) / 2;
        p.placed = true;
      }
      p.mesh.position.set(p.x + Math.sin(p.dir) * p.along, HEIGHT + i * 8, p.z + Math.cos(p.dir) * p.along);
      p.mesh.rotation.y = p.dir;
    }
  }
  return { update };
}
