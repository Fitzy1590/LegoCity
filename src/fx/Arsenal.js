// A different toy weapon for every armed vehicle and boat (the starfighters' lasers are in
// Weapons.js). Hold ACTION to fire. Shots lean towards a baddie ahead, and people never get hurt.
import * as THREE from 'three';
import { note, SHOTS } from './Sound.js';
import { damage } from '../world/Smash.js';
import { MORE_TANKS, measures } from '../vehicle/MoreTanks.js';
import { DRAGONS, mouths } from '../vehicle/Dragons.js';

const ball = new THREE.SphereGeometry(1, 10, 8);
const rocket = new THREE.ConeGeometry(0.7, 3.6, 8).rotateX(Math.PI / 2);
const stud = new THREE.CylinderGeometry(1, 1, 0.8, 10).rotateX(Math.PI / 2);
const cube = new THREE.BoxGeometry(1.6, 1.6, 1.6);
const beam = new THREE.BoxGeometry(0.7, 0.7, 7);

// speed and gravity shape the flight; every = seconds between volleys; muzzles in the vehicle's own
// space; size, colours and shape give the look; damage and reach are what a hit does.
const gun = (o) => ({ speed: 120, gravity: 0, every: 0.5, fan: 0, size: 1, shape: ball, damage: 1, reach: 5, muzzles: [[0, 7, 12]], ...o });
export const GUNS = {
  tank: gun({ label: 'CANNON', speed: 130, gravity: 40, every: 0.9, size: 2, colors: [0x16171a], damage: 2, reach: 8, muzzles: [[0, 7.4, 13]], sound: () => note([90, 60], 0, 0.3, 'sawtooth', 0.16, 30) }),
  lighttank: gun({ label: 'POP GUN', speed: 150, gravity: 30, every: 0.28, size: 1, colors: [0xfe8a18], muzzles: [[0, 6.2, 9]], sound: () => note(420, 0, 0.08, 'square', 0.08, 90) }),
  heavytank: gun({ label: 'BIG BOOM', speed: 95, gravity: 36, lob: true, every: 1.7, size: 3.6, colors: [0x4a4f57], trail: 0x6c6e68, damage: 3, reach: 13, muzzles: [[0, 9.4, 16]], sound: () => { note([48, 70], 0, 0.7, 'sawtooth', 0.22, 22); note(220, 0.04, 0.3, 'square', 0.06, 40); } }),
  rockettank: gun({ label: 'ROCKETS', speed: 80, every: 0.8, size: 1.2, shape: rocket, colors: [0xc91a09, 0xf2cd37], homing: 4, trail: 0xf4f4f4, muzzles: [[-4, 10, 2], [4, 10, 2]], sound: () => note(120, 0, 0.5, 'sawtooth', 0.07, 1100) }),
  aatank: gun({ label: 'FLAK', speed: 200, every: 0.12, size: 0.9, colors: [0x4fc3ff, 0xffffff], muzzles: [[-3.8, 12.5, 8], [3.8, 12.5, 8]], alternate: true, damage: 0.5, sound: () => note(900, 0, 0.05, 'sawtooth', 0.045, 200) }),
  twinjet: gun({ label: 'MISSILES', speed: 160, every: 0.8, size: 1.8, shape: rocket, colors: [0xf4f4f4], homing: 2.5, trail: 0xfe8a18, damage: 2, reach: 8, muzzles: [[-8, 3.4, 4], [8, 3.4, 4]], sound: () => [0, 0.12].forEach((t) => note(200, t, 0.45, 'sawtooth', 0.07, 1300)) }),
  swingwing: gun({ label: 'STAR SPRAY', speed: 150, every: 0.35, size: 1.4, shape: stud, colors: [0xfe8a18, 0x9bbf2a, 0xe4509a, 0x7fd0ff, 0xf2cd37], fan: 0.13, damage: 0.5, muzzles: [-2, -1, 0, 1, 2].map((i) => [i, 4, 14]), sound: () => [0, 0.04, 0.08].forEach((t, i) => note(700 + i * 250, t, 0.06, 'triangle', 0.08)) }),
  stealthjet: gun({ label: 'ZAP', cloak: true, speed: 230, every: 0.2, size: 1.2, shape: rocket, colors: [0xb070ff], muzzles: [[-2.5, 4, 12], [2.5, 4, 12]], sound: () => note(1800, 0, 0.12, 'sine', 0.09, 300) }),
  bomber: gun({ label: 'BOMBS', cloak: true, speed: 20, gravity: 55, every: 0.45, size: 2.6, colors: [0xf2cd37], drop: true, damage: 3, reach: 15, trail: 0xd9d9d9, muzzles: [[-3, 2, 0], [3, 2, 0]], sound: () => note(1500, 0, 0.7, 'sine', 0.05, 250) }),
  jeep: gun({ label: 'PAINT', speed: 110, gravity: 30, every: 0.16, size: 1.3, colors: [0xe4509a, 0x9bbf2a, 0x0055bf, 0xfe8a18, 0x8a3fc0], splat: true, muzzles: [[0, 8, 4]], sound: () => note(220 + Math.random() * 300, 0, 0.09, 'square', 0.05, 90) }),
  rockettruck: gun({ label: 'ROCKETS', speed: 75, gravity: 26, lob: true, every: 1.1, size: 1.1, shape: rocket, colors: [0xfe8a18, 0xf4f4f4], trail: 0xd9d9d9, damage: 1, reach: 8,
    muzzles: [[-3, 12, -4], [0, 12, -4], [3, 12, -4], [-1.5, 13.5, -5], [1.5, 13.5, -5]], sound: () => [0, 0.08, 0.16].forEach((t) => note(180, t, 0.4, 'sawtooth', 0.05, 900)) }),
  armoured: gun({ label: 'WATER', speed: 95, gravity: 55, every: 0.05, size: 1.1, colors: [0x7fd0ff, 0x2f9be8, 0xd8f3ff], muzzles: [[0, 9.4, 6]], sound: () => note(700 + Math.random() * 500, 0, 0.05, 'triangle', 0.03) }),
  amphib: gun({ label: 'BUBBLES', speed: 48, every: 0.3, size: 3.2, colors: [0xbff4ff, 0xffd6f5, 0xd8ffc8], clear: true, wobble: 14, reach: 9, muzzles: [[0, 8, 9]], sound: () => note(350, 0, 0.14, 'sine', 0.1, 900) }),
  fighter: gun({ label: 'DARTS', speed: 190, every: 0.4, size: 1.3, shape: rocket, colors: [0xfe8a18], homing: 3, trail: 0xfff3b0, muzzles: [[-9, 3, 2], [9, 3, 2]], sound: () => note([600, 900], 0, 0.18, 'square', 0.05, 1600) }),
  gunship: gun({ label: 'STUDS', speed: 170, every: 0.09, size: 0.9, shape: stud, colors: [0xf2cd37], damage: 0.5, muzzles: [[-5, 3, 6], [5, 3, 6]], sound: () => note(1300, 0, 0.04, 'square', 0.035, 600) }),
  pirate: gun({ label: 'CANNON', speed: 105, every: 0.9, size: 2.1, colors: [0x16171a], damage: 1, reach: 7,
    muzzles: [[-3, 5, 10], [0, 5, 12], [3, 5, 10]], sound: () => [0, 0.07, 0.14].forEach((t) => note(75, t, 0.25, 'sawtooth', 0.14, 30)) }),
  battleship: gun({ label: 'BIG GUNS', speed: 150, gravity: 45, lob: true, every: 1.4, size: 3, colors: [0xfe8a18], trail: 0x9aa0a6, damage: 3, reach: 12,
    muzzles: [[-3, 14, 18], [0, 14, 20], [3, 14, 18]], sound: () => { note([55, 82], 0, 0.6, 'sawtooth', 0.2, 25); note(400, 0.05, 0.3, 'square', 0.05, 60); } }),
};

// The famous tanks: each its own pace, shell and bang. The desert Abrams throws a fiery one.
Object.entries(MORE_TANKS).forEach(([type, spec], i) => {
  const [every, size, speed, damage] = spec.shot, m = measures(spec);
  GUNS[type] = gun({ label: 'CANNON', every, size, speed, damage, gravity: 34, reach: 5 + size * 2,
    colors: [spec.flash ? 0xfe8a18 : 0x16171a], trail: spec.flash ? 0xfff3b0 : undefined,
    muzzles: [[0, m.gunY, m.muzzle + 1]], sound: () => note([60 + i * 7, 45 + i * 5], 0, 0.2 + size / 10, 'sawtooth', 0.16, 30) });
});

// The everyday planes shoot too, with the second button, so their own trick stays on the first.
// Their shots seek whatever is in the sky ahead.
const air = (colors, o) => gun({ side: true, speed: 170, every: 0.25, size: 1.5, homing: 3.5, reach: 8, colors, muzzles: [[-5, 3, 12], [5, 3, 12]], sound: () => note(600, 0, 0.1, 'square', 0.06, 1200), ...o });
Object.assign(GUNS, {
  plane: air([0xf2cd37], { shape: stud }),
  prop: air([0xe4509a, 0x9bbf2a, 0x0055bf, 0xfe8a18, 0xf2cd37], { shape: cube, fan: 0.1, every: 0.3, size: 1, muzzles: [[-4, 3, 10], [0, 3, 12], [4, 3, 10]] }),
  jet: air([0xc91a09, 0xf4f4f4], { shape: rocket, speed: 220, every: 0.2, trail: 0xfff3b0 }),
  airliner: air([0xffffff], { every: 0.4, size: 2.8, muzzles: [[-7, 3, 18], [7, 3, 18]] }),
  seaplane: air([0x7fd0ff, 0x2f9be8], { every: 0.08, size: 1.2 }),
  glider: air([0xbff4ff, 0xffd6f5], { clear: true, every: 0.35, size: 2.8, wobble: 8 }),
  b737: air([0xc91a09, 0x9bbf2a, 0x0055bf], { shape: cube, every: 0.35, size: 1.8, trail: 0xf2cd37, muzzles: [[-7, 3, 18], [7, 3, 18]] }),
  b747: air([0xc91a09, 0xfe8a18, 0xf2cd37, 0x9bbf2a, 0x0055bf, 0x8a3fc0], { every: 0.1, muzzles: [[-9, 3, 24], [9, 3, 24]] }),
  a380: air([0xc91a09, 0x8a3fc0, 0xf2cd37], { every: 0.5, size: 3.6, speed: 140, muzzles: [[-10, 4, 24], [10, 4, 24]] }),
  orion: air([0x40e0c0], { shape: stud, every: 0.3, size: 2.4, speed: 200 }),
});

// The Teslas: twin laser beams from the headlights, a different colour each.
const laser = (color, o) => gun({ label: 'LASER', speed: 280, every: 0.16, shape: beam, colors: [color], damage: 2, reach: 6, muzzles: [[-2.7, 3.2, 9.5], [2.7, 3.2, 9.5]], sound: () => note(1900, 0, 0.1, 'sawtooth', 0.05, 400), ...o });
Object.assign(GUNS, {
  models: laser(0xff2d2d), model3: laser(0x22e1ff), modelx: laser(0x4dff6a), modely: laser(0xd45bff), roadster: laser(0xffe600, { every: 0.11 }),
  cybertruck: laser(0xff5a00, { size: 1.6, every: 0.24, muzzles: [[-3, 5.2, 10.5], [0, 10.8, 2], [3, 5.2, 10.5]] }),
  teslasemi: laser(0xff2bb0, { size: 2, every: 0.3, muzzles: [[-3, 4.5, 13], [3, 4.5, 13], [-3, 14.6, 5], [3, 14.6, 5]] }),
});

// The dragons and wyverns breathe fire: a quick stream of puffs that swell and soon die out.
Object.entries(DRAGONS).forEach(([type, d]) => {
  GUNS[type] = gun({ label: 'FIRE', speed: 75, every: 0.04, life: 0.85, grow: 5, jitter: 24, size: d.small ? 1.6 : 2.2, colors: d.flame, reach: d.small ? 5 : 7,
    dip: -0.2, muzzles: mouths(d), sound: () => note(110 + Math.random() * 90, 0, 0.12, 'sawtooth', 0.05, 50) });
  // The second button: a big flame ball that flies at the ground ahead and blows up.
  GUNS[type].ball = gun({ speed: 90, every: 0.9, size: d.small ? 5 : 6.5, colors: [d.flame[0]], trail: d.flame[1], big: true, damage: 3,
    reach: d.small ? 13 : 16, muzzles: [[0, 10, 12]], sound: () => { note([140, 100], 0, 0.5, 'sawtooth', 0.16, 45); note(500, 0, 0.35, 'square', 0.04, 90); } });
});

const MAX = 70, LIFE = 2.6, RANGE = 230;

export function createArsenal(scene, { world, effects, traffic, onWreck, foes, hit, ghost }) {
  const paints = new Map();
  const paint = (color, clear) => {
    const key = `${color}${clear ? 'c' : ''}`;
    if (!paints.has(key)) paints.set(key, new THREE.MeshBasicMaterial({ color, transparent: !!clear, opacity: clear ? 0.55 : 1 }));
    return paints.get(key);
  };
  const shots = Array.from({ length: MAX }, () => {
    const mesh = new THREE.Mesh(ball, paint(0x16171a));
    mesh.visible = false;
    mesh.userData.debris = true;
    scene.add(mesh);
    return { mesh, v: new THREE.Vector3(), age: 0, spec: null, trail: 0 };
  });
  // Splats, pops and smoke: little pieces that shrink away.
  const bits = Array.from({ length: 80 }, () => {
    const mesh = new THREE.Mesh(ball, paint(0xffffff));
    mesh.visible = false;
    mesh.userData.debris = true;
    scene.add(mesh);
    return { mesh, v: new THREE.Vector3(), age: 0, life: 0.5, size: 1 };
  });
  let next = 0, wait = 0, reload = 0, quiet = 0, n = 0;
  const from = new THREE.Vector3(), to = new THREE.Vector3();

  function puff(at, color, size, spread, life = 0.5) {
    const b = bits[next = (next + 1) % bits.length];
    b.mesh.material = paint(color);
    b.mesh.position.copy(at);
    b.v.set(Math.random() - 0.5, Math.random() * 0.6, Math.random() - 0.5).multiplyScalar(spread);
    Object.assign(b, { age: 0, life, size });
    b.mesh.visible = true;
  }

  // Guns shoot straight ahead. They only bend to a baddie that is very nearly dead ahead already
  // (a bit more for one in the air, which is harder to line up).
  function mark(s) {
    let best = null, near = RANGE;
    for (const f of foes()) {
      const d = Math.hypot(f.x - s.x, f.z - s.z);
      const ahead = (Math.sin(s.heading) * (f.x - s.x) + Math.cos(s.heading) * (f.z - s.z)) / (d || 1);
      if (d < near && ahead > (f.air ? 0.93 : 0.985)) { near = d; best = f; }
    }
    return best;
  }

  function volley(car, spec) {
    const s = car.state, foe = mark(s), fx = Math.sin(s.heading), fz = Math.cos(s.heading);
    const turn = spec.alternate ? n % 2 : -1;
    for (const [i, [mx, my, mz]] of spec.muzzles.entries()) {
      if (spec.alternate && i !== turn) continue;
      const shot = shots.find((q) => !q.mesh.visible);
      if (!shot) return;
      from.set(mx, my, mz).multiply(car.group.scale).applyQuaternion(car.group.quaternion).add(car.group.position);
      const drop = spec.drop && s.airborne && !foe?.air;   // bombs fall from the air, unless there is a plane to shoot
      if (drop) to.set(from.x + fx * 25, 0, from.z + fz * 25);
      else if (foe) to.set(foe.x, foe.y + 5, foe.z);
      else if (spec.big) to.set(from.x + fx * 110, s.airborne ? world.groundAt(from.x + fx * 110, from.z + fz * 110) : from.y, from.z + fz * 110);
      else to.set(from.x + fx * 100, from.y - (s.airborne ? Math.sin(s.pitch || 0) * 100 + (spec.dip || 0) * 100 : 0), from.z + fz * 100);
      if (spec.jitter) { to.x += (Math.random() - 0.5) * spec.jitter; to.z += (Math.random() - 0.5) * spec.jitter; }   // a flickering flame
      if (spec.fan) {   // spread sideways
        const a = (i - (spec.muzzles.length - 1) / 2) * spec.fan, dx = to.x - from.x, dz = to.z - from.z;
        to.x = from.x + dx * Math.cos(a) + dz * Math.sin(a);
        to.z = from.z + dz * Math.cos(a) - dx * Math.sin(a);
      }
      const speed = (spec.drop && !drop ? 160 : spec.speed) + Math.abs(s.speed);
      const time = drop ? Math.sqrt(2 * Math.max(1, from.y) / spec.gravity) : Math.max(0.01, from.distanceTo(to) / speed);
      shot.v.copy(to).sub(from).divideScalar(time);
      if (drop) shot.v.y = 0;
      shot.mesh.geometry = spec.shape;
      shot.mesh.material = paint(spec.colors[n++ % spec.colors.length], spec.clear);
      shot.mesh.scale.setScalar(spec.size);
      shot.mesh.visible = true;
      // From the ground a shot takes whatever stands in its path, however low. A gun out on a
      // wing also covers the gap to the middle, so what is dead ahead is never straddled.
      Object.assign(shot, { age: 0, spec, foe, trail: 0, drop, flat: !s.airborne, pad: Math.abs(mx) * car.group.scale.x });
      // Start at the middle of the vehicle, so something right against the nose is hit too.
      const p = shot.mesh.position, reach = Math.hypot(from.x - s.x, from.z - s.z);
      for (let d = 0; d < reach; d += 3) {
        p.set(s.x + (from.x - s.x) * d / reach, from.y, s.z + (from.z - s.z) * d / reach);
        if (strikes(shot)) { burstAt(p, spec, shot.mesh.material.color.getHex()); shot.mesh.visible = false; break; }
      }
      if (shot.mesh.visible) p.copy(from);
    }
    (SHOTS[s.type] || spec.sound)();
  }

  function burstAt(p, spec, color) {
    if (spec.big) {   // a fireball: a ring of fire and one big bang
      for (let i = 0; i < 22; i++) puff(p, i % 2 ? color : spec.trail, spec.size * (0.5 + Math.random() * 0.8), 70, 0.8);
      effects.explode(p.x, p.y, p.z, 130);
      return;
    }
    for (let i = 0; i < (spec.splat ? 7 : 5); i++) puff(p, color, spec.size * 0.6, 26);
    if (spec.damage >= 1 && !spec.clear && !spec.splat && quiet <= 0) {
      quiet = 0.2;
      effects.explode(p.x, p.y, p.z, 20 + spec.damage * 24);
    }
  }

  // At most a few things come down in one frame, so a volley never stutters.
  let breaks = 0;
  function knock(i, shot) {
    if (ghost) return;   // the other player's shots: their device says what broke
    const by = { heading: Math.atan2(shot.v.x, shot.v.z), speed: 30 };
    if (damage(world, world.colliders[i], shot.spec.damage, by, shot.mesh.position)) breaks++;
  }
  // A heavy shell takes its neighbours with it.
  function devastate(shot) {
    const p = shot.mesh.position, r = shot.spec.reach + 4;
    for (let i = world.colliders.length - 1; i >= 0 && breaks < 4; i--) {
      const c = world.colliders[i];
      if (!c.wall && p.x > c.minX - r && p.x < c.maxX + r && p.z > c.minZ - r && p.z < c.maxZ + r && p.y < c.top + r) knock(i, shot);
    }
    traffic.cars.forEach((c) => { if (c.wait <= 0 && c.mesh.position.distanceTo(p) < r + 4) traffic.wreck(c, onWreck); });
  }

  // Whether the shot has arrived at something.
  function strikes(shot) {
    const p = shot.mesh.position, spec = shot.spec;
    const { flat, pad } = shot;
    if (hit(flat ? { x: p.x, y: 5, z: p.z } : p, spec.reach + pad, spec.damage)) return true;
    const car = traffic.cars.find((c) => c.wait <= 0 && (flat || p.y < 10) && Math.hypot(c.mesh.position.x - p.x, c.mesh.position.z - p.z) < 7 + pad / 2);
    if (car) { traffic.wreck(car, onWreck); if (spec.damage >= 2) devastate(shot); return true; }
    for (let i = world.colliders.length - 1; i >= 0; i--) {
      const c = world.colliders[i];
      const e = 1 + pad;
      if (p.x < c.minX - e || p.x > c.maxX + e || p.z < c.minZ - e || p.z > c.maxZ + e || (!flat && p.y > c.top + 1)) continue;
      // Real ammunition breaks what it hits; water, paint and bubbles just splash off.
      if (!c.wall && !spec.clear && !spec.splat && spec.label !== 'WATER' && breaks < 3) knock(i, shot);
      if (spec.damage >= 2) devastate(shot);
      return true;
    }
    if (!spec.big || flat) return p.y < 0.4;
    if (p.y > world.groundAt(p.x, p.z) + 0.6) return false;
    devastate(shot);
    return true;
  }

  // The stealth jets' other button: see-through, and baddies can't find you.
  let hidden = 0, abilities = null;
  function cloak(car, using) {
    if (hidden > 0) return;
    abilities = using;
    abilities.cloak(car);
    hidden = 6;
    note(1200, 0, 0.6, 'sine', 0.07, 200);
  }

  // Every frame. firing: the ACTION button is held.
  function update(dt, car, firing, bombing) {
    const spec = GUNS[car.state.type];
    if (hidden > 0 && ((hidden -= dt) <= 0 || !spec?.cloak)) { hidden = 0; abilities.uncloak(); }
    wait -= dt;
    reload -= dt;
    quiet -= dt;
    breaks = 0;
    if (spec && firing && wait <= 0) { wait = spec.every; volley(car, spec); }
    if (spec?.ball && bombing && reload <= 0) { reload = spec.ball.every; volley(car, spec.ball); }
    for (const shot of shots) {
      if (!shot.mesh.visible) continue;
      const p = shot.mesh.position, sp = shot.spec;
      shot.age += dt;
      if (sp.homing && shot.foe && shot.foe.hp > 0) {
        to.set(shot.foe.x, shot.foe.y + 5, shot.foe.z).sub(p).setLength(shot.v.length());
        shot.v.lerp(to, Math.min(1, sp.homing * dt));
      }
      if (shot.drop) shot.v.y -= sp.gravity * dt;
      const steps = Math.max(1, Math.ceil((shot.v.length() * dt) / 4));
      for (let k = 0; k < steps; k++) {
        p.addScaledVector(shot.v, dt / steps);
        if (strikes(shot)) { burstAt(p, sp, shot.mesh.material.color.getHex()); shot.mesh.visible = false; break; }
      }
      if (sp.big) shot.mesh.scale.setScalar(sp.size * (1 + 0.18 * Math.sin(shot.age * 30)));
      if (sp.wobble) p.y += Math.sin(shot.age * 9) * sp.wobble * dt;
      if (sp.shape === rocket || sp.shape === beam) shot.mesh.lookAt(to.copy(p).add(shot.v));
      if (sp.shape === stud) shot.mesh.rotation.z += dt * 20;
      if (sp.trail && (shot.trail -= dt) <= 0) { shot.trail = 0.05; puff(p, sp.trail, sp.size * 0.8, 4, 0.4); }
      if (sp.grow) shot.mesh.scale.setScalar(sp.size * (0.3 + shot.age * sp.grow));
      if (shot.mesh.visible && shot.age > (sp.life || LIFE)) {
        if (sp.big) burstAt(p, sp, shot.mesh.material.color.getHex());
        shot.mesh.visible = false;
      }
    }
    for (const b of bits) {
      if (!b.mesh.visible) continue;
      b.age += dt;
      if (b.age >= b.life) { b.mesh.visible = false; continue; }
      b.mesh.position.addScaledVector(b.v, dt);
      b.mesh.scale.setScalar(b.size * (1 - b.age / b.life));
    }
  }

  // Where the live shots are, for things like the ducks at sea.
  const hits = () => shots.filter((q) => q.mesh.visible && q.mesh.position.y < 12).map((q) => ({ x: q.mesh.position.x, z: q.mesh.position.z, r: q.spec.reach }));

  return { update, hits, cloak };
}
