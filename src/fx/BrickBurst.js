import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PALETTE } from '../gfx/LegoMaterials.js';

// Brick-burst particles: one InstancedMesh of small bricks, simple gravity and floor bounce.
// spawn() reuses the oldest slots when the pool is full.
const COUNT = 300;
const PER_BURST = 40;     // mandate: 50+ tumbling bricks per high-speed impact
const GRAVITY = 70;
const FLOOR = 0.7;
const COLOR_KEYS = ['red', 'yellow', 'blue', 'green'];

export function createBrickBurst(scene) {
  // 2 x 4 brick with studs, merged into one geometry so the pool stays a single draw call.
  const studs = [];
  for (const x of [-0.6, 0.6]) {
    for (const z of [-1.8, -0.6, 0.6, 1.8]) {
      studs.push(new THREE.CylinderGeometry(0.38, 0.38, 0.3, 8).translate(x, 0.85, z));
    }
  }
  const geo = mergeGeometries([new THREE.BoxGeometry(2.4, 1.4, 4.8), ...studs]);
  // White base colour: per-instance colour supplies the LEGO palette.
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff, metalness: 0.0, roughness: 0.2,
  });
  const mesh = new THREE.InstancedMesh(geo, mat, COUNT);
  mesh.castShadow = false;   // flying rubble is not worth a second draw
  mesh.frustumCulled = false;   // pieces fly anywhere in the city
  mesh.userData.debris = true;

  const dummy = new THREE.Object3D();
  const parts = [];
  const tmp = new THREE.Color();
  for (let i = 0; i < COUNT; i++) {
    parts.push({ alive: false, life: 0, s: 1, size: new THREE.Vector3(1, 1, 1), p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Vector3(), rv: new THREE.Vector3() });
    mesh.setColorAt(i, tmp.setHex(PALETTE[COLOR_KEYS[i % COLOR_KEYS.length]]));
    dummy.scale.setScalar(0);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  }
  mesh.instanceColor.needsUpdate = true;
  scene.add(mesh);

  let next = 0;

  function spawn(x, y, z, power) {
    const force = Math.min(1.5, 0.6 + power / 40);
    for (let k = 0; k < PER_BURST; k++) {
      const p = parts[next];
      next = (next + 1) % COUNT;
      p.alive = true;
      p.s = 1;
      p.size.set(1, 1, 1);
      mesh.setColorAt(parts.indexOf(p), tmp.setHex(PALETTE[COLOR_KEYS[k % COLOR_KEYS.length]]));
      p.life = 1.6 + Math.random() * 0.6;
      p.p.set(x + (Math.random() - 0.5) * 6, y + Math.random() * 6, z + (Math.random() - 0.5) * 6);
      const a = Math.random() * Math.PI * 2;
      const up = 25 + Math.random() * 35;
      p.v.set(Math.cos(a) * (10 + Math.random() * 25) * force, up * force, Math.sin(a) * (10 + Math.random() * 25) * force);
      p.r.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
      p.rv.set((Math.random() - 0.5) * 20, (Math.random() - 0.5) * 20, (Math.random() - 0.5) * 20);
    }
    mesh.instanceColor.needsUpdate = true;
  }

  // Rubble of a smashed object: pieces [{ x, y, z, w, h, d, color }] fly off along the car's motion (vx, vz).
  function shatter(pieces, vx, vz) {
    for (const piece of pieces) {
      const i = next, p = parts[i];
      next = (next + 1) % COUNT;
      p.alive = true;
      p.life = 1.6 + Math.random() * 0.8;
      p.s = 1;
      // Shaped like the part that broke off, capped so rubble never hides the car.
      p.size.set(Math.min(piece.w, 1.8) / 2.4, Math.min(piece.h, 1.1) / 1.4, Math.min(piece.d, 2.4) / 4.8);
      p.p.set(piece.x, piece.y, piece.z);
      p.v.set(vx * (0.2 + Math.random() * 0.4) + (Math.random() - 0.5) * 12, 5 + Math.random() * 12,
        vz * (0.2 + Math.random() * 0.4) + (Math.random() - 0.5) * 12);
      p.r.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
      p.rv.set((Math.random() - 0.5) * 12, (Math.random() - 0.5) * 12, (Math.random() - 0.5) * 12);
      mesh.setColorAt(i, tmp.set(piece.color));
    }
    mesh.instanceColor.needsUpdate = true;
  }

  // car: { x, y, z, speed, heading } kicks any rubble it drives through.
  let live = false;   // nothing to move or upload while no rubble is flying
  function update(dt, car) {
    if (!live && !parts.some((p) => p.alive)) return;
    live = parts.some((p) => p.alive);
    for (let i = 0; i < COUNT; i++) {
      const p = parts[i];
      if (p.alive) {
        p.life -= dt;
        if (p.life <= 0) {
          p.alive = false;
        } else {
          if (car && Math.abs(car.speed) > 4 && (p.p.x - car.x) ** 2 + (p.p.z - car.z) ** 2 < 36 && p.p.y - car.y < 4) {
            p.v.set(Math.sin(car.heading) * car.speed * 1.2 + (Math.random() - 0.5) * 12, 14,
              Math.cos(car.heading) * car.speed * 1.2 + (Math.random() - 0.5) * 12);
            p.rv.set(Math.random() * 10, Math.random() * 10, Math.random() * 10);
          }
          p.v.y -= GRAVITY * dt;
          p.p.addScaledVector(p.v, dt);
          if (p.p.y < FLOOR) {
            p.p.y = FLOOR;
            p.v.y *= -0.4;
            p.v.x *= 0.7;
            p.v.z *= 0.7;
            p.rv.multiplyScalar(0.6);   // friction: rubble settles instead of spinning for ever
          }
          p.r.addScaledVector(p.rv, dt);
        }
      }
      if (p.alive) {
        dummy.position.copy(p.p);
        dummy.rotation.set(p.r.x, p.r.y, p.r.z);
        dummy.scale.copy(p.size).multiplyScalar(p.s * Math.min(1, p.life * 2));   // shrink away at the end
      } else {
        dummy.position.set(0, -100, 0);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(0);
      }
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }

  return { spawn, shatter, update };
}
