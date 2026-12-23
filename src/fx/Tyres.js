// Tyre marks and drift smoke: hard turns and hard braking leave black stripes and puffs
// behind the back wheels. Two instanced meshes, reused round and round.
import * as THREE from 'three';
import { FLIERS } from '../vehicle/Plane.js';
import { BOATS } from '../vehicle/Boats.js';

const MARKS = 600, PUFFS = 48, LIFE = 0.9, STEP = 1.2;

export function createTyres(scene) {
  const make = (geo, mat, n) => {
    const m = new THREE.InstancedMesh(geo, mat, n);
    m.userData.debris = true;
    m.frustumCulled = false;
    m.count = 0;
    scene.add(m);
    return m;
  };
  const marks = make(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0x111111, transparent: true, opacity: 0.6, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), MARKS);
  const smoke = make(new THREE.IcosahedronGeometry(1, 1),
    new THREE.MeshBasicMaterial({ color: 0xe8e8e8, transparent: true, opacity: 0.4, depthWrite: false }), PUFFS);
  const puffs = Array.from({ length: PUFFS }, () => ({ x: 0, y: 0, z: 0, age: LIFE }));
  const d = new THREE.Object3D(), box = new THREE.Box3();
  let type = null, back = 6, half = 3, laid = 0, puffed = 0, last = null;

  function measure(car) {
    const q = car.group.quaternion.clone();
    car.group.quaternion.identity();
    car.group.updateMatrixWorld(true);
    box.setFromObject(car.group);
    car.group.quaternion.copy(q);
    back = Math.min(16, Math.max(2, (car.group.position.z - box.min.z) * 0.65));
    half = Math.min(6, Math.max(0.8, (box.max.x - box.min.x) * 0.36));
  }

  // on = false while something else moves the car (train, replay).
  function update(dt, car, input, on = true) {
    const s = car.state;
    if (s.type !== type) { type = s.type; measure(car); last = null; }
    const fast = Math.abs(s.speed);
    const skid = on && !FLIERS[s.type] && !BOATS[s.type] && !s.airborne && !s.loop && s.y < 2
      && ((Math.abs(input.turn || 0) > 0.6 && fast > 30) || (input.back && s.speed > 25));
    if (!skid) last = null;
    else {
      const fx = Math.sin(s.heading), fz = Math.cos(s.heading);
      const x = s.x - fx * back, z = s.z - fz * back;
      const dx = last ? x - last.x : 0, dz = last ? z - last.z : 0, len = Math.hypot(dx, dz);
      if (!last || len > 20) last = { x, z };
      else if (len >= STEP) {
        for (const side of [-1, 1]) {
          const ox = fz * half * side, oz = -fx * half * side;
          d.position.set((x + last.x) / 2 + ox, s.y + 0.42, (z + last.z) / 2 + oz);
          d.rotation.set(0, Math.atan2(dx, dz), 0);
          d.scale.set(Math.min(1.4, half * 0.4), 1, len + 0.3);
          d.updateMatrix();
          marks.setMatrixAt(laid % MARKS, d.matrix);
          laid++;
          Object.assign(puffs[puffed++ % PUFFS], { x: x + ox, y: s.y + 0.8, z: z + oz, age: 0 });
        }
        marks.count = Math.min(laid, MARKS);
        marks.instanceMatrix.needsUpdate = true;
        last = { x, z };
      }
    }
    let n = 0;
    for (const p of puffs) {
      if (p.age >= LIFE) continue;
      p.age += dt;
      const t = Math.min(1, p.age / LIFE);
      d.position.set(p.x, p.y + t * 3, p.z);
      d.rotation.set(0, 0, 0);
      d.scale.setScalar((0.6 + t * 2) * (t < 0.6 ? 1 : (1 - t) / 0.4));
      d.updateMatrix();
      smoke.setMatrixAt(n++, d.matrix);
    }
    smoke.count = n;
    smoke.instanceMatrix.needsUpdate = true;
  }

  return { update };
}
