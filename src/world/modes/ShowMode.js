import * as THREE from 'three';
import { createKit } from '../../gfx/Kit.js';
import { note } from '../../fx/Sound.js';
import { MOMENTS } from '../../fx/Voices.js';

// Monster Truck Show: three ramps down the second airport's runway, each with a row of cars behind it and a
// ring of fire to fly through. Hit the ramp and the truck flies over; a short landing squashes what is left.
// Stacks of old cars between the jumps are there to crush. ctx comes from Missions.js.

const AT = [110, 260, 420];
const GAP = 6, HALF = 9, FLY = 30, GRAVITY = 90;   // GRAVITY matches Vehicle.js, which flies the truck
const CARS = ['red', 'blue', 'yellow', 'green', 'white', 'purple'];
const SHIRTS = ['red', 'yellow', 'blue', 'green', 'white', 'orange'];

export function startShow(ctx, s) {
  const { group, vehicle, show, done, target, world, burst, jumpTo } = ctx;
  const x0 = world.runway2.x + 30, z = world.runway2.z;   // the second airport: nothing parked on its strip
  jumpTo({ x: x0, z, heading: Math.PI / 2 });

  const build = (x, dz, fill) => {
    const g = group(x, z + dz), kit = createKit();
    fill(kit);
    kit.build(g);
    g.children.forEach((o) => { o.userData.debris = true; });
    return g;
  };
  // Stands full of fans down both sides.
  const flame = new THREE.ConeGeometry(1.4, 4, 6);
  const paint = [0xff3b14, 0xffd23a].map((color) => new THREE.MeshBasicMaterial({ color }));
  const stands = [-30, 30].map((side) => build(x0 + 230, side, (kit) => {
    const out = Math.sign(side);
    for (let row = 0; row < 3; row++) {
      const h = 1.5 + row * 2.2, d = out * row * 2.4;
      kit.box(row % 2 ? 'grey' : 'blue', 0, 0, d, 420, h, 2.4);
      for (let t = -206, i = row; t <= 206; t += 8, i += 5) {
        kit.box(SHIRTS[i % 6], t, h, d, 1.6, 2, 1.1);
        kit.cyl('yellow', t, h + 2.6, d, 0.75, 1.1);
      }
    }
  }));

  const rows = [3, 4, 5, 6, 7].sort(() => Math.random() - 0.5).slice(0, 3).sort();
  const flames = [];
  const jumps = AT.map((at, n) => {
    const cars = rows[n];
    const x = x0 + at;
    build(x, 0, (kit) => {
      for (let i = 0; i < 6; i++) kit.box(i % 2 ? 'yellow' : 'orange', -11 + i * 2, 0, 0, 2, 0.7 * (i + 1), HALF * 2);
    });
    const row = Array.from({ length: cars }, (_, i) => ({ x: x + 6 + i * GAP, g: vehicle('red', CARS[(i + cars) % 6], x + 6 + i * GAP, z, 0), flat: false }));
    // A ring of fire over the middle of the jump.
    const ring = group(x + 3 + cars * GAP / 2, z);
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2;
      const m = new THREE.Mesh(flame, paint[k % 2]);
      m.position.set(0, 13 + Math.cos(a) * 10, Math.sin(a) * 10);
      ring.add(m);
    }
    flames.push(ring);
    return { x, row, far: 6 + cars * GAP + 12, cleared: false };
  });

  // Old cars piled two high, off to one side of the run-up.
  const stacks = [60, 200, 360].map((at) => {
    const side = Math.random() < 0.5 ? -9 : 9;
    return [0, 1].map((h) => {
      const g = vehicle('red', CARS[Math.floor(Math.random() * 6)], x0 + at, z + side, Math.PI / 2);
      g.position.y = h * 2.6;
      return { x: x0 + at, z: z + side, g, flat: false };
    });
  }).flat();
  let count = 0, cheer = 0, finish = -1, flew = null, clock = 0;
  show(0, jumps.length);
  return (dt, car) => {
    clock += dt;
    flames.forEach((r) => r.children.forEach((m, i) => m.scale.setScalar(1 + Math.sin(clock * 9 + i * 2) * 0.25)));
    for (const c of stacks) {
      if (c.flat || car.y > 6 || Math.hypot(car.x - c.x, car.z - c.z) > 8) continue;
      c.flat = true;
      c.g.scale.y *= 0.3;
      c.g.position.y *= 0.3;
      note(120, 0, 0.2, 'sawtooth', 0.12, 50);
      burst.shatter(Array.from({ length: 10 }, (_, i) => ({ x: c.x + Math.random() * 4 - 2, y: 3, z: c.z + Math.random() * 4 - 2, w: 1, h: 0.6, d: 1, color: [0xc91a09, 0xf2cd37, 0x9aa0a6][i % 3] })), 0, 0);
    }
    const next = jumps.find((j) => !j.cleared);
    // Past a ramp without flying it: point back down the strip for another run.
    // No beacon close up or in the air: the camera would fly through it.
    const past = next && car.x > next.x - 2;
    target(next && !car.airborne && (past || next.x - car.x > 50) ? { x: past ? next.x - 60 : next.x - 6, z } : null);
    if (next && !car.airborne && car.x > next.x - 14 && car.x < next.x - 2 && Math.abs(car.z - z) < HALF + 3 &&
        Math.sin(car.heading) > 0.7 && car.speed > 8) {
      car.speed = Math.max(car.speed, FLY);
      car.airborne = true;
      car.airtime = 0;
      car.y += 0.6;
      car.vy = (GRAVITY * next.far) / (2 * car.speed);
      flew = next;
      MOMENTS.swoosh();
    }
    if (flew && !car.airborne) {
      flew.cleared = true;
      flew = null;
      show(++count, jumps.length);
      cheer = 2.5;
      MOMENTS.fanfare();
      burst.shatter(Array.from({ length: 40 }, (_, i) => ({ x: car.x + Math.random() * 16 - 8, y: 10 + Math.random() * 8, z: z + Math.random() * 20 - 10, w: 0.8, h: 0.4, d: 0.8, color: [0xc91a09, 0xf2cd37, 0x0055bf, 0x39ff88][i % 4] })), 0, 0);
      if (count === jumps.length) finish = 1.2;
    }
    // A monster truck drives over whatever it touches.
    if (car.y < 5) for (const j of jumps) for (const c of j.row) {
      if (c.flat || Math.abs(car.x - c.x) > 5 || Math.abs(car.z - z) > 10) continue;
      c.flat = true;
      c.g.scale.y *= 0.3;
      note(120, 0, 0.18, 'sawtooth', 0.12, 50);
    }
    cheer = Math.max(0, cheer - dt);
    stands.forEach((g, i) => { g.position.y = cheer ? Math.abs(Math.sin(cheer * 12 + i)) * 1.5 : 0; });
    if (finish > 0 && (finish -= dt) <= 0) done('show', 'What a show.', 'SUPER SHOW!');
  };
}
