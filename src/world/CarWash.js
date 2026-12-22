// Drive-through car wash: spinning brushes and foam, then a shine of confetti.
// Nothing in it is solid, so a small driver can never get stuck.
import * as THREE from 'three';
import { createKit } from '../gfx/Kit.js';
import { createFoam } from '../fx/Foam.js';

export function createCarWash(scene, at = { x: 0, z: 34, heading: 0 }) {
  const root = new THREE.Group();
  root.position.set(at.x, 0, at.z);
  root.rotation.y = at.heading;
  scene.add(root);

  const frame = createKit();
  [-11, 11].forEach((x) => [-6, 6].forEach((z) => {
    frame.box('blue', x, 0, z, 2, 16, 2);
    frame.box('yellow', x, 16, z, 2.4, 1, 2.4);
  }));
  [-6, 6].forEach((z) => { for (let x = -10; x <= 10; x += 4) frame.box((x + 10) % 8 ? 'white' : 'red', x, 14, z, 4, 3, 1); });
  [-11, 11].forEach((x) => frame.brick('blue', x, 14, 0, 2, 2, 10));
  frame.build(root);

  // Brushes: a core with rings of soft coloured blocks.
  const brush = (length) => {
    const g = new THREE.Group(), kit = createKit();
    kit.cyl('grey', 0, 0, 0, 0.6, length);
    for (let y = -length / 2 + 1; y < length / 2; y += 1.6)
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + y;
        kit.box(i % 2 ? 'lime' : 'pink', Math.cos(a) * 1.5, y, Math.sin(a) * 1.5, 1.8, 1, 0.7, 0, -a);
      }
    kit.build(g);
    root.add(g);
    return g;
  };
  const sides = [-7.8, 7.8].map((x) => { const g = brush(11); g.position.set(x, 6.5, 0); return g; });
  const roller = brush(16), top = new THREE.Group();
  root.remove(roller);
  roller.rotation.z = Math.PI / 2;
  top.add(roller);
  top.position.set(0, 13, 0);
  root.add(top);
  root.traverse((o) => { o.userData.debris = true; });   // never smashable

  const foam = createFoam(scene);
  const local = new THREE.Vector3();
  let inside = false;

  // Returns 'in' on the frame the vehicle enters, 'out' on the frame it leaves.
  function update(dt, s) {
    local.set(s.x - at.x, 0, s.z - at.z).applyAxisAngle(THREE.Object3D.DEFAULT_UP, -at.heading);
    const now = s.y < 4 && Math.abs(local.x) < 10 && Math.abs(local.z) < 9;
    const fast = inside ? 18 : 3;
    sides.forEach((g, i) => { g.rotation.y += dt * fast * (i ? -1 : 1); });
    top.rotation.x += dt * fast;
    top.position.y += ((inside ? 9 : 13) - top.position.y) * Math.min(1, dt * 4);   // dips onto the roof
    if (inside) for (let i = 0; i < 4; i++) foam.puff(s.x + Math.random() * 12 - 6, 2 + Math.random() * 8, s.z + Math.random() * 12 - 6, 1.6);
    foam.update(dt);
    const event = now === inside ? null : now ? 'in' : 'out';
    inside = now;
    return event;
  }
  return { update };
}
