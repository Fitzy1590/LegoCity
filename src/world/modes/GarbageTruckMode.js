import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createColorMaterial } from '../../gfx/LegoMaterials.js';
import { note } from '../../fx/Sound.js';

// Garbage Truck Recycler Dash: drive over the dropped bricks until the hopper is full, take them to
// the recycling plant and press the action button. Three loads wins. ctx comes from Missions.js.

const HOPPER = 20, LOADS = 3, ON_ROAD = 24;

export function startGarbage(ctx, s) {
  const { group, box, spot, beside, target, show, done, goal, gauge, lit, input, burst, speak } = ctx;
  // A 2x4 brick with its studs, as one mesh.
  const parts = [new THREE.BoxGeometry(3.2, 1.2, 1.6)];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) parts.push(new THREE.CylinderGeometry(0.28, 0.28, 0.3, 8).translate(i * 0.8 - 1.2, 0.75, j * 0.8 - 0.4));
  const geometry = mergeGeometries(parts);
  const colours = [0xc91a09, 0x0055bf, 0xf2cd37, 0x9bbf2a, 0xe4509a].map((c) => createColorMaterial(c));

  const home = spot(s, 50, 90), at = beside(home, 17);
  const plant = group(at.x, at.z);
  box(plant, 0x287f46, 0, 0, 0, 18, 10, 12);
  box(plant, 0xf4f4f4, 0, 10, 0, 19, 1.4, 13);
  [-5, 5].forEach((x) => box(plant, 0x9aa0a6, x, 11, -2, 3, 9, 3));
  for (let i = 0; i < 3; i++) box(plant, 0xf2cd37, (i - 1) * 4, 3, 6.2, 2.6, 2.6, 0.4);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(11, 0.8, 6, 32).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x39ff88 }));
  ring.position.set(home.x, 0.8, home.z);
  group(0, 0).add(ring);

  const litter = group(0, 0);
  let n = 0;
  // Rows of four bricks along a road, so one pass picks up a handful.
  function drop(from) {
    const p = spot(from, 35, 110, (q) => Math.hypot(q.x - home.x, q.z - home.z) > 30
      && litter.children.every((m) => Math.hypot(q.x - m.position.x, q.z - m.position.z) > 22));
    for (let i = 0; i < 4; i++) {
      const m = new THREE.Mesh(geometry, colours[n++ % 5]);
      m.position.set(p.x + p.ux * i * 4, 1, p.z + p.uz * i * 4);
      m.rotation.y = n;
      litter.add(m);
    }
    // An overflowing bin marks each spot.
    const side = beside(p, 8), bin = group(side.x, side.z);
    box(bin, 0x4a4f57, 0, 0, 0, 3, 3.6, 3);
    box(bin, 0x9bbf2a, 0.4, 3.6, 0, 2.4, 1, 1.6);
  }
  for (let i = 0, from = s; i < ON_ROAD / 4; i++) {
    drop(from);
    from = litter.children[litter.children.length - 1].position;
  }

  let hopper = 0, total = 0, loads = 0, waiting = 0, clock = 0;
  show(0, LOADS);
  const card = () => {
    gauge('bin', hopper / HOPPER);
    goal(hopper === HOPPER ? `FULL! GO DUMP · ${total}` : `BIN ${hopper}/${HOPPER} · TOTAL ${total}`);
  };
  card();

  return (dt, car) => {
    clock += dt;
    for (const m of [...litter.children]) {
      m.position.y = 1 + Math.abs(Math.sin(clock * 4 + m.id)) * 0.5;
      const dx = car.x - m.position.x, dz = car.z - m.position.z, d = Math.hypot(dx, dz);
      if (hopper >= HOPPER || car.y > 8 || d > 17) continue;
      if (d > 6) {   // sucked towards the truck
        m.position.x += (dx / d) * 45 * dt;
        m.position.z += (dz / d) * 45 * dt;
        continue;
      }
      litter.remove(m);
      hopper++;
      total++;
      note(500 + hopper * 30, 0, 0.08, 'square', 0.06);
      if (hopper === HOPPER) speak('The truck is full. Take it to the recycling plant.');
      card();
    }
    if (litter.children.length < ON_ROAD - 4) drop(car);

    const there = Math.hypot(car.x - home.x, car.z - home.z) < 15;
    const ready = hopper === HOPPER;
    lit(there && ready);
    waiting = there && ready ? waiting + dt : 0;
    // The button dumps the load; after a moment it tips by itself for little fingers.
    if (there && ready && (input.action || waiting > 2.5)) {
      burst.shatter(Array.from({ length: 24 }, (_, i) => ({ x: at.x + (i % 6) - 3, y: 12 + Math.floor(i / 6), z: at.z, w: 1.6, h: 0.8, d: 1, color: i % 2 ? 0x287f46 : 0x9bbf2a })), 0, 0);
      note(120, 0, 0.8, 'sawtooth', 0.1, 60);
      hopper = 0;
      show(++loads, LOADS);
      card();
      if (loads === LOADS) {
        for (let k = 0; k < 3; k++) burst.shatter(Array.from({ length: 30 }, () => ({ x: car.x + Math.random() * 30 - 15, y: 8 + Math.random() * 16, z: car.z + Math.random() * 30 - 15, w: 1, h: 0.3, d: 1, color: k % 2 ? 0x39ff88 : 0x287f46 })), 0, 0);
        done('garbage', 'The city is all clean!', 'ALL CLEAN!');
      }
    }

    if (hopper === HOPPER) target(home);
    else {
      let best = null, near = Infinity;
      for (const m of litter.children) {
        const d = Math.hypot(m.position.x - car.x, m.position.z - car.z);
        if (d < near) { near = d; best = m.position; }
      }
      target(best);
    }
  };
}
