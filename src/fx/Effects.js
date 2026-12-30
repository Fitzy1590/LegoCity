import { districtAt } from '../world/Layout.js';
import { hill } from '../world/Mountains.js';
import { BOATS } from '../vehicle/Boats.js';
import { boom } from './Engine.js';
import { clip } from './Clips.js';
import * as THREE from 'three';
import { CEL } from '../gfx/CelShaderEngine.js';

// Explosion, smoke, spark, dust and boost-flame effects: pooled sprites with painted textures.

function dot(stops) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  // Cartoon puffs are solid rings with a hard edge instead of a soft fade.
  if (CEL) stops.slice(0, -1).forEach(([at, color], i) => {
    grd.addColorStop(i ? stops[i - 1][0] * 0.9 + 0.05 : 0, color);
    grd.addColorStop(Math.min(0.9, at * 0.9 + 0.05), color);
  });
  if (CEL) grd.addColorStop(0.95, stops[stops.length - 1][1]);
  else stops.forEach(([at, color]) => grd.addColorStop(at, color));
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createEffects(scene) {
  const particles = [];
  // One pool per look, so nothing is created while driving.
  function pool(stops, count, blending) {
    const map = dot(stops), items = [];
    for (let i = 0; i < count; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, blending, depthWrite: false, transparent: true }));
      s.visible = false;
      scene.add(s);
      const p = { s, v: new THREE.Vector3(), age: 0, life: 0, from: 1, to: 1, gravity: 0 };
      items.push(p);
      particles.push(p);
    }
    let next = 0;
    return (x, y, z, vx, vy, vz, life, from, to, gravity = 0) => {
      const p = items[next];
      next = (next + 1) % count;
      p.s.position.set(x, y, z);
      p.v.set(vx, vy, vz);
      Object.assign(p, { age: 0, life, from, to, gravity });
      p.s.visible = true;
    };
  }

  // Blasts, smoke and dust are solid little 3D pieces, so nothing is cut off where it meets the road.
  // Each kind is one instanced mesh, so a whole blast costs a draw call per kind, not one per piece.
  const batches = [], dummy = new THREE.Object3D();
  function chunks(geometry, count, opacity) {
    const mesh = new THREE.InstancedMesh(geometry, new THREE.MeshBasicMaterial({ transparent: true, opacity, depthWrite: false }), count);
    const items = [], white = new THREE.Color(1, 1, 1);
    for (let i = 0; i < count; i++) {
      mesh.setColorAt(i, white);   // here from the start, so the shader is warmed with colours
      items.push({ p: new THREE.Vector3(), r: new THREE.Vector3(), v: new THREE.Vector3(), color: null, age: 0, life: 0, from: 1, to: 1, gravity: 0 });
    }
    mesh.count = 0;
    mesh.visible = false;   // nothing drawn until something goes off
    mesh.frustumCulled = false;
    mesh.userData.debris = true;   // never filed as smashable scenery
    scene.add(mesh);
    batches.push({ mesh, items });
    let next = 0;
    return (color, x, y, z, vx, vy, vz, life, from, to, gravity = 0) => {
      const p = items[next];
      next = (next + 1) % count;
      p.p.set(x, y, z);
      p.r.set(Math.random() * 6, Math.random() * 6, 0);
      p.v.set(vx, vy, vz);
      p.color = color;
      p.age = 0; p.life = life; p.from = from; p.to = to; p.gravity = gravity;
    };
  }
  // Live pieces are packed to the front of their mesh; they fade by shrinking.
  function fly(dt) {
    for (const { mesh, items } of batches) {
      let n = 0;
      for (const p of items) {
        if (!p.life) continue;
        p.age += dt;
        const t = p.age / p.life;
        if (t >= 1) { p.life = 0; continue; }
        p.v.y -= p.gravity * dt;
        p.p.addScaledVector(p.v, dt);
        p.r.x += dt * 6;
        dummy.position.copy(p.p);
        dummy.rotation.set(p.r.x, p.r.y, p.r.z);
        dummy.scale.setScalar((p.from + (p.to - p.from) * t) * Math.min(1, (1 - t) * 3));
        dummy.updateMatrix();
        mesh.setMatrixAt(n, dummy.matrix);
        mesh.setColorAt(n++, p.color);
      }
      if (!n && !mesh.visible) continue;
      mesh.count = n;
      mesh.visible = n > 0;
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor.needsUpdate = true;
    }
  }
  const cube = new THREE.BoxGeometry(1, 1, 1);
  const ball = new THREE.IcosahedronGeometry(0.5, 1);
  const hot = [0xfff3b0, 0xffc21c, 0xff7a12, 0xe0300a].map((c) => new THREE.Color(c));
  const smoke = new THREE.Color(0x8b8782), sand = new THREE.Color(0xd9cdb8);
  const fire = chunks(cube, 96, 1), puffs = chunks(ball, 40, 0.55), grits = chunks(ball, 40, 0.5);
  const flame = (...args) => fire(hot[Math.floor(Math.random() * hot.length)], ...args);
  const puff = (...args) => puffs(smoke, ...args);
  const grit = (...args) => grits(sand, ...args);

  // Fireworks for finishes: coloured bricks bursting in a ball, one draw call however many there are.
  const bright = [0xff3b5c, 0xffa01e, 0xffe63c, 0x3cdc6e, 0x28aaff, 0xaa5aff].map((c) => new THREE.Color(c));
  const stars = chunks(cube, 288, 1);
  function firework(x, y, z, colour) {
    for (let i = 0; i < 48; i++) {
      const a = Math.random() * Math.PI * 2, up = Math.random() * 2 - 1, flat = Math.sqrt(1 - up * up), v = 17 + Math.random() * 6;
      stars(bright[colour % 6], x, y, z, Math.cos(a) * flat * v, up * v + 4, Math.sin(a) * flat * v, 0.9 + Math.random() * 0.6, 1.3, 0.5, 14);
    }
  }
  // A short show in front of the camera, wherever it is looking.
  const queue = [], ahead = new THREE.Vector3(), right = new THREE.Vector3(), upward = new THREE.Vector3();
  let clock = 0;
  function display(count = 9) {
    queue.length = 0;
    for (let i = 0; i < count; i++) queue.push({ at: clock + i * 0.28, i });
  }
  function launch(camera) {
    const wide = Math.min(1.4, camera.aspect);
    while (queue.length && queue[0].at <= clock) {
      const { i } = queue.shift();
      camera.getWorldDirection(ahead);
      right.setFromMatrixColumn(camera.matrixWorld, 0);
      upward.setFromMatrixColumn(camera.matrixWorld, 1);
      const p = ahead.multiplyScalar(60).add(camera.position).addScaledVector(right, rnd(40 * wide)).addScaledVector(upward, 8 + Math.random() * 18);
      firework(p.x, p.y, p.z, i);
      if (i % 2 === 0) clip('firework', 0.45, 0.9 + Math.random() * 0.25);
    }
  }

  // A shock ring that races outwards along the road.
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 40).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, depthWrite: false }));
  ring.visible = false;
  scene.add(ring);
  let ringAge = 1;

  const gem = (r, g, b) => pool([[0, '#fff'], [0.3, `rgb(${r},${g},${b})`], [0.6, `rgba(${r},${g},${b},0.7)`], [1, `rgba(${r},${g},${b},0)`]], 24, THREE.NormalBlending);
  const gems = [gem(230, 20, 50), gem(20, 130, 255)];
  // Police light bar: one light that swaps between red and blue.
  const beacon = new THREE.PointLight(0xff2030, 0, 40, 1.5);
  scene.add(beacon);
  let blink = 0;

  // Boost trail in rainbow colours, and purple/cyan neon under the car at night.
  const bow = ['255,60,90', '255,160,30', '255,230,60', '60,220,110', '40,170,255', '170,90,255']
    .map((c) => pool([[0, `rgba(${c},0.95)`], [0.5, `rgba(${c},0.55)`], [1, `rgba(${c},0)`]], 14, THREE.NormalBlending));
  let hue = 0;
  // At night: soft purple and cyan neon painted on the road under the car, and a warm lamp above it.
  const neon = [[0xb040ff, -3.5], [0x20e0ff, 3.5]].map(([color, side]) => {
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(9, 19).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({
      map: dot([[0, 'rgba(255,255,255,0.8)'], [1, 'rgba(255,255,255,0)']]), color, transparent: true,
      blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    glow.visible = false;
    scene.add(glow);
    return { glow, side };
  });
  const lamp = new THREE.SpotLight(0xffe2b0, 0, 90, 0.75, 0.9, 1);
  scene.add(lamp, lamp.target);

  let shake = 0, trail = 0;
  const rnd = (n) => (Math.random() - 0.5) * n;

  // power: impact speed. Fire bricks, smoke and a ring burst from the point of impact.
  function explode(x, y, z, power) {
    boom(power);
    const k = Math.min(1.9, 0.45 + power / 60);
    for (let i = 0; i < 34 * k; i++) {
      const a = Math.random() * Math.PI * 2, v = 6 + Math.random() * 20;
      flame(x, y + 1.5, z, Math.cos(a) * v, 8 + Math.random() * 22, Math.sin(a) * v, 0.45 + Math.random() * 0.35, 2.4 * k, 0.4, 45);
    }
    for (let i = 0; i < 9 * k; i++) puff(x + rnd(5), y + 3, z + rnd(5), rnd(9), 4 + Math.random() * 6, rnd(9), 0.8 + Math.random() * 0.6, 3, 7 * k);
    ring.position.set(x, y + 0.6, z);
    ringAge = 0;
    beacon.position.set(x, y + 8, z);
    beacon.color.setHex(0xffa030);
    beacon.intensity = 260 * k;
    shake = 1.4 * Math.min(1.2, k);
  }

  // Every frame: dust behind a fast car, flames from the back while boosting.
  function drive(car, boosting, dt) {
    const police = car.type === 'police';
    blink += dt;
    const side = Math.floor(blink * 5) % 2;
    // One light serves as the police beacon and the blast flash, so there are fewer lights to shade.
    if (police) {
      beacon.color.setHex(side ? 0x2060ff : 0xff2030);
      beacon.position.set(car.x, car.y + 8, car.z);
      beacon.intensity = 60;
    }
    const night = !!scene.userData.night;
    neon.forEach(({ glow, side }) => {
      glow.visible = night && !car.airborne;
      glow.position.set(car.x + Math.cos(car.heading) * side, car.y + 0.5, car.z - Math.sin(car.heading) * side);
      glow.rotation.y = car.heading;
    });
    const white = night && (districtAt(car.x, car.z) === 'snow' || hill(car.x, car.z)?.snow);   // snow throws the light back
    lamp.intensity = night ? (white ? 22 : 90) : 0;
    neon.forEach(({ glow }) => { glow.material.opacity = white ? 0.35 : 1; });
    lamp.position.set(car.x, car.y + 34, car.z);
    lamp.target.position.set(car.x + Math.sin(car.heading) * 8, car.y, car.z + Math.cos(car.heading) * 8);
    trail += dt;
    if (trail < 0.04 || Math.abs(car.speed) < 14 || car.airborne || BOATS[car.type]) return;
    trail = 0;
    const fx = Math.sin(car.heading), fz = Math.cos(car.heading);
    const bx = car.x - fx * 8, bz = car.z - fz * 8;
    grit(bx + rnd(4), car.y + 1.4, bz + rnd(4), rnd(3), 2.5, rnd(3), 0.5, 0.8, 2.4);
    if (police) {
      for (let i = 0; i < 2; i++) gems[(side + i) % 2](bx + rnd(5), car.y + 3 + rnd(3), bz + rnd(5), rnd(5), 3 + rnd(4), rnd(5), 0.7, 1.5, 0.8, 8);
    }
    if (boosting) {
      bow[hue++ % bow.length](bx - fx * 2, car.y + 2.5, bz - fz * 2, 0, 0.5, 0, 0.8, 3, 1.2);
      [-2, 2].forEach((side) => flame(bx + fz * side, car.y + 2, bz - fx * side, -fx * 10, rnd(2), -fz * 10, 0.18, 3.2, 0.6));
    }
  }

  // Call after the camera is placed, so the shake moves it for this frame only.
  function update(dt, camera) {
    for (const p of particles) {
      if (!p.s.visible) continue;
      p.age += dt;
      const t = p.age / p.life;
      if (t >= 1) {
        p.s.visible = false;
        continue;
      }
      p.v.y -= p.gravity * dt;
      p.s.position.addScaledVector(p.v, dt);
      p.s.scale.setScalar(p.from + (p.to - p.from) * t);
      p.s.material.opacity = 1 - t * t;
    }
    clock += dt;
    launch(camera);
    fly(dt);
    ringAge += dt;
    ring.visible = ringAge < 0.35;
    ring.scale.setScalar(2 + ringAge * 55);
    ring.material.opacity = Math.max(0, 1 - ringAge / 0.35);
    beacon.intensity *= Math.exp(-9 * dt);
    if (shake > 0.02) {
      camera.position.x += rnd(shake);
      camera.position.y += rnd(shake);
      shake *= Math.exp(-8 * dt);
    }
  }

  return { explode, drive, update, display };
}
