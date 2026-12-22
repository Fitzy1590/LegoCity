// Baddies that turn up in free roam when the player is in something with guns: purple and olive
// gunboats at sea, raiders and hornets in the air. Gentle on purpose: one or two at a time, slow
// shots that are easy to dodge, and a hit is only a bump. Beaten ones fall into bricks and gold.
import * as THREE from 'three';
import { createKit } from '../gfx/Kit.js';
import { ARMED } from '../fx/Weapons.js';
import { build as buildRaider } from './Dogfight.js';
import { inOcean, waveAt, OCEAN, ISLANDS } from './Ocean.js';

const FIRST = 5, BREAK = 14;          // seconds before the first wave, and between waves
const SHOT = 46, SHOT_EVERY = 3.6;    // enemy cannonball speed and how often
const HEALTH = 3, BALL = 120, BALL_EVERY = 0.45, BALL_RANGE = 160;

function snapper(kit) {   // a spiky purple gunboat with big yellow eyes
  kit.brick('purple', 0, 0, 0, 10, 4, 20);
  kit.brick('purple', 0, 0, 13, 6, 4, 6);
  kit.brick('dark', 0, 4.8, -4, 7, 4, 7);
  [-3, 3].forEach((x) => { kit.cyl('yellow', x, 7, 0, 1.6, 1, 'z'); kit.cyl('black', x, 7, 0.7, 0.7, 0.6, 'z'); });
  for (let z = -8; z <= 8; z += 4) [-5.4, 5.4].forEach((x) => kit.box('lime', x, 4.8, z, 1.2, 2.6, 1.2));
  kit.cyl('black', 0, 6, 8, 1.4, 7, 'z');
}
function grumbler(kit) {  // a squat olive barge with an orange funnel
  kit.brick('olive', 0, 0, 0, 14, 5, 18);
  kit.brick('rust', 0, 5.8, -3, 9, 4, 8);
  kit.cyl('orange', 0, 13, -5, 2.2, 6);
  [-3, 3].forEach((x) => kit.box('white', x, 8, 1.2, 2.4, 1.2, 0.5));
  [-4.5, 4.5].forEach((x) => kit.cyl('black', x, 7, 8, 1.3, 7, 'z'));
}

export function createEnemies(scene, { burst, effects, onBeaten, onShot }) {
  const boats = [snapper, grumbler].map((make) => {
    const g = new THREE.Group(), kit = createKit();
    make(kit);
    kit.build(g);
    return g;
  });
  const planes = ['raider', 'hornet'].map((n) => { const p = buildRaider(n); p.scale.setScalar(1.15); return p; });

  const ballShape = new THREE.SphereGeometry(1, 10, 8);
  const pool = (n, color, size) => Array.from({ length: n }, () => {
    const mesh = new THREE.Mesh(ballShape, new THREE.MeshBasicMaterial({ color }));
    mesh.scale.setScalar(size);
    mesh.visible = false;
    mesh.userData.debris = true;
    scene.add(mesh);
    return { mesh, v: new THREE.Vector3(), age: 0 };
  });
  const theirs = pool(6, 0xff5a1f, 2.4), mine = pool(10, 0x16171a, 2);

  const foes = [];   // { group, air, hp, x, y, z, heading, circle, reload, flash }
  let wait = FIRST, reload = 0, turn = 0;

  function spawn(s, air) {
    const count = Math.random() < 0.4 ? 2 : 1;
    for (let i = 0; i < count; i++) {
      const a = s.heading + (Math.random() - 0.5) * 1.6 + i * 0.7, d = 200 + i * 30;
      let x = s.x + Math.sin(a) * d, z = s.z + Math.cos(a) * d;
      if (!air) {
        const ox = x - OCEAN.x, oz = z - OCEAN.z, out = Math.hypot(ox, oz), max = OCEAN.radius - 60;
        if (out > max) { x = OCEAN.x + ox / out * max; z = OCEAN.z + oz / out * max; }
      }
      const group = (air ? planes : boats)[turn++ % 2].clone();
      group.rotation.order = 'YXZ';
      group.traverse((o) => { o.userData.debris = true; });
      scene.add(group);
      foes.push({ group, air, hp: air ? 2 : HEALTH, x, y: air ? s.y : 0, z, heading: a + Math.PI, circle: i ? -1 : 1, reload: 2 + i, flash: 0 });
    }
  }

  function remove(i) { scene.remove(foes[i].group); foes.splice(i, 1); }
  function clear() {
    while (foes.length) remove(0);
    [...theirs, ...mine].forEach((b) => { b.mesh.visible = false; });
    wait = FIRST;
  }

  // Did something at p with this reach hit a baddie? Takes off health; true if it hit.
  function hit(p, radius = 6, damage = 1) {
    const i = foes.findIndex((f) => Math.hypot(f.x - p.x, f.z - p.z) < radius + 7 && Math.abs(f.y + 5 - p.y) < radius + 9);
    if (i < 0) return false;
    const f = foes[i];
    f.hp -= damage;
    f.flash = 0.3;
    if (f.hp > 0) return true;
    const y = f.y + 6, colors = [0x8a3fc0, 0x9bbf2a, 0xf2cd37, 0xfe8a18, 0x4a4f57];
    burst.shatter(Array.from({ length: 36 }, (_, n) => ({ x: f.x + Math.random() * 10 - 5, y: y + Math.random() * 6 - 3, z: f.z + Math.random() * 10 - 5, w: 2.4, h: 1.4, d: 2.4, color: colors[n % 5] })), 0, 0);
    effects.explode(f.x, y, f.z, 34);
    remove(i);
    onBeaten();
    if (!foes.length) wait = BREAK;
    return true;
  }

  function fire(list, x, y, z, tx, ty, tz, speed) {
    const b = list.find((q) => !q.mesh.visible);
    if (!b) return;
    b.mesh.position.set(x, y, z);
    b.v.set(tx - x, ty - y, tz - z).setLength(speed);
    b.mesh.visible = true;
    b.age = 0;
  }

  // s: the player's vehicle state. allowed: free roam with enemies switched on. broadside: the
  // pirate ship's CANNON is going off.
  function update(dt, s, allowed, broadside) {
    const sea = s.type === 'pirate' && inOcean(s.x, s.z), air = s.type in ARMED;
    if (!allowed || (!sea && !air)) { if (foes.length || wait !== FIRST) clear(); return; }

    // Waves only start out at sea, or once a starfighter is up in the sky.
    if (!foes.length && (sea || s.airborne) && (wait -= dt) <= 0) { spawn(s, air); wait = BREAK; }

    reload -= dt;
    if (broadside && sea && reload <= 0) {
      const near = foes.map((f) => [Math.hypot(f.x - s.x, f.z - s.z), f]).sort((a, b) => a[0] - b[0])[0];
      if (near && near[0] < BALL_RANGE) {
        reload = BALL_EVERY;
        fire(mine, s.x, 8, s.z, near[1].x, near[1].y + 5, near[1].z, BALL);
        onShot();
      }
    }

    for (let i = foes.length - 1; i >= 0; i--) {
      const f = foes[i];
      const dx = s.x - f.x, dz = s.z - f.z, d = Math.hypot(dx, dz);
      if (d > 700 || f.air !== air) { remove(i); continue; }
      let diff = 0;
      if (f.air) {
        // Aircraft hang about ahead of the player, weaving from side to side, so they can be seen.
        f.age = (f.age || 0) + dt;
        const fx = Math.sin(s.heading), fz = Math.cos(s.heading), side = Math.sin(f.age * 0.7) * 35 * f.circle;
        const tx = s.x + fx * 110 + fz * side, tz = s.z + fz * 110 - fx * side;
        const gap = Math.hypot(tx - f.x, tz - f.z), step = Math.min(gap, (Math.abs(s.speed) + 45) * dt);
        if (gap > 0.1) { f.x += (tx - f.x) / gap * step; f.z += (tz - f.z) / gap * step; }
        f.y += (s.y + 2 - f.y) * Math.min(1, dt);
        f.heading = Math.atan2(s.x - f.x, s.z - f.z);
        diff = Math.cos(f.age * 0.7) * 0.4 * f.circle;
      } else {
        // Come closer, then circle at a safe distance.
        const want = Math.atan2(dx, dz) + (d < 90 ? f.circle * (d < 55 ? 2.4 : 1.4) : 0);
        diff = Math.atan2(Math.sin(want - f.heading), Math.cos(want - f.heading));
        f.heading += Math.max(-1, Math.min(1, diff)) * dt * 0.9;
        const speed = d > 120 ? 30 : 14;
        f.x += Math.sin(f.heading) * speed * dt;
        f.z += Math.cos(f.heading) * speed * dt;
        for (const isle of ISLANDS) {
          const ix = f.x - isle.x, iz = f.z - isle.z, id = Math.hypot(ix, iz), min = isle.r + 10;
          if (id < min) { f.x = isle.x + ix / (id || 1) * min; f.z = isle.z + iz / (id || 1) * min; }
        }
        f.y = waveAt(f.x, f.z) - 1.8;
      }
      f.flash = Math.max(0, f.flash - dt);
      f.group.position.set(f.x, f.y + Math.sin(f.flash * 40) * f.flash * 4, f.z);
      f.group.rotation.set(0, f.heading, f.air ? -Math.max(-0.5, Math.min(0.5, diff)) : Math.sin(f.flash * 30) * f.flash);
      f.reload -= dt;
      // Aimed at where the player is now, so moving on dodges it.
      if (f.reload <= 0 && d < 170) {
        f.reload = SHOT_EVERY + Math.random();
        fire(theirs, f.x, f.y + 8, f.z, s.x, s.y + 5, s.z, SHOT + (f.air ? Math.abs(s.speed) * 0.3 : 0));
      }
    }

    for (const list of [theirs, mine]) {
      for (const b of list) {
        if (!b.mesh.visible) continue;
        b.age += dt;
        b.mesh.position.addScaledVector(b.v, dt);
        const p = b.mesh.position;
        let done = b.age > 4 || p.y < 0;
        if (list === mine) done = hit(p, 4) || done;
        else if (Math.hypot(p.x - s.x, p.z - s.z) < 9 && Math.abs(p.y - s.y - 5) < 9) {
          s.speed *= 0.5;   // only a bump
          effects.explode(p.x, p.y, p.z, 12);
          done = true;
        }
        if (done) b.mesh.visible = false;
      }
    }
  }

  return { update, clear, hit, foes };
}
