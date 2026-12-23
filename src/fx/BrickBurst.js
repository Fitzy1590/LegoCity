import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PALETTE, createBrickMaterial } from '../gfx/LegoMaterials.js';

// The real pieces of something broken apart ({ geometry, matrix, color }) fly as themselves.
const LOOSE = 420;       // bricks in the air at once; the oldest go first
const PER_BREAK = 160;   // bricks from any one thing
const STUDS = 1200;
const isStud = (g) => g.parameters?.radiusTop === 0.62;

function createLoose(scene) {
  const pools = new Map(), list = [];
  const material = createBrickMaterial('plain');
  const m = new THREE.Matrix4(), world = new THREE.Matrix4(), turn = new THREE.Quaternion(), e = new THREE.Euler();
  const one = new THREE.Vector3(1, 1, 1), size = new THREE.Vector3();
  function pool(geometry) {
    let mesh = pools.get(geometry);
    if (!mesh) {
      mesh = new THREE.InstancedMesh(geometry, material, isStud(geometry) ? STUDS : LOOSE);
      mesh.setColorAt(0, new THREE.Color());
      mesh.count = 0;
      mesh.castShadow = false;
      mesh.frustumCulled = false;
      mesh.userData.debris = true;
      scene.add(mesh);
      pools.set(geometry, mesh);
    }
    return mesh;
  }

  function add(pieces, vx, vz) {
    const bricks = pieces.filter((p) => !isStud(p.geometry)), studs = pieces.filter((p) => isStud(p.geometry));
    const step = Math.max(1, bricks.length / PER_BREAK), made = [];
    let cx = 0, cz = 0;
    bricks.forEach((b) => { cx += b.matrix.elements[12] / bricks.length; cz += b.matrix.elements[14] / bricks.length; });
    for (let i = 0; i < bricks.length; i += step) {
      const { geometry, matrix, color } = bricks[Math.floor(i)];
      const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
      matrix.decompose(p, q, s);
      s.clampScalar(0, 9);   // a whole wall slab would fill the screen
      // Thrown outwards from the middle of whatever broke, as well as along the hit.
      const out = Math.atan2(p.x - cx, p.z - cz) + Math.random() - 0.5, force = 10 + Math.random() * 22;
      made.push({
        geometry, color, p, q, s, life: 2.6 + Math.random() * 1.6, studs: [],
        v: new THREE.Vector3(Math.sin(out) * force + vx * (0.2 + Math.random() * 0.4), 12 + Math.random() * 30, Math.cos(out) * force + vz * (0.2 + Math.random() * 0.4)),
        spin: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(12),
        under: new THREE.Matrix4().compose(p, q, one).invert(),
      });
    }
    // Each stud stays on the brick it was moulded to.
    for (const stud of studs) {
      const a = stud.matrix.elements;
      const on = made.find((b) => Math.abs(a[13] - 0.2 - b.p.y - b.s.y / 2) < 0.3 && Math.abs(a[12] - b.p.x) <= b.s.x / 2 && Math.abs(a[14] - b.p.z) <= b.s.z / 2);
      if (on) on.studs.push({ geometry: stud.geometry, color: stud.color, local: on.under.clone().multiply(stud.matrix) });
    }
    list.push(...made);
    if (list.length > LOOSE) list.splice(0, list.length - LOOSE);
  }

  const tint = new THREE.Color();
  function put(geometry, matrix, color) {
    const mesh = pool(geometry);
    if (mesh.count >= mesh.instanceMatrix.count) return;
    mesh.setMatrixAt(mesh.count, matrix);
    mesh.setColorAt(mesh.count++, tint.set(color));
  }

  let live = false;
  function update(dt, car, gravity) {
    if (!list.length && !live) return;
    live = list.length > 0;
    pools.forEach((mesh) => { mesh.count = 0; });
    let kept = 0;
    for (const b of list) {
      if ((b.life -= dt) <= 0) continue;
      list[kept++] = b;
      const { p, v, spin } = b, floor = Math.min(b.s.x, b.s.y, b.s.z) / 2 + 0.3;
      if (car && Math.abs(car.speed) > 4 && (p.x - car.x) ** 2 + (p.z - car.z) ** 2 < 36 && p.y - car.y < 4) {
        v.set(Math.sin(car.heading) * car.speed * 1.2 + (Math.random() - 0.5) * 12, 14, Math.cos(car.heading) * car.speed * 1.2 + (Math.random() - 0.5) * 12);
      }
      if (p.y > floor || v.y > 2) {
        v.y -= gravity * dt;
        p.addScaledVector(v, dt);
        b.q.premultiply(turn.setFromEuler(e.set(spin.x * dt, spin.y * dt, spin.z * dt)));
        if (p.y < floor) { p.y = floor; v.y *= -0.35; v.x *= 0.6; v.z *= 0.6; spin.multiplyScalar(0.5); }
      }
      const shrink = Math.min(1, b.life * 2);
      put(b.geometry, m.compose(p, b.q, size.copy(b.s).multiplyScalar(shrink)), b.color);
      if (b.studs.length) {
        world.compose(p, b.q, size.setScalar(shrink));
        for (const stud of b.studs) put(stud.geometry, m.multiplyMatrices(world, stud.local), stud.color);
      }
    }
    list.length = kept;
    pools.forEach((mesh) => {
      mesh.visible = mesh.count > 0;
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor.needsUpdate = true;
    });
  }
  return { add, update };
}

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
  mesh.count = 0;   // nothing flying, nothing drawn: hidden pieces would still cost 80k triangles a frame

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
  const loose = createLoose(scene);

  function spawn(x, y, z, power) {
    mesh.count = COUNT;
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
    mesh.count = COUNT;
    const real = pieces.filter((p) => p.geometry);
    if (real.length) loose.add(real, vx, vz);
    for (const piece of pieces) {
      if (piece.geometry) continue;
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
    loose.update(dt, car, GRAVITY);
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
    if (!live) mesh.count = 0;
    mesh.instanceMatrix.needsUpdate = true;
  }

  return { spawn, shatter, update };
}
