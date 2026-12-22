import * as THREE from 'three';

// Breaks whatever stands on a collider: its bricks (or its whole model) vanish and become rubble.
const PIECES = 45;
const PAD = 2.5;    // awnings and trim stick out past the collider
const FLOOR = 0.7;  // road paint and base slabs stay

export function createSmash(scene, burst) {
  const v = new THREE.Vector3();
  const gone = new THREE.Matrix4().makeScale(0, 0, 0);

  return function smash(c, car) {
    const found = [];
    scene.traverse((o) => {
      // Only scene-level kits hold world positions; vehicle kits are local to their group.
      if (!o.isInstancedMesh || o.userData.debris || o.parent !== scene) return;
      let hit = false;
      const stud = o.geometry.parameters?.radiusTop === 0.62;   // studs vanish with their brick
      for (let i = 0; i < o.count; i++) {
        const a = o.instanceMatrix.array, k = i * 16;
        const x = a[k + 12], y = a[k + 13], z = a[k + 14];
        if (y < FLOOR || x < c.minX - PAD || x > c.maxX + PAD || z < c.minZ - PAD || z > c.maxZ + PAD) continue;
        // Skip bricks already smashed by an earlier hit.
        if (!a[k] && !a[k + 1] && !a[k + 2]) continue;
        // Column lengths of the instance matrix are the part's width, height and depth.
        if (!stud) {
          found.push({
            x, y, z, color: o.material.color.getHex(),
            w: Math.hypot(a[k], a[k + 1], a[k + 2]), h: Math.hypot(a[k + 4], a[k + 5], a[k + 6]),
            d: Math.hypot(a[k + 8], a[k + 9], a[k + 10]),
          });
        }
        o.setMatrixAt(i, gone);
        hit = true;
      }
      if (hit) o.instanceMatrix.needsUpdate = true;
    });
    // Set models and parked cars are single meshes: hide them and scatter their colours.
    if (c.obj) {
      c.obj.updateWorldMatrix(true, true);
      const meshes = [];
      c.obj.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) meshes.push(o); });
      // Points taken from the model's own surface, each with the colour found there.
      for (const o of meshes) {
        const pos = o.geometry.attributes.position, groups = o.geometry.groups, mats = [].concat(o.material);
        for (let i = 0; i < PIECES; i++) {
          const at = Math.floor(Math.random() * pos.count);
          const g = groups.find((r) => at >= r.start && at < r.start + r.count);
          v.fromBufferAttribute(pos, at).applyMatrix4(o.matrixWorld);
          found.push({ x: v.x, y: v.y, z: v.z, w: 1.2, h: 0.8, d: 1.6, color: mats[g ? g.materialIndex : 0].color.getHex() });
        }
      }
      c.obj.visible = false;
    }
    const step = Math.max(1, found.length / PIECES);
    const pieces = [];
    for (let i = 0; i < found.length; i += step) pieces.push(found[Math.floor(i)]);
    burst.shatter(pieces, Math.sin(car.heading) * car.speed, Math.cos(car.heading) * car.speed);
  };
}
