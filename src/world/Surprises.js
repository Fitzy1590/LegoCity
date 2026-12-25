import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { note, FX } from '../fx/Sound.js';
import { MOMENTS } from '../fx/Voices.js';

// The bigger surprises, run by world/Events.js like its own: each kind takes the spot ahead
// { x, z, ux, uz } and returns step(dt, car state, age), which returns true when it is over.
// kit: what Events.js builds with.

const moo = () => { note(140, 0, 1.2, 'sine', 0.2, 320); note(300, 1.1, 1, 'sine', 0.14, 120); };   // the whale
const chirp = () => { note(900, 0, 0.1, 'triangle', 0.1, 1500); note(1100, 0.14, 0.12, 'triangle', 0.1, 1800); };
const march = () => { for (let i = 0; i < 8; i++) { note(98, i * 0.45, 0.12, 'triangle', 0.14); note([523, 523, 659, 784, 659, 784, 880, 784][i], i * 0.45, 0.3, 'square', 0.035); } };
const WHITE = 0xf4f4f4, DARK = 0x1b1d22, SKIN = 0xf5cda0;

// Any shape in one colour, ready to be merged with others into one draw.
function tint(geometry, colour) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry, c = new THREE.Color(colour);
  const colours = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < colours.length; i += 3) colours.set([c.r, c.g, c.b], i);
  g.deleteAttribute('uv');
  return g.setAttribute('color', new THREE.BufferAttribute(colours, 3));
}
function lump(parts) {
  const mesh = new THREE.Mesh(mergeGeometries(parts), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4 }));
  parts.forEach((g) => g.dispose());
  mesh.userData.debris = true;
  return mesh;
}
const ball = (colour, x, y, z, rx, ry = rx, rz = rx) => tint(new THREE.SphereGeometry(1, 14, 10).scale(rx, ry, rz).translate(x, y, z), colour);

const bells = () => { for (let i = 0; i < 10; i++) [2093, 2637].forEach((f) => note(f, i * 0.22 + (i % 4 === 3 ? 0.05 : 0), 0.12, 'triangle', 0.05)); };

export function surprises({ group, blocks, bits, near, party, gold, world }) {
  const put = (mesh) => { group.add(mesh); return mesh; };

  // Santa's sleigh and four reindeer, facing +z.
  const sleighParts = () => {
    const list = [
      [0xc91a09, 0, 2.2, -6, 5, 2.4, 7], [0xc91a09, 0, 4.2, -9, 5, 2.4, 1.2], [0xf2cd37, -2.4, 0.5, -6, 0.5, 0.5, 9], [0xf2cd37, 2.4, 0.5, -6, 0.5, 0.5, 9],
      [0xc91a09, 0, 4.6, -5.5, 2.4, 2.6, 2], [0xf5cda0, 0, 6.6, -5.5, 1.6, 1.4, 1.5], [0xf4f4f4, 0, 5.9, -4.6, 1.8, 1.4, 0.6], [0xc91a09, 0, 7.7, -5.5, 1.7, 0.9, 1.6], [0xf4f4f4, 0, 8.5, -6, 0.8, 0.8, 0.8],
      [0x287f46, 0, 5, -7.6, 3.4, 3.2, 2.4], [0x6b4423, -0.9, 4, 0, 0.15, 0.15, 6], [0x6b4423, 0.9, 4, 0, 0.15, 0.15, 6],
    ];
    for (const [x, z] of [[-2, 2], [2, 2], [-2, 8], [2, 8]]) {
      list.push([0x8a5a2b, x, 3, z, 1.6, 1.8, 3.4], [0x8a5a2b, x, 4.6, z + 1.9, 1.3, 1.6, 1.4], [0x3f2a16, x, 6, z + 1.6, 2.4, 0.3, 0.3],
        [0x3f2a16, x - 1, 6.5, z + 1.6, 0.3, 1, 0.3], [0x3f2a16, x + 1, 6.5, z + 1.6, 0.3, 1, 0.3],
        ...[-0.55, 0.55].flatMap((a) => [-1.2, 1.2].map((b) => [0x3f2a16, x + a, 1.4, z + b, 0.4, 1.8, 0.4])));
    }
    list.push([0xff2a1a, -2, 4.6, 10.8, 0.7, 0.7, 0.5]);   // the lead one's red nose
    return list;
  };
  const WRAP = [0xc91a09, 0x0055bf, 0x287f46, 0x8a3fc0, 0xfe8a18];

  // Is there road from p going d (a step along x or z), for the next block?
  const roadOn = (p, d) => world.drivable(p.x + d.x * 40, p.z + d.z * 40, !!d.x);

  return {
    egg(at) {
      const egg = put(lump([ball(0xfff4d6, 0, 4.4, 0, 3.4, 4.6, 3.4), ...[[1.8, 6, 2.4], [-2.6, 4, 1.8], [0.4, 3, 3.2], [-1, 7.6, 2]].map(([x, y, z]) => ball(0x10b981, x, y, z, 0.9))]));
      egg.position.set(at.x, 0, at.z);
      const baby = put(blocks([[0x6abf4b, 0, 2.6, 0, 3, 2.6, 4.2], [0x6abf4b, 0, 5, 2.4, 2.6, 2.6, 2.8], [0x6abf4b, 0, 2.6, -3.2, 1.4, 1.4, 2.6], [0x6abf4b, 0, 2.6, -5, 0.8, 0.8, 1.6],
        ...[[-1, 1], [1, 1], [-1, -1.4], [1, -1.4]].map(([x, z]) => [0x4f9636, x, 0.8, z, 0.9, 1.6, 1.2]),
        ...[-0.7, 0.7].flatMap((x) => [[WHITE, x, 5.5, 3.85, 0.9, 1, 0.2], [DARK, x, 5.4, 4, 0.45, 0.55, 0.2]]),
        ...[1.2, -0.2, -1.6].map((z) => [0xf2cd37, 0, 4.3, z, 0.4, 0.9, 0.8])]));
      baby.visible = false;
      baby.scale.setScalar(1.4);
      at.long = 40;
      const crumbs = [];
      let out = 0, peep = 1;
      return (dt, s, age) => {
        if (!out) {
          egg.rotation.z = Math.sin(age * 9) * 0.12;
          if (age < 7 && !(age > 0.5 && near(egg, s, 16))) return false;
          out = age;
          egg.visible = false;
          baby.visible = true;
          baby.position.set(egg.position.x, 0, egg.position.z);
          bits(egg.position.x, 3, egg.position.z, [0xfff4d6, 0x10b981], 30);
          gold(3);
          chirp();
          return false;
        }
        // It trots after the car, a few car lengths back, hopping as it goes.
        const last = crumbs[0];
        if (!last || Math.hypot(s.x - last.x, s.z - last.z) > 1) crumbs.unshift({ x: s.x, z: s.z });
        let along = 0, i = 0;
        while (i < crumbs.length - 1 && along < 13) { along += Math.hypot(crumbs[i + 1].x - crumbs[i].x, crumbs[i + 1].z - crumbs[i].z); i++; }
        crumbs.length = Math.min(crumbs.length, i + 2);
        const to = along >= 13 ? crumbs[i] : null;
        if (to) {
          const k = Math.min(1, dt * 6);
          baby.position.x += (to.x - baby.position.x) * k;
          baby.position.z += (to.z - baby.position.z) * k;
        }
        baby.rotation.y = Math.atan2(s.x - baby.position.x, s.z - baby.position.z);
        baby.position.y = Math.abs(Math.sin(age * 8)) * (to ? 1.6 : 0.6);
        at.x = baby.position.x;
        at.z = baby.position.z;
        peep -= dt;
        if (peep < 0) { peep = 3.5; chirp(); }
        if (age - out < 28) return false;
        bits(at.x, 2, at.z, [0x6abf4b, 0xf2cd37], 14);
        chirp();
        return true;
      };
    },
    donut(at) {
      const ring = (tube, colour, z) => tint(new THREE.TorusGeometry(6, tube, 12, 28).translate(0, 0, z), colour);
      const sprinkles = Array.from({ length: 36 }, (_, i) => {
        const a = i * 0.7, r = 4.6 + (i % 4) * 0.9;
        return [1, -1].map((face) => tint(new THREE.BoxGeometry(1.1, 0.35, 0.35).rotateZ(i).translate(Math.cos(a) * r, Math.sin(a) * r, face * 3.3), [0xf2cd37, 0x0055bf, WHITE, 0x10b981][i % 4]));
      }).flat();
      const donut = put(lump([ring(2.8, 0xd89b52, 0), ring(2.5, 0xff7fb6, 0.8), ring(2.5, 0xff7fb6, -0.8), ...sprinkles]));
      // It rolls across the road ahead, to and fro, so the hole and sprinkles show.
      donut.rotation.y = Math.atan2(at.ux, at.uz);
      let eaten = false;
      note(60, 0, 2, 'triangle', 0.2, 90);
      return (dt, s, age) => {
        const across = Math.sin(age * 0.9) * 18;
        donut.position.set(at.x + at.uz * across, 8.8 + Math.abs(Math.sin(age * 5)) * 0.8, at.z - at.ux * across);
        donut.rotation.z = -across / 8.8;
        if (near(donut, s, 9)) {
          bits(donut.position.x, 5, donut.position.z, [0xd89b52, 0xff7fb6, 0xf2cd37, 0x0055bf], 50);
          party.celebrate(s.x, s.y, s.z, s.heading);
          gold(8);
          MOMENTS.treasure(0.3);
          eaten = true;
          donut.visible = false;
        }
        return eaten || age > 16;
      };
    },
    parade(at) {
      const face = Math.atan2(-at.ux, -at.uz);
      const band = Array.from({ length: 12 }, (_, i) => {
        const coat = [0xc91a09, 0x0055bf, 0x287f46][Math.floor(i / 4)];
        const gear = i % 3 === 1 ? [[0xf2cd37, 0, 3.3, 1.3, 2.2, 1.6, 0.9], [WHITE, 0, 4.2, 1.3, 2.3, 0.2, 1]]   // a drum
          : i % 3 === 2 ? [[0xf2cd37, 0.4, 4.9, 1.5, 0.5, 0.5, 2], [0xf2cd37, 0.4, 4.9, 2.6, 1.2, 1.2, 0.4]]   // a trumpet
            : [[WHITE, 1.6, 5, 0.6, 0.2, 4, 0.2], [[0xfe8a18, 0x8a3fc0][i % 2], 2.5, 6.4, 0.6, 1.8, 1.2, 0.2]];   // a flag
        const m = put(blocks([[DARK, -0.55, 0.9, 0, 0.9, 1.8, 1], [DARK, 0.55, 0.9, 0, 0.9, 1.8, 1], [coat, 0, 3, 0, 2.2, 2.4, 1.3], [SKIN, 0, 4.9, 0, 1.4, 1.4, 1.4],
          [coat, 0, 6.3, 0, 1.6, 1.5, 1.6], [WHITE, 0, 7.4, 0, 0.5, 0.8, 0.5], [DARK, -0.3, 5.1, 0.72, 0.25, 0.3, 0.1], [DARK, 0.3, 5.1, 0.72, 0.25, 0.3, 0.1], ...gear]));
        m.scale.setScalar(1.15);
        m.rotation.y = face;
        return { m, side: (i % 3 - 1) * 4.5, on: Math.floor(i / 3) * 6, aside: 0, out: 0 };
      });
      at.long = 30;
      let on = 8, tune = 0, cheered = false;
      return (dt, s, age) => {
        on -= 4 * dt;
        tune -= dt;
        if (tune < 0) { tune = 3.6; march(); }
        for (const b of band) {
          const p = b.m.position;
          // A car coming through sends them skipping to the kerb.
          if (!b.out && near(b.m, s, 11)) {
            b.out = (b.side || (b.on % 12 ? 1 : -1)) > 0 ? 1 : -1;
            gold(1);
            if (!cheered) { cheered = true; party.celebrate(s.x, s.y, s.z, s.heading); }
          }
          b.aside += (b.out * 12 - b.aside) * Math.min(1, dt * 5);
          const side = b.side + b.aside, go = on + b.on;
          p.set(at.x + at.ux * go + at.uz * side, Math.abs(Math.sin(age * 7 + b.on)) * (b.out ? 2 : 0.7), at.z + at.uz * go - at.ux * side);
        }
        return age > 24;
      };
    },
    icevan(at) {
      const van = put(lump([
        tint(new THREE.BoxGeometry(6, 5, 9).translate(0, 4.2, -1), 0xfdf6e3), tint(new THREE.BoxGeometry(6.2, 1.2, 9.2).translate(0, 3, -1), 0xff7fb6),
        tint(new THREE.BoxGeometry(5.6, 3.6, 3).translate(0, 3.5, 5), 0x10b981), tint(new THREE.BoxGeometry(4.8, 1.5, 0.2).translate(0, 4.4, 6.55), 0x7fd0ff),
        ...[[-3, 4], [3, 4], [-3, -3.5], [3, -3.5]].map(([x, z]) => tint(new THREE.CylinderGeometry(1.4, 1.4, 1, 12).rotateZ(Math.PI / 2).translate(x, 1.4, z), DARK)),
        tint(new THREE.ConeGeometry(1.8, 4, 10).rotateX(Math.PI).translate(0, 8.7, -1), 0xd89b52), ball(0xff7fb6, 0, 11.4, -1, 2), ball(0x8a5a2b, 0, 13.6, -1, 1.6), ball(0xc91a09, 0, 15.2, -1, 0.7),
      ]));
      // Along the road the car is on, the way it is going; it turns where the road runs out.
      const d = Math.abs(at.ux) > Math.abs(at.uz) ? { x: Math.sign(at.ux), z: 0 } : { x: 0, z: Math.sign(at.uz) };
      const p = { x: d.x ? at.x : Math.round(at.x / 60) * 60, z: d.z ? at.z : Math.round(at.z / 60) * 60 };
      at.long = 35;
      let tune = 0, caught = 0;
      return (dt, s, age) => {
        if (caught) return age - caught > 2.5;
        const along = d.x ? p.x : p.z, way = d.x || d.z, next = way > 0 ? Math.floor(along / 60) * 60 + 60 : Math.ceil(along / 60) * 60 - 60;
        let step = 21 * dt;
        if (step >= Math.abs(next - along)) {   // at a corner
          if (d.x) p.x = next; else p.z = next;
          step = 0;
          if (!roadOn(p, d)) {
            const turns = [{ x: d.z, z: d.x }, { x: -d.z, z: -d.x }, { x: -d.x, z: -d.z }];
            Object.assign(d, turns.find((t) => roadOn(p, t)) || turns[2]);
          }
          step = 0.01;
        }
        p.x += d.x * step;
        p.z += d.z * step;
        const weave = Math.sin(age * 4) * 2.5;
        van.position.set(p.x + d.z * weave, 0, p.z - d.x * weave);
        van.rotation.y = Math.atan2(d.x, d.z) + Math.cos(age * 4) * 0.2;
        at.x = p.x;
        at.z = p.z;
        tune -= dt;
        if (tune < 0) { tune = 2.6; FX.jingle(); }
        if (!near(van, s, 11)) return false;
        caught = age;
        van.rotation.z = 0.12;
        bits(p.x, 8, p.z, [0xff7fb6, 0xd89b52, 0xfdf6e3, 0xc91a09], 45);
        party.celebrate(s.x, s.y, s.z, s.heading);
        gold(12);
        MOMENTS.treasure(0.4);
        return false;
      };
    },
    whale(at) {
      const whale = put(lump([ball(0x2b6cb0, 0, 0, 0, 4.6, 4.2, 10), ball(0xdbeafe, 0, -1.5, 1.5, 3.9, 3, 7.6), ball(0x2b6cb0, 0, 0.3, -11, 1.6, 1.4, 4),
        ball(0x2b6cb0, -3, 0.6, -14.5, 3.6, 0.6, 1.8), ball(0x2b6cb0, 3, 0.6, -14.5, 3.6, 0.6, 1.8), ball(0x1e4e85, -5, -1.6, 1, 2.8, 0.5, 1.6), ball(0x1e4e85, 5, -1.6, 1, 2.8, 0.5, 1.6),
        ...[-1, 1].flatMap((x) => [ball(WHITE, x * 3.7, 0.9, 6.5, 0.9), ball(DARK, x * 4.3, 1, 6.9, 0.55)])]));
      // It leaps across the way ahead, twice.
      const along = Math.atan2(-at.uz, at.ux);
      whale.rotation.order = 'YXZ';
      whale.rotation.y = along;
      const nose = { x: Math.sin(along), z: Math.cos(along) };
      let wet = -1;
      at.long = 14;
      return (dt, s, age) => {
        const leap = Math.floor(age / 4), t = (age % 4) / 2.6, up = t < 1;
        const on = (up ? t - 0.5 : 0.5) * 34, far = leap * 22;
        whale.visible = up;
        whale.position.set(at.x + at.ux * far + nose.x * on, Math.sin(Math.min(1, t) * Math.PI) * 17 - 6, at.z + at.uz * far + nose.z * on);
        whale.rotation.x = (Math.min(1, t) - 0.5) * 1.7;
        const now = leap * 2 + (t < 0.12 ? 0 : t > 0.86 && up ? 1 : -1);
        if (now >= leap * 2 && now !== wet) {   // a splash going up and coming down
          wet = now;
          bits(whale.position.x, 1, whale.position.z, [0xbfe9ff, WHITE, 0x7fd0ff], 36);
          MOMENTS.swoosh(0.3);
          if (!(now % 2)) { moo(); gold(3); }
        }
        return leap > 1;
      };
    },
    santa(at) {
      const sleigh = put(blocks(sleighParts()));
      sleigh.scale.setScalar(1.5);
      // It cuts across the road at a slant, so its side and the reindeer show.
      sleigh.rotation.y = Math.atan2(at.ux * 13 + at.uz * 11, at.uz * 13 - at.ux * 11);
      // Presents waiting in the sack, each with its own place along the road.
      const gifts = Array.from({ length: 8 }, (_, i) => {
        const wrap = WRAP[i % WRAP.length];
        const box = put(blocks([[wrap, 0, 2, 0, 4.4, 4, 4.4], [0xf2cd37, 0, 2, 0, 4.6, 4.2, 1], [0xf2cd37, 0, 2, 0, 1, 4.2, 4.6], [0xf2cd37, 0, 4.6, 0, 2.4, 0.9, 1.1]]));
        const on = i * 9 - 28, side = (i % 3 - 1) * 4;
        box.position.set(at.x + at.ux * on + at.uz * side, 24, at.z + at.uz * on - at.ux * side);
        box.visible = false;
        return { box, on, wrap, gone: false };
      });
      bells();
      let rung = 0;
      return (dt, s, age) => {
        const on = age * 13 - 38, across = (age - 3.2) * 11;
        sleigh.position.set(at.x + at.ux * on + at.uz * across, 15 + Math.sin(age * 3) * 1.5, at.z + at.uz * on - at.ux * across);
        sleigh.visible = age < 9;
        if (age > 4 && !rung) { rung = 1; bells(); }
        for (const g of gifts) {
          if (g.gone || on < g.on) continue;
          g.box.visible = true;
          const p = g.box.position;
          p.y = Math.max(0.2, p.y - 16 * dt);
          g.box.rotation.y += p.y > 0.2 ? dt * 3 : 0;
          if (p.y > 7 || !near(g.box, s, 8)) continue;
          g.gone = true;
          g.box.visible = false;
          bits(p.x, 2, p.z, [g.wrap, 0xf2cd37], 16);
          gold(2);
          MOMENTS.treasure(0.15);
        }
        if (gifts.every((g) => g.gone)) { party.celebrate(s.x, s.y, s.z, s.heading); return true; }
        return false;
      };
    },
  };
}
