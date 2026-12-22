import * as THREE from 'three';
import { createColorMaterial } from '../../gfx/LegoMaterials.js';
import { note, FX } from '../../fx/Sound.js';

// Police Interceptor Pursuit: bump the runaway car until it can't go on. The action button sends
// out a siren pulse that slows it. ctx comes from Missions.js.

const SPEED = 22, FAR = 150, EMP_FOR = 3, EMP_WAIT = 8;

export function startPolice(ctx, s) {
  const { group, spot, vehicle, figure, target, done, goal, gauge, lit, input, burst, world, show, speak } = ctx;
  const first = spot(s, 45, 70);
  const robber = vehicle('red', 'black', first.x, first.z, Math.atan2(first.ux, first.uz));
  figure(robber, 0x1b1d22, 0, -4);
  // It drives the loop it started on.
  const loop = world.lanes.find((l) => l.some(([x, z], i) => {
    const [nx, nz] = l[(i + 1) % l.length];
    return Math.abs(Math.hypot(first.x - x, first.z - z) + Math.hypot(nx - first.x, nz - first.z) - Math.hypot(nx - x, nz - z)) < 0.1;
  })) || world.lanes[0];
  let next = 0, best = Infinity;
  loop.forEach(([x, z], i) => {
    const d = Math.hypot(x - first.x, z - first.z);
    if ((x - first.x) * first.ux + (z - first.z) * first.uz > 1 && d < best) { best = d; next = i; }
  });

  // Flashing lights over the police car, the siren pulse ring and the smoke.
  const lights = group(0, 0);
  const bulb = new THREE.SphereGeometry(1, 8, 6);
  const red = new THREE.MeshBasicMaterial({ color: 0xff2030 }), blue = new THREE.MeshBasicMaterial({ color: 0x2060ff });
  lights.add(new THREE.Mesh(bulb, red), new THREE.Mesh(bulb, blue));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.08, 6, 32).rotateX(Math.PI / 2), blue);
  ring.visible = false;
  group(0, 0).add(ring);
  const smoke = group(0, 0);
  const puff = new THREE.SphereGeometry(1.4, 8, 6), grey = createColorMaterial(0xd9d9d9);

  const road = { x: first.x, z: first.z };   // where it is on the road, before swerving
  let hp = 100, clock = 0, hit = 0, emp = 0, wait = 0, spin = 0, pressed = true;
  show(0, 1);
  gauge('hp', 1);
  target(robber.position);
  FX.siren(3);

  return (dt, car) => {
    clock += dt;
    hit -= dt;
    emp -= dt;
    wait -= dt;
    lights.children.forEach((m, i) => {
      const side = i ? 1.6 : -1.6;
      m.position.set(car.x + Math.cos(car.heading) * side, car.y + 9, car.z - Math.sin(car.heading) * side);
      m.visible = Math.floor(clock * 6) % 2 === i;
    });

    if (spin) {   // beaten: spin to a stop in a cloud of smoke
      spin += dt;
      robber.rotation.y += dt * Math.max(0, 12 - spin * 5);
      if (smoke.children.length < 30) {
        const m = new THREE.Mesh(puff, grey);
        m.position.set(robber.position.x + Math.random() * 6 - 3, 2, robber.position.z + Math.random() * 6 - 3);
        smoke.add(m);
      }
      smoke.children.forEach((m) => { m.position.y += dt * 6; });
      if (spin > 3) done('police', 'Busted! You caught him.', 'BUSTED!');
      return;
    }

    if (input.action && !pressed && wait <= 0) {
      emp = EMP_FOR;
      wait = EMP_WAIT;
      ring.visible = true;
      ring.position.set(car.x, car.y + 3, car.z);
      note(200, 0, 0.7, 'sine', 0.12, 1400);
    }
    pressed = input.action;
    if (ring.visible) {
      const r = (EMP_WAIT - wait) * 60;
      ring.scale.setScalar(r + 1);
      ring.visible = r < 70;
    }

    const away = Math.hypot(robber.position.x - car.x, robber.position.z - car.z);
    // Far ahead it dawdles, so it can always be caught.
    const speed = SPEED * (emp > 0 ? 0.5 : 1) * (away > FAR ? 0.4 : 1);
    const [x, z] = loop[next], dx = x - road.x, dz = z - road.z, d = Math.hypot(dx, dz);
    if (d < 2) next = (next + 1) % loop.length;
    else {
      road.x += (dx / d) * speed * dt;
      road.z += (dz / d) * speed * dt;
      const swerve = Math.sin(clock * 2.2) * 3.5;
      robber.position.set(road.x + (dz / d) * swerve, 0, road.z - (dx / d) * swerve);
      robber.rotation.y = Math.atan2(dx, dz) + Math.cos(clock * 2.2) * 0.25;
    }

    if (away < 11 && hit <= 0 && car.y < 8 && Math.abs(car.speed) > 6) {
      hp = Math.max(0, hp - Math.min(34, Math.round(Math.abs(car.speed) * 0.8)));
      hit = 1.2;
      burst.shatter(Array.from({ length: 10 }, (_, i) => ({ x: robber.position.x + (i % 3) - 1, y: 3, z: robber.position.z, w: 1, h: 0.6, d: 1, color: i % 2 ? 0x1b1d22 : 0xf2cd37 })),
        Math.sin(car.heading) * car.speed, Math.cos(car.heading) * car.speed);
      note(90, 0, 0.3, 'square', 0.14, 50);
      car.speed *= -0.25;   // bounce off, ready for another go
      gauge('hp', hp / 100);
      if (!hp) spin = 0.01;
      else if (hp < 40) speak('One more bump!');
    }
    lit(wait <= 0 && away < 60);
    goal(away > FAR ? `TOO FAR! ${Math.round(away)}` : `CATCH THE ROBBER · ${Math.round(away)}`);
  };
}
