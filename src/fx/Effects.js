import { districtAt } from '../world/Layout.js';
import { hill } from '../world/Mountains.js';
import { BOATS } from '../vehicle/Boats.js';
import { boom } from './Engine.js';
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
  function chunks(geometry, color, count, opacity) {
    const shared = new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false });
    const items = [];
    for (let i = 0; i < count; i++) {
      const s = new THREE.Mesh(geometry, shared);   // pieces fade by shrinking, so they can share it
      s.visible = false;
      s.userData.spin = true;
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
      p.s.rotation.set(Math.random() * 6, Math.random() * 6, 0);
      p.v.set(vx, vy, vz);
      Object.assign(p, { age: 0, life, from, to, gravity });
      p.s.visible = true;
    };
  }
  const cube = new THREE.BoxGeometry(1, 1, 1);
  const ball = new THREE.IcosahedronGeometry(0.5, 1);
  const fire = [0xfff3b0, 0xffc21c, 0xff7a12, 0xe0300a].map((c) => chunks(cube, c, 24, 1));
  const puff = chunks(ball, 0x8b8782, 40, 0.55);
  const grit = chunks(ball, 0xd9cdb8, 40, 0.5);
  const flame = (...args) => fire[Math.floor(Math.random() * fire.length)](...args);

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
      const size = p.from + (p.to - p.from) * t;
      if (p.s.userData.spin) {
        p.s.rotation.x += dt * 6;
        p.s.scale.setScalar(size * Math.min(1, (1 - t) * 3));
      } else {
        p.s.scale.setScalar(size);
        p.s.material.opacity = 1 - t * t;
      }
    }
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

  return { explode, drive, update };
}
