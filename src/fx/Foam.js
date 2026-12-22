// A small pool of white bubbles, for the car wash and the boat's wake.
import * as THREE from 'three';

const MAX = 90, LIFE = 0.7;

export function createFoam(scene) {
  const mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.6, 1),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 }), MAX);
  mesh.userData.debris = true;
  mesh.frustumCulled = false;
  mesh.count = 0;
  scene.add(mesh);
  const parts = [], dummy = new THREE.Object3D();

  function puff(x, y, z, size = 1) {
    if (parts.length < MAX) parts.push({ x, y, z, size, age: 0 });
  }
  function update(dt) {
    if (!parts.length && !mesh.count) return;
    for (let i = parts.length - 1; i >= 0; i--) if ((parts[i].age += dt) > LIFE) parts.splice(i, 1);
    parts.forEach((p, i) => {
      dummy.position.set(p.x, p.y + p.age * 3, p.z);
      dummy.scale.setScalar(p.size * (1 - p.age / LIFE));
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.count = parts.length;
    mesh.instanceMatrix.needsUpdate = true;
  }
  return { puff, update };
}
