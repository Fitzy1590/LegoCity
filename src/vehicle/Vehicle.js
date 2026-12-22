import * as THREE from 'three';
import { createBrickBuilder, PLATE_H } from '../gfx/BrickBuilder.js';

// Kinematic brick car: speed and heading on the ground, gravity for jumps.
// Collides with building boxes (only below their top) and reports crash and landing events.
// Loop mode: the car follows a vertical circle (world.loop) once it drives in at speed.
// Ring boost: crossing world.ring gives a short speed boost.
const MAX_SPEED = 40;     // units per second, forward
const MAX_REVERSE = 16;   // units per second, reverse
const BOOST_SPEED = 60;   // units per second with BOOST held or after the ring
const ACCEL = 30;
const FRICTION = 12;
const TURN_RATE = 2.2;    // radians per second at full speed
const RADIUS = 6;         // collision radius in world units
const GRAVITY = 90;
const RING_BOOST_TIME = 1.5;
const LOOP_MIN_SPEED = 25;   // speed needed to enter the loop
const LOOP_DROP_SPEED = 6;   // below this speed in the loop the car falls off

// Red brick car built from the brick kit. Faces +z (heading 0). Footprint about 2 x 4 studs.
function buildRedCar(group) {
  const kit = createBrickBuilder();
  // Chassis: 2 x 3 studs (x 16, z 24 units), top at y 12.8.
  kit.brick('red', 0, 3.2, 0, 2, 3);
  // Hood slope: high edge against the cabin (-z), low edge at the front (+z).
  kit.slope('red', 0, 12.8, 0.5, 2, 1, 6.4);
  // Bumper: dark plate at the front.
  kit.brick('road', 0, 3.2, 2, 2, 1, PLATE_H, { noStuds: true });
  // Cabin: yellow 2 x 2, base 12.8, top 22.4, with a roof plate.
  kit.brick('yellow', 0, 12.8, -1, 2, 2);
  kit.brick('yellow', 0, 22.4, -1, 2, 2, PLATE_H);
  // Glass: both cabin sides and the windscreen (faces at x +-8 and z 0).
  kit.windowPane(8, 17.6, -8, 12, 6, 'x', 1);
  kit.windowPane(-8, 17.6, -8, 12, 6, 'x', -1);
  kit.windowPane(0, 17.6, 0, 12, 6, 'z', 1);
  // Mudguards: red plates over each wheel.
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
    kit.brick('red', (sx * 9) / 8, 8, (sz * 7) / 8, 1, 2, PLATE_H);
  });
  // Exhaust tubes out of the back.
  kit.tube(-5, 5, -16, 1.5, 8);
  kit.tube(5, 5, -16, 1.5, 8);
  // Wheels: front and back axles.
  kit.wheel(-9, 4, -7);
  kit.wheel(9, 4, -7);
  kit.wheel(-9, 4, 7);
  kit.wheel(9, 4, 7);
  kit.build(group);
}

// Blue monster truck: big wheels, tall cabin. Same footprint and physics as the red car.
function buildMonster(group) {
  const kit = createBrickBuilder();
  kit.brick('blue', 0, 3.2, 0, 2, 4);
  kit.brick('yellow', 0, 12.8, -0.5, 2, 2);
  kit.brick('yellow', 0, 22.4, -0.5, 2, 2, PLATE_H);
  kit.windowPane(8, 17.6, -4, 12, 6, 'x', 1);
  kit.windowPane(-8, 17.6, -4, 12, 6, 'x', -1);
  kit.windowPane(0, 17.6, 4, 12, 6, 'z', 1);
  [[-11, -9], [11, -9], [-11, 9], [11, 9]].forEach(([x, z]) => kit.wheel(x, 8, z, 8, 5));
  kit.build(group);
}

// White and black police car with a roof light bar.
function buildPolice(group) {
  const kit = createBrickBuilder();
  kit.brick('road', 0, 3.2, 0, 2, 4);
  kit.brick('white', 0, 12.8, -0.5, 2, 2);
  kit.brick('white', 0, 22.4, -0.5, 2, 2, PLATE_H);
  kit.brick('blue', -0.5, 25.6, -0.5, 1, 1, PLATE_H);
  kit.brick('red', 0.5, 25.6, -0.5, 1, 1, PLATE_H);
  kit.windowPane(8, 17.6, -4, 12, 6, 'x', 1);
  kit.windowPane(-8, 17.6, -4, 12, 6, 'x', -1);
  kit.windowPane(0, 17.6, 4, 12, 6, 'z', 1);
  [[-9, -9], [9, -9], [-9, 9], [9, 9]].forEach(([x, z]) => kit.wheel(x, 4, z));
  kit.build(group);
}

const BUILDERS = { red: buildRedCar, monster: buildMonster, police: buildPolice };

export function createVehicle(scene, type = 'red') {
  const group = new THREE.Group();
  scene.add(group);
  function setType(t) {
    group.clear();
    BUILDERS[t](group);
  }
  setType(type);

  // Per-frame events: crashed = impact speed (0 if none), landedAir = airtime in s (0 if none),
  // loopEntered = true on the frame the car enters the loop.
  const state = {
    x: 0, y: 0, z: 0, heading: 0, speed: 0,
    vy: 0, airborne: false, airtime: 0, launchVy: 0,
    crashed: 0, landedAir: 0,
    loop: null,           // { phi } while on the loop, else null
    loopEntered: false,
    ringTimer: 0,
    prevX: 0,
  };

  const up = new THREE.Vector3();
  const fwd = new THREE.Vector3();
  const right = new THREE.Vector3();
  const basis = new THREE.Matrix4();

  function collide(colliders) {
    state.crashed = 0;
    for (const c of colliders) {
      if (state.y >= c.top) continue;
      const nx = Math.max(c.minX, Math.min(state.x, c.maxX));
      const nz = Math.max(c.minZ, Math.min(state.z, c.maxZ));
      const dx = state.x - nx, dz = state.z - nz;
      const d2 = dx * dx + dz * dz;
      if (d2 >= RADIUS * RADIUS) continue;
      if (d2 > 1e-6) {
        const d = Math.sqrt(d2);
        const push = RADIUS - d;
        state.x += (dx / d) * push;
        state.z += (dz / d) * push;
      } else {
        // Centre inside the box: push out along the shortest axis.
        const cx = (c.minX + c.maxX) / 2, cz = (c.minZ + c.maxZ) / 2;
        const ox = (c.maxX - c.minX) / 2 + RADIUS - Math.abs(state.x - cx);
        const oz = (c.maxZ - c.minZ) / 2 + RADIUS - Math.abs(state.z - cz);
        if (ox < oz) state.x += (state.x >= cx ? 1 : -1) * ox;
        else state.z += (state.z >= cz ? 1 : -1) * oz;
      }
      const impact = Math.abs(state.speed);
      if (impact > state.crashed) state.crashed = impact;
      state.speed *= 0.3;
    }
  }

  // Put the car on the loop at angle phi: centre (cx, R) in the XY plane at z = cz.
  // Car up points at the loop centre; forward is the tangent of travel.
  function placeOnLoop(loop, phi) {
    const { cx, cz, R } = loop;
    state.x = cx + R * Math.sin(phi);
    state.y = R - R * Math.cos(phi);
    state.z = cz;
    fwd.set(Math.cos(phi), Math.sin(phi), 0);
    up.set(-Math.sin(phi), Math.cos(phi), 0);
    right.crossVectors(up, fwd);
    basis.makeBasis(right, up, fwd);
    group.quaternion.setFromRotationMatrix(basis);
    group.position.set(state.x, state.y, state.z);
  }

  function updateLoop(dt) {
    const loop = state.loop;
    const R = world.loop.R;
    if (state.speed < LOOP_DROP_SPEED) {
      // Lost too much speed on the loop: fall off where the car is.
      placeOnLoop(world.loop, loop.phi);
      state.loop = null;
      state.airborne = true;
      state.vy = 0;
      state.airtime = 0;
      return;
    }
    loop.phi += (state.speed * dt) / R;
    if (loop.phi >= Math.PI * 2) {
      // Completed the loop: back on the road, past the bottom point.
      state.loop = null;
      state.x = world.loop.cx + 4;
      state.z = world.loop.cz;
      state.y = 0;
      state.heading = Math.PI / 2;
      return;
    }
    placeOnLoop(world.loop, loop.phi);
  }

  let world = null;

  // input: { left, right, go, back, boost, horn } booleans. world: { colliders, groundAt, slopeAt, loop, ring }.
  function update(dt, input, w) {
    world = w;
    state.loopEntered = false;
    if (state.loop) {
      updateLoop(dt);
      if (state.loop) return state;
    }

    // BOOST: hold with GO for double acceleration and a higher top speed.
    const boosting = input.go && input.boost;
    const ringBoost = state.ringTimer > 0;
    const cap = boosting || ringBoost ? BOOST_SPEED : MAX_SPEED;
    if (input.go) state.speed = Math.min(cap, state.speed + (boosting ? 2 : 1) * ACCEL * dt);
    else if (input.back) state.speed = Math.max(-MAX_REVERSE, state.speed - ACCEL * dt);
    else if (state.speed > 0) state.speed = Math.max(0, state.speed - FRICTION * dt);
    else state.speed = Math.min(0, state.speed + FRICTION * dt);
    state.ringTimer = Math.max(0, state.ringTimer - dt);

    const turn = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    state.heading += turn * TURN_RATE * (state.speed / MAX_SPEED) * dt;  // negative speed reverses steering

    // Loop entry: driving in at speed from the left, at ground level, heading along +x.
    const L = w.loop;
    if (L && !state.airborne && state.speed > LOOP_MIN_SPEED
        && Math.abs(state.z - L.cz) < 3 && state.x >= L.cx - 2 && state.x < L.cx + 2
        && Math.sin(state.heading) > 0.9) {
      state.loop = { phi: 0 };
      state.loopEntered = true;
      placeOnLoop(L, 0);
      return state;
    }

    state.prevX = state.x;
    state.x += Math.sin(state.heading) * state.speed * dt;
    state.z += Math.cos(state.heading) * state.speed * dt;
    collide(w.colliders);

    // Flaming ring: crossing its plane at road level gives a boost.
    const R0 = w.ring;
    if (R0 && state.prevX < R0.x && state.x >= R0.x && Math.abs(state.z - R0.z) < 5) {
      state.ringTimer = RING_BOOST_TIME;
      state.speed = Math.min(BOOST_SPEED, state.speed + 15);
    }

    // Vertical: ride the ramp surface, launch when the ground drops away, fall with gravity.
    state.landedAir = 0;
    const g = w.groundAt(state.x, state.z);
    if (state.airborne) {
      state.airtime += dt;
      state.vy -= GRAVITY * dt;
      state.y += state.vy * dt;
      if (state.y <= g && state.vy <= 0) {
        state.y = g;
        state.airborne = false;
        state.vy = 0;
        state.landedAir = state.airtime;
        state.airtime = 0;
      }
    } else if (g < state.y - 0.01) {
      state.airborne = true;
      state.vy = state.launchVy;
      state.airtime = 0;
    } else {
      state.y = g;
      state.launchVy = state.speed * w.slopeAt(state.x, state.z);
    }

    group.position.set(state.x, state.y, state.z);
    group.quaternion.identity();
    group.rotation.y = state.heading;
    return state;
  }

  return { group, state, update, setType };
}
