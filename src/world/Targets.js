// Things to hit: a gold star in each big jump's hoop, taxi stacks and bins past each landing,
// and the splash under the open drawbridge. Everything comes back after you drive away.
import * as THREE from 'three';
import { JUMPS, apex, flight } from './Jumps.js';
import { bake } from './Traffic.js';
import { FX } from '../fx/Sound.js';

const SHOW = 350, RESET = 250;   // drawn within SHOW; smashed things rebuild beyond RESET
const CONFETTI = [0xc91a09, 0xfe8a18, 0xf2cd37, 0x9bbf2a, 0x0055bf, 0x8a3fc0];

export function createTargets(scene, world, burst) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2, r = i % 2 ? 2.2 : 5;
    shape[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r);
  }
  const starGeo = new THREE.ExtrudeGeometry(shape, { depth: 1.2, bevelEnabled: false }).translate(0, 0, -0.6);
  const gold = new THREE.MeshStandardMaterial({ color: 0xffd60a, emissive: 0xaa7a00, roughness: 0.2 });

  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25 });
  const taxi = bake('red', 'yellow', material).mesh;
  const bin = new THREE.Mesh(new THREE.BoxGeometry(3, 4.5, 3), new THREE.MeshStandardMaterial({ color: 0x287f46, roughness: 0.25 }));

  const sites = JUMPS.map((j) => {
    const at = (d, v = 0) => [j.x + j.dir[0] * (j.len + d) + j.dir[1] * v, j.z + j.dir[1] * (j.len + d) - j.dir[0] * v];
    const star = new THREE.Mesh(starGeo, gold);
    const [sx, sz] = at(apex(j));
    star.position.set(sx, flight(j, apex(j)) + 3, sz);
    star.userData.debris = true;
    scene.add(star);
    const props = [];
    // The airport's two jumps share the runway, which stays clear for the planes.
    if (j.name !== 'AIRPORT' && j.name !== 'JUMBO') {
      let land = apex(j);
      while (flight(j, land) > 0) land += 2;
      const add = (mesh, d, v, y, w, top) => {
        const [x, z] = at(d, v), m = mesh.clone();
        m.position.set(x, y, z);
        m.rotation.y = j.heading + (mesh === taxi ? Math.PI / 2 : 0);
        m.userData.debris = true;
        scene.add(m);
        const box = { minX: x - w, maxX: x + w, minZ: z - w, maxZ: z + w, top, obj: m };
        world.colliders.push(box);
        props.push(box);
      };
      const d = Math.min(land + 25, 250);
      add(taxi, d, -5.5, 0.3, 4, 7);
      add(taxi, d, 5.5, 0.3, 4, 7);
      add(taxi, d, 0, 5.6, 4, 12);
      add(bin, d + 9, -12, 2.5, 2, 5);
      add(bin, d + 9, 12, 2.5, 2, 5);
    }
    return { j, star, props, x: sx, z: sz };
  });

  const confetti = (x, y, z) => burst.shatter(Array.from({ length: 36 }, (_, i) => (
    { x: x + Math.random() * 8 - 4, y: y + Math.random() * 6, z: z + Math.random() * 8 - 4, w: 1.2, h: 0.4, d: 1.2, color: CONFETTI[i % 6] })), 0, 0);

  let time = 0;
  function update(dt, s) {
    time += dt;
    for (const site of sites) {
      const { star, props } = site, far = Math.hypot(s.x - site.x, s.z - site.z);
      star.rotation.y = time * 2;
      if (!star.userData.hit && s.jump === site.j && Math.hypot(s.x - star.position.x, s.z - star.position.z) < 7) {
        star.userData.hit = true;
        confetti(star.position.x, star.position.y, star.position.z);
        FX.jingle(1);
      }
      if (far > RESET) {
        star.userData.hit = false;
        for (const box of props) if (!box.obj.visible) world.colliders.push(box);
      }
      star.visible = far < SHOW && !star.userData.hit;
      for (const box of props) {
        if (far > RESET) box.obj.visible = true;
        // Parked far away: keep it out of the draw list.
        box.obj.layers.set(far < SHOW ? 0 : 1);
      }
    }
    splash(s);
  }

  // Open drawbridge: fast cars sail across; anyone who drops in is bounced straight back out.
  const B = world.bridge;
  let on = false;
  function splash(s) {
    const inGap = s.x > B.g0 && s.x < B.g1 && Math.abs(s.z - B.z) <= B.halfW;
    const eastward = Math.sin(s.heading) * s.speed >= 0;
    // Just left a leaf at a good speed: give exactly enough lift to reach the other one.
    if (inGap && !on && s.y > B.top && Math.abs(s.speed) > 18) {
      const t = (B.g1 - B.g0) / (Math.abs(s.speed * Math.sin(s.heading)) || 1);
      Object.assign(s, { airborne: true, vy: Math.min(55, 45 * t + 3) });
    } else if (inGap && s.y < 1.5) {
      confetti(s.x, 1, s.z);
      FX.water(1);
      Object.assign(s, { airborne: true, vy: 52, y: 2, speed: (eastward ? 1 : -1) * Math.max(30, Math.abs(s.speed)) });
      if (Math.abs(Math.sin(s.heading)) < 0.7) s.heading = Math.PI / 2 * (s.speed > 0 ? 1 : -1);
    }
    on = inGap;
  }

  return { update };
}
