// The Danger Zone Arena: an open square of roads with warning signs round it, and a pack of spiky
// carts that battle each other and go for anyone who drives up close. They never leave the arena.
import * as THREE from 'three';
import { createKit, piecesOf } from '../gfx/Kit.js';
import { score } from '../fx/Score.js';
import { buggy, clanker } from './Enemies.js';
import { DANGER } from './Layout.js';

const X0 = DANGER.x - 90, X1 = DANGER.x + 90, Z0 = DANGER.z - 240, Z1 = DANGER.z + 240;
const BOTS = 12, NEAR = 75, SIGHT = 600, SPEED = 22, SHOT = 60;
const inside = (x, z) => x > X0 && x < X1 && z > Z0 && z < Z1;
const somewhere = () => ({ x: X0 + 14 + Math.random() * (X1 - X0 - 28), z: Z0 + 14 + Math.random() * (Z1 - Z0 - 28) });

// A yellow warning board: hazard stripes, a triangle each end and two lines of words.
function board(top, bottom) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 160;
  const g = c.getContext('2d');
  g.fillStyle = '#f2cd37';
  g.fillRect(0, 0, 512, 160);
  g.fillStyle = '#16171a';
  for (let x = -40; x < 540; x += 44) for (const y of [0, 140]) {
    g.beginPath();
    g.moveTo(x, y + 20); g.lineTo(x + 20, y); g.lineTo(x + 40, y); g.lineTo(x + 20, y + 20);
    g.fill();
  }
  for (const x of [46, 466]) {
    g.beginPath();
    g.moveTo(x, 42); g.lineTo(x + 34, 112); g.lineTo(x - 34, 112);
    g.fill();
    g.fillStyle = '#f2cd37';
    g.fillRect(x - 4, 66, 8, 24);
    g.fillRect(x - 4, 96, 8, 8);
    g.fillStyle = '#16171a';
  }
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = '900 38px system-ui, sans-serif';
  g.fillStyle = '#b3140a';
  g.fillText(top, 256, 58, 340);
  g.font = '800 34px system-ui, sans-serif';
  g.fillStyle = '#16171a';
  g.fillText(bottom, 256, 106, 340);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshBasicMaterial({ map });
}

function scenery() {
  const group = new THREE.Group();
  const kit = createKit();
  const name = board('DANGER ZONE ARENA', 'WARNING!'), keep = board('DANGER!', 'BATTLE BOTS AHEAD');
  const face = new THREE.PlaneGeometry(1, 1);
  const sign = (material, x, y, z, w, turn) => {
    for (const back of [0, Math.PI]) {   // readable from both sides
      const m = new THREE.Mesh(face, material);
      m.position.set(x, y, z);
      m.rotation.y = turn + back;
      m.scale.set(w, w * 160 / 512, 1);
      m.translateZ(0.3);
      group.add(m);
    }
  };
  // An arch over every road that leads in: turn 0 faces north and south, a quarter turn east and west.
  const arch = (x, z, turn) => {
    const sx = Math.cos(turn) * 13, sz = -Math.sin(turn) * 13;
    [-1, 1].forEach((s) => {
      for (let y = 0; y < 21; y += 3) kit.box(y % 6 ? 'black' : 'yellow', x + s * sx, y, z + s * sz, 2, 3, 2);
      kit.box('red', x + s * sx, 31, z + s * sz, 2.4, 2, 2.4);
    });
    sign(name, x, 26, z, 28, turn);
  };
  for (let x = X0 + 60; x < X1; x += 60) { arch(x, Z0, 0); arch(x, Z1, 0); }
  for (let z = Z0 + 60; z < Z1; z += 120) { arch(X0, z, Math.PI / 2); arch(X1, z, Math.PI / 2); }
  // A low black and yellow kerb all round, open where the roads come through, with boards along it.
  const kerb = (ax, az, bx, bz, turn) => {
    const length = Math.hypot(bx - ax, bz - az);
    for (let d = 3, i = 0; d < length; d += 6, i++) {
      const x = ax + (bx - ax) * d / length, z = az + (bz - az) * d / length;
      const along = turn ? z : x;
      if (Math.abs(along - Math.round(along / 60) * 60) < 13) continue;
      kit.box(i % 2 ? 'black' : 'yellow', x, 0, z, turn ? 1.6 : 6, 1.4, turn ? 6 : 1.6);
      if (((along % 60) + 60) % 60 === 33) {
        kit.box('dark', x, 0, z, 0.8, 8, 0.8);
        sign(keep, x, 10, z, 16, turn);
      }
    }
  };
  kerb(X0 + 10, Z0 + 10, X1 - 10, Z0 + 10, 0);
  kerb(X0 + 10, Z1 - 10, X1 - 10, Z1 - 10, 0);
  kerb(X0 + 10, Z0 + 10, X0 + 10, Z1 - 10, Math.PI / 2);
  kerb(X1 - 10, Z0 + 10, X1 - 10, Z1 - 10, Math.PI / 2);
  kit.build(group);
  group.traverse((o) => { o.userData.debris = true; });
  return group;
}

export function createDangerZone(scene, { burst, effects, onBeaten }) {
  const signs = scenery();
  signs.visible = false;
  scene.add(signs);

  const models = [buggy, clanker].map((make) => { const g = new THREE.Group(), kit = createKit(); make(kit); kit.build(g); return g; });
  const ballShape = new THREE.SphereGeometry(1.8, 8, 6), ballSkin = new THREE.MeshBasicMaterial({ color: 0xff5a1f });
  const balls = Array.from({ length: BOTS }, () => {
    const mesh = new THREE.Mesh(ballShape, ballSkin);
    mesh.visible = false;
    mesh.userData.debris = true;
    scene.add(mesh);
    return { mesh, v: new THREE.Vector3(), age: 0, from: null };
  });
  const foes = [];
  const bots = Array.from({ length: BOTS }, (_, i) => {
    const group = models[i % 2].clone();
    group.traverse((o) => { o.userData.debris = true; });
    group.visible = false;
    scene.add(group);
    return { group, hp: 0, wait: 0, flash: 0, reload: Math.random() * 2, x: 0, y: 0, z: 0, heading: 0, side: i % 2 ? 1 : -1 };
  });

  function place(f) {
    Object.assign(f, somewhere(), { hp: 3, heading: Math.random() * 6.3, goal: null });
    f.group.visible = true;
    foes.push(f);
  }
  function hurt(f, damage, near) {
    f.hp -= damage;
    f.flash = 0.3;
    if (f.hp > 0) return false;
    if (near) {
      burst.shatter(piecesOf(f.group), 0, 0);
      effects.explode(f.x, 6, f.z, 45);
    }
    foes.splice(foes.indexOf(f), 1);
    f.group.visible = false;
    f.wait = 5 + Math.random() * 5;
    return true;
  }
  // The player's own guns (fx/Arsenal.js).
  function hit(p, radius = 6, damage = 1) {
    const f = foes.find((o) => Math.hypot(o.x - p.x, o.z - p.z) < radius + 7 && Math.abs(o.y + 5 - p.y) < radius + 9);
    if (!f) return false;
    if (hurt(f, damage, true)) { score(200); onBeaten(); }
    return true;
  }

  function clear() {
    foes.length = 0;
    bots.forEach((f) => { f.group.visible = false; f.wait = 0; f.hp = 0; });
    balls.forEach((b) => { b.mesh.visible = false; });
  }

  // s: the player's vehicle state. battle: free roam with enemies switched on.
  function update(dt, s, battle) {
    const far = Math.max(Math.abs(s.x - DANGER.x) - 90, Math.abs(s.z - DANGER.z) - 240);
    signs.visible = far < SIGHT;
    if (!battle || far > SIGHT / 2) { if (foes.length) clear(); return; }
    for (const f of bots) {
      if (!f.group.visible) {
        if ((f.wait -= dt) <= 0) place(f);
        continue;
      }
      // Go for the player when they are close and low, otherwise for the nearest other bot.
      const near = !s.cloak && s.y < 30 && Math.hypot(s.x - f.x, s.z - f.z) < NEAR;
      let t = near ? s : null, best = Infinity;
      if (!t) for (const o of foes) {
        const d = o === f ? Infinity : Math.hypot(o.x - f.x, o.z - f.z);
        if (d < best) { best = d; t = o; }
      }
      const d = t ? Math.hypot(t.x - f.x, t.z - f.z) : Infinity;
      if (!f.goal || (f.think -= dt) <= 0 || Math.hypot(f.goal.x - f.x, f.goal.z - f.z) < 10) {
        f.goal = t && d > 45 && Math.random() < 0.7 ? { x: t.x, z: t.z } : somewhere();
        f.think = 1 + Math.random() * 3;
      }
      const want = Math.atan2(f.goal.x - f.x, f.goal.z - f.z);
      const turn = Math.atan2(Math.sin(want - f.heading), Math.cos(want - f.heading));
      f.heading += Math.max(-1, Math.min(1, turn * 2)) * 2 * dt;
      f.x = Math.max(X0 + 12, Math.min(X1 - 12, f.x + Math.sin(f.heading) * SPEED * dt));
      f.z = Math.max(Z0 + 12, Math.min(Z1 - 12, f.z + Math.cos(f.heading) * SPEED * dt));
      f.flash = Math.max(0, f.flash - dt);
      f.group.position.set(f.x, Math.abs(Math.sin(f.flash * 40)) * f.flash * 4, f.z);
      f.group.rotation.y = f.heading;
      f.reload -= dt;
      if (f.reload <= 0 && d < 110) {
        const b = balls.find((q) => !q.mesh.visible);
        f.reload = (near ? 2.6 : 1.4) + Math.random();
        if (b) {
          b.mesh.position.set(f.x, 8, f.z);
          b.v.set(t.x - f.x, near ? s.y - 3 : -3, t.z - f.z).setLength(SHOT);
          Object.assign(b, { from: f, age: 0 });
          b.mesh.visible = true;
        }
      }
    }
    const watching = far < 120;
    for (const b of balls) {
      if (!b.mesh.visible) continue;
      b.age += dt;
      const p = b.mesh.position.addScaledVector(b.v, dt);
      let done = b.age > 2.5 || p.y < 0 || !inside(p.x, p.z);
      if (!done && Math.hypot(p.x - s.x, p.z - s.z) < 9 && Math.abs(p.y - s.y - 5) < 9) {
        s.speed *= 0.5;   // only a bump
        effects.explode(p.x, p.y, p.z, 12);
        done = true;
      }
      const f = !done && foes.find((o) => o !== b.from && Math.hypot(o.x - p.x, o.z - p.z) < 8);
      if (f) {
        if (!hurt(f, 1, watching) && watching) effects.explode(p.x, p.y, p.z, 8);
        done = true;
      }
      if (done) b.mesh.visible = false;
    }
  }

  return { update, clear, hit, foes };
}
