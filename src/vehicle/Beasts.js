// More playable giants, all our own creatures, and their powers: mouth lasers, fire, a thrown
// boulder and a tentacle slam. Rows are the same shape as vehicle/Giants.js, plus `mouth`
// (where beams start, at model size) and `beam`.
import * as THREE from 'three';
import { createKit } from '../gfx/Kit.js';
import { damage } from '../world/Smash.js';
import { MOMENTS } from '../fx/Voices.js';

const box = (k, c, x, y, z, w, h, d) => (w >= 2 && d >= 2 ? k.brick : k.box)(c, x, y, z, w, h, d);
const eyes = (k, x, y, z, white = 'white') => [-x, x].forEach((u) => { box(k, white, u, y, z, 0.7, 0.7, 0.3); box(k, 'black', u, y + 0.1, z + 0.2, 0.35, 0.4, 0.2); });
const teeth = (k, y, z, w) => { for (let x = -w; x <= w; x += 0.6) box(k, 'white', x, y, z, 0.3, 0.45, 0.3); };

// The laser lizard, grown up or (with a bigger head) a baby.
function lizard(k, baby) {
  box(k, 'brick', 0, 4, -0.3, 4.6, 4.8, 3.8); box(k, 'tan', 0, 4.2, 1.7, 2.8, 4.2, 0.6);
  [0, 1, 2, 3].forEach((i) => box(k, 'brick', 0, 4 - i * 1.1, -3 - i * 2, 3 - i * 0.6, 2.4 - i * 0.4, 2.4));
  [0, 1, 2].forEach((i) => box(k, 'yellow', 0, 8.8 - i * 1.6, -1.8 - i * 0.7, 0.6, 1.8 - i * 0.3, 1.4));
  const h = baby ? 1.3 : 1;
  box(k, 'brick', 0, 8.8, 0.4, 3 * h, 2.8 * h, 3 * h); box(k, 'brick', 0, 9.2, 0.4 + 2.3 * h, 2.4 * h, 1.4 * h, 2 * h); teeth(k, 8.9, 0.3 + 3.2 * h, 1);
  eyes(k, 0.9 * h, 8.8 + 2 * h, 0.4 + 1.6 * h, 'yellow');
  [-1, 1].forEach((x) => { box(k, 'yellow', x * h, 8.8 + 2.8 * h, -0.4, 0.6, 1.4, 0.6); box(k, 'brick', x * 2.9, 6, 1.2, 1.1, 1.2, 2.6); });
}
const lizardLegs = [[-1.6, -0.3, 1.9, 4, 2.4, 'brick'], [1.6, -0.3, 1.9, 4, 2.4, 'brick']];

export const BEASTS = {
  ember: {
    name: 'EMBERJAW', special: 'LASER', scale: 3.4, walk: 20, run: 38, radius: 11, jump: 38, eye: 40, nose: 18, back: 92, up: 42, roar: [110, 40],
    mouth: [[0, 9.4, 4.4]], beam: { color: 0xff3df0, range: 130, width: 4, hit: 2, time: 1.6 },
    legs: lizardLegs, draw: (k) => lizard(k),
  },
  baby: {
    name: 'BABY EMBER', special: 'LASER', scale: 1.5, walk: 16, run: 32, radius: 4, jump: 44, eye: 17, nose: 8, back: 44, up: 22, roar: [600, 300],
    mouth: [[0, 9.6, 5.6]], beam: { color: 0xff8af5, range: 60, width: 2, hit: 1, time: 1.2 },
    legs: lizardLegs, draw: (k) => lizard(k, true),
  },
  grumbo: {
    name: 'GRUMBO APE', special: 'THROW', scale: 3.4, walk: 20, run: 40, radius: 11, jump: 58, eye: 36, nose: 14, back: 88, up: 40, roar: [140, 60],
    legs: [[-1.8, -0.2, 2.2, 3, 2.6, 'blue'], [1.8, -0.2, 2.2, 3, 2.6, 'blue']],
    draw: (k) => {
      box(k, 'blue', 0, 3, -0.2, 6.6, 5, 3.8); box(k, 'tan', 0, 4.2, 1.6, 4, 3, 0.6); box(k, 'blue', 0, 8, 0.4, 3.4, 3.2, 3); box(k, 'tan', 0, 8.2, 1.9, 2.6, 2, 0.5); eyes(k, 0.7, 9.6, 2.2);
      box(k, 'black', 0, 8.6, 2.2, 1.4, 0.35, 0.2); [0, 1, 2].forEach((i) => box(k, 'orange', 0, 11.2, 1.2 - i * 0.9, 0.7, 1.6 - i * 0.3, 0.8));
      [-4.2, 4.2].forEach((x) => { box(k, 'blue', x, 3.2, 0, 2, 4.8, 2.2); box(k, 'tan', x, 1.4, 0.3, 2.2, 1.8, 2.6); });
    },
  },
  skyfire: {
    name: 'SKY DRAGON', special: 'FIRE', scale: 3, walk: 20, run: 44, radius: 10, jump: 85, eye: 34, nose: 24, back: 92, up: 42, roar: [240, 80],
    mouth: [[0, 9.6, 7.4]], beam: { color: 0xff7a1a, range: 75, width: 7, hit: 2, time: 1.5 },
    legs: [[-1.6, 1.6, 1.4, 3, 1.6, 'purple'], [1.6, 1.6, 1.4, 3, 1.6, 'purple'], [-1.6, -2, 1.6, 3, 1.8, 'purple'], [1.6, -2, 1.6, 3, 1.8, 'purple']],
    draw: (k) => {
      box(k, 'purple', 0, 3, -0.2, 3.8, 3.4, 6); box(k, 'yellow', 0, 2.8, 0, 2.4, 1, 5);
      [0, 1, 2].forEach((i) => box(k, 'purple', 0, 3.4 - i * 0.4, -4.2 - i * 2, 2.4 - i * 0.6, 2 - i * 0.4, 2.2));
      [0, 1].forEach((i) => box(k, 'purple', 0, 5.6 + i * 1.6, 2.8 + i, 1.8, 2, 2)); box(k, 'purple', 0, 8.8, 5.2, 2.6, 2.2, 3); box(k, 'yellow', 0, 9, 7, 1.8, 1, 0.8); eyes(k, 0.8, 10.6, 6.4);
      [-1, 1].forEach((x) => { box(k, 'white', x * 0.8, 11, 4.6, 0.5, 1.6, 0.5); [0, 1, 2].forEach((i) => box(k, i < 2 ? 'orange' : 'yellow', x * (3 + i * 2.2), 6 + i * 1.3, -0.4 - i * 0.5, 2.4, 0.5, 4.4 - i * 1.1)); });
    },
  },
  hydra: {
    name: 'HYDRA', special: 'SPIT', scale: 3, walk: 18, run: 34, radius: 11, jump: 36, eye: 36, nose: 20, back: 92, up: 44, roar: [320, 100],
    mouth: [[-3.6, 9.6, 5.6], [0, 12.6, 5.6], [3.6, 9.6, 5.6]], beam: { color: 0x6dff3a, range: 90, width: 2.5, hit: 1, time: 1.5, spread: 0.3 },
    legs: [[-2.2, 2, 1.8, 3, 2, 'olive'], [2.2, 2, 1.8, 3, 2, 'olive'], [-2.2, -2, 1.8, 3, 2, 'olive'], [2.2, -2, 1.8, 3, 2, 'olive']],
    draw: (k) => {
      box(k, 'lime', 0, 3, 0, 6, 3.6, 6); [0, 1, 2].forEach((i) => box(k, 'lime', 0, 3.2 - i * 0.4, -4 - i * 2, 3 - i * 0.8, 2.4 - i * 0.5, 2.2));
      [[-1, 3], [0, 6], [1, 3]].forEach(([side, tall]) => {
        for (let i = 0; i < tall; i++) box(k, 'lime', side * (1.8 + i * (tall > 3 ? 0 : 0.6)), 6.4 + i, 2.2 + i * 0.35, 1.4, 1.2, 1.4);
        const y = tall > 3 ? 12 : 9; box(k, 'olive', side * 3.6, y, 4.2, 2.2, 1.8, 2.8); eyes(k, 0.5, y + 1, 5.6);
        [-0.6, 0.6].forEach((u) => box(k, 'yellow', side * 3.6 + u, y + 1.8, 4.6, 0.5, 0.5, 0.5));
      });
    },
  },
  inky: {
    name: 'KRAKEN', special: 'SLAM', scale: 3.2, walk: 16, run: 32, radius: 11, jump: 50, eye: 36, nose: 14, back: 92, up: 44, roar: [100, 220],
    legs: [[-3, 2.4, 1.6, 3.6, 1.6, 'orange'], [3, 2.4, 1.6, 3.6, 1.6, 'orange'], [-3, -2.4, 1.6, 3.6, 1.6, 'orange'], [3, -2.4, 1.6, 3.6, 1.6, 'orange']],
    draw: (k) => {
      box(k, 'orange', 0, 3, 0, 6.4, 3, 6); box(k, 'orange', 0, 6, -0.4, 5.6, 3.4, 5); box(k, 'orange', 0, 9.4, -0.8, 4, 2.6, 3.8); box(k, 'red', 0, 12, -1, 2.2, 1.2, 2.2);
      eyes(k, 1.4, 5.4, 3.1);
      [-1, 1].forEach((x) => [0, 1, 2, 3].forEach((i) => { box(k, 'orange', x * (4 + i * 1.3), 3.4 - i * 0.6, 0.6 + i * 0.8, 1.6, 1.4 - i * 0.15, 1.6); box(k, 'tan', x * (4 + i * 1.3), 3 - i * 0.6, 0.6 + i * 0.8, 1, 0.4, 1); }));
    },
  },
};

const TICK = 0.15, FLIGHT = 0.9;

// `flatten(world, x, z, r)` is the giants' own knock down (vehicle/Giants.js).
export function createPowers(scene, walker, flatten, ghost) {
  const tube = new THREE.CylinderGeometry(1, 1, 1, 8, 1, true).translate(0, 0.5, 0).rotateX(Math.PI / 2);
  const beams = [0, 1, 2].map(() => {
    const beam = new THREE.Group();
    const layer = (r, color, opacity) => {
      const m = new THREE.Mesh(tube, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false }));
      m.scale.set(r, r, 1);
      beam.add(m);
      return m;
    };
    layer(0.35, 0xffffff, 1);
    beam.glow = layer(1, 0xffffff, 0.6);
    beam.visible = false;
    beam.reach = 0;
    scene.add(beam);
    return beam;
  });
  const rock = new THREE.Group(), kit = createKit();
  kit.brick('grey', 0, -3, 0, 6, 6, 6);
  kit.brick('dark', 0, 3, 0, 4, 2, 4);
  kit.build(rock);
  rock.visible = false;
  scene.add(rock);

  let firing = null, left = 0, tick = 0, boom = 0, thrown = null;
  const from = new THREE.Vector3(), to = new THREE.Vector3();

  function fire(g, world) {
    const s = walker.state;
    if (g.beam) {
      firing = g;
      left = g.beam.time;
      tick = 0;
      MOMENTS[g.special === 'FIRE' ? 'flame' : 'laser']?.(0.5);
    } else if (g.special === 'THROW') {
      const x = s.x + Math.sin(s.heading) * 55, z = s.z + Math.cos(s.heading) * 55;
      thrown = { t: 0, from: new THREE.Vector3(s.x, s.y + 9 * g.scale, s.z), to: new THREE.Vector3(x, world.groundAt(x, z) + 2, z) };
      rock.visible = true;
      MOMENTS.swoosh(0.5);
    } else flatten(world, s.x, s.z, 42);
  }

  // Where one beam ends: the first thing standing in its way.
  function trace(world, x, z, a, range, width) {
    for (let t = 4; t < range; t += 2) {
      const px = x + Math.sin(a) * t, pz = z + Math.cos(a) * t;
      const c = world.colliders.find((c) => c.top > 1.5 && px > c.minX - width && px < c.maxX + width && pz > c.minZ - width && pz < c.maxZ + width);
      if (c) return { t, c };
    }
    return { t: range };
  }

  function update(dt, world, effects) {
    const s = walker.state;
    if (thrown) {
      thrown.t += dt / FLIGHT;
      const k = Math.min(1, thrown.t);
      rock.position.lerpVectors(thrown.from, thrown.to, k).y += Math.sin(k * Math.PI) * 24;
      rock.rotation.set(k * 7, k * 5, 0);
      if (k === 1) {
        flatten(world, thrown.to.x, thrown.to.z, 28);
        effects.explode(thrown.to.x, thrown.to.y, thrown.to.z, 60);
        thrown = null;
        rock.visible = false;
      }
    }
    if (!firing) return;
    left -= dt;
    if (left <= 0 || walker.size !== firing) return stop();
    tick -= dt;
    boom -= dt;
    const hitNow = tick <= 0, b = firing.beam, fx = Math.sin(s.heading), fz = Math.cos(s.heading);
    if (hitNow) tick = TICK;
    firing.mouth.forEach(([mx, my, mz], i) => {
      const beam = beams[i], k = firing.scale;
      const a = s.heading + (b.spread ? (i - 1) * b.spread : 0);
      from.set(s.x + (fz * mx + fx * mz) * k, s.y + my * k, s.z + (-fx * mx + fz * mz) * k);
      if (hitNow) {
        const { t, c } = trace(world, from.x, from.z, a, b.range, b.width);
        beam.reach = t;
        beam.end = c ? Math.min(c.top * 0.6, from.y - s.y) : 1;
        if (c && !c.wall && !ghost) {
          const at = { x: from.x + Math.sin(a) * t, y: beam.end, z: from.z + Math.cos(a) * t };
          damage(world, c, b.hit, { heading: a, speed: 26 }, at, true);
          if (boom <= 0) { boom = 0.45; effects.explode(at.x, at.y, at.z, 24); }
        }
      }
      to.set(from.x + Math.sin(a) * beam.reach, world.groundAt(from.x, from.z) + beam.end, from.z + Math.cos(a) * beam.reach);
      beam.visible = true;
      beam.position.copy(from);
      beam.lookAt(to);
      const wide = (b.width / 2) * (0.85 + Math.random() * 0.3);
      beam.scale.set(wide, wide, from.distanceTo(to));
      beam.glow.material.color.setHex(b.color);
    });
  }

  function stop() {
    firing = null;
    beams.forEach((beam) => { beam.visible = false; });
  }

  return { fire, update, clear: () => { stop(); thrown = null; rock.visible = false; } };
}
