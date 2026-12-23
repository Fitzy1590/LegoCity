import * as THREE from 'three';
import { createKit } from '../../gfx/Kit.js';
import { lunar } from '../../vehicle/Rescue.js';
import { note } from '../../fx/Sound.js';
import { engine } from '../../fx/Engine.js';

// Drive on the moon: the lunar rover in its own black sky, with low gravity, so every crater rim is
// a long floaty jump. BOOST fires a hop rocket. Gold stars come back after a while, rocks fly when hit.

const R = 420, GRAVITY = 14, TOP = 46;
const CRATERS = [[0, 90, 34], [-70, 20, 26], [80, -10, 30], [40, 200, 52], [-150, 140, 44], [160, 130, 36], [-60, -130, 40], [120, -160, 56]];
for (let i = 1; i <= 34; i++) {
  const a = i * 2.39996, d = 120 + (i * 53) % 290;
  CRATERS.push([Math.cos(a) * d, Math.sin(a) * d, 14 + (i * 17) % 30]);
}

// Ground height: bowls with raised rims.
export function moonHeight(x, z) {
  let h = 0;
  for (const [cx, cz, r] of CRATERS) {
    const dx = x - cx, dz = z - cz;
    if (Math.abs(dx) > r * 1.7 || Math.abs(dz) > r * 1.7) continue;
    const d = Math.hypot(dx, dz) / r, deep = r * 0.13;
    if (d < 1) h -= deep * (1 - d * d);
    h += deep * 0.8 * Math.exp(-(((d - 1) / 0.22) ** 2));
  }
  return h;
}

export function createBuggy({ addGold }) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x070b22);
  const camera = new THREE.PerspectiveCamera(62, 1, 1, 3000);
  const dummy = new THREE.Object3D();
  let built = false, rover, dust, rocks, stars, earth;
  const car = { x: 0, z: 0, y: 0, vy: 0, heading: 0, speed: 0, airborne: false };
  const motes = [], stones = [];

  function build() {
    built = true;
    const sun = new THREE.DirectionalLight(0xffffff, 1.5);
    sun.position.set(1, 0.8, -0.4);
    scene.add(sun, new THREE.HemisphereLight(0xbcd4ff, 0x302848, 0.6));
    const ground = new THREE.PlaneGeometry(R * 2 + 300, R * 2 + 300, 200, 200).rotateX(-Math.PI / 2);
    const at = ground.attributes.position, shade = [];
    for (let i = 0; i < at.count; i++) {
      const h = moonHeight(at.getX(i), at.getZ(i)), k = Math.max(0.16, Math.min(0.62, 0.36 + h * 0.06));
      at.setY(i, h);
      shade.push(k, k, k * 1.06);
    }
    ground.setAttribute('color', new THREE.Float32BufferAttribute(shade, 3));
    ground.computeVertexNormals();
    scene.add(new THREE.Mesh(ground, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 })));
    // Studs all over, so it is still a brick moon.
    const studs = new THREE.InstancedMesh(new THREE.CylinderGeometry(1.5, 1.5, 0.7, 7), new THREE.MeshStandardMaterial({ color: 0xa8abb4, roughness: 0.9 }), 87 * 87);
    let n = 0;
    for (let x = -430; x <= 430; x += 10)
      for (let z = -430; z <= 430; z += 10) {
        dummy.position.set(x, moonHeight(x, z) + 0.2, z);
        dummy.updateMatrix();
        studs.setMatrixAt(n++, dummy.matrix);
      }
    scene.add(studs);
    const dots = new Float32Array(2400);
    for (let i = 0; i < 800; i++) {
      const v = new THREE.Vector3().randomDirection().multiplyScalar(1500);
      dots.set([v.x, Math.abs(v.y) + 20, v.z], i * 3);
    }
    const sky = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(dots, 3)),
      new THREE.PointsMaterial({ color: 0xffffff, size: 2.5, sizeAttenuation: false }));
    sky.frustumCulled = false;
    scene.add(sky);
    earth = new THREE.Group();
    const globe = new THREE.SphereGeometry(90, 24, 16), p = globe.attributes.position, paint = [];
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) / 90, y = p.getY(i) / 90, z = p.getZ(i) / 90;
      const c = new THREE.Color(Math.abs(y) > 0.86 ? 0xf4f4f4 : Math.sin(x * 5) + Math.sin(y * 4 + z * 3) > 0.6 ? 0x2f9b4a : 0x1668d0);
      paint.push(c.r, c.g, c.b);
    }
    globe.setAttribute('color', new THREE.Float32BufferAttribute(paint, 3));
    earth.add(new THREE.Mesh(globe, new THREE.MeshLambertMaterial({ vertexColors: true })));
    scene.add(earth);
    const kit = createKit(), body = new THREE.Group();
    lunar(kit, 'white');
    kit.build(body);
    body.scale.setScalar(0.55);
    rover = new THREE.Group();
    rover.add(body);
    rover.rotation.order = 'YXZ';
    scene.add(rover);
    const gold = new THREE.MeshStandardMaterial({ color: 0xffc400, emissive: 0x7a5600, roughness: 0.3 });
    const star = new THREE.OctahedronGeometry(3.2);
    stars = Array.from({ length: 30 }, (_, i) => {
      const m = new THREE.Mesh(star, gold), a = i * 2.39996, d = i < 5 ? 30 + i * 22 : 60 + (i * 41) % 330;
      const x = i < 5 ? 0 : Math.cos(a) * d, z = i < 5 ? d : Math.sin(a) * d;
      m.position.set(x, moonHeight(x, z) + 4.5 + (i % 4 === 3 ? 10 : 0), z);   // some need a jump
      scene.add(m);
      return m;
    });
    rocks = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1), new THREE.MeshStandardMaterial({ color: 0x6b6e78, flatShading: true }), 90);
    rocks.frustumCulled = false;
    for (let i = 0; i < 90; i++) {
      const a = i * 2.1, d = 35 + (i * 37) % 360;
      stones.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, size: 1 + (i % 4) * 0.6, y: 0, vx: 0, vz: 0, vy: 0, spin: i, flying: false });
    }
    scene.add(rocks);
    dust = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: 0x9a9da6, transparent: true, opacity: 0.6, depthWrite: false }), 40);
    dust.frustumCulled = false;
    dust.count = 0;
    scene.add(dust);
  }

  function place(i, s) {
    dummy.position.set(s.x, s.y + moonHeight(s.x, s.z) + s.size * 0.5, s.z);
    dummy.rotation.set(s.spin, s.spin * 0.7, 0);
    dummy.scale.setScalar(s.size);
    dummy.updateMatrix();
    rocks.setMatrixAt(i, dummy.matrix);
    dummy.scale.setScalar(1);
    dummy.rotation.set(0, 0, 0);
  }

  function puff(n) {
    for (let i = 0; i < n; i++) {
      if (motes.length >= 40) motes.shift();
      motes.push({ x: car.x - Math.sin(car.heading) * 4 + Math.random() * 5 - 2.5, y: car.y + 1, z: car.z - Math.cos(car.heading) * 4 + Math.random() * 5 - 2.5, age: 0 });
    }
  }

  function start() {
    if (!built) build();
    Object.assign(car, { x: 0, z: 0, y: moonHeight(0, 0), vy: 0, heading: 0, speed: 0, airborne: false });
    stars.forEach((m) => { m.visible = true; m.userData.away = 0; });
    stones.forEach((s, i) => { Object.assign(s, { flying: false, y: 0 }); place(i, s); });
    rocks.instanceMatrix.needsUpdate = true;
    motes.length = 0;
    camera.position.set(0, car.y + 18, -34);
  }

  function update(dt, raw, input, aspect) {
    if (camera.aspect !== aspect) { camera.aspect = aspect; camera.updateProjectionMatrix(); }
    const top = input.boost ? TOP * 1.4 : TOP;
    if (input.go) car.speed = Math.min(top, car.speed + 30 * dt);
    else if (input.back) car.speed = Math.max(-18, car.speed - 45 * dt);
    else car.speed *= Math.exp(-dt * (car.airborne ? 0 : 0.8));
    car.heading += (input.turn || 0) * 1.7 * dt * Math.max(-1, Math.min(1, car.speed / 14));
    const fx = Math.sin(car.heading), fz = Math.cos(car.heading);
    car.x += fx * car.speed * dt;
    car.z += fz * car.speed * dt;
    // The edge of the moon patch turns you back towards the middle.
    const out = Math.hypot(car.x, car.z);
    if (out > R) {
      car.x *= R / out;
      car.z *= R / out;
      car.heading = Math.atan2(-car.x, -car.z);
    }
    if (input.boost && !car.airborne) {
      car.vy = 17;
      car.airborne = true;
      car.y += 0.3;
      note(180, 0, 0.5, 'sine', 0.14, 700);
      puff(10);
    }
    const ground = moonHeight(car.x, car.z);
    if (car.airborne) {
      car.vy -= GRAVITY * dt;
      car.y += car.vy * dt;
      if (car.y <= ground) {
        if (car.vy < -8) { note(110, 0, 0.25, 'sine', 0.25, 50); puff(14); }
        Object.assign(car, { y: ground, vy: 0, airborne: false });
      }
    } else if (dt > 0) {
      const climb = (ground - car.y) / dt;
      // The ground drops away faster than low gravity can pull: float off.
      if (climb < car.vy - GRAVITY * dt - 2 && car.vy > 3) { car.airborne = true; note(300, 0, 0.6, 'sine', 0.08, 760); }
      else { car.y = ground; car.vy = Math.max(-30, Math.min(24, climb)); if (Math.abs(car.speed) > 20 && Math.random() < dt * 14) puff(1); }
    }
    rover.position.set(car.x, car.y, car.z);
    const slope = (a, b) => car.airborne ? 0 : Math.atan((moonHeight(car.x + a * 4, car.z + b * 4) - moonHeight(car.x - a * 4, car.z - b * 4)) / 8);
    const ease = Math.min(1, dt * (car.airborne ? 1.5 : 10));
    rover.rotation.y = car.heading;
    rover.rotation.x += (-(car.airborne ? Math.max(-0.3, Math.min(0.3, car.vy * 0.015)) : slope(fx, fz)) - rover.rotation.x) * ease;
    rover.rotation.z += (slope(fz, -fx) - rover.rotation.z) * ease;

    stones.forEach((s, i) => {
      if (!s.flying) {
        if (Math.hypot(s.x - car.x, s.z - car.z) > s.size + 3.5 || car.y - ground > 3 || Math.abs(car.speed) < 5) return;
        Object.assign(s, { flying: true, vx: fx * car.speed + (s.x - car.x) * 4, vz: fz * car.speed + (s.z - car.z) * 4, vy: 12 + Math.abs(car.speed) * 0.3, y: 0.1 });
        note(90, 0, 0.15, 'square', 0.12, 60);
      }
      s.vy -= GRAVITY * dt;
      s.x += s.vx * dt;
      s.z += s.vz * dt;
      s.y += s.vy * dt;
      s.spin += dt * 4;
      if (s.y <= 0) Object.assign(s, { y: 0, flying: false });
      place(i, s);
      rocks.instanceMatrix.needsUpdate = true;
    });
    for (const m of stars) {
      if (!m.visible) {
        if ((m.userData.away -= dt) <= 0) m.visible = true;
        continue;
      }
      m.rotation.y += dt * 2.4;
      if (Math.hypot(m.position.x - car.x, m.position.z - car.z) < 7 && Math.abs(m.position.y - car.y - 3) < 7) {
        m.visible = false;
        m.userData.away = 20;
        addGold(1);
        note(880, 0, 0.12, 'triangle', 0.14);
        note(1320, 0.1, 0.2, 'triangle', 0.14);
      }
    }
    for (let i = motes.length - 1; i >= 0; i--) if ((motes[i].age += dt) > 1.4) motes.splice(i, 1);
    motes.forEach((p, i) => {
      dummy.position.set(p.x, p.y + p.age * 2.5, p.z);
      dummy.scale.setScalar((0.6 + p.age * 1.6) * Math.min(1, (1.4 - p.age) * 2));
      dummy.updateMatrix();
      dust.setMatrixAt(i, dummy.matrix);
    });
    dummy.scale.setScalar(1);
    dust.count = motes.length;
    dust.instanceMatrix.needsUpdate = true;

    const back = aspect < 1 ? 34 : 26;
    camera.position.x += (car.x - fx * back - camera.position.x) * Math.min(1, raw * 5);
    camera.position.z += (car.z - fz * back - camera.position.z) * Math.min(1, raw * 5);
    const low = Math.max(car.y + 12, moonHeight(camera.position.x, camera.position.z) + 6);
    camera.position.y += (low - camera.position.y) * Math.min(1, raw * 4);
    camera.lookAt(car.x + fx * 14, car.y + 2, car.z + fz * 14);
    // The Earth hangs in the same part of the sky wherever you drive.
    earth.position.set(car.x + 260, 250, car.z + 900);
    earth.rotation.y += dt * 0.05;
    engine({ type: 'lunar', speed: car.speed, airborne: car.airborne }, input);
  }

  return { scene, camera, start, update, car };
}
