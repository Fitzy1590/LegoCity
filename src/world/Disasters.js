import * as THREE from 'three';
import { createKit } from '../gfx/Kit.js';
import { GIANTS } from '../vehicle/Giants.js';
import { GIANT_VOICES, MOMENTS } from '../fx/Voices.js';
import { note } from '../fx/Sound.js';

// Rare big moments in free roam: one of our own giant monsters comes stomping, to be blasted until
// its health bar is empty, or a natural disaster passes through (meteor shower, twister, earthquake).
// Nothing hurts the player, there are no words on screen, and the city is rebuilt afterwards.

const FIRST = 180, GAP = 360, SPREAD = 240;   // seconds of driving: first one, then at least and up to this much more
const HEALTH = 20, STAYS = 90, DISASTER = 22;
const MONSTERS = ['trex', 'crag', 'wobble', 'frost'];   // the tall ones, seen over the houses

export function createDisasters(scene, { world, burst, effects, speak, award, gold, party, aim, claim, release, shots, glowing }) {
  const root = new THREE.Group();
  scene.add(root);
  let wait = FIRST, now = null, car = null, last = '';
  const quiet = (o) => { o.userData.debris = true; return o; };

  // Knock down one building near (x, z). It comes back once the player has moved away.
  function topple(x, z, r) {
    for (let i = world.colliders.length - 1; i >= 0; i--) {
      const c = world.colliders[i];
      if (c.wall || Math.hypot(Math.max(c.minX, Math.min(x, c.maxX)) - x, Math.max(c.minZ, Math.min(z, c.maxZ)) - z) > r) continue;
      world.smash(c, { x, z, heading: Math.random() * 6.28, speed: 18, nobody: true }, true);
      world.colliders.splice(i, 1);
      return true;
    }
    return false;
  }
  const bits = (x, y, z, n, colors, spread = 8) => burst.shatter(Array.from({ length: n }, (_, i) => ({ x: x + (Math.random() - 0.5) * spread, y: y + Math.random() * spread, z: z + (Math.random() - 0.5) * spread, w: 1.8, h: 1.2, d: 1.8, color: colors[i % colors.length] })), 0, 0);
  const ahead = (d, side = 0) => ({ x: car.x + Math.sin(car.heading) * d + Math.cos(car.heading) * side, z: car.z + Math.cos(car.heading) * d - Math.sin(car.heading) * side });

  // ---- the monster ----
  function monster() {
    const def = GIANTS[MONSTERS[Math.floor(Math.random() * MONSTERS.length)]];
    const g = new THREE.Group(), body = new THREE.Group(), kit = createKit();
    def.draw(kit);
    def.legs.forEach(([x, z, w, h, d, c]) => kit.box(c, x, 0, z, w, h, d));
    kit.build(body);
    body.traverse(quiet);
    body.scale.setScalar(def.scale * 0.72);
    g.add(body);
    // Health: a bar over its head that shrinks and turns from green to red.
    const size = new THREE.Box3().setFromObject(body).getSize(new THREE.Vector3());
    const bar = (color, w, h, order) => {
      const s = quiet(new THREE.Sprite(new THREE.SpriteMaterial({ color, depthTest: false })));
      s.center.set(0, 0.5);
      s.scale.set(w, h, 1);
      s.renderOrder = order;
      s.position.y = Math.min(size.y + 4, 21);   // low enough to stay in view close up
      g.add(s);
      return s;
    };
    // Both grow from the left, so sit them half a width over to be centred.
    const back = bar(0x0f172a, 21, 4.4, 10), fill = bar(0x10b981, 20, 3.2, 11);
    back.center.x = 0.5;
    fill.center.x = 0.5;
    const home = ahead(80);
    g.position.set(home.x, 60, home.z);   // drops in from the sky
    root.add(g);

    const at = { x: home.x, y: 14, z: home.z, plain: true };   // arrows only, no beam over it
    let hp = HEALTH, age = 0, step = 0, stomp = 1, cooled = 0, bumped = 0, flash = 0;
    const balls = [];
    const ball = new THREE.SphereGeometry(1.6, 10, 8), skin = new THREE.MeshBasicMaterial({ color: 0xf2cd37 });
    GIANT_VOICES[def.name].roar();
    speak('A monster! Blast it!');

    function hurt(n) {
      if (hp <= 0) return;
      hp = Math.max(0, hp - n);
      flash = 0.25;
      note(300 + (HEALTH - hp) * 25, 0, 0.09, 'square', 0.09);
      fill.material.color.set(hp > HEALTH / 2 ? 0x10b981 : hp > HEALTH / 4 ? 0xf59e0b : 0xef4444);
    }
    claim('missile', 'BLAST', () => {
      if (cooled > 0 || hp <= 0) return;
      cooled = 0.3;
      const m = quiet(new THREE.Mesh(ball, skin));
      m.position.set(car.x, car.y + 5, car.z);
      root.add(m);
      balls.push({ m, t: 0, from: m.position.clone() });
      note(500, 0, 0.12, 'sawtooth', 0.08, 120);
    });

    return {
      update(dt) {
        age += dt;
        cooled -= dt;
        bumped -= dt;
        flash = Math.max(0, flash - dt);
        // Stomps slowly round where it landed, knocking things over.
        const x = home.x + Math.sin(age * 0.18) * 35, z = home.z + Math.sin(age * 0.27) * 35;
        g.rotation.y = Math.atan2(car.x - g.position.x, car.z - g.position.z);
        g.position.set(x, Math.max(0, g.position.y - 70 * dt), z);
        g.position.y += g.position.y < 2 ? Math.abs(Math.sin(age * 4)) * 1.6 : 0;
        body.scale.setScalar(def.scale * 0.72 * (1 - flash * 0.3));
        fill.scale.x = 20 * hp / HEALTH;
        at.x = x;
        at.z = z;
        aim(at);
        if ((stomp -= dt) <= 0) {
          stomp = 0.8;
          if (topple(x, z, def.radius + 8)) effects.explode(x, 2, z, 25);
          GIANT_VOICES[def.name].step?.();
          if (++step % 9 === 0) GIANT_VOICES[def.name].roar();
        }
        for (let i = balls.length - 1; i >= 0; i--) {
          const b = balls[i], u = Math.min(1, (b.t += dt) / 0.6);
          b.m.position.lerpVectors(b.from, new THREE.Vector3(x, 14, z), u);
          b.m.position.y += Math.sin(u * Math.PI) * 14;
          if (u < 1) continue;
          root.remove(b.m);
          balls.splice(i, 1);
          hurt(1);
          bits(x, 14, z, 8, [0xf2cd37, 0xc91a09], 6);
        }
        const d = Math.hypot(car.x - x, car.z - z);
        if (d < def.radius + 6 && car.y < 12 && bumped <= 0) {   // ram it: it loses health, the car bounces off
          bumped = 1.2;
          hurt(2);
          car.speed = -Math.sign(car.speed || 1) * 24;
          bits(car.x, 4, car.z, 14, [0xf2cd37, 0xf4f4f4], 6);
        }
        if (bumped <= 0 && ((glowing() && d < 30) || shots().some((s) => Math.hypot(s.x - x, s.z - z) < s.r + def.radius))) {
          bumped = 0.25;
          hurt(1);
        }
        if (hp <= 0) {   // beaten: it falls apart into bricks
          bits(x, 2, z, 140, [0xc91a09, 0xf2cd37, 0x0055bf, 0x237841, 0x8a3fc0], 18);
          effects.explode(x, 8, z, 80);
          party.celebrate(car.x, car.y, car.z, car.heading);
          MOMENTS.fanfare();
          gold(20);
          award('monster');
          return true;
        }
        return age > STAYS || d > 320;
      },
      end() {
        release();
        aim(null);
        ball.dispose();
        skin.dispose();
      },
      get hp() { return hp; }, get at() { return at; },
    };
  }

  // ---- meteor shower ----
  function meteors() {
    const geo = new THREE.DodecahedronGeometry(3.2), skin = new THREE.MeshBasicMaterial({ color: 0xff7a1a });
    const rocks = Array.from({ length: 7 }, () => { const m = quiet(new THREE.Mesh(geo, skin)); m.visible = false; root.add(m); return m; });
    let age = 0, next = 0, boom = 0;
    return {
      update(dt) {
        age += dt;
        next -= dt;
        boom -= dt;
        const free = rocks.find((r) => !r.visible);
        if (next <= 0 && free && age < DISASTER - 4) {
          next = 0.7;
          const p = ahead(35 + Math.random() * 45, (Math.random() < 0.5 ? -1 : 1) * (6 + Math.random() * 12));
          free.position.set(p.x + 14, 48, p.z);
          free.visible = true;
          note(900, 0, 0.6, 'sine', 0.05, 200);
        }
        for (const r of rocks) {
          if (!r.visible) continue;
          r.position.x -= 10 * dt;
          r.position.y -= 34 * dt;
          if (Math.random() < dt * 8) bits(r.position.x + 3, r.position.y + 2, r.position.z, 2, [0xf2cd37, 0xff7a1a], 3);   // a fiery tail
          r.rotation.x += dt * 5;
          if (r.position.y > 2) continue;
          r.visible = false;
          topple(r.position.x, r.position.z, 10);
          bits(r.position.x, 1, r.position.z, 14, [0xff7a1a, 0xf2cd37, 0x4a4f57]);
          if (boom <= 0) { boom = 0.6; effects.explode(r.position.x, 1, r.position.z, 30); }
        }
        return age > DISASTER;
      },
      end() { geo.dispose(); skin.dispose(); },
    };
  }

  // ---- twister ----
  function twister() {
    const N = 70, geo = new THREE.BoxGeometry(2.4, 1.6, 2.4), skin = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.85 });
    const swirl = quiet(new THREE.InstancedMesh(geo, skin, N));
    const tint = new THREE.Color();
    for (let i = 0; i < N; i++) swirl.setColorAt(i, tint.setHex([0xb8c2cc, 0x8d99a6, 0xd5dde5, 0xc91a09, 0xf2cd37][i % 7 < 5 ? i % 3 : 3 + (i % 2)]));
    swirl.frustumCulled = false;
    root.add(swirl);
    const dummy = new THREE.Object3D(), at = ahead(75, 12);
    let age = 0, stomp = 0, hopped = 0;
    MOMENTS.swoosh();
    return {
      update(dt) {
        age += dt;
        stomp -= dt;
        hopped -= dt;
        // Wanders from side to side up the road ahead, never far off.
        const to = ahead(55, Math.sin(age * 0.7) * 16), k = Math.min(1, dt * 0.9);
        at.x += (to.x - at.x) * k;
        at.z += (to.z - at.z) * k;
        const { x, z } = at;
        for (let i = 0; i < N; i++) {
          const h = i / N, a = age * (7 - h * 3) + i * 2.4, r = 3 + h * 14;
          dummy.position.set(x + Math.cos(a) * r, h * 46 + 1, z + Math.sin(a) * r);
          dummy.rotation.y = a;
          dummy.scale.setScalar(Math.min(1, age, DISASTER - age + 0.01) * (0.6 + h));
          dummy.updateMatrix();
          swirl.setMatrixAt(i, dummy.matrix);
        }
        swirl.instanceMatrix.needsUpdate = true;
        if (stomp <= 0) {
          stomp = 0.6;
          topple(x, z, 12);
          note(90 + Math.random() * 60, 0, 0.55, 'sawtooth', 0.05, 160);
        }
        // Caught in it: a big friendly toss into the air.
        if (hopped <= 0 && !car.airborne && Math.hypot(car.x - x, car.z - z) < 9) {
          hopped = 3;
          Object.assign(car, { airborne: true, vy: 55, airtime: 0, y: car.y + 0.6 });
          MOMENTS.go();
        }
        return age > DISASTER;
      },
      end() { geo.dispose(); skin.dispose(); swirl.dispose(); },
    };
  }

  // ---- earthquake ----
  function quake(group) {
    let age = 0, next = 0, rumble = 0, fall = 1;
    return {
      update(dt) {
        age += dt;
        if ((rumble -= dt) <= 0) { rumble = 0.25; note(40 + Math.random() * 25, 0, 0.3, 'sawtooth', 0.09); }
        if (!car.airborne) group.position.y += Math.abs(Math.sin(age * 23)) * 0.7;
        if ((next -= dt) <= 0) {
          next = 0.45;
          const p = ahead(10 + Math.random() * 60, (Math.random() - 0.5) * 60);
          const c = world.colliders.find((o) => !o.wall && Math.hypot((o.minX + o.maxX) / 2 - p.x, (o.minZ + o.maxZ) / 2 - p.z) < 25);
          if (c) world.smash.chip(c, p);
          bits(p.x, 1, p.z, 5, [0x9aa0a6, 0x4a4f57], 6);
        }
        if ((fall -= dt) <= 0) { fall = 3; const p = ahead(45, (Math.random() - 0.5) * 50); topple(p.x, p.z, 16); }
        return age > DISASTER - 6;
      },
      end() {},
    };
  }

  const KINDS = { monster, meteors, twister, quake };

  function stop() {
    if (!now) return;
    now.run.end();
    for (const o of [...root.children]) {
      root.remove(o);
      o.traverse((m) => { if (m.isSprite) m.material.dispose(); });
    }
    now = null;
  }
  function start(kind, s, group) {
    stop();
    car = s;
    last = kind;
    wait = GAP + Math.random() * SPREAD;
    now = { kind, run: KINDS[kind](group) };
    if (kind !== 'monster') [392, 523, 392].forEach((f, i) => note(f, i * 0.18, 0.16, 'triangle', 0.1));
  }

  // free: driving about in free roam. foes: the menu's enemy switch (off: no monsters). group: the vehicle model.
  function update(dt, s, free, foes, group) {
    car = s;
    if (!free) return stop();
    if (now) {
      if (now.run.update(dt)) stop();
      return;
    }
    if (Math.abs(s.speed) < 8 || (wait -= dt) > 0 || s.airborne) return;
    // Monsters turn up as often as all the disasters together.
    const rest = ['meteors', 'twister', 'quake'].filter((k) => k !== last);
    start(foes && last !== 'monster' ? 'monster' : rest[Math.floor(Math.random() * rest.length)], s, group);
  }
  return { update, stop, start, get active() { return !!now; }, get now() { return now; } };
}
