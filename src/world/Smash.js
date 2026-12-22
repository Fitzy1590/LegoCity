import * as THREE from 'three';

// Breaks whatever stands on a collider: its bricks (or its whole model) vanish and become rubble.
const PIECES = 140;
const PAD = 2.5;    // awnings and trim stick out past the collider
const FLOOR = 0.7;  // road paint and base slabs stay

export function createSmash(scene, burst) {
  const v = new THREE.Vector3();
  const gone = new THREE.Matrix4().makeScale(0, 0, 0);
  const bounds = new THREE.Box3();

  return function smash(c, car) {
    const found = [];
    scene.traverse((o) => {
      // Only scene-level kits hold world positions; vehicle kits are local to their group.
      if (!o.isInstancedMesh || o.userData.debris || o.parent !== scene) return;
      let hit = false;
      for (let i = 0; i < o.count; i++) {
        const a = o.instanceMatrix.array, k = i * 16;
        const x = a[k + 12], y = a[k + 13], z = a[k + 14];
        if (y < FLOOR || x < c.minX - PAD || x > c.maxX + PAD || z < c.minZ - PAD || z > c.maxZ + PAD) continue;
        // Skip bricks already smashed by an earlier hit.
        if (!a[k] && !a[k + 1] && !a[k + 2]) continue;
        found.push({ x, y, z, color: o.material.color.getHex() });
        o.setMatrixAt(i, gone);
        hit = true;
      }
      if (hit) o.instanceMatrix.needsUpdate = true;
    });
    // Set models and parked cars are single meshes: hide them and scatter their colours.
    if (c.obj) {
      bounds.setFromObject(c.obj);
      const colors = [];
      c.obj.traverse((o) => {
        if (o.isMesh) [].concat(o.material).forEach((mat) => colors.push(mat.color.getHex()));
      });
      for (let i = 0; i < PIECES && colors.length && !bounds.isEmpty(); i++) {
        v.set(Math.random(), Math.random(), Math.random()).multiply(bounds.getSize(new THREE.Vector3())).add(bounds.min);
        found.push({ x: v.x, y: v.y, z: v.z, color: colors[i % colors.length] });
      }
      c.obj.visible = false;
    }
    const step = Math.max(1, found.length / PIECES);
    const pieces = [];
    for (let i = 0; i < found.length; i += step) pieces.push(found[Math.floor(i)]);
    burst.shatter(pieces, Math.sin(car.heading) * car.speed, Math.cos(car.heading) * car.speed);
  };
}
