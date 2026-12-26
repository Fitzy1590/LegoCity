import * as THREE from 'three';
import { note } from './Sound.js';
import { MOMENTS } from './Voices.js';

// Rainbow power: packs float down on parachutes while driving in free roam. Catch one and for a few
// seconds the vehicle is very fast, glows through a slow rainbow and everything close by blows apart.
// Buildings knocked down this way are rebuilt later.

const FIRST = 8, EVERY = 30, STAY = 35;   // seconds: first pack, between drops, before one gives up
const LASTS = 9, FAST = 74, REACH = 18;   // seconds of power, speed, how far the blasts reach
// The colour goes once round in three seconds: a smooth sweep, never a flash.
const SWEEP = 1 / 3;

export function createRainbow(scene, { world, traffic, enemies, effects, burst, group: body, wrecked }) {
  const root = new THREE.Group();
  scene.add(root);
  const block = new THREE.BoxGeometry(1, 1, 1);
  const flat = (color, extra) => new THREE.MeshBasicMaterial({ color, ...extra });
  const bright = [0xff4d4d, 0xffa53d, 0xffe14d, 0x4dff88, 0x4dc3ff, 0xb277ff].map((c) => flat(c));
  const white = flat(0xffffff);
  const glow = flat(0xffffff, { transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 });
  const beamSkin = flat(0xffffff, { transparent: true, opacity: 0.25, depthWrite: false, side: THREE.DoubleSide });
  const beamShape = new THREE.CylinderGeometry(3, 3, 70, 10, 1, true).translate(0, 35, 0);

  const cube = (parent, mat, x, y, z, w, h, d) => {
    const m = new THREE.Mesh(block, mat);
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    m.userData.debris = true;
    parent.add(m);
    return m;
  };
  // A rainbow-striped crate under a striped parachute.
  function pack(x, z, y) {
    const g = new THREE.Group();
    bright.forEach((mat, i) => cube(g, mat, 0, 0.5 + i * 0.85, 0, 5, 0.85, 5));
    cube(g, white, 0, 6, 0, 2, 1, 2);
    const chute = new THREE.Group();
    bright.forEach((mat, i) => cube(chute, mat, (i - 2.5) * 2.6, 15 - Math.abs(i - 2.5), 0, 2.6, 1, 8));
    [-6, 6].forEach((dx) => cube(chute, white, dx / 2, 9.5, 0, 0.25, 7, 0.25));
    const beam = new THREE.Mesh(beamShape, beamSkin);
    beam.userData.debris = true;
    g.add(chute, beam);
    g.position.set(x, y, z);
    root.add(g);
    return { g, chute, age: 0 };
  }

  let packs = [], wait = FIRST, left = 0, clock = 0, bang = 0, beat = 0, step = 0, coats = [], trail = [], tail = 0;

  // A see-through copy of each part of the vehicle, all sharing one colour that sweeps round.
  function coat() {
    bare();   // a second pack while still glowing starts again
    const parts = [];
    body.traverse((o) => { if (o.isMesh && o.visible && !o.userData.coat) parts.push(o); });
    coats = parts.map((o) => {
      const c = o.isInstancedMesh ? new THREE.InstancedMesh(o.geometry, glow, o.count) : new THREE.Mesh(o.geometry, glow);
      if (o.isInstancedMesh) c.instanceMatrix = o.instanceMatrix;
      c.userData.coat = c.userData.debris = true;
      c.frustumCulled = false;
      o.add(c);
      return c;
    });
  }
  const bare = () => { coats.forEach((c) => c.removeFromParent()); coats = []; };

  function end() {
    if (!left) return;
    left = 0;
    bare();
    wait = EVERY;
    [784, 587, 392].forEach((f, i) => note(f, i * 0.12, 0.14, 'triangle', 0.1));
  }
  function begin(s) {
    left = LASTS;
    bang = beat = step = 0;
    coat();
    MOMENTS.fanfare();
    burst.shatter(Array.from({ length: 36 }, (_, i) => ({ x: s.x + Math.random() * 10 - 5, y: 3 + Math.random() * 8, z: s.z + Math.random() * 10 - 5, w: 1.4, h: 1, d: 1.4, color: [0xff4d4d, 0xffe14d, 0x4dff88, 0x4dc3ff, 0xb277ff][i % 5] })), 0, 0);
  }

  // Everything near the vehicle goes up.
  function blast(dt, s) {
    bang -= dt;
    let boom = null, down = 0;
    for (let i = world.colliders.length - 1; i >= 0 && down < 2; i--) {
      const c = world.colliders[i];
      if (c.wall) continue;
      const x = Math.max(c.minX, Math.min(s.x, c.maxX)), z = Math.max(c.minZ, Math.min(s.z, c.maxZ));
      if ((x - s.x) ** 2 + (z - s.z) ** 2 > REACH * REACH) continue;
      world.smash(c, s, true);   // true: it is rebuilt once the player has gone
      world.colliders.splice(i, 1);
      down++;
      boom = [x, Math.min(8, c.top / 2), z];
    }
    traffic.strike(s.x, s.z, REACH, wrecked);
    enemies()?.hit({ x: s.x, y: s.y + 4, z: s.z }, REACH, 9);
    if (boom && bang <= 0) {   // at most two fireballs a second
      bang = 0.5;
      effects.explode(...boom, 40);
    }
  }

  // on: true in free roam in something that drives. s: the vehicle's state.
  function update(dt, s, on) {
    clock += dt;
    if (!on) return stop();
    const hue = (clock * SWEEP) % 1;
    glow.color.setHSL(hue, 1, 0.5);
    beamSkin.color.setHSL(hue, 1, 0.65);

    if (!left && !packs.length && (wait -= dt) <= 0) {
      wait = EVERY;
      // Three in a line down the road ahead, coming down one after another.
      const fx = Math.sin(s.heading), fz = Math.cos(s.heading);
      const road = world.roadPoint(s.x + fx * 90, s.z + fz * 90);
      const ux = Math.sin(road.heading), uz = Math.cos(road.heading), way = ux * fx + uz * fz < 0 ? -1 : 1;
      packs = [0, 1, 2].map((i) => pack(road.x + ux * way * i * 34, road.z + uz * way * i * 34, 34 + i * 12));
      MOMENTS.swoosh();
    }
    for (let i = packs.length - 1; i >= 0; i--) {
      const p = packs[i], g = p.g;
      p.age += dt;
      g.position.y = Math.max(0.3, g.position.y - 10 * dt);
      g.rotation.y += dt;
      p.chute.visible = g.position.y > 0.3;
      const caught = g.position.y < 9 && s.y < 10 && Math.hypot(g.position.x - s.x, g.position.z - s.z) < 10;
      if (!caught && p.age < STAY) continue;
      root.remove(g);
      packs.splice(i, 1);
      if (caught) begin(s);
    }

    for (let i = trail.length - 1; i >= 0; i--) {
      const t = trail[i];
      t.life -= dt;
      t.m.scale.setScalar(Math.max(0.01, t.life * 2.2));
      if (t.life <= 0) { root.remove(t.m); trail.splice(i, 1); }
    }
    if (!left) return;
    left = Math.max(0, left - dt);
    if (!left) { left = 1e-9; return end(); }
    if (coats.length && !coats[0].parent?.parent) { coat(); }   // the vehicle was changed
    if (s.speed > 5) Object.assign(s, { padSpeed: FAST, padTimer: 0.2 });
    if ((tail -= dt) <= 0 && s.speed > 10) {
      tail = 0.07;
      const m = cube(root, bright[trail.length % 6], s.x - Math.sin(s.heading) * 7 + Math.random() * 4 - 2, s.y + 1 + Math.random() * 3, s.z - Math.cos(s.heading) * 7 + Math.random() * 4 - 2, 1.4, 1.4, 1.4);
      trail.push({ m, life: 0.7 });
    }
    if ((beat -= dt) <= 0) {   // our own bouncy tune
      beat = 0.14;
      note([523, 659, 784, 988, 880, 659, 1047, 784][step++ % 8], 0, 0.1, 'square', 0.05);
    }
    blast(dt, s);
  }
  // Leaving free roam: the power and any packs on their way are put away.
  function stop() {
    end();
    packs.forEach((p) => root.remove(p.g));
    trail.forEach((t) => root.remove(t.m));
    packs = [];
    trail = [];
  }
  return { update, stop, get on() { return left > 0; }, get packs() { return packs; } };
}
