// The minifigure on foot: the driver chosen in the garage gets out and roams.
// Same state shape as a vehicle, so the gold, the power ups and the city streaming work unchanged.
import * as THREE from 'three';
import { createKit } from '../gfx/Kit.js';
import { DRIVERS, fig } from './Accessories.js';

const WALK = 14, RUN = 30, TURN = 2.2, RADIUS = 2, JUMP_VY = 34, GRAVITY = 90;
const HOP = 5;   // anything this low is hopped over without being asked
const ROUND = [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3];   // ways to look for a way past
const SINK = -2.5;   // how deep the figure sits while swimming
const PLAIN = (kit) => fig(kit, { legs: 'blue', torso: 'red', extra: () => kit.cyl('yellow', 0, 5.7, 0, 1.1, 0.6) });

export function createWalker(scene) {
  const group = new THREE.Group();
  group.visible = false;
  scene.add(group);
  const state = {
    type: 'walker', x: 0, y: 0, z: 0, heading: 0, speed: 0, vy: 0, airborne: false, airtime: 0,
    jump: null, loop: null, crashed: 0, landedAir: 0, sprung: -1, ringTimer: 0, padTimer: 0,
    seat: 0, halt: false,   // on a horse (vehicle/Horses.js): saddle height, and pulled up
    goto: null,   // a tapped spot to walk to (controls/TapWalk.js)
  };
  let legs = [], arms = [], stride = 0, wearing = '', size = null;

  // `draw` builds a hero (vehicle/Heroes.js); without it, `who` names a garage driver.
  // `giant` is a row of vehicle/Giants.js: it builds itself, scaled up, on its own legs.
  function dress(who, draw, giant) {
    size = giant || null;
    state.type = giant ? 'giant' : 'walker';
    if (who === wearing) return;
    wearing = who;
    group.clear();
    arms = [];
    if (giant) return giantBody(giant);
    const kit = createKit();
    kit.noLegs = kit.noArms = true;
    (draw || DRIVERS[who] || PLAIN)(kit);
    kit.build(group);
    // Legs are separate so they can swing from the hip. R2-D2 has none and just waddles.
    legs = !kit.legColor ? [] : [-0.55, 0.55].map((x) => {
      const leg = new THREE.Group(), part = createKit();
      part.box(kit.legColor, 0, -1.8, 0, 1, 1.8, 1.1);
      part.build(leg);
      leg.position.set(x, 1.8, 0);
      group.add(leg);
      return leg;
    });
    // Arms swing from the shoulder. The first is the sword hand.
    arms = !kit.armColors ? [] : [-1.5, 1.5].map((x) => {
      const arm = new THREE.Group(), part = createKit();
      part.box(kit.armColors.torso, 0, -1.7, 0, 0.6, 1.7, 0.8);
      part.box(kit.armColors.hands, 0, -2.2, 0.2, 0.6, 0.6, 0.6);
      part.build(arm);
      arm.position.set(x, 3.8, 0);
      group.add(arm);
      return arm;
    });
    xray();
  }

  function giantBody(g) {
    const body = new THREE.Group(), kit = createKit();
    body.scale.setScalar(g.scale);
    group.add(body);
    g.draw(kit);
    kit.build(body);
    legs = g.legs.map(([x, z, w, h, d, colour]) => {
      const leg = new THREE.Group(), part = createKit();
      part.box(colour, 0, -h, 0, w, h, d);
      part.build(leg);
      leg.position.set(x, h, z);
      body.add(leg);
      return leg;
    });
    xray();
  }

  // Wherever something stands in front of the figure, a copy shows through it, so it is never lost.
  // The copy draws after the city and before the figure, only where the city is nearer the camera.
  function xray() {
    const meshes = [];
    group.traverse((o) => { if (o.isInstancedMesh) meshes.push(o); });
    for (const m of meshes) {
      const ghost = new THREE.InstancedMesh(m.geometry, new THREE.MeshBasicMaterial({ color: m.material.color, depthFunc: THREE.GreaterDepth, depthWrite: false }), m.count);
      ghost.instanceMatrix = m.instanceMatrix;
      ghost.instanceColor = m.instanceColor;
      ghost.frustumCulled = false;
      ghost.renderOrder = 1;
      m.renderOrder = 2;
      m.parent.add(ghost);
    }
  }

  // The first clear spot beside, behind or ahead of the vehicle.
  function clearSpot(s, world) {
    const side = [Math.cos(s.heading), -Math.sin(s.heading)], ahead = [Math.sin(s.heading), Math.cos(s.heading)];
    for (const far of [8, 12, 17, 24]) {
      for (const [a, b] of [[1, 0], [-1, 0], [0, -1], [0, 1]]) {
        const x = s.x + (side[0] * a + ahead[0] * b) * far, z = s.z + (side[1] * a + ahead[1] * b) * far;
        const hit = world.colliders.some((c) => c.top > 1 && x > c.minX - RADIUS - 1 && x < c.maxX + RADIUS + 1 && z > c.minZ - RADIUS - 1 && z < c.maxZ + RADIUS + 1);
        if (!hit && !world.isWater?.(x, z)) return { x, z };
      }
    }
    return { x: s.x, z: s.z };
  }

  function start(x, y, z, heading) {
    Object.assign(state, { x, y, z, heading, speed: 0, vy: 0, airborne: y > 0, airtime: 0, seat: 0, halt: false, goto: null });
    group.scale.setScalar(1);
    group.visible = true;
  }

  function jump() {
    if (!state.airborne) Object.assign(state, { airborne: true, vy: size?.jump ?? JUMP_VY * (state.seat ? 1.2 : 1) });
  }

  // Walking stops at walls. Running (BOOST) bursts through anything but the city wall.
  function collide(world, running) {
    const list = world.colliders;
    for (let i = list.length - 1; i >= 0; i--) {
      const c = list[i];
      if (state.y >= c.top || (size && !c.wall)) continue;   // giants walk through what they flatten
      const dx = state.x - Math.max(c.minX, Math.min(state.x, c.maxX));
      const dz = state.z - Math.max(c.minZ, Math.min(state.z, c.maxZ));
      const d2 = dx * dx + dz * dz;
      if (d2 >= RADIUS * RADIUS) continue;
      if (running && !c.wall && world.smash) {
        world.smash(c, state);
        list.splice(i, 1);
        state.crashed = Math.abs(state.speed);
      } else if (d2 > 1e-6) {
        const d = Math.sqrt(d2);
        state.x += (dx / d) * (RADIUS - d);
        state.z += (dz / d) * (RADIUS - d);
      } else {
        const cx = (c.minX + c.maxX) / 2, cz = (c.minZ + c.maxZ) / 2;
        const ox = (c.maxX - c.minX) / 2 + RADIUS - Math.abs(state.x - cx);
        const oz = (c.maxZ - c.minZ) / 2 + RADIUS - Math.abs(state.z - cz);
        if (ox < oz) state.x += (state.x >= cx ? 1 : -1) * ox;
        else state.z += (state.z >= cz ? 1 : -1) * oz;
      }
    }
  }

  const hit = (world, a, far, pick) => {
    const x = state.x + Math.sin(a) * far, z = state.z + Math.cos(a) * far;
    return world.colliders.some((c) => pick(c.top - state.y) && x > c.minX - RADIUS && x < c.maxX + RADIUS && z > c.minZ - RADIUS && z < c.maxZ + RADIUS);
  };
  const turnTo = (a, rate) => { const d = Math.atan2(Math.sin(a - state.heading), Math.cos(a - state.heading)); state.heading += Math.max(-rate, Math.min(rate, d)); };
  // The way nearest `want` that is not walled off.
  const open = (world, want) => want + (ROUND.find((a) => !hit(world, want + a, 3, (h) => h > HOP) && !hit(world, want + a, 7, (h) => h > HOP)) ?? 0);

  // Helping little hands: walking to a tapped spot, and going round or over whatever is in the way.
  function help(dt, input, world, running) {
    if (input.go || input.back || Math.abs(input.turn || 0) > 0.1) state.goto = null;
    const to = state.goto, clear = !size && !state.seat && !running;
    // Never steered away from a front door.
    const door = doors.some((d) => Math.abs(state.x - d.x) < 14 && Math.abs(state.z - d.z) < 14);
    if (to) {
      const d = Math.hypot(to.x - state.x, to.z - state.z);
      if (d < to.best - 1) Object.assign(to, { best: d, waited: 0 }); else to.waited += dt;
      if (d < (size || state.seat ? 6 : 2) || to.waited > 2.5) {
        state.goto = null;
        if (state.seat) { state.halt = true; state.speed = 0; }
        return;
      }
      const want = Math.atan2(to.x - state.x, to.z - state.z);
      turnTo(clear && !door && d > 6 ? open(world, want) : want, 5 * dt);
      if (state.seat) state.halt = false;
      state.speed = state.seat ? 24 : Math.min((size?.walk ?? WALK) * 1.4, d * 4);
    } else if (clear && !door && input.go && Math.abs(input.turn || 0) <= 0.1 && hit(world, state.heading, 4, (h) => h > HOP)) {
      turnTo(open(world, state.heading), 3.5 * dt);
    }
    if (clear && state.speed > 0 && !state.airborne && hit(world, state.heading, 3, (h) => h > 0.8 && h <= HOP)) jump();
  }

  function update(dt, input, world) {
    const running = input.go && input.boost;
    state.crashed = 0;
    state.landedAir = 0;
    const walk = size?.walk ?? WALK, run = (size?.run ?? RUN) * (state.charge ? 2 : 1);
    state.speed = state.charge ? run : input.go ? (running ? run : walk) : input.back ? -walk * 0.6 : 0;
    // A horse gallops by itself: BACK pulls up, GO sets off again.
    if (state.seat) {
      if (input.back) state.halt = true; else if (input.go) state.halt = false;
      state.speed = input.back ? -8 : state.halt ? 0 : input.boost ? 48 : 32;
    }
    state.heading += (input.turn || 0) * TURN * dt;
    help(dt, input, world, running);
    state.x += Math.sin(state.heading) * state.speed * dt;
    state.z += Math.cos(state.heading) * state.speed * dt;
    collide(world, running && !state.seat);   // horses never smash

    const wet = world.isWater?.(state.x, state.z);
    const g = world.groundAt(state.x, state.z) || (wet ? SINK : 0);
    if (state.airborne || g < state.y - (world.hill?.(state.x, state.z) ? 4 : 0.6)) {
      state.airborne = true;
      state.vy -= GRAVITY * dt;
      state.y += state.vy * dt;
      if (state.y <= g && state.vy <= 0) Object.assign(state, { y: g, vy: 0, airborne: false, landedAir: 1 });
    } else state.y = g;

    step(dt);
    return state;
  }

  // Swing the legs and place the figure.
  function step(dt) {
    const before = Math.sin(stride);
    stride += Math.abs(state.speed) * dt * (size ? 0.25 : 0.7);
    const swing = state.speed && !state.airborne ? Math.sin(stride) * (size ? 0.5 : 0.8) : 0;
    state.stepped = !!swing && before * Math.sin(stride) < 0;   // a foot just landed
    legs.forEach((leg, i) => {
      if (state.seat) leg.rotation.set(-0.7, 0, i ? 0.75 : -0.75);   // astride
      else leg.rotation.set(i === 0 || i === 3 ? swing : -swing, 0, 0);
    });
    // Each arm goes the opposite way to the leg on its side; on a horse they hang still.
    arms.forEach((arm, i) => { arm.rotation.x = state.seat ? 0 : (i ? swing : -swing) * 0.8; });
    group.position.set(state.x, state.y + state.seat + Math.abs(swing) * (size ? 1.2 : state.seat ? 0.6 : 0.25), state.z);
    group.rotation.set(0, state.heading, legs.length ? 0 : swing * 0.15);
  }

  // The other player's figure (net/Multiplayer.js): put where they are.
  function pose(at, dt) {
    Object.assign(state, at);
    step(dt);
  }

  let doors = [];
  return { set doors(list) { doors = list; }, get hand() { return arms[0]; }, pose, get wearing() { return wearing; }, group, state, dress, start, jump, update, clearSpot, get size() { return size; } };
}
