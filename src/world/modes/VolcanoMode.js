import * as THREE from 'three';
import { note } from '../../fx/Sound.js';
import { SITES } from '../Sites.js';

// Volcano Disaster Escape: drive from the volcano to the safe flag, picking up people on the way, while brick meteors fall and the
// road cracks. A bump only slows the car. ctx comes from Missions.js.

const LEGS = 3, METEORS = 6, EVERY = 1.1, FALL = 1.9, HIGH = 70;

export function startVolcano(ctx, s) {
  const { group, box, spot, figure, target, show, done, speak, world, burst, jumpTo } = ctx;
  const site = SITES.find((p) => p.kind === 'volcano');
  const peak = { x: site.x + 36, z: site.z };
  jumpTo(world.roadPoint(site.x - 92, site.z));
  const away = (p) => Math.hypot(p.x - peak.x, p.z - peak.z);
  const lava = new THREE.MeshBasicMaterial({ color: 0xff5a14 }), hot = new THREE.MeshBasicMaterial({ color: 0xffd23a });

  // The way out: each stop further from the volcano, with a cracked road before it.
  const route = [], cracks = [];
  let from = s;
  for (let i = 0; i < LEGS; i++) {
    const before = away(from);
    const stop = spot(from, 100, 150, (p) => away(p) > before + 60);
    const crack = spot(from, 40, 70, (p) => away(p) > before + 20 && Math.hypot(p.x - stop.x, p.z - stop.z) > 30);
    const g = group(crack.x, crack.z, Math.atan2(crack.ux, crack.uz));
    for (let k = 0; k < 8; k++) box(g, 0, -10.5 + k * 3, 0, (k % 2) * 2 - 1, 3.4, 0.6, 2.2).material = k % 3 ? lava : hot;
    cracks.push({ x: crack.x, z: crack.z, ux: crack.ux, uz: crack.uz, rest: 0 });
    route.push(stop);
    from = stop;
  }
  // Set off facing the way out.
  const road = world.roadPoint(s.x, s.z), out = Math.atan2(route[0].x - road.x, route[0].z - road.z);
  jumpTo({ x: road.x, z: road.z, heading: Math.cos(out - road.heading) < 0 ? road.heading + Math.PI : road.heading });
  // The safe place: a flag, a green mat and people waving.
  const safe = route[LEGS - 1], camp = group(safe.x + safe.uz * 13, safe.z - safe.ux * 13);
  box(camp, 0x9aa0a6, 0, 0, 0, 1, 18, 1);
  box(camp, 0x287f46, 3.5, 13, 0, 6, 4.5, 0.6);
  box(camp, 0xf4f4f4, 3.5, 14.5, 0, 1.2, 1.6, 0.8);
  const crowd = [-4, 0, 4].map((x, i) => {
    const g = group(camp.position.x + x, camp.position.z + 4);
    figure(g, [0x0055bf, 0xe4509a, 0xfe8a18][i]);
    return g;
  });

  // Someone waits at each stop on the way, then rides along on the roof.
  const riders = route.slice(0, -1).map((p, i) => {
    const g = group(p.x, p.z);
    figure(g, [0xc91a09, 0x8a3fc0][i]);
    return { g, on: false };
  });

  const rock = new THREE.DodecahedronGeometry(2.6), ring = new THREE.RingGeometry(3.6, 5.4, 20).rotateX(-Math.PI / 2);
  const warn = new THREE.MeshBasicMaterial({ color: 0xff2a1a, transparent: true, opacity: 0.85 });
  const sky = group(0, 0);
  const meteors = Array.from({ length: METEORS }, () => {
    const m = new THREE.Mesh(rock, lava), tail = new THREE.Mesh(rock, hot), mark = new THREE.Mesh(ring, warn);
    tail.scale.set(0.6, 1.8, 0.6);
    tail.position.y = 4;
    m.add(tail);
    m.visible = mark.visible = false;
    sky.add(m, mark);
    return { m, mark, t: -1 };
  });

  const bump = (car) => {
    car.speed *= 0.35;
    if (!car.airborne) Object.assign(car, { airborne: true, vy: 16, airtime: 0, y: car.y + 0.5 });
  };
  let leg = 0, wait = 1.5, clock = 0;
  show(0, LEGS);
  target(route[0]);

  return (dt, car) => {
    clock += dt;
    wait -= dt;
    const free = meteors.find((m) => m.t < 0);
    if (wait <= 0 && free) {
      wait = EVERY;
      const ahead = 14 + Math.random() * 34, aside = (Math.random() - 0.5) * 24;
      const fx = Math.sin(car.heading), fz = Math.cos(car.heading);
      free.t = 0;
      free.mark.position.set(car.x + fx * ahead + fz * aside, 0.7, car.z + fz * ahead - fx * aside);
      free.mark.visible = free.m.visible = true;
      note(1200, 0, FALL * 0.6, 'sine', 0.04, 300);
    }
    for (const r of meteors) {
      if (r.t < 0) continue;
      const u = Math.min(1, (r.t += dt) / FALL), at = r.mark.position;
      r.m.position.set(at.x, HIGH * (1 - u) + 1, at.z);
      r.m.rotation.y = r.t * 5;
      r.mark.scale.setScalar(1 + Math.sin(clock * 12) * 0.15);
      if (u < 1) continue;
      r.t = -1;
      r.m.visible = r.mark.visible = false;
      burst.shatter(Array.from({ length: 8 }, (_, i) => ({ x: at.x + Math.random() * 4 - 2, y: 2, z: at.z + Math.random() * 4 - 2, w: 1.6, h: 1, d: 1.6, color: i % 2 ? 0xff7a00 : 0x3a3a3a })), 0, 0);
      note(70, 0, 0.35, 'sawtooth', 0.1, 35);
      if (car.y < 6 && Math.hypot(at.x - car.x, at.z - car.z) < 6) bump(car);
    }
    for (const c of cracks) {
      c.rest -= dt;
      const dx = car.x - c.x, dz = car.z - c.z;
      if (c.rest <= 0 && car.y < 2 && Math.abs(dx * c.ux + dz * c.uz) < 3 && Math.abs(dx * c.uz - dz * c.ux) < 12) {
        c.rest = 2;
        bump(car);
        note(120, 0, 0.3, 'square', 0.08, 60);
      }
    }
    crowd.forEach((g, i) => { g.position.y = Math.abs(Math.sin(clock * 5 + i)) * 1.2; });
    riders.forEach((r, i) => {
      if (!r.on) { r.g.position.y = Math.abs(Math.sin(clock * 7 + i)); return; }
      r.g.position.set(car.x + (i - 0.5) * 2.4 * Math.cos(car.heading), car.y + 7, car.z - (i - 0.5) * 2.4 * Math.sin(car.heading));
      r.g.rotation.y = car.heading;
      r.g.scale.setScalar(0.6);
    });
    const next = route[leg];
    if (Math.hypot(next.x - car.x, next.z - car.z) > 16 || car.y > 14) return;
    [659, 988].forEach((f, i) => note(f, i * 0.1, 0.15, 'triangle', 0.12));
    if (riders[leg]) riders[leg].on = true;
    show(++leg, LEGS);
    if (leg < LEGS) {
      target(route[leg]);
      speak(leg === 1 ? 'Hop in! Keep going!' : 'One more. To the flag!');
      return;
    }
    target(null);
    meteors.forEach((r) => { r.t = -1; r.m.visible = r.mark.visible = false; });
    riders.forEach((r, i) => { r.on = false; r.g.position.set(safe.x + safe.uz * 8, 0, safe.z - safe.ux * 8 + i * 4); r.g.scale.setScalar(1); });
    done('volcano', 'Phew! Everyone is safe.', 'YOU ESCAPED!');
  };
}
