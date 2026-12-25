import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MOMENTS } from '../fx/Voices.js';
import { FX } from '../fx/Sound.js';
import { surprises } from './Surprises.js';

// Friendly surprises that turn up just ahead while driving round in free roam: a present on a
// parachute, balloons to pop, a flying saucer dropping coins, a duck family crossing, a giant
// beach ball and fireworks. One at a time, no words, and nothing that can hurt.

const AHEAD = 65;                 // how far down the road a surprise turns up
const COLOURS = [0xe0201a, 0x0055bf, 0xf2cd37, 0x237841, 0xfe8a18, 0x8a3fc0, 0xfc97ac];

// Boxes [colour, x, y, z, w, h, d] as one mesh with its colours in the points: one draw call.
const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35 });
function blocks(list) {
  const parts = list.map(([colour, x, y, z, w, h, d]) => {
    const g = new THREE.BoxGeometry(w, h, d).translate(x, y, z), c = new THREE.Color(colour);
    const colours = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < colours.length; i += 3) colours.set([c.r, c.g, c.b], i);
    return g.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  });
  const mesh = new THREE.Mesh(mergeGeometries(parts), paint);
  parts.forEach((g) => g.dispose());
  mesh.userData.debris = true;    // never smashed with the scenery
  return mesh;
}

const duck = (body, scale) => {
  const mesh = blocks([[body, 0, 2, 0, 2.6, 2.2, 3.6], [body, 0, 4.2, 1.5, 1.8, 1.8, 1.8], [0xfe8a18, 0, 4, 2.9, 1.1, 0.6, 1.1],
    [0x1b1d22, 0, 4.7, 2.45, 1.9, 0.35, 0.35], [0xfe8a18, -0.7, 0.45, 0.2, 0.8, 0.9, 1.2], [0xfe8a18, 0.7, 0.45, 0.2, 0.8, 0.9, 1.2]]);
  mesh.scale.setScalar(scale);
  return mesh;
};

export function createEvents(scene, world, { burst, party, gold }) {
  const group = new THREE.Group();
  scene.add(group);
  let now = null, wait = 12, last = '';
  // In December Santa comes first.
  let first = new Date().getMonth() === 11 ? 'santa' : null;
  let wet = false;

  const bits = (x, y, z, colours, n) => burst.shatter(Array.from({ length: n }, (_, i) => ({ x: x + Math.random() * 4 - 2, y: y + Math.random() * 3,
    z: z + Math.random() * 4 - 2, w: 1.4, h: 1, d: 1.4, color: colours[i % colours.length] })), 0, 0);
  const near = (m, s, r) => Math.hypot(m.position.x - s.x, m.position.z - s.z) < r;
  const coinShape = new THREE.CylinderGeometry(1.6, 1.6, 0.4, 16).rotateX(Math.PI / 2);
  const coinSkin = new THREE.MeshStandardMaterial({ color: 0xffc400, metalness: 0.5, roughness: 0.3, emissive: 0x553c00 });
  const ballShape = new THREE.SphereGeometry(1, 20, 14);

  // Each kind takes the spot { x, z, ux, uz } (u: the way the car is going) and returns
  // step(dt, car state, age), which may return true when it is over.
  const KINDS = {
    present(at) {
      const box = blocks([[0xe0201a, 0, 2.5, 0, 6, 5, 6], [0xf2cd37, 0, 2.5, 0, 6.2, 5.2, 1.2], [0xf2cd37, 0, 2.5, 0, 1.2, 5.2, 6.2], [0xf2cd37, 0, 5.8, 0, 3, 1, 1.4]]);
      const chute = blocks([-2, -1, 0, 1, 2].map((i) => [i % 2 ? 0xf4f4f4 : 0x0055bf, i * 3.2, 14 - Math.abs(i) * 1.2, 0, 3.2, 1.4, 9]));
      box.add(chute);
      box.position.set(at.x, 22, at.z);
      group.add(box);
      return (dt, s) => {
        box.position.y = Math.max(0.3, box.position.y - 9 * dt);
        chute.visible = box.position.y > 0.3;
        if (!near(box, s, 9) || box.position.y > 8) return false;
        bits(at.x, 2, at.z, [0xe0201a, 0xf2cd37, 0x0055bf], 40);
        party.celebrate(s.x, s.y, s.z, s.heading);
        gold(10);
        MOMENTS.treasure(0.4);
        return true;
      };
    },
    balloons(at) {
      const list = Array.from({ length: 7 }, (_, i) => {
        const skin = new THREE.MeshStandardMaterial({ color: COLOURS[i], roughness: 0.2 });
        const b = new THREE.Mesh(ballShape, skin);
        b.scale.set(2.2, 2.7, 2.2);
        const side = (i % 3 - 1) * 4.5, on = i * 7;
        b.position.set(at.x + at.ux * on + at.uz * side, 3.5, at.z + at.uz * on - at.ux * side);
        b.userData.debris = true;
        group.add(b);
        return b;
      });
      return (dt, s, age) => {
        list.forEach((b, i) => {
          if (!b.visible) return;
          b.position.y = 3.5 + Math.sin(age * 2 + i) * 0.8;
          if (!near(b, s, 6)) return;
          b.visible = false;
          bits(b.position.x, 3, b.position.z, [COLOURS[i]], 8);
          gold(1);
          FX.boing();
        });
        return list.every((b) => !b.visible);
      };
    },
    saucer(at) {
      const ship = blocks([[0x9ba19d, 0, 0, 0, 14, 2, 14], [0x9ba19d, 0, 0, 0, 18, 1, 8], [0x9ba19d, 0, 0, 0, 8, 1, 18], [0x6dd5ed, 0, 2, 0, 6, 3, 6],
        ...[[-6, 0], [6, 0], [0, -6], [0, 6]].map(([x, z]) => [0xf2cd37, x, -1.3, z, 2, 1, 2])]);
      group.add(ship);
      const coins = Array.from({ length: 8 }, (_, i) => {
        const c = new THREE.Mesh(coinShape, coinSkin);
        c.position.set(at.x + at.ux * i * 9, 14, at.z + at.uz * i * 9);
        c.visible = false;
        c.userData.debris = true;
        group.add(c);
        return { m: c, taken: false };
      });
      MOMENTS.swoosh(0.4);
      return (dt, s, age) => {
        const on = age * 34 - 20;
        ship.position.set(at.x + at.ux * on, 15 + Math.sin(age * 4), at.z + at.uz * on);
        ship.rotation.y = age * 3;
        ship.visible = age < 5;
        coins.forEach((c, i) => {
          if (c.taken || on < i * 9) return;
          c.m.visible = true;
          c.m.position.y = Math.max(2.5, c.m.position.y - 30 * dt);
          c.m.rotation.y = age * 4;
          if (c.m.position.y > 6 || !near(c.m, s, 7)) return;
          c.taken = true;
          c.m.visible = false;
          gold(1);
          FX.ding();
        });
        return coins.every((c) => c.taken);
      };
    },
    ducks(at) {
      const list = [duck(0xf4f4f4, 1.3), ...Array.from({ length: 4 }, () => duck(0xf2cd37, 0.75))];
      list.forEach((d) => { d.rotation.y = Math.atan2(-at.uz, at.ux); group.add(d); });
      let fright = 0;
      return (dt, s, age) => {
        const close = list.some((d) => near(d, s, 13));
        if (close && fright <= 0) { FX.quack(1); fright = 1.6; }
        fright -= dt;
        list.forEach((d, i) => {
          // Single file across the road; a car close by sends them hopping high over it.
          const side = age * 5 - 14 - (i ? 2 + i * 3 : 0);
          d.position.set(at.x - at.uz * side, 0.3 + (fright > 0 ? Math.sin((fright / 1.6) * Math.PI) * 11 : Math.abs(Math.sin(age * 9 + i)) * 0.4), at.z + at.ux * side);
        });
        return age > 14;
      };
    },
    ball(at) {
      const skin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3 });
      const shape = new THREE.SphereGeometry(6, 24, 16).toNonIndexed(), p = shape.attributes.position;
      const colours = new Float32Array(p.count * 3), c = new THREE.Color();
      for (let i = 0; i < p.count; i += 3) {
        const slice = Math.floor(((Math.atan2(p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2), p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) + Math.PI) / (Math.PI * 2)) * 6) % 6;
        c.set([0xe0201a, 0xf4f4f4, 0x0055bf, 0xf4f4f4, 0xf2cd37, 0xf4f4f4][slice]);
        for (let v = i; v < i + 3; v++) colours.set([c.r, c.g, c.b], v * 3);
      }
      shape.setAttribute('color', new THREE.BufferAttribute(colours, 3));
      const ball = new THREE.Mesh(shape, skin);
      ball.userData.debris = true;
      group.add(ball);
      let x = at.x, z = at.z, vx = 0, vz = 0, y = 30, vy = 0, hit = 0;
      return (dt, s, age) => {
        vy -= 40 * dt;
        y += vy * dt;
        if (y < 6) { y = 6; vy = Math.max(14, -vy * 0.8); }
        x += vx * dt;
        z += vz * dt;
        ball.position.set(x, y, z);
        ball.rotation.x += dt * (1 + vz / 8);
        ball.rotation.z -= dt * vx / 8;
        hit -= dt;
        if (hit <= 0 && y < 14 && near(ball, s, 10)) {   // bat it on up the road
          const go = Math.max(30, Math.abs(s.speed) * 1.3);
          vx = Math.sin(s.heading) * go;
          vz = Math.cos(s.heading) * go;
          vy = 30;
          hit = 0.5;
          gold(1);
          FX.boing();
        }
        return age > 18;
      };
    },
    fireworks(at) {
      const shows = Array.from({ length: 3 }, (_, i) => {
        const geo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(240), 3));
        const dots = new THREE.Points(geo, new THREE.PointsMaterial({ size: 2.4, transparent: true, depthWrite: false }));
        dots.frustumCulled = false;
        dots.visible = false;
        group.add(dots);
        const ways = Array.from({ length: 80 }, () => new THREE.Vector3().randomDirection().multiplyScalar(9 + Math.random() * 5));
        return { dots, ways, t: -i * 0.55 };
      });
      return (dt, s, age) => {
        shows.forEach((f, i) => {
          const before = f.t;
          f.t += dt;
          if (f.t < 0 || age > 7) { f.dots.visible = false; return; }
          if (before < 0 || f.t > 1.6) {   // a new burst, somewhere else in the sky
            f.t = 0;
            f.x = at.x + (Math.random() - 0.5) * 36;
            f.y = 12 + Math.random() * 8;
            f.z = at.z + (Math.random() - 0.5) * 36;
            f.dots.material.color.set(COLOURS[Math.floor(Math.random() * COLOURS.length)]);
            f.dots.visible = true;
            MOMENTS.go(0.15);
            if (!i) MOMENTS.treasure(0.2);
          }
          const p = f.dots.geometry.attributes.position, far = 1 - (1 - f.t / 1.6) ** 3;
          f.ways.forEach((w, n) => p.setXYZ(n, f.x + w.x * far, f.y + w.y * far - f.t * f.t * 2.5, f.z + w.z * far));
          p.needsUpdate = true;
          f.dots.material.opacity = Math.min(1, (1.6 - f.t) * 2);
        });
        return age > 7;
      };
    },
  };
  Object.assign(KINDS, surprises({ group, blocks, bits, near, party, gold, world }));

  function clear() {
    for (const o of [...group.children]) {
      group.remove(o);
      o.traverse((m) => {
        if (m.geometry && m.geometry !== coinShape && m.geometry !== ballShape) m.geometry.dispose();
        if (m.material && m.material !== paint && m.material !== coinSkin) m.material.dispose();
      });
    }
    now = null;
  }

  // The spot just ahead on a road, or null when there is none worth using.
  function spotAhead(s) {
    const ux = Math.sin(s.heading), uz = Math.cos(s.heading);
    const x = s.x + ux * AHEAD, z = s.z + uz * AHEAD;
    if (wet) return { x, z, ux, uz };   // at sea: only the whale asks
    if (world.isWater(x, z) || world.hill(x, z)) return null;
    return { x, z, ux, uz };
  }

  function start(kind, s) {
    const at = spotAhead(s);
    if (!at) return false;
    clear();
    last = kind;
    now = { kind, at, age: 0, step: KINDS[kind](at) };
    return true;
  }

  // free: driving about on the ground, in no mode or mission. sea: the same, afloat in a boat.
  function update(dt, s, free, sea = false) {
    if (sea !== wet) { wet = sea; if (now) clear(); wait = 6; }
    if (!free && !sea) { if (now) clear(); return; }
    if (now) {
      now.age += dt;
      if (now.step(dt, s, now.age) || now.age > (now.at.long || 25) || Math.hypot(s.x - now.at.x, s.z - now.at.z) > 220) clear();
      return;
    }
    if (Math.abs(s.speed) < 8) return;   // only while on the move
    wait -= dt;
    if (wait > 0) return;
    const others = wet ? ['whale'] : Object.keys(KINDS).filter((k) => k !== last && k !== 'whale');
    const ok = start((!wet && first) || others[Math.floor(Math.random() * others.length)], s);
    if (ok && !wet) first = null;
    wait = ok ? 18 + Math.random() * 17 : 3;
  }

  return { update, start, kinds: Object.keys(KINDS), get current() { return now?.kind; } };
}
