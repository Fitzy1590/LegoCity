// Our own playable giants: dinosaurs that stomp through the city. Models are a few big bricks,
// drawn at minifigure size and scaled up, facing +z.
import { GIANT_VOICES } from '../fx/Voices.js';
import { BEASTS, createPowers } from './Beasts.js';

// Big pieces get studs, so the giants read as bricks.
const box = (k, c, x, y, z, w, h, d) => (w >= 2 && d >= 2 ? k.brick : k.box)(c, x, y, z, w, h, d);
const eyes = (k, x, y, z) => [-x, x].forEach((u) => { box(k, 'white', u, y, z, 0.7, 0.7, 0.3); box(k, 'black', u, y + 0.1, z + 0.2, 0.35, 0.4, 0.2); });
const teeth = (k, y, z, w) => { for (let x = -w; x <= w; x += 0.6) box(k, 'white', x, y, z, 0.3, 0.45, 0.3); };
// Legs as [x, z, width, height, depth, colour]; front pair first, so diagonal legs swing together.
const four = (x, z, w, h, c) => [[-x, z], [x, z], [-x, -z], [x, -z]].map(([u, v]) => [u, v, w, h, w, c]);

// scale, walk, run, radius (what it flattens), jump, eye height, nose (eye's distance ahead),
// back and up (third person camera), roar [from Hz, to Hz], and a special move.
export const GIANTS = {
  ...BEASTS,
  trex: {
    name: 'T. REX', special: 'ROAR', scale: 2.8, walk: 22, run: 42, radius: 8, jump: 46, eye: 30, nose: 17, back: 74, up: 34, roar: [130, 45],
    legs: [[-1.8, -0.5, 1.8, 4.2, 2.2, 'green'], [1.8, -0.5, 1.8, 4.2, 2.2, 'green']],
    draw: (k) => {
      box(k, 'green', 0, 4, -0.5, 4.4, 3.8, 5.2); box(k, 'tan', 0, 3.8, 0, 3, 1.4, 4.4);
      [0, 1, 2].forEach((i) => box(k, 'green', 0, 4.6 - i * 0.2, -4.4 - i * 2.2, 3 - i * 0.8, 2.6 - i * 0.6, 2.4));
      box(k, 'green', 0, 6.6, 2.2, 2.8, 3, 2.4); box(k, 'green', 0, 8.6, 4, 3.6, 2.6, 4.4); box(k, 'green', 0, 7.2, 4.6, 3.2, 0.9, 3.4);
      teeth(k, 8.1, 6, 1.4); eyes(k, 1.3, 10.3, 6.2);
      [-2.4, 2.4].forEach((x) => box(k, 'green', x, 5.4, 2.4, 0.7, 0.8, 2));
    },
  },
  trike: {
    name: 'TRICERATOPS', special: 'CHARGE', scale: 2.8, walk: 20, run: 40, radius: 9, jump: 38, eye: 24, nose: 24, back: 70, up: 30, roar: [200, 90],
    legs: four(2, 2.6, 1.8, 3, 'orange'),
    draw: (k) => {
      box(k, 'orange', 0, 2.8, 0, 5.4, 4, 7.4); [0, 1].forEach((i) => box(k, 'orange', 0, 3.2, -4.6 - i * 1.8, 2.4 - i, 2 - i * 0.6, 2));
      box(k, 'brown', 0, 4.2, 4.2, 7, 5.4, 0.9); box(k, 'orange', 0, 3, 5.8, 3.8, 3.4, 3.2); box(k, 'tan', 0, 3, 7.8, 2.2, 2, 1);
      [-1.4, 1.4].forEach((x) => { box(k, 'white', x, 6.4, 6.6, 0.7, 0.7, 2); box(k, 'white', x, 6.9, 8.2, 0.45, 0.45, 1.6); });
      box(k, 'white', 0, 5, 8.2, 0.6, 1.4, 0.6); eyes(k, 1.5, 5.2, 7.4);
    },
  },
  stego: {
    name: 'STEGOSAURUS', special: 'TAIL', scale: 2.8, walk: 18, run: 36, radius: 9, jump: 38, eye: 22, nose: 24, back: 72, up: 34, roar: [170, 110],
    legs: four(1.9, 2.4, 1.7, 2.8, 'olive'),
    draw: (k) => {
      box(k, 'olive', 0, 2.6, 0, 4.8, 3.6, 7); box(k, 'olive', 0, 3, 4.6, 2.4, 2.4, 2.4); box(k, 'olive', 0, 2.6, 6.6, 2.4, 2, 2.6); eyes(k, 0.7, 3.8, 7.8);
      [0, 1, 2].forEach((i) => box(k, 'olive', 0, 3.4 - i * 0.3, -4.4 - i * 2, 2.6 - i * 0.6, 2 - i * 0.4, 2.2));
      [-3, -0.8, 1.4, 3.4].forEach((z, i) => box(k, 'red', i % 2 ? 0.5 : -0.5, 6.1, z - 0.4, 0.5, i === 1 || i === 2 ? 3.4 : 2.4, 1.9));
      [-1, 1].forEach((x) => [-8, -9.2].forEach((z) => box(k, 'white', x, 3, z, 0.4, 2.2, 0.4)));
    },
  },
  crag: {
    name: 'CRAG', special: 'QUAKE', scale: 3.2, walk: 18, run: 34, radius: 10, jump: 34, eye: 40, nose: 14, back: 90, up: 40, roar: [90, 40],
    legs: [[-2.2, 0, 2.6, 4.4, 3, 'dark'], [2.2, 0, 2.6, 4.4, 3, 'dark']],
    draw: (k) => {
      box(k, 'grey', 0, 4.4, 0, 7, 4.6, 4.6); box(k, 'dark', 0, 9, -0.4, 5.4, 1.6, 3.6); box(k, 'grey', 0, 10.4, 0.4, 3.4, 3, 3); eyes(k, 0.8, 11.8, 2);
      [-4.8, 4.8].forEach((x) => { box(k, 'grey', x, 5.4, 0, 2.2, 4.2, 2.4); box(k, 'glass', x, 3, 0.4, 2.8, 2.6, 2.8); box(k, 'purple', x, 2.2, 0.4, 1.2, 1, 1.2); });
      [[-1.6, 2.6], [0.4, 3.6], [1.9, 2]].forEach(([x, h]) => box(k, 'glass', x, 10.4, -1.6, 1, h, 1));
    },
  },
  wobble: {
    name: 'WOBBLE', special: 'BOUNCE', scale: 3, walk: 20, run: 40, radius: 10, jump: 70, eye: 32, nose: 15, back: 84, up: 38, roar: [420, 160],
    legs: [[-2, 0, 2.4, 1.6, 3.2, 'purple'], [2, 0, 2.4, 1.6, 3.2, 'purple']],
    draw: (k) => {
      box(k, 'pink', 0, 1.6, 0, 8.4, 3.2, 7); box(k, 'pink', 0, 4.8, 0, 6.8, 3, 5.8); box(k, 'pink', 0, 7.8, 0, 5, 2.6, 4.4);
      box(k, 'purple', 0, 10.4, 0, 2, 1, 2); eyes(k, 1.4, 7.8, 2.4); box(k, 'black', 0, 5.4, 2.95, 3, 0.8, 0.2);
      [-4.8, 4.8].forEach((x) => box(k, 'pink', x, 3.6, 0.6, 1.6, 2, 2));
    },
  },
  frost: {
    name: 'FROSTBEARD', special: 'BLIZZARD', scale: 3.2, walk: 18, run: 34, radius: 10, jump: 36, eye: 40, nose: 14, back: 90, up: 40, roar: [160, 60],
    legs: [[-1.8, 0, 2.4, 4, 2.8, 'glass'], [1.8, 0, 2.4, 4, 2.8, 'glass']],
    draw: (k) => {
      box(k, 'white', 0, 4, 0, 6.4, 4.8, 4.2); box(k, 'white', 0, 8.8, 0, 4, 3.8, 3.6); box(k, 'glass', 0, 7.2, 2, 3.4, 2.6, 0.8); box(k, 'glass', 0, 5.8, 2.3, 1.8, 1.6, 0.6); eyes(k, 1, 10.8, 1.9);
      [-1.4, 1.4].forEach((x) => { box(k, 'glass', x, 12.6, 0, 0.9, 2, 0.9); box(k, 'blue', x * 3, 3.4, 0.4, 1.8, 5.2, 2); box(k, 'white', x * 3, 1.8, 0.4, 2.2, 1.8, 2.4); box(k, 'glass', x * 2.6, 8.6, 0, 1.6, 1.2, 2.4); });
    },
  },
  neck: {
    name: 'LONG NECK', special: 'SWEEP', scale: 3, walk: 18, run: 34, radius: 10, jump: 34, eye: 48, nose: 30, back: 100, up: 48, roar: [260, 130],
    legs: four(2, 2.6, 2, 4.6, 'sand'),
    draw: (k) => {
      box(k, 'sand', 0, 4.4, 0, 5.2, 4, 7.6); box(k, 'glass', 0, 4.2, 0, 3.4, 0.8, 6.4);
      [0, 1, 2, 3, 4].forEach((i) => box(k, 'sand', 0, 7 + i * 1.7, 3.8 + i * 0.8, 2 - i * 0.1, 2.2, 2));
      box(k, 'sand', 0, 15.2, 8.4, 2.4, 2, 3.4); eyes(k, 0.8, 16.4, 10);
      [0, 1, 2, 3].forEach((i) => box(k, 'sand', 0, 5.4 - i * 0.7, -4.8 - i * 2.2, 2.8 - i * 0.6, 2.4 - i * 0.4, 2.4));
    },
  },
};

const BEASTS_BY_NAME = new Set(Object.values(BEASTS).map((b) => b.name));
const PER_FRAME = 2;   // buildings broken per frame, so a big stomp never stalls the phone
const REBUILD_HINT = 1.2;

export function createGiants(walker, burst, scene) {
  let queue = [], charge = 0, rest = 0, blizzard = 0;

  const roar = (g) => GIANT_VOICES[g.name]?.roar(0.5);
  const stepSound = (g) => GIANT_VOICES[g.name]?.step(0.45, 0.94 + Math.random() * 0.12);

  // Line up everything within r of (x, z) to be knocked down. The city wall stays.
  function flatten(world, x, z, r) {
    for (const c of world.colliders) {
      if (c.wall || queue.includes(c)) continue;
      if (Math.hypot(x - Math.max(c.minX, Math.min(x, c.maxX)), z - Math.max(c.minZ, Math.min(z, c.maxZ))) < r) queue.push(c);
    }
  }
  const powers = createPowers(scene, walker, flatten);
  const ahead = (s, d) => [s.x + Math.sin(s.heading) * d, s.z + Math.cos(s.heading) * d];

  function special(g, world) {
    if (rest > 0) return;
    rest = REBUILD_HINT;
    roar(g);
    walker.onSpecial?.();   // the other device shows it too
    GIANT_VOICES[g.name]?.special?.(0.45);
    const s = walker.state;
    if (BEASTS_BY_NAME.has(g.name)) powers.fire(g, world);
    else if (g.special === 'CHARGE') charge = 2;
    else if (g.special === 'TAIL') flatten(world, s.x, s.z, 32);
    else if (g.special === 'SWEEP') flatten(world, ...ahead(s, 30), 20);
    else if (g.special === 'QUAKE') flatten(world, s.x, s.z, 45);
    else if (g.special === 'BOUNCE') { s.airborne = true; s.vy = 110; }   // the landing is one huge stomp
    else if (g.special === 'BLIZZARD') { blizzard = 1.5; flatten(world, ...ahead(s, 24), 30); }
    else flatten(world, ...ahead(s, 14), 28);
  }

  function update(dt, world, effects) {
    const g = walker.size;
    powers.update(dt, world, effects);
    rest = Math.max(0, rest - dt);
    if (g) {
      const s = walker.state;
      charge = Math.max(0, charge - dt);
      s.charge = charge;
      if (s.stepped) stepSound(g);
      if (blizzard > 0) {   // snow blows out ahead, from the same 300 brick pool as the rubble
        blizzard -= dt;
        const [x, z] = ahead(s, 14);
        burst.shatter(Array.from({ length: 3 }, () => ({ x: x + Math.random() * 16 - 8, y: 8 + Math.random() * 16, z: z + Math.random() * 16 - 8, w: 0.9, h: 0.9, d: 0.9, color: 0xf4f4f4 })),
          Math.sin(s.heading) * 40, Math.cos(s.heading) * 40);
      }
      if (s.landedAir) {   // a stomp: jump and come down hard
        flatten(world, s.x, s.z, g.radius + 18);
        effects.explode(s.x, s.y + 2, s.z, 40);
        GIANT_VOICES[g.name]?.stomp?.(0.55);
      }
      if (s.speed) flatten(world, ...ahead(s, Math.sign(s.speed) * g.radius * 0.5), g.radius);
    }
    for (let n = 0; n < PER_FRAME && queue.length; n++) {
      const c = queue.shift(), i = world.colliders.indexOf(c);
      if (i < 0) continue;
      world.smash(c, { heading: walker.state.heading, speed: 26 }, true);
      world.colliders.splice(i, 1);
    }
  }

  return { update, special, roar, clear: () => { queue = []; charge = 0; blizzard = 0; powers.clear(); } };
}
