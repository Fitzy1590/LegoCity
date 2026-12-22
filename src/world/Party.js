import * as THREE from 'three';
import { createColorMaterial } from '../gfx/LegoMaterials.js';
import { buildModel } from '../vehicle/Models.js';

// Celebrations and toys: balloons and stars on jumps, confetti and a gold trophy at the finish
// line, two rival cars lapping the ring road, and spring pads that bounce the car.

export const SPRINGS = [{ x: 60, z: 24 }, { x: -44, z: 0 }];
const COLORS = [0xc91a09, 0xf2cd37, 0x0055bf, 0x287f46, 0x8a3fc0, 0xfe8a18];
const HALF = 60;   // the ring road the rivals drive: a square of this half size

function starShape() {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.7 : 1.6;
    s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
  }
  return new THREE.ExtrudeGeometry(s, { depth: 0.5, bevelEnabled: false });
}

// A point on the square ring road, d units along it, with the heading there.
function onRing(d) {
  const side = 2 * HALF, t = ((d % (4 * side)) + 4 * side) % (4 * side);
  const k = Math.floor(t / side), u = (t % side) - HALF;
  return [[u, HALF, Math.PI / 2], [HALF, -u, Math.PI], [-u, -HALF, -Math.PI / 2], [-HALF, u, 0]][k];
}

export function createParty(scene, finish) {
  // Balloons and stars: a small pool that floats up around a jump.
  const ball = new THREE.SphereGeometry(1.5, 16, 12).scale(1, 1.25, 1);
  const string = new THREE.CylinderGeometry(0.06, 0.06, 3, 4).translate(0, -3.2, 0);
  const star = starShape();
  const gold = new THREE.MeshStandardMaterial({ color: 0xffc928, metalness: 0.6, roughness: 0.25, emissive: 0x6a4a00 });
  const floats = [];
  for (let i = 0; i < 36; i++) {
    const isStar = i % 2;
    const m = new THREE.Mesh(isStar ? star : ball, isStar ? gold : createColorMaterial(COLORS[(i / 2) % 6 | 0]));
    if (!isStar) m.add(new THREE.Mesh(string, createColorMaterial(0xdddddd)));
    m.visible = false;
    scene.add(m);
    floats.push({ m, age: 9, vy: 0, spin: isStar ? 3 : 0 });
  }
  function celebrate(x, y, z, heading) {
    floats.forEach((f, i) => {
      const a = (i / floats.length) * Math.PI * 2, r = 9 + (i % 3) * 3;
      // Spread ahead of the jump, where the car is about to fly.
      f.m.position.set(x + Math.sin(heading) * 14 + Math.cos(a) * r, y + 2 + (i % 5) * 2.4, z + Math.cos(heading) * 14 + Math.sin(a) * r);
      f.age = 0;
      f.vy = 3 + (i % 4);
      f.m.visible = true;
    });
  }

  // Confetti: flat tiles that shoot up and flutter down.
  const N = 260;
  const bits = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.15, 1), new THREE.MeshStandardMaterial({ roughness: 0.4 }), N);
  bits.userData.debris = true;
  bits.frustumCulled = false;
  const color = new THREE.Color();
  const flakes = [];
  const dummy = new THREE.Object3D();
  dummy.scale.setScalar(0);
  dummy.updateMatrix();
  for (let i = 0; i < N; i++) {
    bits.setColorAt(i, color.setHex(COLORS[i % 6]));
    bits.setMatrixAt(i, dummy.matrix);
    flakes.push({ p: new THREE.Vector3(), v: new THREE.Vector3(), life: 0 });
  }
  scene.add(bits);
  function confetti() {
    flakes.forEach((f, i) => {
      const s = i % 2 ? 1 : -1;
      f.p.set(finish.x + (Math.random() - 0.5) * 4, 4, finish.z + s * 9);
      f.v.set((Math.random() - 0.5) * 22, 26 + Math.random() * 26, -s * Math.random() * 20);
      f.life = 3 + Math.random();
    });
    celebrate(finish.x, 8, finish.z - 14, 0);
  }

  // Gold trophy turning above the finish line, and a confetti cannon on each side.
  const profile = [[0, 0], [2.2, 0], [2.2, 0.8], [0.7, 1.4], [0.5, 3], [2.2, 4], [2.8, 7], [2.4, 7], [0, 5]]
    .map(([x, y]) => new THREE.Vector2(x, y));
  const trophy = new THREE.Group();
  trophy.add(new THREE.Mesh(new THREE.LatheGeometry(profile, 24), gold));
  [-1, 1].forEach((s) => {
    const handle = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.35, 8, 20), gold);
    handle.position.set(s * 3, 5.6, 0);
    trophy.add(handle);
  });
  trophy.position.set(finish.x, 21, finish.z);
  scene.add(trophy);
  [-1, 1].forEach((s) => {
    const gun = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1, 6, 16), createColorMaterial(0xd8dde2));
    gun.position.set(finish.x, 3, finish.z + s * 12);
    gun.rotation.x = -s * 0.6;
    gun.castShadow = true;
    scene.add(gun);
  });

  // Rivals.
  const rivals = [['fire', undefined, 120], ['monster', 'blue', 330]].map(([type, c, d]) => {
    const g = new THREE.Group();
    buildModel(g, type, c);
    g.scale.setScalar(0.75);
    scene.add(g);
    return { g, d };
  });

  // Spring pads: two steel coils under a yellow plate that leaps when driven over.
  const helix = new THREE.CatmullRomCurve3(Array.from({ length: 97 }, (_, i) =>
    new THREE.Vector3(Math.cos(i * Math.PI / 8) * 1.6, i / 96, Math.sin(i * Math.PI / 8) * 1.6)));
  const coil = new THREE.TubeGeometry(helix, 192, 0.35, 6);
  const steel = new THREE.MeshStandardMaterial({ color: 0xb8c0c8, metalness: 0.8, roughness: 0.3 });
  const pads = SPRINGS.map(({ x, z }) => {
    const coils = [-3, 3].map((dx) => {
      const c = new THREE.Mesh(coil, steel);
      c.position.set(x + dx, 0.3, z);
      scene.add(c);
      return c;
    });
    const plate = new THREE.Mesh(new THREE.BoxGeometry(11, 0.8, 9), createColorMaterial(0xf2cd37));
    plate.position.set(x, 1.4, z);
    plate.castShadow = true;
    scene.add(plate);
    return { coils, plate, t: 9 };
  });
  function bounce(i) { pads[i].t = 0; }

  let time = 0;
  function update(dt) {
    time += dt;
    for (const f of floats) {
      if (!f.m.visible) continue;
      f.age += dt;
      f.m.position.y += f.vy * dt;
      f.m.rotation.y += f.spin * dt;
      f.m.scale.setScalar(Math.min(1, f.age * 6, Math.max(0.01, (3 - f.age) * 2)));
      if (f.age > 3) f.m.visible = false;
    }
    let falling = false;
    flakes.forEach((f, i) => {
      if (f.life <= 0) return;
      falling = true;
      f.life -= dt;
      f.v.y = Math.max(-7, f.v.y - 40 * dt);
      f.v.x *= 1 - dt;
      f.v.z *= 1 - dt;
      f.p.addScaledVector(f.v, dt);
      f.p.y = Math.max(0.5, f.p.y);
      dummy.position.copy(f.p);
      dummy.rotation.set(time * 5 + i, i, time * 3);
      dummy.scale.setScalar(f.life > 0 ? 1.1 : 0);
      dummy.updateMatrix();
      bits.setMatrixAt(i, dummy.matrix);
    });
    if (falling) bits.instanceMatrix.needsUpdate = true;
    trophy.rotation.y = time;
    rivals.forEach((r) => {
      r.d += 24 * dt;
      const [x, z, heading] = onRing(r.d);
      r.g.position.set(x, 0.3, z);
      r.g.rotation.y = heading;
    });
    for (const p of pads) {
      p.t += dt;
      const h = 1.1 + 9 * Math.max(0, Math.sin(p.t * 9)) * Math.exp(-3 * p.t);
      p.coils.forEach((c) => { c.scale.y = h; });
      p.plate.position.y = 0.7 + h;
    }
  }

  return { celebrate, confetti, bounce, update };
}
