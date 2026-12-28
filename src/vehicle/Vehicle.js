import * as THREE from 'three';
import { flap } from './Dragons.js';
import { buildModel } from './Models.js';
import { roll } from '../gfx/Kit.js';
import { RACE_SPECS } from './Racers.js';
import { FLIERS } from './Plane.js';
import { BOATS, sailBoat } from './Boats.js';
import { sizeOf } from './Scale.js';
import { trail } from './Haulers.js';
import { HAULERS } from './HaulerList.js';
import { MONSTERS } from './MonsterJam.js';
import { SPRINGS } from '../world/Party.js';

// Kinematic brick car: speed and heading on the ground, gravity for jumps.
// Collides with building boxes (only below their top) and reports crash and landing events.
// Loop mode: the car follows a vertical circle (world.loop) once it drives in at speed.
// Ring boost: crossing world.ring gives a short speed boost.
const MAX_SPEED = 34;     // units per second, forward
const MAX_REVERSE = 16;   // units per second, reverse
const BOOST_SPEED = 52;   // units per second with BOOST held or after the ring
const ACCEL = 30;
const FRICTION = 12;
const TURN_RATE = 2.2;    // radians per second at full speed
const RADIUS = 6;         // collision radius in world units
const GRAVITY = 90;
const RING_BOOST_TIME = 1.5;
const LOOP_MIN_SPEED = 25;   // speed needed to enter the loop
const SPRING_VY = 62;         // upward speed off a spring pad
const LOOP_DROP_SPEED = 6;   // below this speed in the loop the car falls off

export function createVehicle(scene, type = 'red') {
  const group = new THREE.Group();
  scene.add(group);
  function setType(t, color) {
    state.type = t;
    state.size = sizeOf(t);
    buildModel(group, t, color, { roll: true });
    group.userData.base = state.size;
    group.scale.setScalar(state.size);
    span = FLIERS[t] ? measure() : null;
  }
  let span = null;   // half the wingspan and half the length of an aircraft, in world units
  function measure() {
    const turn = group.quaternion.clone(), at = group.position.clone();
    group.quaternion.identity();
    group.position.set(0, 0, 0);
    group.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(group);
    group.quaternion.copy(turn);
    group.position.copy(at);
    return { wing: Math.max(-box.min.x, box.max.x), length: Math.max(-box.min.z, box.max.z) };
  }

  // The first point along the wings or the fuselage that is inside collider c, or null.
  function clipped(c) {
    const sin = Math.sin(state.heading), cos = Math.cos(state.heading);
    for (const [half, ax, az] of [[span.wing, cos, -sin], [span.length, sin, cos]]) {
      for (let d = -half; ; d = Math.min(half, d + 4)) {
        const x = state.x + ax * d, z = state.z + az * d;
        if (x > c.minX - 2 && x < c.maxX + 2 && z > c.minZ - 2 && z < c.maxZ + 2) return [x, z];
        if (d >= half) break;
      }
    }
    return null;
  }

  // Per-frame events: crashed = impact speed (0 if none), landedAir = airtime in s (0 if none),
  // loopEntered = true on the frame the car enters the loop.
  const state = {
    x: 0, y: 0, z: 0, heading: 0, speed: 0,
    vy: 0, airborne: false, airtime: 0, launchVy: 0,
    crashed: 0, landedAir: 0,
    loop: null,           // { phi } while on the loop, else null
    loopEntered: false,
    sprung: -1,           // index of the spring pad that fired this frame
    jump: null,           // the big ramp being flown from, else null
    fired: new Set(),     // blasts already set off on this flight
    ringTimer: 0,
    padSpeed: 0, padTimer: 0,   // speed pad under way
    prevX: 0,
  };
  setType(type);

  const up = new THREE.Vector3();
  const fwd = new THREE.Vector3();
  const right = new THREE.Vector3();
  const basis = new THREE.Matrix4();

  function collide(colliders, rampAt) {
    state.crashed = 0;
    state.hitAt = null;   // where a wing or tail hit, when it was not the middle of the aircraft
    const radius = RADIUS * Math.max(0.7, Math.min(2, state.size || 1));   // bigger vehicles, bigger hit box
    for (let i = colliders.length - 1; i >= 0; i--) {
      const c = colliders[i];
      if (state.y >= c.top) continue;
      const nx = Math.max(c.minX, Math.min(state.x, c.maxX));
      const nz = Math.max(c.minZ, Math.min(state.z, c.maxZ));
      const dx = state.x - nx, dz = state.z - nz;
      const d2 = dx * dx + dz * dz;
      // A ramp's own walls only keep cars out from the sides and back. They use a slim hit box, so
      // tanks and trucks fit between them, and never hold a car that is up on that ramp.
      const reach = c.ramp ? Math.min(radius, 4) : radius;
      let tip = null;
      if (d2 >= reach * reach) {
        // Wings and tail break buildings too. The city wall and ramps only stop the middle.
        if (!span || d2 > (Math.max(span.wing, span.length) + 3) ** 2) continue;   // nowhere near
        if (c.wall || c.ramp || state.cloak || !world.smash || !(tip = clipped(c))) continue;
        state.hitAt = tip;
      }
      if (c.ramp && rampAt?.(state.x, state.z)?.jump === c.ramp) continue;
      if (!c.wall && (state.cloak || state.y > c.top)) continue;   // cloaked: slip through   // jumping clean over it
      if (!c.wall && world.smash) {
        // Everything but the city wall breaks, so the car never gets stuck.
        world.smash(c, state);
        colliders.splice(i, 1);
        state.crashed = Math.max(state.crashed, Math.abs(state.speed));
        state.speed *= 0.85;
        continue;
      }
      if (d2 > 1e-6) {
        const d = Math.sqrt(d2);
        const push = reach - d;
        state.x += (dx / d) * push;
        state.z += (dz / d) * push;
      } else {
        // Centre inside the box: push out along the shortest axis.
        const cx = (c.minX + c.maxX) / 2, cz = (c.minZ + c.maxZ) / 2;
        const ox = (c.maxX - c.minX) / 2 + reach - Math.abs(state.x - cx);
        const oz = (c.maxZ - c.minZ) / 2 + reach - Math.abs(state.z - cz);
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

  // input: { left, right, go, back, boost, horn } booleans. world: { colliders, groundAt, loop, ring }.
  function update(dt, input, w) {
    world = w;
    state.loopEntered = false;
    state.sprung = -1;
    group.children.forEach((o) => { if (o.userData.gear) o.visible = !(state.airborne && state.y - (w.groundAt?.(state.x, state.z) ?? 0) > 7); });
    group.children.forEach((o) => { if (o.userData.spin) o.rotation[o.userData.spin] += dt * 22; });
    flap(group, dt, state.airborne, input.boost);
    if (FLIERS[state.type] && !state.loop) return updateFlier(dt, input, w);
    if (BOATS[state.type]) return updateAfloat(dt, input);
    if (state.loop) {
      updateLoop(dt);
      if (state.loop) return state;
    }

    // BOOST: hold with GO for double acceleration and a higher top speed.
    // In big-ramp flight the car keeps its line and speed, so it always makes the hoop.
    const flying = state.jump && state.airborne;
    if (flying) input = {};
    const boosting = input.go && input.boost;
    const ringBoost = state.ringTimer > 0;
    const quick = RACE_SPECS[state.type]?.[1] || 1;   // race cars are faster than everything else
    const cap = (boosting || ringBoost ? BOOST_SPEED : MAX_SPEED) * quick;
    if (input.go) state.speed = Math.min(cap, state.speed + (boosting ? 2 : 1) * ACCEL * dt);
    else if (input.back) state.speed = Math.max(-MAX_REVERSE, state.speed - ACCEL * dt);
    else if (flying) state.speed = state.jump.speed;
    else if (state.speed > 0) state.speed = Math.max(0, state.speed - FRICTION * dt);
    else state.speed = Math.min(0, state.speed + FRICTION * dt);
    state.ringTimer = Math.max(0, state.ringTimer - dt);
    state.padTimer = Math.max(0, state.padTimer - dt);
    if (state.padTimer && !input.back) state.speed = Math.max(state.speed, state.padSpeed);

    const turn = input.turn || 0;
    state.heading += turn * (input.steer || 1) * TURN_RATE * (quick > 1 ? Math.max(-1, Math.min(1, state.speed / MAX_SPEED)) : state.speed / MAX_SPEED) * dt;   // quick cars don't twitch  // negative speed reverses steering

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

    // On a big ramp heading up it: line up and boost, so a slow or crooked run still flies.
    const ramp = !state.airborne && w.rampAt?.(state.x, state.z);
    const climbing = ramp && state.speed > 4 && Math.cos(state.heading - ramp.jump.heading) > 0.6;
    if (climbing) {
      const j = ramp.jump;
      state.heading = j.heading;
      state.speed = j.speed;
      state.x -= j.dir[1] * ramp.v * Math.min(1, dt * 6);
      state.z += j.dir[0] * ramp.v * Math.min(1, dt * 6);
    }

    state.prevX = state.x;
    const fromX = state.x, fromZ = state.z;
    state.x += Math.sin(state.heading) * state.speed * dt;
    state.z += Math.cos(state.heading) * state.speed * dt;
    collide(w.colliders, w.rampAt);
    // Mountains: slower uphill, and a cliff stops you.
    const slope = w.hill?.(state.x, state.z, state.y);
    if (slope && !state.airborne) {
      const run = Math.hypot(state.x - fromX, state.z - fromZ), grade = run > 0.01 ? (slope.h - w.groundAt(fromX, fromZ, state.y)) / run : 0;
      if (grade > 0.75) Object.assign(state, { x: fromX, z: fromZ, speed: -state.speed * 0.25 });
      else if (grade > 0) state.speed *= 1 - grade * dt * 0.7;
    }

    // Flaming ring: crossing its plane at road level gives a boost.
    const R0 = w.ring;
    if (R0 && state.prevX < R0.x && state.x >= R0.x && Math.abs(state.z - R0.z) < 5) {
      state.ringTimer = RING_BOOST_TIME;
      state.speed = Math.min(BOOST_SPEED, state.speed + 15);
    }

    // Vertical: ride the ramp surface, launch when the ground drops away, fall with gravity.
    state.landedAir = 0;
    const g = w.groundAt(state.x, state.z, state.y);
    const lip = climbing && !w.rampAt(state.x, state.z);
    if (lip) {
      const j = ramp.jump;
      state.jump = j;
      state.fired.clear();
      state.airborne = true;
      state.y = j.height;
      state.vy = j.vy;
      state.airtime = 0;
    } else if (state.airborne) {
      state.airtime += dt;
      state.vy -= (state.jump ? state.jump.gravity : GRAVITY) * dt;
      state.y += state.vy * dt;
      if (state.y <= g && state.vy <= 0) {
        state.y = g;
        state.airborne = false;
        state.vy = 0;
        state.landedAir = state.airtime;
        state.airtime = 0;
        if (state.jump) state.speed = MAX_SPEED;
        state.jump = null;
        // The bouncy car lands with a couple of smaller bounces.
        if (state.bounces?.length) { state.vy = state.bounces.shift(); state.airborne = true; state.y += 0.2; }
      }
    } else if (g < state.y - (slope ? 4 : 0.01)) {   // on a hillside the wheels stay down going downhill
      state.airborne = true;
      state.vy = state.launchVy;
      state.airtime = 0;
    } else {
      // Launch speed is the real climb rate, so ramps work from either side.
      state.launchVy = Math.min((g - state.y) / dt, Math.abs(state.speed) * 0.5);
      state.y = g;
    }

    // Spring pads throw the car straight up.
    const pad = state.airborne ? -1 : SPRINGS.findIndex((p) => Math.abs(state.x - p.x) < 6 && Math.abs(state.z - p.z) < 6);
    if (pad >= 0) {
      state.sprung = pad;
      state.airborne = true;
      state.vy = SPRING_VY;
      state.airtime = 0;
      state.y += 0.5;
    }

    keepDry(w, fromX, fromZ);
    group.position.set(state.x, state.y, state.z);
    group.quaternion.identity();
    group.rotation.y = state.heading;
    if (MONSTERS.includes(state.type)) {
      // Soft springs: it rocks as it goes and bounces after a landing.
      state.spring = state.landedAir ? 1 : Math.max(0, (state.spring || 0) - dt * 1.2);
      state.rock = (state.rock || 0) + dt * (4 + Math.abs(state.speed) * 0.2);
      const moving = Math.min(1, Math.abs(state.speed) / 15);
      group.position.y += Math.abs(Math.sin(state.rock * 2.4)) * (0.5 * moving + 2 * state.spring);
      group.rotation.order = 'YXZ';
      group.rotation.z = Math.sin(state.rock) * 0.04 * moving;
    }
    if (state.type === 'bouncy') {
      state.rock = (state.rock || 0) + dt * (6 + Math.abs(state.speed) * 0.25);
      const moving = Math.min(1, Math.abs(state.speed) / 15);
      const lift = state.squash ? -2.6 * state.squash : state.airborne ? 1.4 : Math.sin(state.rock) * (0.25 + 0.75 * moving);
      for (const o of group.children) {
        if (o.userData.body) o.position.y = lift;
        if (o.userData.springs) o.scale.y = 1 + lift / 4.4;
      }
    }
    if (state.type === 'bendybus') {
      // The back half trails the front like a trailer, so it swings round corners after it.
      let bend = state.heading - (state.tailing ?? state.heading);
      bend = Math.atan2(Math.sin(bend), Math.cos(bend));
      bend = Math.max(-0.8, Math.min(0.8, bend - (state.speed / 11) * Math.sin(bend) * dt));
      state.tailing = state.heading - bend;
      for (const o of group.children) if (o.userData.trailer) o.rotation.y = -bend;
    }
    if (state.type in HAULERS) trail(group, state.heading, state.speed, state.size || 1, dt);
    if (state.type === 'motorbike') {   // lean into the bends
      const want = -turn * 0.45 * Math.min(1, Math.abs(state.speed) / 20);
      state.lean = (state.lean || 0) + (want - (state.lean || 0)) * Math.min(1, dt * 6);
      group.rotation.order = 'YXZ';
      group.rotation.z = state.lean;
    }
    return state;
  }

  // Only boats go on water. At the edge a land vehicle slides along the shore or bumps back; one that
  // jumps in comes straight out again where it was last on dry ground.
  let dry = null;
  function keepDry(w, fromX, fromZ) {
    if (state.airborne || state.y > 1.5 || !w.isWater) return;
    const B = w.bridge;   // the open drawbridge throws cars back out by itself (world/Targets.js)
    if (B && state.x > B.g0 - 8 && state.x < B.g1 + 8 && Math.abs(state.z - B.z) <= B.halfW) return;
    const way = state.speed < 0 ? -1 : 1, nx = Math.sin(state.heading) * 7 * way, nz = Math.cos(state.heading) * 7 * way;
    // Nudge back when the tail or a side hangs over the edge, so no part drives along in the water.
    const size = Math.max(1, Math.min(1.6, state.size || 1)), sin = Math.sin(state.heading), cos = Math.cos(state.heading);
    for (const [side, along] of [[4, 0], [-4, 0], [0, 7], [0, -7]]) {
      const px = (cos * side + sin * along) * size, pz = (cos * along - sin * side) * size;
      if (!w.isWater(state.x + px, state.z + pz)) continue;
      const x = state.x - px * 0.12, z = state.z - pz * 0.12;
      if (!w.isWater(x, z)) Object.assign(state, { x, z });
    }
    const wet = (x, z) => w.isWater(x, z) || w.isWater(x + nx, z + nz);
    if (!wet(state.x, state.z)) { dry = { x: state.x, z: state.z }; return; }
    if (!w.isWater(fromX, fromZ)) {
      if (!wet(state.x, fromZ)) state.z = fromZ;
      else if (!wet(fromX, state.z)) state.x = fromX;
      else { state.x = fromX; state.z = fromZ; state.speed *= -0.35; return; }
      state.speed *= 0.97;
      return;
    }
    const out = dry && !w.isWater(dry.x, dry.z) && Math.hypot(dry.x - state.x, dry.z - state.z) < 250 ? dry : w.roadPoint(state.x, state.z);
    if (out) Object.assign(state, { x: out.x, z: out.z, speed: 0 });
  }

  function updateAfloat(dt, input) {
    Object.assign(state, { jump: null, loop: null, sprung: -1, landedAir: 0, airtime: 0 });
    sailBoat(state, dt, input);
    if (state.airborne) {   // a hop off the waves
      state.vy -= GRAVITY * dt;
      state.y += state.vy * dt;
      if (state.y <= 0) Object.assign(state, { y: 0, vy: 0, airborne: false });
    }
    group.position.set(state.x, state.y, state.z);
    group.rotation.order = 'YXZ';
    group.rotation.set(0, state.heading, state.bank);
    return state;
  }

  function updateFlier(dt, input, w) {
    state.jump = null;
    state.landedAir = 0;
    state.vy = 0;
    state.airtime = 0;    // no jump celebrations while simply flying
    FLIERS[state.type](state, dt, input, w);
    // Only the seaplane sits on water; every other aircraft stays up above it.
    if (state.type !== 'seaplane' && state.y < 8 && w.isWater?.(state.x, state.z)) {
      state.y = Math.min(8, state.y + 40 * dt);
      state.airborne = true;
    }
    collide(w.colliders, w.rampAt);
    group.position.set(state.x, state.y, state.z);
    group.rotation.order = 'YXZ';
    group.rotation.set(state.pitch, state.heading, state.bank);
    return state;
  }

  // Put the car somewhere else, stopped.
  function place(x, z, heading) {
    Object.assign(state, { tailing: heading, bounces: [], squash: 0, x, z, y: 0, heading, speed: 0, vy: 0, airborne: false, airtime: 0, loop: null, jump: null, launchVy: 0 });
    group.position.set(x, 0, z);
    group.quaternion.identity();
    group.rotation.y = heading;
  }

  // Wheels and tracks keep pace with the road; the front wheels follow the steering.
  let steer = 0;
  function spin(dt, turn = 0) {
    steer += (turn * 0.45 - steer) * Math.min(1, dt * 10);
    roll(group, (state.speed * dt) / (state.size || 1), steer);
  }

  return { group, state, update, setType, place, spin };
}
