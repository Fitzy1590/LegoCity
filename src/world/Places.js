import * as THREE from 'three';
import { createKit } from '../gfx/Kit.js';
import { note } from '../fx/Sound.js';
import { speak } from '../fx/Extras.js';
import { addBoost } from './Jumps.js';
import { SITES } from './Sites.js';

// The places Luke voted for: farm, animal park, paint splash pools, rocket, volcano jump and echo
// tunnel. All are built once, and only the ones near the car are drawn.
const SEEN = 700;

export function createPlaces(scene, { car, world, burst, effects }) {
  const animals = [], places = [];
  const material = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.75 });
  const flat = (group, color, x, z, w, d, y) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), material(color));
    m.position.set(x, y, z);
    m.receiveShadow = true;
    m.userData.debris = true;
    group.add(m);
  };
  // Scenery the car cannot smash.
  const fixed = (group, draw) => {
    const kit = createKit();
    draw(kit);
    const before = group.children.length;
    kit.build(group);
    group.children.slice(before).forEach((m) => { m.userData.debris = true; });
    return group;
  };
  // Things that burst into bricks when driven into, like the rest of the city.
  const things = (group, list) => {
    const kit = createKit();
    const solids = list.map(([x, z, w, d, top, draw]) => {
      draw(kit, x, z);
      return { minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, top };
    });
    const before = scene.children.length;
    kit.build(scene);
    const meshes = scene.children.slice(before);
    world.colliders.push(...solids);
    world.smash.add(meshes);
    meshes.forEach((m) => group.userData.loose.push(m));
  };

  const animal = (group, x, z, draw) => {
    const g = fixed(new THREE.Group(), draw);
    g.position.set(x, 0, z);
    group.add(g);
    animals.push({ g, x, z, hop: 0 });
  };
  const giraffe = (kit) => {
    [-2, 2].forEach((u) => [-3, 3].forEach((v) => kit.box('yellow', u, 0, v, 1.4, 8, 1.4)));
    kit.brick('yellow', 0, 8, 0, 6, 5, 9);
    for (let i = 0; i < 6; i++) kit.box(i % 2 ? 'orange' : 'yellow', 0, 13 + i * 2.2, 3 + i * 0.4, 2.2, 2.3, 2.2);
    kit.brick('yellow', 0, 26, 6.6, 3, 2.6, 4.6);
    [-0.8, 0.8].forEach((u) => { kit.cyl('brown', u, 29.6, 5.4, 0.35, 1.8); kit.box('black', u * 1.9, 27.4, 8, 0.2, 0.7, 0.7); });
    [[3.1, 10, -2], [-3.1, 11, 1], [3.1, 9, 2]].forEach(([u, y, v]) => kit.box('brown', u, y, v, 0.3, 2, 2));
  };
  const elephant = (kit) => {
    [-3, 3].forEach((u) => [-3.5, 3.5].forEach((v) => kit.box('grey', u, 0, v, 3, 6, 3)));
    kit.brick('grey', 0, 6, 0, 10, 8, 12);
    kit.brick('grey', 0, 8, 8, 7, 7, 5);
    [-5.2, 5.2].forEach((u) => kit.box('grey', u, 8, 7, 3.6, 7, 1));
    for (let i = 0; i < 5; i++) kit.box('grey', 0, 10 - i * 2, 11 + i * 0.5, 2, 2.2, 2);
    [-2, 2].forEach((u) => { kit.box('white', u, 7.4, 11.6, 0.8, 0.8, 4); kit.box('black', u, 12.6, 10.6, 0.8, 0.8, 0.3); });
  };

  const build = {
    farm(g, x, z) {
      flat(g, 0x6aa33a, x, z, 116, 116, 0.14);
      flat(g, 0x8a5a30, x - 26, z + 30, 50, 44, 0.2);
      fixed(g, (kit) => {
        for (let i = 0; i < 6; i++) kit.box('brown', x - 26, 0.2, z + 12 + i * 7, 46, 0.6, 2);
        // The tractor in the field.
        const tx = x - 30, tz = z - 16;
        [-3.4, 3.4].forEach((v) => { kit.cyl('black', tx - 3, 3.4, tz + v, 3.4, 2, 'z'); kit.cyl('black', tx + 5, 1.8, tz + v, 1.8, 1.4, 'z'); });
        kit.brick('green', tx + 1, 2.4, tz, 12, 3, 4.6);
        kit.box('glass', tx - 2.6, 5.4, tz, 4.6, 4.4, 4.4);
        kit.brick('green', tx - 2.6, 9.8, tz, 6, 0.8, 5.6);
        kit.cyl('dark', tx + 4, 7.4, tz, 0.5, 4);
      });
      const crops = [];
      for (let i = 0; i < 4; i++) for (let k = 0; k < 6; k++) crops.push([x - 46 + i * 13, z + 15.5 + k * 7, 2, 2, 4,
        (kit, a, b) => { kit.cyl('yellow', a, 1.8, b, 0.9, 3.4); kit.stud('orange', a, 3.5, b); }]);
      things(g, [
        ...crops,
        [x + 30, z + 30, 26, 22, 22, (kit, a, b) => {
          kit.box('red', a, 0, b, 26, 12, 22);
          for (let i = 0; i < 4; i++) kit.brick('dark', a, 12 + i * 2.4, b, 28 - i * 7, 2.4, 23);
          kit.box('white', a, 0, b - 11.2, 9, 9, 0.4);
        }],
        [x + 50, z + 8, 10, 10, 26, (kit, a, b) => { kit.cyl('grey', a, 12, b, 5, 24); kit.cyl('red', a, 25, b, 5.4, 2); }],
        ...[[14, -22], [24, -30], [36, -24], [18, -40]].map(([u, v]) => [x + u, z + v, 6, 6, 5,
          (kit, a, b) => kit.cyl('yellow', a, 2.6, b, 2.8, 5, 'x')]),
      ]);
      [[30, -44], [44, -36]].forEach(([u, v]) => animal(g, x + u, z + v, (kit) => {
        [-1.6, 1.6].forEach((a) => [-2.4, 2.4].forEach((b) => kit.box('black', a, 0, b, 1, 2.6, 1)));
        kit.brick('white', 0, 2.6, 0, 5, 4, 7);
        kit.box('black', 2.6, 3.6, -1, 0.2, 2, 2.6);
        kit.brick('white', 0, 4.8, 4.6, 3, 3, 3);
        kit.box('pink', 0, 5, 6.2, 2.2, 1.2, 0.4);
      }));
    },
    zoo(g, x, z) {
      flat(g, 0x4a9e45, x, z, 116, 116, 0.14);
      flat(g, 0xd9b56c, x, z, 116, 16, 0.22);
      flat(g, 0x2f9be8, x + 26, z + 34, 34, 22, 0.24);
      fixed(g, (kit) => {
        for (let u = -54; u <= 54; u += 9) [-10, 10].forEach((v) => kit.box('brown', x + u, 0, z + v, 0.8, 3, 0.8));
        [-10, 10].forEach((v) => kit.box('brown', x, 2.2, z + v, 109, 0.5, 0.4));
      });
      animal(g, x - 36, z + 24, giraffe);
      animal(g, x - 16, z + 38, giraffe);
      animal(g, x + 8, z - 30, elephant);
      animal(g, x + 36, z - 36, elephant);
      animal(g, x - 34, z - 26, giraffe);
      animal(g, x + 24, z + 20, elephant);
    },
    paint(g, x, z) {
      flat(g, 0xf4f4f4, x, z, 116, 116, 0.14);
      flat(g, 0x666c74, x, z, 120, 16, 0.22);
      const pools = [['red', 0xc91a09, -36], ['yellow', 0xf2cd37, 0], ['blue', 0x0055bf, 36]];
      pools.forEach(([name, color, u]) => {
        const m = new THREE.Mesh(new THREE.CircleGeometry(11, 24).rotateX(-Math.PI / 2), material(color));
        m.position.set(x + u, 0.3, z);
        m.userData.debris = true;
        g.add(m);
        flat(g, color, x + u * 0.8, z + (u ? 34 : -34), 20, 20, 0.2);
      });
      let wet = null;
      return (dt, s) => {
        const pool = s.y < 2 && pools.find(([, , u]) => Math.hypot(s.x - x - u, s.z - z) < 11);
        if (pool && wet !== pool[0]) {
          car.setType(s.type, pool[0]);
          burst.shatter(Array.from({ length: 24 }, () => ({ x: s.x + Math.random() * 8 - 4, y: 1 + Math.random() * 3, z: s.z + Math.random() * 8 - 4,
            w: 1, h: 0.6, d: 1, color: pool[1] })), Math.sin(s.heading) * -s.speed * 0.3, Math.cos(s.heading) * -s.speed * 0.3);
          note(520, 0, 0.25, 'sine', 0.08, 180);
        }
        wet = pool ? pool[0] : null;
      };
    },
    rocket(g, x, z) {
      flat(g, 0x8d9298, x, z, 116, 116, 0.14);
      const px = x + 24;
      flat(g, 0x4a4f57, px, z, 34, 34, 0.22);
      fixed(g, (kit) => {
        kit.box('red', px, 0, z + 13, 2.4, 40, 2.4);
        [12, 26, 39].forEach((y) => kit.box('red', px, y, z + 9, 1.4, 1, 8));
      });
      const rocket = fixed(new THREE.Group(), (kit) => {
        kit.cyl('white', 0, 19, 0, 4.6, 30);
        for (let i = 0; i < 4; i++) kit.cyl('red', 0, 35 + i * 2.2, 0, 4.4 - i * 1.1, 2.2);
        kit.cyl('glass', 0, 26, -4, 2, 2, 'z');
        kit.cyl('dark', 0, 2.6, 0, 3.4, 3);
        [[5.6, 0], [-5.6, 0], [0, 5.6], [0, -5.6]].forEach(([u, v]) => kit.box('red', u, 1, v, u ? 2.4 : 0.8, 11, v ? 2.4 : 0.8));
      });
      rocket.position.set(px, 0, z);
      world.colliders.push({ minX: px - 5, maxX: px + 5, minZ: z - 5, maxZ: z + 5, top: 12, wall: true });
      g.add(rocket);
      let t = -1, puff = 0;
      return (dt, s) => {
        const near = Math.hypot(s.x - px, s.z - z);
        if (t < 0) {
          if (near < 42) { t = 0; speak('Three. Two. One. Blast off!'); }
          return;
        }
        t += dt;
        const up = Math.max(0, t - 3.4);
        rocket.position.y = 9 * up * up;
        rocket.visible = up < 9;
        puff -= dt;
        if (up > 0 && up < 4 && puff <= 0) { puff = 0.45; effects.explode(px, rocket.position.y - 2, z, 40); }
        if (t > 22 && near > 70) { t = -1; rocket.position.y = 0; rocket.visible = true; }
      };
    },
    volcano(g, x, z) {
      flat(g, 0xd9b56c, x, z, 116, 116, 0.14);
      flat(g, 0x666c74, x - 40, z, 40, 16, 0.22);
      const before = scene.children.length;
      const kit = createKit();
      const j = addBoost(kit, x - 58, z, [1, 0]);
      Object.assign(j, { vy: 54, speed: 72 });   // high enough to clear the crater
      kit.build(scene);
      scene.children.slice(before).forEach((m) => { m.userData.debris = true; g.userData.loose.push(m); });
      const cx = x + 36;
      things(g, [[cx, z, 40, 40, 20, (k) => {
        for (let i = 0; i < 8; i++) k.brick(i % 3 === 2 ? 'brown' : 'dark', cx, i * 3.4, z, 46 - i * 4.4, 3.4, 46 - i * 4.4);
        k.box('orange', cx, 27.2, z, 13, 0.6, 13);
        [-1, 1].forEach((v) => { k.box('red', cx - 9, 10, z + v * 5, 1, 12, 2.4); k.box('orange', cx + v * 4, 8, z - 10, 2.4, 13, 1); });
      }]]);
      let puff = 0;
      return (dt, s) => {
        puff -= dt;
        if (puff > 0 || Math.hypot(s.x - cx, s.z - z) > 320) return;
        puff = 0.9;
        burst.shatter(Array.from({ length: 10 }, (_, i) => ({ x: cx + Math.random() * 8 - 4, y: 30 + Math.random() * 8, z: z + Math.random() * 8 - 4,
          w: 1.6, h: 1.6, d: 1.6, color: i % 3 ? 0xff7a00 : 0xe0201a })), (Math.random() - 0.5) * 22, (Math.random() - 0.5) * 22);
      };
    },
    tunnel(g, x, z) {
      flat(g, 0x3f9b3f, x, z, 116, 116, 0.14);
      flat(g, 0x666c74, x, z, 120, 18, 0.22);
      const roof = new THREE.Group();
      g.add(roof);
      fixed(g, (kit) => {
        [-1, 1].forEach((v) => {
          [[14, 20, 9], [22, 14, 9], [30, 8, 9]].forEach(([o, h, w]) => kit.brick('grey', x, 0, z + v * o, 84 - o, h, w));
          for (let u = -36; u <= 36; u += 12) kit.box(u % 24 ? 'yellow' : 'orange', x + u, 6, z + v * 9.4, 2, 2, 0.4);
        });
      });
      fixed(roof, (kit) => {
        for (let i = 0; i < 3; i++) kit.brick(i === 2 ? 'white' : 'grey', x, 15 + i * 5, z, 72 - i * 18, 5, 36 - i * 10);
      });
      [-1, 1].forEach((v) => world.colliders.push({ minX: x - 36, maxX: x + 36, minZ: z + v * 14 - 4, maxZ: z + v * 14 + 4, top: 12, wall: true }));
      let inside = false;
      places.echo = () => inside;
      return (dt, s) => {
        inside = Math.abs(s.x - x) < 38 && Math.abs(s.z - z) < 10 && s.y < 12;
        roof.visible = !(Math.abs(s.x - x) < 70 && Math.abs(s.z - z) < 14 && s.y < 14);   // lift the lid to see the car
      };
    },
  };

  for (const site of SITES) {
    const group = new THREE.Group();
    group.userData = { loose: [] };
    scene.add(group);
    const tick = build[site.kind](group, site.x, site.z);
    places.push({ ...site, group, tick });
  }

  function update(dt, s) {
    for (const p of places) {
      const near = Math.hypot(s.x - p.x, s.z - p.z) < SEEN;
      p.group.visible = near;
      p.group.userData.loose.forEach((m) => { m.visible = near; });
      if (near) p.tick?.(dt, s);
    }
    for (const a of animals) {
      a.hop = Math.max(0, a.hop - dt);
      a.g.position.y = a.hop ? Math.abs(Math.sin(a.hop * 7)) * 3 : 0;
    }
  }

  // The horn: animals nearby jump and call back, and it echoes in the tunnel.
  function horn(s, again) {
    let heard = false;
    for (const a of animals) {
      if (Math.hypot(s.x - a.x, s.z - a.z) > 80) continue;
      a.hop = 1.4 + Math.random() * 0.6;
      heard = true;
    }
    if (heard) note(180, 0.25, 0.7, 'sawtooth', 0.07, 520);
    if (places.echo?.()) [380, 760, 1140].forEach((ms) => setTimeout(again, ms));
  }

  // Where STUNT puts the car to visit each place.
  const stops = SITES.map((s) => ({ x: s.x - 92, z: s.z, heading: Math.PI / 2 }));
  return { update, horn, stops };
}
