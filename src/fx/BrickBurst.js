import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PALETTE } from '../gfx/LegoMaterials.js';

// Brick-burst particles: one InstancedMesh of small bricks, simple gravity and floor bounce.
// spawn() reuses the oldest slots when the pool is full.
const COUNT = 160;
const PER_BURST = 50;     // mandate: 50+ tumbling bricks per high-speed impact
const GRAVITY = 70;
const FLOOR = 1.5;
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
  const mat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, metalness: 0.0, roughness: 0.15, clearcoat: 0.3, clearcoatRoughness: 0.1,
  });
  const mesh = new THREE.InstancedMesh(geo, mat, COUNT);
  mesh.castShadow = true;

  const dummy = new THREE.Object3D();
  const parts = [];
  const tmp = new THREE.Color();
  for (let i = 0; i < COUNT; i++) {
    parts.push({ alive: false, life: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Vector3(), rv: new THREE.Vector3() });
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
      p.life = 1.6 + Math.random() * 0.6;
      p.p.set(x + (Math.random() - 0.5) * 6, y + Math.random() * 6, z + (Math.random() - 0.5) * 6);
      const a = Math.random() * Math.PI * 2;
      const up = 25 + Math.random() * 35;
      p.v.set(Math.cos(a) * (10 + Math.random() * 25) * force, up * force, Math.sin(a) * (10 + Math.random() * 25) * force);
      p.r.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
      p.rv.set((Math.random() - 0.5) * 20, (Math.random() - 0.5) * 20, (Math.random() - 0.5) * 20);
    }
  }

  function update(dt) {
    for (let i = 0; i < COUNT; i++) {
      const p = parts[i];
      if (p.alive) {
        p.life -= dt;
        if (p.life <= 0) {
          p.alive = false;
        } else {
          p.v.y -= GRAVITY * dt;
          p.p.addScaledVector(p.v, dt);
          if (p.p.y < FLOOR) {
            p.p.y = FLOOR;
            p.v.y *= -0.4;
            p.v.x *= 0.7;
            p.v.z *= 0.7;
          }
          p.r.addScaledVector(p.rv, dt);
        }
      }
      if (p.alive) {
        dummy.position.copy(p.p);
        dummy.rotation.set(p.r.x, p.r.y, p.r.z);
        dummy.scale.setScalar(1);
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

  return { spawn, update };
}
