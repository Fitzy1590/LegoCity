import * as THREE from 'three';
import { note } from '../../fx/Sound.js';
import { crumble } from '../../fx/Engine.js';

// Construction Demolition: knock down the brick buildings (towers, walls, pyramids, then a huge castle) with a swinging wrecking ball. The people
// run clear first, and the towers are only here while the mode runs. ctx comes from Missions.js.

// Each shape lists its bricks as [x, floor, z], in brick widths.
const grid = (xs, floors, zs) => xs.flatMap((x) => Array.from({ length: floors }, (_, f) => zs.map((z) => [x, f, z])).flat());
const SHAPES = [
  grid([-0.5, 0.5], 9, [-0.5, 0.5]),                                     // tower
  grid([-2.5, -1.5, -0.5, 0.5, 1.5, 2.5], 5, [0]),                       // wall
  [...grid([-1.5, -0.5, 0.5, 1.5], 1, [-0.5, 0.5]), ...[-1, 0, 1].flatMap((x) => [[x, 1, -0.5], [x, 1, 0.5]]), [-0.5, 2, 0], [0.5, 2, 0], [0, 3, 0]],   // pyramid
];
const CASTLE = [...grid([-2, 2], 9, [-2, 2]), ...grid([-1, 0, 1], 5, [-2, 2]), ...grid([-2, 2], 5, [-1, 0, 1])];
const BALL = 3.4, HANG = 13, AHEAD = 13;
const COLORS = [0xc91a09, 0xf2cd37, 0x0055bf, 0x287f46, 0xfe8a18];

export function startDemolition(ctx, s) {
  const { group, box, spot, figure, target, show, done, lit, claim, goal, speak } = ctx;
  // Every brick is one instance, so the lot is a single draw.
  const plans = [...SHAPES, SHAPES[Math.floor(Math.random() * 3)]].sort(() => Math.random() - 0.5);
  plans.push(CASTLE);
  const TOWERS = plans.length;
  const bricks = new THREE.InstancedMesh(new THREE.BoxGeometry(3.9, 2.6, 3.9), new THREE.MeshStandardMaterial({ roughness: 0.25 }), plans.reduce((n, p) => n + p.length, 0));
  bricks.userData.debris = true;
  bricks.frustumCulled = false;
  group(0, 0).add(bricks);
  const dummy = new THREE.Object3D(), tint = new THREE.Color();
  const parts = [];
  function write(i) {
    const p = parts[i];
    dummy.position.set(p.x, p.y, p.z);
    dummy.rotation.set(p.rx, 0, p.rz);
    dummy.updateMatrix();
    bricks.setMatrixAt(i, dummy.matrix);
  }

  const towers = [];
  let from = s;
  for (let t = 0; t < TOWERS; t++) {
    const road = spot(from, 55, 95, (p) => towers.every((o) => Math.hypot(p.x - o.x, p.z - o.z) > 45));
    const first = parts.length;
    for (const [dx, f, dz] of plans[t]) {
      parts.push({ x: road.x + dx * 4, y: 1.3 + f * 2.7, z: road.z + dz * 4, rx: 0, rz: 0, vx: 0, vy: 0, vz: 0, moving: false });
      bricks.setColorAt(parts.length - 1, tint.setHex(COLORS[(t + f) % COLORS.length]));
      write(parts.length - 1);
    }
    const people = [-1, 1].map((side) => {
      const g = group(road.x + road.uz * 7 * side, road.z - road.ux * 7 * side);
      figure(g, 0xfe8a18);
      return { g, dx: road.uz * side, dz: -road.ux * side, gone: 0 };
    });
    const wide = Math.max(...plans[t].map(([dx, , dz]) => Math.hypot(dx, dz))) * 4;
    towers.push({ x: road.x, z: road.z, first, count: plans[t].length, wide, people, down: false });
    from = road;
  }

  // The ball hangs from a short crane arm in front of the vehicle.
  const ball = new THREE.Mesh(new THREE.SphereGeometry(BALL, 16, 12), new THREE.MeshStandardMaterial({ color: 0x2b2e33, roughness: 0.35, metalness: 0.4 }));
  const rig = group(0, 0);
  rig.add(ball);
  const chain = box(rig, 0x9aa0a6, 0, 0, 0, 0.6, 1, 0.6), arm = box(rig, 0xf2cd37, 0, 0, 0, 1.2, 1.2, 1);
  const rope = new THREE.Vector3();
  // Swing: offset sideways (a) and forwards (b) from the arm's tip, each a little pendulum.
  let a = 0, va = 0, b = 0, vb = 0, lastSpeed = s.speed, lastHeading = s.heading, side = 1, rest = 0;
  claim('action', 'SWING', () => {
    if (rest > 0) return;
    rest = 0.6;
    va += 34 * (side = -side);
    note(90, 0, 0.5, 'sawtooth', 0.09, 180);
  });

  let knocked = 0, count = 0;
  const falling = () => parts.some((p) => p.moving);
  show(0, TOWERS);
  target(towers[0]);

  function topple(tower, px, pz) {
    tower.down = true;
    for (let i = tower.first; i < tower.first + tower.count; i++) {
      const p = parts[i], high = p.y / 8;
      const dx = p.x - px, dz = p.z - pz, d = Math.hypot(dx, dz) || 1;
      Object.assign(p, { moving: true, vx: (dx / d) * (6 + high * 5 + Math.random() * 7), vz: (dz / d) * (6 + high * 5 + Math.random() * 7), vy: Math.random() * 14, spin: (Math.random() - 0.5) * 9 });
    }
    knocked += tower.count;
    crumble();
    note(60, 0, 0.6, 'sawtooth', 0.12, 35);
    goal(`SMASH! ${knocked}`);
    show(++count, TOWERS);
    if (count === TOWERS - 1 && !towers[TOWERS - 1].down) speak('Now the big castle!');
  }

  return (dt, car) => {
    rest -= dt;
    const fx = Math.sin(car.heading), fz = Math.cos(car.heading);
    const turned = Math.atan2(Math.sin(car.heading - lastHeading), Math.cos(car.heading - lastHeading));
    // Braking throws the ball on, turning throws it out to the side.
    vb -= (car.speed - lastSpeed) * 0.7;
    va += turned * car.speed * 0.6;
    lastSpeed = car.speed;
    lastHeading = car.heading;
    va = (va - a * 14 * dt) * (1 - 0.8 * dt);
    vb = (vb - b * 14 * dt) * (1 - 0.8 * dt);
    a = Math.max(-11, Math.min(11, a + va * dt));
    b = Math.max(-8, Math.min(8, b + vb * dt));
    const tipX = car.x + fx * AHEAD, tipZ = car.z + fz * AHEAD, top = car.y + HANG + 3;
    ball.position.set(tipX + fz * a + fx * b, car.y + 4 + (a * a + b * b) * 0.03, tipZ - fx * a + fz * b);
    chain.position.set((tipX + ball.position.x) / 2, (top + ball.position.y) / 2, (tipZ + ball.position.z) / 2);
    rope.set(tipX - ball.position.x, top - ball.position.y, tipZ - ball.position.z);
    chain.scale.y = rope.length();
    chain.quaternion.setFromUnitVectors(THREE.Object3D.DEFAULT_UP, rope.normalize());
    arm.position.set(car.x + fx * AHEAD / 2, top, car.z + fz * AHEAD / 2);
    arm.rotation.y = car.heading;
    arm.scale.z = AHEAD;

    let close = false;
    for (const tower of towers) {
      const away = Math.hypot(tower.x - car.x, tower.z - car.z);
      for (const person of tower.people) {   // people step well clear as the crane comes
        if (away > 55 || person.gone >= 14) continue;
        const step = Math.min(14 - person.gone, dt * 16);
        person.gone += step;
        person.g.position.x += person.dx * step;
        person.g.position.z += person.dz * step;
        person.g.position.y = Math.abs(Math.sin(person.gone * 1.4)) * 0.8;
      }
      if (tower.down) continue;
      close ||= away < 30;
      const hit = Math.hypot(tower.x - ball.position.x, tower.z - ball.position.z) < BALL + 2 + tower.wide && car.y < 12;
      if (hit || away < 4 + tower.wide) topple(tower, hit ? ball.position.x : car.x, hit ? ball.position.z : car.z);
    }
    lit(close && rest <= 0);

    if (falling()) {
      parts.forEach((p, i) => {
        if (!p.moving) return;
        p.vy -= 55 * dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        p.rx += p.spin * dt; p.rz += p.spin * 0.6 * dt;
        if (p.y < 1.3) {
          p.y = 1.3;
          p.vy *= -0.25; p.vx *= 0.6; p.vz *= 0.6; p.spin *= 0.5;
          if (Math.hypot(p.vx, p.vy, p.vz) < 2) p.moving = false;
        }
        write(i);
      });
      bricks.instanceMatrix.needsUpdate = true;
    }

    const left = towers.filter((t) => !t.down);
    const next = (left.length > 1 ? left.slice(0, -1) : left).sort((p, q) => Math.hypot(p.x - car.x, p.z - car.z) - Math.hypot(q.x - car.x, q.z - car.z))[0];
    target(next || null);
    if (!next) {
      lit(false);
      done('demolish', `Crash! You knocked down ${knocked} bricks.`, 'DEMOLITION CHAMPION!');
    }
  };
}
