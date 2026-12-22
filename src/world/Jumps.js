import * as THREE from 'three';
import { createKit, S } from '../gfx/Kit.js';

// Big-air stunt ramps: drive on, get a speed boost, fly through a fire hoop with explosions.
// dir is [dx, dz], always along an axis. (x, z) is where the ramp starts at road level.
const LEN = 40, H = 14, HALF_W = 8, GRAVITY = 36, SPEED = 70;
const LANDING = 260;   // ground kept clear beyond the lip

export const JUMPS = [
  { name: 'AIRPORT', x: -340, z: 480, dir: [1, 0], vy: 44 },
  { name: 'T-REX', x: -420, z: -420, dir: [-1, 0], vy: 46 },
  { name: 'LONG NECK', x: -400, z: -570, dir: [-1, 0], vy: 52 },
  { name: 'PYRAMID', x: -150, z: -450, dir: [1, 0], vy: 46 },
  { name: 'BIG TOWER', x: 150, z: -600, dir: [1, 0], vy: 60 },
  { name: 'CASTLE', x: 450, z: -420, dir: [1, 0], vy: 50 },
  { name: 'SHIP', x: -300, z: 120, dir: [-1, 0], vy: 44 },
  { name: 'JUMBO', x: 420, z: 480, dir: [-1, 0], vy: 50 },
  { name: 'BIG WHEEL', x: 820, z: 0, dir: [1, 0], vy: 50 },
  { name: 'ROCKET', x: -300, z: 900, dir: [1, 0], vy: 60 },
  { name: 'SNOWMAN', x: 300, z: 900, dir: [1, 0], vy: 48 },
  { name: 'VOLCANO', x: -820, z: 0, dir: [-1, 0], vy: 50 },
].map((j) => ({ ...j, len: LEN, height: H, gravity: GRAVITY, speed: SPEED, heading: Math.atan2(j.dir[0], j.dir[1]) }));

// Distance along the ramp (u) and across it (v).
export const local = (j, x, z) => ({
  u: (x - j.x) * j.dir[0] + (z - j.z) * j.dir[1],
  v: (x - j.x) * j.dir[1] - (z - j.z) * j.dir[0],
});
const at = (j, u, v = 0) => [j.x + j.dir[0] * u + j.dir[1] * v, j.z + j.dir[1] * u - j.dir[0] * v];
// Height of the flight path, d units past the lip.
export const flight = (j, d) => j.height + (j.vy * d) / j.speed - (j.gravity * d * d) / (2 * j.speed * j.speed);
export const apex = (j) => (j.vy * j.speed) / j.gravity;

// True when a w x d footprint at (x, z) would sit in a ramp's run-up, flight path or landing.
export function inJumpLane(x, z, w, d) {
  const pad = Math.max(w, d) / 2;
  return JUMPS.some((j) => {
    const { u, v } = local(j, x, z);
    return u > -60 - pad && u < j.len + LANDING + pad && Math.abs(v) < 16 + pad;
  });
}

export function rampAt(x, z) {
  for (const j of JUMPS) {
    const { u, v } = local(j, x, z);
    if (u >= 0 && u <= j.len && Math.abs(v) <= HALF_W) return { jump: j, u, v, y: (u / j.len) * j.height };
  }
  return null;
}

export function createJumps(scene, colliders) {
  const hoops = [];
  const wall = (j, u0, u1, v0, v1, top) => {
    const [ax, az] = at(j, u0, v0), [bx, bz] = at(j, u1, v1);
    colliders.push({ minX: Math.min(ax, bx), maxX: Math.max(ax, bx), minZ: Math.min(az, bz), maxZ: Math.max(az, bz), top, wall: true });
  };
  const fireMats = [0xff5a00, 0xffc400].map((c) => new THREE.MeshBasicMaterial({ color: c }));
  const tongue = new THREE.ConeGeometry(1.4, 4.5, 7);

  JUMPS.forEach((j) => {
    const kit = createKit();
    const pitch = Math.atan(j.height / j.len), run = Math.hypot(j.len, j.height);
    const alongX = j.dir[0] !== 0;
    // Tilted deck, chunky side supports, and white chevrons pointing up the ramp.
    const [mx, mz] = at(j, j.len / 2);
    const tilt = alongX ? [0, 0, j.dir[0] * pitch] : [-j.dir[1] * pitch, 0, 0];
    kit.box('yellow', mx, j.height / 2 - 0.5, mz, alongX ? run : HALF_W * 2, 0.6, alongX ? HALF_W * 2 : run, ...tilt);
    for (let u = 2; u < j.len; u += 4) {
      const h = (u / j.len) * j.height;
      [-HALF_W, HALF_W].forEach((v) => {
        const [x, z] = at(j, u, v);
        kit.box((u - 2) % 8 ? 'blue' : 'yellow', x, 0, z, alongX ? 4 : 1.4, h + 0.8, alongX ? 1.4 : 4);
      });
      for (let v = -5; v <= 5; v += S) {
        const [x, z] = at(j, u - Math.abs(v) * 0.4, v);
        kit.stud(Math.floor(u / 4) % 2 ? 'white' : 'yellow', x, ((u - Math.abs(v) * 0.4) / j.len) * j.height + 0.5, z, ...tilt);
      }
    }
    // Walls stop the car driving up through the sides or the back.
    for (let i = 1; i < 4; i++) {
      [-1, 1].forEach((s) => wall(j, (i * j.len) / 4, ((i + 1) * j.len) / 4, s * HALF_W, s * (HALF_W + 1), (i * j.height) / 4 - 0.5));
    }
    wall(j, j.len + 0.5, j.len + 1.5, -HALF_W, HALF_W, j.height - 2);

    // Fire hoop at the top of the flight.
    const d = apex(j), y = flight(j, d), R = 11;
    const [hx, hz] = at(j, j.len + d);
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      const [x, z] = at(j, j.len + d, Math.sin(a) * R);
      kit.box(i % 2 ? 'orange' : 'red', x, y + Math.cos(a) * R - 1.1, z, 2.2, 2.2, 2.2, alongX ? a : 0, 0, alongX ? 0 : -a);
    }
    [-1, 1].forEach((s) => {
      const [x, z] = at(j, j.len + d, s * R);
      kit.cyl('grey', x, y / 2, z, 0.8, y);
    });
    const flames = new THREE.Group();
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      const m = new THREE.Mesh(tongue, fireMats[i % 2]);
      const [x, z] = at(j, j.len + d, Math.sin(a) * (R + 2.6));
      m.position.set(x, y + Math.cos(a) * (R + 2.6), z);
      m.rotation.set(alongX ? a : 0, 0, alongX ? 0 : -a);
      flames.add(m);
    }
    scene.add(flames);
    hoops.push({ flames, x: hx, z: hz });

    const before = scene.children.length;
    kit.build(scene);
    scene.children.slice(before).forEach((m) => { m.userData.debris = true; });   // ramps never smash
  });

  // Explosions to fly through: either side of the path, going off as the car arrives.
  const blasts = JUMPS.map((j) => [0.45, 1, 1.55].map((f, i) => ({ d: apex(j) * f, side: i === 1 ? 0 : i ? 1 : -1 })));

  function update(time, car, effects, party) {
    hoops.forEach((h, i) => {
      h.flames.visible = Math.hypot(car.x - h.x, car.z - h.z) < 450;
      h.flames.children.forEach((m, k) => m.scale.setScalar(0.75 + 0.35 * Math.abs(Math.sin(time * 9 + k + i))));
    });
    const j = car.jump;
    if (!j) return;
    const d = local(j, car.x, car.z).u - j.len;
    const list = blasts[JUMPS.indexOf(j)];
    list.forEach((b) => {
      if (car.fired.has(b) || d < b.d) return;
      car.fired.add(b);
      const y = flight(j, b.d) - 4;
      (b.side ? [b.side] : [-1, 1]).forEach((s) => {
        const [x, z] = at(j, j.len + b.d + 8, s * 13);
        effects.explode(x, y, z, 60);
      });
      if (b.side === 0) party.celebrate(car.x, car.y, car.z, car.heading);
    });
  }

  // Where to put the car so a press of GO takes it over this jump.
  const startOf = (j) => { const [x, z] = at(j, -35); return { x, z, heading: j.heading }; };

  return { update, startOf };
}
