// The minifigure on foot: the driver chosen in the garage gets out and roams.
// Same state shape as a vehicle, so the gold, the power ups and the city streaming work unchanged.
import * as THREE from 'three';
import { createKit } from '../gfx/Kit.js';
import { DRIVERS, fig } from './Accessories.js';

const WALK = 14, RUN = 30, TURN = 2.6, RADIUS = 2, JUMP_VY = 34, GRAVITY = 90;
const SINK = -2.5;   // how deep the figure sits while swimming
const PLAIN = (kit) => fig(kit, { legs: 'blue', torso: 'red', extra: () => kit.cyl('yellow', 0, 5.7, 0, 1.1, 0.6) });

export function createWalker(scene) {
  const group = new THREE.Group();
  group.visible = false;
  scene.add(group);
  const state = {
    type: 'walker', x: 0, y: 0, z: 0, heading: 0, speed: 0, vy: 0, airborne: false, airtime: 0,
    jump: null, loop: null, crashed: 0, landedAir: 0, sprung: -1, ringTimer: 0, padTimer: 0,
  };
  let legs = [], stride = 0, wearing = '';

  // `draw` builds a hero (vehicle/Heroes.js); without it, `who` names a garage driver.
  function dress(who, draw) {
    if (who === wearing) return;
    wearing = who;
    group.clear();
    const kit = createKit();
    kit.noLegs = true;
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
    Object.assign(state, { x, y, z, heading, speed: 0, vy: 0, airborne: y > 0, airtime: 0 });
    group.scale.setScalar(1);
    group.visible = true;
  }

  function jump() {
    if (!state.airborne) Object.assign(state, { airborne: true, vy: JUMP_VY });
  }

  // Walking stops at walls. Running (BOOST) bursts through anything but the city wall.
  function collide(world, running) {
    const list = world.colliders;
    for (let i = list.length - 1; i >= 0; i--) {
      const c = list[i];
      if (state.y >= c.top) continue;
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

  function update(dt, input, world) {
    const running = input.go && input.boost;
    state.crashed = 0;
    state.speed = input.go ? (running ? RUN : WALK) : input.back ? -WALK * 0.6 : 0;
    state.heading += ((input.left ? 1 : 0) - (input.right ? 1 : 0)) * TURN * dt;
    state.x += Math.sin(state.heading) * state.speed * dt;
    state.z += Math.cos(state.heading) * state.speed * dt;
    collide(world, running);

    const wet = world.isWater?.(state.x, state.z);
    const g = world.groundAt(state.x, state.z) || (wet ? SINK : 0);
    if (state.airborne || g < state.y - 0.6) {
      state.airborne = true;
      state.vy -= GRAVITY * dt;
      state.y += state.vy * dt;
      if (state.y <= g && state.vy <= 0) Object.assign(state, { y: g, vy: 0, airborne: false });
    } else state.y = g;

    step(dt);
    return state;
  }

  // Swing the legs and place the figure.
  function step(dt) {
    stride += Math.abs(state.speed) * dt * 0.7;
    const swing = state.speed && !state.airborne ? Math.sin(stride) * 0.8 : 0;
    legs.forEach((leg, i) => { leg.rotation.x = i ? -swing : swing; });
    group.position.set(state.x, state.y + Math.abs(swing) * 0.25, state.z);
    group.rotation.set(0, state.heading, legs.length ? 0 : swing * 0.15);
  }

  // The other player's figure (net/Multiplayer.js): put where they are.
  function pose(at, dt) {
    Object.assign(state, at);
    step(dt);
  }

  return { pose, get wearing() { return wearing; }, group, state, dress, start, jump, update, clearSpot };
}
