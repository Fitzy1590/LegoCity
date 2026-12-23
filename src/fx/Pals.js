// Companions and toys that travel with the player: hidden dino eggs whose babies follow the car,
// and a ramp that can be put down anywhere. The babies share one InstancedMesh.
import * as THREE from 'three';
import { painted, paintMaterial } from '../world/Toys.js';
import { createKit } from '../gfx/Kit.js';
import { note } from './Sound.js';

const EGGS = [[-30, 0], [30, 60], [-60, 120], [120, -60], [-120, -60], [180, 120]];   // all on roads
const RAMP = { len: 16, half: 6, height: 6 };
const box = (color, w, h, d, x, y, z) => [color, new THREE.BoxGeometry(w, h, d).translate(x, y, z)];
const chirp = () => [900, 1200, 1500].forEach((f, i) => note(f, i * 0.09, 0.1, 'triangle', 0.1));

export function createPals(scene, world, burst) {
  const add = (mesh) => { mesh.userData.debris = true; mesh.frustumCulled = false; scene.add(mesh); return mesh; };
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);

  const eggGeo = painted([['white', new THREE.SphereGeometry(2.2, 12, 10).scale(1, 1.35, 1).translate(0, 3, 0)],
    ...[[1.7, 3.6, 1], [-1.6, 2.2, 1.2], [0, 4.6, -1.6], [-0.4, 3, 2]].map(([x, y, z]) => ['lime', new THREE.SphereGeometry(0.6, 6, 5).translate(x, y, z)])]);
  const eggs = EGGS.map(([x, z]) => {
    const mesh = add(new THREE.Mesh(eggGeo, paintMaterial));
    mesh.position.set(x, 0.3, z);
    return mesh;
  });

  // A baby dino, facing +z.
  const babyGeo = painted([box('white', 1.8, 1.6, 2.6, 0, 1.7, 0), box('white', 1.5, 1.5, 1.6, 0, 3.1, 1.6), box('white', 0.8, 0.8, 2, 0, 1.6, -2),
    box('white', 0.6, 0.9, 0.7, -0.6, 0.45, 0.4), box('white', 0.6, 0.9, 0.7, 0.6, 0.45, 0.4),
    box('black', 0.3, 0.4, 0.2, -0.4, 3.3, 2.45), box('black', 0.3, 0.4, 0.2, 0.4, 3.3, 2.45), box('yellow', 0.4, 0.5, 1.6, 0, 2.75, -0.2)]);
  const babies = add(new THREE.InstancedMesh(babyGeo, paintMaterial, EGGS.length));
  [0x9bbf2a, 0xfe8a18, 0x2f9be8, 0xe4509a, 0x8a3fc0, 0xf2cd37].forEach((c, i) => babies.setColorAt(i, new THREE.Color(c)));
  babies.count = 0;
  let crumbs = [];   // where the car has been, newest first

  function follow(time, s) {
    const head = crumbs[0];
    if (!head || Math.hypot(s.x - head.x, s.z - head.z) > 40) crumbs = [{ x: s.x, y: s.y, z: s.z }];   // jumped elsewhere
    else if (Math.hypot(s.x - head.x, s.z - head.z) > 1) crumbs.unshift({ x: s.x, y: s.y, z: s.z });
    if (crumbs.length > 100) crumbs.pop();
    let along = 0, at = 0;
    for (let i = 0; i < babies.count; i++) {
      const want = 11 + i * 6;
      while (at < crumbs.length - 1 && along < want) { along += Math.hypot(crumbs[at + 1].x - crumbs[at].x, crumbs[at + 1].z - crumbs[at].z); at++; }
      const c = crumbs[at], ahead = crumbs[Math.max(0, at - 3)];
      // Not enough road behind yet: wait in a row behind the car.
      const short = Math.max(0, want - along);
      q.setFromAxisAngle(up, at ? Math.atan2(ahead.x - c.x, ahead.z - c.z) : s.heading);
      p.set(c.x - Math.sin(s.heading) * short, c.y + Math.abs(Math.sin(time * 7 + i * 2)) * 1.2, c.z - Math.cos(s.heading) * short);
      babies.setMatrixAt(i, m.compose(p, q, one));
    }
    babies.instanceMatrix.needsUpdate = true;
  }

  // The player's own ramp: one at a time, put down just ahead of the car.
  const ramp = new THREE.Group();
  const kit = createKit();
  const slope = Math.atan(RAMP.height / RAMP.len);
  kit.box('yellow', 0, RAMP.height / 2 - 0.5, RAMP.len / 2, RAMP.half * 2, 0.5, Math.hypot(RAMP.len, RAMP.height), -slope);
  for (let z = 1; z < RAMP.len; z += 2) {
    const h = z * RAMP.height / RAMP.len;
    for (let x = -5; x <= 5; x += 2) kit.stud('yellow', x, h + 0.2, z, -slope);
    [-1, 1].forEach((side) => kit.box('blue', side * (RAMP.half - 0.5), 0, z, 1, Math.max(0.2, h - 0.5), 2));
  }
  kit.build(ramp);
  ramp.traverse((o) => { o.userData.debris = true; });
  ramp.visible = false;
  scene.add(ramp);
  const base = world.groundAt;
  let own = null;
  world.groundAt = (x, z, h) => {
    const y = base(x, z, h);
    if (!own) return y;
    const u = (x - own.x) * own.sin + (z - own.z) * own.cos, v = (x - own.x) * own.cos - (z - own.z) * own.sin;
    return u >= 0 && u <= RAMP.len && Math.abs(v) <= RAMP.half ? Math.max(y, u * RAMP.height / RAMP.len) : y;
  };
  function dropRamp(s) {
    const sin = Math.sin(s.heading), cos = Math.cos(s.heading);
    own = { x: s.x + sin * 14, z: s.z + cos * 14, sin, cos };
    ramp.position.set(own.x, 0.3, own.z);
    ramp.rotation.y = s.heading;
    ramp.visible = true;
    chirp();
  }

  let time = 0;
  function update(dt, s) {
    time += dt;
    for (const egg of eggs) {
      if (!egg.parent) continue;
      egg.rotation.z = Math.sin(time * 5 + egg.position.x) * 0.08;   // it wobbles: something is inside
      if (s.y > 6 || Math.hypot(s.x - egg.position.x, s.z - egg.position.z) > 7) continue;
      scene.remove(egg);
      babies.count++;
      chirp();
      burst.shatter(Array.from({ length: 24 }, (_, i) => ({ x: egg.position.x + Math.random() * 4 - 2, y: 1 + Math.random() * 5, z: egg.position.z + Math.random() * 4 - 2,
        w: 1.2, h: 0.6, d: 1.2, color: i % 4 ? 0xf4f4f4 : 0x9bbf2a })), 0, 0);
    }
    if (babies.count) follow(time, s);
  }
  return { update, dropRamp };
}
