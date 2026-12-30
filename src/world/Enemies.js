// Baddies that turn up in free roam when the player is in something with guns: purple and olive
// gunboats at sea, raiders and hornets in the air, spiky buggies and clankers on land. Gentle on purpose: one or two at a time, slow
// shots that are easy to dodge, and a hit is only a bump. Beaten ones fall into bricks and gold.
import * as THREE from 'three';
import { createClock } from '../net/Glide.js';
import { createKit, piecesOf } from '../gfx/Kit.js';
import { ARMED } from '../fx/Weapons.js';
import { GUNS } from '../fx/Arsenal.js';
import { score } from '../fx/Score.js';
import { BOATS } from '../vehicle/Boats.js';
import { FLIERS } from '../vehicle/Plane.js';
import { build as buildRaider } from './Dogfight.js';
import { inOcean, waveAt, OCEAN, ISLANDS } from './Ocean.js';

const FIRST = 5, BREAK = 14;          // seconds before the first wave, and between waves
const SHOT = 46, SHOT_EVERY = 3.6;    // enemy cannonball speed and how often
const HEALTH = 3;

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

function wheels(kit, x, z, r) {
  [-x, x].forEach((px) => [-z, z].forEach((pz) => kit.wheel(px, r, pz, r, 2.4)));
}
export function buggy(kit) {     // a purple spiked buggy with big yellow eyes
  wheels(kit, 5.6, 5, 2.8);
  kit.brick('purple', 0, 2.4, 0, 9, 3, 14);
  kit.brick('dark', 0, 6.2, -2, 6, 3, 6);
  [-2.6, 2.6].forEach((x) => { kit.cyl('yellow', x, 6.6, 7, 1.6, 1, 'z'); kit.cyl('black', x, 6.6, 7.7, 0.7, 0.6, 'z'); });
  [-3.2, 0, 3.2].forEach((x) => kit.box('lime', x, 9.4, -2, 1, 2.6, 1));
}
export function clanker(kit) {   // a squat olive cart with an orange drum on top
  wheels(kit, 6, 4.6, 2.4);
  kit.brick('olive', 0, 2, 0, 10, 4, 13);
  kit.cyl('orange', 0, 8.6, -2, 3.2, 4);
  kit.cyl('black', 0, 7.4, 6, 1.2, 8, 'z');
  [-3, 3].forEach((x) => kit.box('white', x, 4.4, 6.8, 2.4, 1.2, 0.5));
}

export function createEnemies(scene, { world, burst, effects, onBeaten }) {
  const built = (make) => {
    const g = new THREE.Group(), kit = createKit();
    make(kit);
    kit.build(g);
    return g;
  };
  const boats = [snapper, grumbler].map(built), cars = [buggy, clanker].map(built);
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
  const theirs = pool(6, 0xff5a1f, 2.4);

  const foes = [];   // { group, air, hp, x, y, z, heading, circle, reload, flash }
  let wait = FIRST, turn = 0, ids = 0;
  let feed = null;   // the other device's baddies, when they are the ones we show
  const beaten = new Set();

  function make(air, sea, n) {
    const group = (air ? planes : sea ? boats : cars)[n].clone();
    group.rotation.order = 'YXZ';
    group.traverse((o) => { o.userData.debris = true; });
    scene.add(group);
    return group;
  }

  function spawn(s, air, sea) {
    const count = Math.random() < 0.4 ? 2 : 1;
    for (let i = 0; i < count; i++) {
      const a = s.heading + (Math.random() - 0.5) * 1.6 + i * 0.7, d = 200 + i * 30;
      let x = s.x + Math.sin(a) * d, z = s.z + Math.cos(a) * d;
      if (sea) {
        const ox = x - OCEAN.x, oz = z - OCEAN.z, out = Math.hypot(ox, oz), max = OCEAN.radius - 60;
        if (out > max) { x = OCEAN.x + ox / out * max; z = OCEAN.z + oz / out * max; }
      }
      if (!air && !sea && world.isWater(x, z)) continue;   // no buggies in the river
      const n = turn++ % 2, group = make(air, sea, n);
      foes.push({ id: ++ids, n, group, air, sea, hp: air || !sea ? 2 : HEALTH, x, y: air ? s.y : 0, z, heading: a + Math.PI, circle: i ? -1 : 1, reload: 2 + i, flash: 0 });
    }
  }

  function wander(f, s) {
    const swoop = Math.random() < 0.18;
    const a = s.heading + (Math.random() - 0.5) * (Math.random() < 0.7 ? 1.6 : 5);
    const d = swoop ? 0 : 60 + Math.random() * (f.air ? 120 : 80);
    f.goal = { x: s.x + Math.sin(a) * d, z: s.z + Math.cos(a) * d, height: (Math.random() - 0.4) * 40,
      speed: f.air ? 35 + Math.random() * 40 : 12 + Math.random() * 18 };
    f.think = 1.5 + Math.random() * 3.5;
  }

  function remove(i) { scene.remove(foes[i].group); foes.splice(i, 1); }
  function clear() {
    while (foes.length) remove(0);
    theirs.forEach((b) => { b.mesh.visible = false; });
    wait = FIRST;
  }

  // Did something at p with this reach hit a baddie? Takes off health; true if it hit.
  function hit(p, radius = 6, damage = 1) {
    const i = foes.findIndex((f) => Math.hypot(f.x - p.x, f.z - p.z) < radius + 7 && Math.abs(f.y + 5 - p.y) < radius + 9);
    if (i < 0) return false;
    const f = foes[i];
    f.hp -= damage;
    f.flash = 0.3;
    if (f.ghost) api.tell?.({ t: 'foe-hit', id: f.id, damage });
    if (f.hp > 0) return true;
    onBeaten();
    score(f.air ? 300 : 200);
    if (f.ghost) beaten.add(f.id);
    else api.tell?.({ t: 'foe-gone', id: f.id });
    blowUp(i);
    return true;
  }
  function blowUp(i) {
    const f = foes[i];
    burst.shatter(piecesOf(f.group), 0, 0);
    effects.explode(f.x, f.y + 6, f.z, 80);
    remove(i);
    if (!foes.length) wait = BREAK;
  }

  // Two devices in one place (net/Multiplayer.js). `share` lists this side's own baddies; `mirror`
  // takes the other side's. `lead` (the guest) always shows the host's; the host shows the guest's
  // only while it has none of its own.
  const r = (v) => Math.round(v * 100) / 100;
  const share = () => ({
    foes: foes.filter((f) => !f.ghost).map((f) => [f.id, f.air ? 1 : f.sea ? 2 : 0, f.n, r(f.x), r(f.y), r(f.z), r(f.heading), f.hp]),
    balls: theirs.filter((b) => !b.ghost && b.mesh.visible).map((b) => b.mesh.position.toArray().map(r)),
  });
  const clock = createClock();
  function mirror(data, lead) {
    const list = data.foes.filter((a) => a.length === 8 && a.every(Number.isFinite) && (a[2] === 0 || a[2] === 1) && !beaten.has(a[0]));
    if (!list.length && !data.foes.length) { feed = null; return; }
    if (!lead && foes.some((f) => !f.ghost)) return;
    clock.beat();
    feed = { at: performance.now(), list, balls: data.balls.filter((b) => b.length === 3 && b.every(Number.isFinite)).slice(0, theirs.length) };
  }
  // The other side hit, or destroyed, one of the baddies.
  function remoteHit(id, damage) {
    const i = foes.findIndex((f) => !f.ghost && f.id === id);
    if (i < 0 || !Number.isFinite(damage)) return;
    foes[i].hp -= damage;
    foes[i].flash = 0.3;
    if (foes[i].hp <= 0) blowUp(i);
  }
  function remoteGone(id) {
    const i = foes.findIndex((f) => f.ghost && f.id === id);
    beaten.add(id);
    if (i >= 0) blowUp(i);
  }

  function dropGhosts() {
    for (let i = foes.length - 1; i >= 0; i--) if (foes[i].ghost) remove(i);
    theirs.forEach((b) => { if (b.ghost) b.ghost = b.mesh.visible = false; });
  }
  function follow(dt, s) {
    const ease = clock.step(dt);
    const wanted = new Map(feed.list.map((a) => [a[0], a]));
    for (let i = foes.length - 1; i >= 0; i--) if (!foes[i].ghost || !wanted.has(foes[i].id)) remove(i);
    for (const [id, kind, n, x, y, z, heading, hp] of feed.list) {
      if (beaten.has(id)) continue;
      let f = foes.find((o) => o.id === id);
      if (!f) {
        const air = kind === 1, sea = kind === 2;
        foes.push(f = { id, n, group: make(air, sea, n), air, sea, hp, ghost: true, x, y, z, heading, flash: 0 });
      }
      f.hp = Math.min(f.hp, hp);
      f.x += (x - f.x) * ease;
      f.y += (y - f.y) * ease;
      f.z += (z - f.z) * ease;
      f.heading += Math.atan2(Math.sin(heading - f.heading), Math.cos(heading - f.heading)) * ease;
      f.flash = Math.max(0, f.flash - dt);
      f.group.position.set(f.x, f.y + Math.sin(f.flash * 40) * f.flash * 4, f.z);
      f.group.rotation.set(0, f.heading, f.air ? 0 : Math.sin(f.flash * 30) * f.flash);
    }
    theirs.forEach((b, i) => {
      const at = feed.balls[i];
      b.ghost = true;
      b.mesh.visible = !!at;
      if (!at) return;
      b.mesh.position.set(...at);
      if (Math.hypot(at[0] - s.x, at[2] - s.z) < 9 && Math.abs(at[1] - s.y - 5) < 9) {
        s.speed *= 0.5;
        effects.explode(...at, 12);
        feed.balls[i] = null;
      }
    });
    wait = BREAK;
  }

  function fire(list, x, y, z, tx, ty, tz, speed) {
    const b = list.find((q) => !q.mesh.visible);
    if (!b) return;
    b.mesh.position.set(x, y, z);
    b.v.set(tx - x, ty - y, tz - z).setLength(speed);
    b.mesh.visible = true;
    b.age = 0;
  }

  // s: the player's vehicle state. allowed: free roam with enemies switched on.
  function update(dt, s, allowed) {
    if (feed && allowed && performance.now() - feed.at < 1500) { follow(dt, s); return; }
    if (foes.some((f) => f.ghost) || theirs.some((b) => b.ghost)) dropGhosts();
    const armed = s.type in GUNS || s.type in ARMED;
    const air = armed && !!FLIERS[s.type];
    const sea = armed && !!BOATS[s.type] && inOcean(s.x, s.z);
    const land = armed && !air && !BOATS[s.type] && !inOcean(s.x, s.z);
    if (!allowed || (!sea && !air && !land)) { if (foes.length || wait !== FIRST) clear(); return; }

    // A starfighter's waves wait until it is up in the sky.
    if (!foes.length && (!air || s.airborne) && (wait -= dt) <= 0) { spawn(s, air, sea); wait = BREAK; }

    for (let i = foes.length - 1; i >= 0; i--) {
      const f = foes[i];
      const dx = s.x - f.x, dz = s.z - f.z, d = Math.hypot(dx, dz);
      if (d > 700 || f.air !== air || f.sea !== sea) { remove(i); continue; }
      // Each one has its own mind: it picks a spot and a speed, goes there, then picks again. Mostly
      // somewhere in front of the player, so there is something to see; sometimes a swoop or a detour.
      f.age = (f.age || 0) + dt;
      if (!f.goal || (f.think -= dt) <= 0 || Math.hypot(f.goal.x - f.x, f.goal.z - f.z) < 15) wander(f, s);
      const lost = d > 230;   // left far behind: hurry back into view
      if (lost && f.think > 1) wander(f, s), f.think = 1;
      const px = f.x, pz = f.z;
      const want = Math.atan2(f.goal.x - f.x, f.goal.z - f.z);
      const turning = Math.atan2(Math.sin(want - f.heading), Math.cos(want - f.heading));
      const steer = Math.max(-1, Math.min(1, turning * 2)) * (f.air ? 1.3 : 1.7);
      f.heading += steer * dt;
      const speed = lost ? (f.air ? Math.abs(s.speed) + 35 : 34) : f.goal.speed;
      f.x += Math.sin(f.heading) * speed * dt;
      f.z += Math.cos(f.heading) * speed * dt;
      const diff = -steer * 0.45;
      if (f.air) f.y += Math.max(-16, Math.min(16, Math.max(20, s.y + f.goal.height) - f.y)) * dt;
      else if (f.sea) {
        for (const isle of ISLANDS) {
          const ix = f.x - isle.x, iz = f.z - isle.z, id = Math.hypot(ix, iz), min = isle.r + 10;
          if (id < min) { f.x = isle.x + ix / (id || 1) * min; f.z = isle.z + iz / (id || 1) * min; }
        }
        f.y = waveAt(f.x, f.z) - 1.8;
      } else {
        // On land they bash through whatever is in the way, as the player does.
        for (let k = world.colliders.length - 1; k >= 0; k--) {
          const c = world.colliders[k];
          if (c.wall || f.x < c.minX - 5 || f.x > c.maxX + 5 || f.z < c.minZ - 5 || f.z > c.maxZ + 5) continue;
          world.smash(c, { heading: f.heading, speed: 20, nobody: true });
          world.colliders.splice(k, 1);
        }
        if (world.isWater(f.x, f.z)) { f.x = px; f.z = pz; f.think = 0; }   // buggies stay dry too
        f.y = world.groundAt(f.x, f.z);
      }
      f.flash = Math.max(0, f.flash - dt);
      f.group.position.set(f.x, f.y + Math.sin(f.flash * 40) * f.flash * 4, f.z);
      f.group.rotation.set(0, f.heading, f.air ? -Math.max(-0.5, Math.min(0.5, diff)) : Math.sin(f.flash * 30) * f.flash);
      f.reload -= dt;
      // Aimed at where the player is now, so moving on dodges it.
      if (f.reload <= 0 && d < 170 && !s.cloak) {
        f.reload = SHOT_EVERY + Math.random();
        fire(theirs, f.x, f.y + 8, f.z, s.x, s.y + 5, s.z, SHOT + (f.air ? Math.abs(s.speed) * 0.3 : 0));
      }
    }

    for (const b of theirs) {
      if (!b.mesh.visible) continue;
      b.age += dt;
      b.mesh.position.addScaledVector(b.v, dt);
      const p = b.mesh.position;
      let done = b.age > 4 || p.y < 0;
      if (Math.hypot(p.x - s.x, p.z - s.z) < 9 && Math.abs(p.y - s.y - 5) < 9) {
        s.speed *= 0.5;   // only a bump
        onBump?.();
        effects.explode(p.x, p.y, p.z, 12);
        done = true;
      }
      if (done) b.mesh.visible = false;
    }
  }

  const api = { update, clear, hit, foes, share, mirror, remoteHit, remoteGone, tell: null };
  return api;
}
