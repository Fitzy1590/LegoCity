import * as THREE from 'three';
import { createColorMaterial } from '../../gfx/LegoMaterials.js';
import { note } from '../../fx/Sound.js';

// BIG AIR: a stunt park far off the map, full of ramps that work from both ends. Fly through six
// prizes, then take the mega ramp through the rainbow ring. Ramp sizes, prizes and their places
// change every run. The ramps are added to world.groundAt while the mode runs. ctx comes from
// Missions.js.

const AT = { x: -17000, z: 0 };
const HALF_X = 125, SOUTH = -235, NORTH = 460;
const WIDE = 24, PRIZES = 6;
// height, half length (run up), upward speed off the top, colour
const SIZES = [{ h: 5, l: 18, up: 30, color: 0x4bb543 }, { h: 9, l: 24, up: 37, color: 0xf2cd37 }, { h: 14, l: 30, up: 44, color: 0xc91a09 }];
const MEGA = { z: 240, h: 24, l: 70, up: 62, speed: 42 };
const FLOAT = 45;   // taken off gravity in the air, for long floaty jumps (the car's own is 90)
const RAINBOW = [0xc91a09, 0xfe8a18, 0xf2cd37, 0x4bb543, 0x0055bf, 0x8a3fc0];
const shuffle = (list) => [...list].sort(() => Math.random() - 0.5);

export function startAir(ctx, s) {
  const { group, box, target, show, done, goal, speak, burst, jumpTo, world, onStop } = ctx;
  const home = { x: s.x, z: s.z };
  jumpTo({ x: AT.x, z: AT.z - 205, heading: 0 });

  // ---- ramps ----
  const sizes = shuffle([0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2]);
  const ramps = [];
  [-140, -55, 30, 115].forEach((z) => [-72, 0, 72].forEach((x) => ramps.push({ ...SIZES[sizes.pop()], x: AT.x + x, z: AT.z + z })));
  const mega = { ...MEGA, x: AT.x, z: AT.z + MEGA.z, color: 0x8a3fc0, one: true };
  ramps.push(mega);

  // A wedge (or two back to back) with white stripes up it.
  function build(r) {
    const shape = new THREE.Shape([[-r.l, 0], [0, r.h], [r.one ? 0.5 : r.l, 0]].map(([z, y]) => new THREE.Vector2(z, y)));
    const geo = new THREE.ExtrudeGeometry(shape, { depth: WIDE, bevelEnabled: false }).rotateY(-Math.PI / 2).translate(WIDE / 2, 0, 0);
    const g = group(r.x, r.z);
    g.add(new THREE.Mesh(geo, createColorMaterial(r.color)));
    box(g, 0x1b1d22, 0, r.h - 0.3, -0.6, WIDE, 0.8, 1.2);   // the edge you fly off
    const slope = Math.atan2(r.h, r.l), long = Math.hypot(r.h, r.l);
    for (const side of r.one ? [-1] : [-1, 1]) {
      [-WIDE / 2 + 1, 0, WIDE / 2 - 1].forEach((x) => {
        const stripe = box(g, 0xf4f4f4, x, 0, 0, 1.2, 0.3, long - 2);
        stripe.position.set(x, r.h / 2 + 0.2, side * r.l / 2);
        stripe.rotation.x = side * slope;
      });
    }
  }
  ramps.forEach(build);

  // The floor and the fence round it, with flags and balloons.
  const ground = group(AT.x, AT.z);
  box(ground, 0xc9894b, 0, 0, (SOUTH + NORTH) / 2, HALF_X * 2, 0.1, NORTH - SOUTH).castShadow = false;
  for (let z = SOUTH; z < NORTH; z += 20) [-HALF_X - 2, HALF_X + 2].forEach((x) => box(ground, (z / 20) % 2 ? 0xc91a09 : 0xf4f4f4, x, 0, z + 10, 3, 4, 20));
  for (let x = -HALF_X; x < HALF_X; x += 20) [SOUTH - 2, NORTH + 2].forEach((z) => box(ground, (x / 20) % 2 ? 0x0055bf : 0xf4f4f4, x + 10, 0, z, 20, 4, 3));
  for (let z = SOUTH + 30; z < NORTH; z += 75) {
    [-HALF_X - 6, HALF_X + 6].forEach((x, i) => {
      box(ground, 0x9aa0a6, x, 0, z, 0.8, 16, 0.8);
      box(ground, RAINBOW[(Math.floor(z / 75) + i + 6) % 6], x, 15, z, 5, 5, 5);
    });
  }

  // ---- the prizes floating over the ramps ----
  const kind = shuffle(['STARS', 'BALLOONS', 'GEMS'])[0];
  const shape = {
    STARS: () => new THREE.ExtrudeGeometry(new THREE.Shape(Array.from({ length: 10 }, (_, i) => {
      const a = (i / 10) * Math.PI * 2, d = i % 2 ? 2 : 4.6;
      return new THREE.Vector2(Math.sin(a) * d, Math.cos(a) * d);
    })), { depth: 1.2, bevelEnabled: false }),
    BALLOONS: () => new THREE.SphereGeometry(3.4, 12, 10).scale(1, 1.25, 1),
    GEMS: () => new THREE.OctahedronGeometry(4),
  }[kind]();
  const prizes = shuffle(ramps.slice(0, 12)).slice(0, PRIZES).map((r, i) => {
    const m = new THREE.Mesh(shape, createColorMaterial(kind === 'STARS' ? 0xf2cd37 : RAINBOW[i]));
    m.position.set(r.x - AT.x, r.h + 11, r.z - AT.z);
    ground.add(m);
    return { r, m, got: false };
  });

  // The mega ring: a rainbow, out over the drop.
  const ring = group(mega.x, mega.z + 46);
  for (let k = 0; k < 18; k++) {
    const a = (k / 18) * Math.PI * 2;
    box(ring, RAINBOW[k % 6], Math.cos(a) * 17, 49 + Math.sin(a) * 17 - 3, 0, 6, 6, 3);
  }
  ring.visible = false;

  // ---- the ramps become solid ground ----
  const flat = world.groundAt, wet = world.isWater;
  const inside = (x, z) => Math.abs(x - AT.x) < HALF_X + 60 && z > AT.z + SOUTH - 60 && z < AT.z + NORTH + 60;
  const under = (x, z) => ramps.find((r) => Math.abs(x - r.x) < WIDE / 2 && z - r.z > -r.l && z - r.z <= (r.one ? 0 : r.l));
  let car = s;
  world.groundAt = (x, z) => {
    if (!inside(x, z)) return flat(x, z);
    const r = under(x, z);
    if (!r) return 0;
    const h = r.h * (1 - Math.abs(z - r.z) / r.l);
    return h > car.y + 3.5 ? 0 : h;   // meeting a ramp's side just drives through it
  };
  world.isWater = (x, z) => !inside(x, z) && wet(x, z);
  onStop((now) => {
    world.groundAt = flat;
    world.isWater = wet;
    if (inside(now.x, now.z)) jumpTo(world.roadPoint(home.x, home.z));
  });

  const confetti = (x, y, z, n = 24) => burst.shatter(Array.from({ length: n }, (_, i) => ({ x: x + Math.random() * 14 - 7, y: y + Math.random() * 8, z: z + Math.random() * 14 - 7, w: 1, h: 0.4, d: 1, color: RAINBOW[i % 6] })), 0, 0);

  let count = 0, from = null, flying = null, finish = 0, clock = 0;
  show(0, PRIZES + 1);
  goal(`JUMP FOR THE ${kind}`);
  speak(`Big air! Jump for the ${kind.toLowerCase()}.`);

  return (dt, now) => {
    car = now;
    clock += dt;
    // Bounce off the fence.
    const dx = car.x - AT.x, dz = car.z - AT.z;
    if (Math.abs(dx) > HALF_X - 6) { car.x = AT.x + Math.sign(dx) * (HALF_X - 6); if (Math.sin(car.heading) * dx > 0) car.heading = -car.heading; }
    if (dz < SOUTH + 8 || dz > NORTH - 8) {
      car.z = AT.z + (dz < 0 ? SOUTH + 8 : NORTH - 8);
      if (Math.cos(car.heading) * dz > 0) car.heading = Math.PI - car.heading;
    }

    // Going up a ramp: a little help, then a big launch off the top.
    const r = under(car.x, car.z);
    const up = !car.airborne && r && car.speed > 8 && Math.cos(car.heading) * (r.z - car.z) > 0 && car.y > 0.3;
    if (up) {
      from = r;
      car.speed = Math.max(car.speed, r.one ? r.speed : 36);
    } else if (car.airborne && from && !flying) {
      if (car.y > from.h * 0.6) {
        flying = from;
        car.vy = from.up;
        note(300, 0, 0.6, 'sine', 0.12, 1200);
      }
      from = null;
    } else if (!car.airborne) {
      from = null;
      car.launchVy = 0;   // no little hops down the far side
    }
    if (flying) {
      if (car.airborne) {
        car.vy += FLOAT * dt;
        if (flying.one) {   // steered through the ring, however crooked the run up was
          const k = Math.min(1, dt * 3);
          car.speed = flying.speed;
          car.x += (flying.x - car.x) * k;
          car.heading -= Math.atan2(Math.sin(car.heading), Math.cos(car.heading)) * k;
        }
      } else {
        confetti(car.x, 2, car.z, flying.one ? 48 : 12);
        note(110, 0, 0.3, 'sawtooth', 0.12, 55);
        if (flying.one && ring.visible) {
          finish = 0.001;
          show(PRIZES + 1, PRIZES + 1);
          goal('HOORAY!');
          [523, 659, 784, 1047, 784, 1047].forEach((f, i) => note(f, i * 0.12, 0.16, 'triangle', 0.13));
        }
        flying = null;
      }
    }

    for (const p of prizes) {
      if (p.got) continue;
      p.m.rotation.y = clock * 2.5;
      p.m.position.y = p.r.h + 11 + Math.sin(clock * 3 + p.r.x) * 1.2;
      if (!car.airborne || car.y < p.r.h * 0.5 || Math.hypot(p.r.x - car.x, p.r.z - car.z) > 17) continue;
      p.got = true;
      p.m.visible = false;
      confetti(p.r.x, p.r.h + 8, p.r.z);
      [880, 1175, 1568].forEach((f, i) => note(f, i * 0.07, 0.14, 'triangle', 0.12));
      show(++count, PRIZES + 1);
      if (count === PRIZES) {
        ring.visible = true;
        goal('NOW THE MEGA RAMP!');
        speak('Now the mega ramp! Fly through the rainbow.');
      }
    }

    if (finish) {
      finish += dt;
      if (finish > 2) done('air', 'What a jump!', 'SUPER JUMPER!');
      return;
    }
    // The arrow: the near end of the closest ramp with a prize, then straight up it.
    let next = mega;
    if (count < PRIZES) {
      // Ones behind count as twice as far, so there is less turning round.
      const cost = (r) => Math.hypot(r.x - car.x, r.z - car.z) * ((r.x - car.x) * Math.sin(car.heading) + (r.z - car.z) * Math.cos(car.heading) < 0 ? 2 : 1);
      next = prizes.filter((p) => !p.got).map((p) => p.r).sort((a, b) => cost(a) - cost(b))[0];
    }
    const side = next.one || car.z < next.z ? -1 : 1;
    // Straight at the top once roughly in front of it; otherwise round to a run-up first.
    const along = (car.z - next.z) * side, aside = Math.abs(car.x - next.x);
    const lined = along > 0 && aside < 8 + along * 0.45;
    target(car.airborne ? null : { x: next.x, z: next.z + (lined ? 0 : side * (next.l + 32)), y: next.h + 6, plain: true });
  };
}
