import * as THREE from 'three';
import { createColorMaterial } from '../gfx/LegoMaterials.js';
import { note } from '../fx/Sound.js';
import { JUMPS, apex, flight } from './Jumps.js';
import { hash } from './Layout.js';

// Gold studs to collect (along the streets and through every jump) and four power-ups.
const REACH = 7, MAGNET_REACH = 34, BACK_AFTER = 40;
const POWERS = [
  { id: 'giant', name: 'GIANT!', colour: 0x2e9a52, time: 9 },
  { id: 'rocket', name: 'ROCKET!', colour: 0xfe8a18, time: 5 },
  { id: 'bounce', name: 'BOING!', colour: 0x0d8bff, time: 0 },
  { id: 'magnet', name: 'MAGNET!', colour: 0xd9261c, time: 12 },
];

export function createPickups(scene, fixedLoops, say) {
  const groups = new Map();   // a chunk, or 'fixed', to its studs and power-ups
  const gold = new THREE.MeshStandardMaterial({ color: 0xffc928, metalness: 0.6, roughness: 0.25, emissive: 0x7a5200 });
  const disc = new THREE.CylinderGeometry(1.8, 1.8, 0.6, 16).rotateX(Math.PI / 2);
  const cube = new THREE.BoxGeometry(4.4, 4.4, 4.4), stud = new THREE.CylinderGeometry(0.9, 0.9, 0.7, 12);
  const dummy = new THREE.Object3D();
  function draw(group, i, spin) {
    const c = group.coins[i];
    dummy.position.set(c.x, c.y, c.z);
    dummy.rotation.y = spin;
    dummy.scale.setScalar(c.gone > 0 ? 0 : 1);
    dummy.updateMatrix();
    group.mesh.setMatrixAt(i, dummy.matrix);
  }

  // A stud every 30 units along a road loop.
  function trail(coins, loop) {
    loop.forEach(([x, z], i) => {
      const [nx, nz] = loop[(i + 1) % loop.length];
      const len = Math.hypot(nx - x, nz - z), ux = (nx - x) / len, uz = (nz - z) / len;
      for (let d = 30; d < len - 10; d += 30) coins.push({ x: x + ux * d + uz * 4, y: 3, z: z + uz * d - ux * 4, gone: 0 });
    });
  }
  // A power-up beside a loop's first side.
  function power(loop, kind) {
    const [[x, z], [nx, nz]] = loop;
    const len = Math.hypot(nx - x, nz - z), ux = (nx - x) / len, uz = (nz - z) / len;
    return { x: x + ux * len * 0.4 + uz * 4, z: z + uz * len * 0.4 - ux * 4, kind, gone: 0 };
  }
  function make(key, coins, powers) {
    const mesh = new THREE.InstancedMesh(disc, gold, coins.length);
    mesh.userData.debris = true;   // never smashed
    mesh.frustumCulled = false;
    scene.add(mesh);
    const group = { coins, powers, mesh };
    coins.forEach((c, i) => draw(group, i, i));
    powers.forEach((p) => {
      p.m = new THREE.Mesh(cube, createColorMaterial(p.kind.colour));
      [[-1.1, -1.1], [1.1, -1.1], [-1.1, 1.1], [1.1, 1.1]].forEach(([x, z]) => {
        const s = new THREE.Mesh(stud, p.m.material);
        s.position.set(x, 2.5, z);
        p.m.add(s);
      });
      p.m.position.set(p.x, 4, p.z);
      scene.add(p.m);
    });
    groups.set(key, group);
  }

  const coins = [], powers = [];
  fixedLoops.forEach((loop, n) => {
    trail(coins, loop);
    if (n % 2 === 0) powers.push(power(loop, POWERS[(n / 2) % 4]));
  });
  JUMPS.forEach((j) => {
    for (let i = 1; i <= 9; i++) {
      const d = (apex(j) * 2 * i) / 10;
      coins.push({ x: j.x + j.dir[0] * (j.len + d), y: flight(j, d) + 2, z: j.z + j.dir[1] * (j.len + d), gone: 0 });
    }
  });
  // One of each right by the start, so they are found at once.
  POWERS.forEach((kind, i) => powers.push({ x: i % 2 ? 4 : -4, z: 66 + i * 22, kind, gone: 0 }));
  make('fixed', coins, powers);

  // The studs of a streamed chunk come and go with it.
  function add(chunk) {
    if (!chunk.loop) return;
    const list = [];
    trail(list, chunk.loop);
    const r = hash(chunk.x, chunk.z);
    make(chunk, list, r < 0.3 ? [power(chunk.loop, POWERS[Math.floor(r * 13) % 4])] : []);
  }
  function drop(chunk) {
    const group = groups.get(chunk);
    if (!group) return;
    scene.remove(group.mesh, ...group.powers.map((p) => p.m));
    group.mesh.dispose();
    groups.delete(chunk);
  }

  let count = 0, time = 0;
  const active = { giant: 0, rocket: 0, magnet: 0 };
  const counter = document.getElementById('coins');

  function take(kind, car) {
    say(kind.name);
    [523, 659, 784, 1047].forEach((f, i) => note(f, i * 0.08, 0.14));
    if (kind.id === 'bounce') {
      const s = car.state;
      Object.assign(s, { airborne: true, vy: 70, airtime: 0, y: s.y + 0.5 });
    } else active[kind.id] = kind.time;
  }

  function update(dt, car) {
    const s = car.state;
    time += dt;
    for (const k in active) active[k] = Math.max(0, active[k] - dt);
    const reach = active.magnet ? MAGNET_REACH : REACH;
    groups.forEach((group) => {
      group.coins.forEach((c, i) => {
        if (c.gone > 0) {
          c.gone -= dt;
          if (c.gone <= 0) draw(group, i, time * 3);
          return;
        }
        const dx = c.x - s.x, dz = c.z - s.z, d2 = dx * dx + dz * dz;   // no Math.hypot: it allocates, and this is every coin every frame
        if (d2 > 220 * 220) return;
        if (d2 < reach * reach && Math.abs(c.y - s.y - 2) < reach) {
          c.gone = BACK_AFTER;
          counter.textContent = ++count;
          note(988, 0, 0.07, 'square', 0.05);
          note(1319, 0.07, 0.12, 'square', 0.05);
          if (count === 25) say(`${count} GOLD!`);   // earns the sticker, silently
        }
        draw(group, i, time * 3 + i);
      });
      group.mesh.instanceMatrix.needsUpdate = true;

      for (const p of group.powers) {
        if (p.gone > 0) {
          p.gone -= dt;
          p.m.visible = p.gone <= 0;
          continue;
        }
        p.m.rotation.y = time * 2;
        p.m.position.y = 4 + Math.sin(time * 4) * 0.8;
        if (Math.hypot(p.x - s.x, p.z - s.z) < REACH && s.y < 9) {
          p.gone = BACK_AFTER;
          p.m.visible = false;
          take(p.kind, car);
        }
      }
    });
    // Effects that last: grow smoothly into a giant, and keep the rocket burning.
    const size = (car.group.userData.base || 1) * (active.giant ? 1.9 : 1);
    car.group.scale.setScalar(car.group.scale.x + (size - car.group.scale.x) * Math.min(1, dt * 6));
    if (active.rocket && !s.airborne) {
      s.ringTimer = 0.2;
      s.speed = Math.max(s.speed, 58);
    }
  }

  // Gold earned elsewhere (in the sky) goes on the same counter.
  function addGold(n) {
    count += n;
    counter.textContent = count;
  }

  return { update, add, drop, addGold };
}
