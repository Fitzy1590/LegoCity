// Three trailers wait near the start. None hooks on by itself: drive up to one and stop beside it
// to hook it up, and drive back to its empty bay to drop it off. A hooked trailer follows behind.
import * as THREE from 'three';
import { createKit } from '../gfx/Kit.js';
import { FLIERS } from '../vehicle/Plane.js';
import { note } from '../fx/Sound.js';
import { createTow } from './Tow.js';

const LONG = 9;   // hitch to axle

function wheels(kit) {
  [-4.2, 4.2].forEach((x) => kit.box('black', x, 0, 0, 1.2, 2.4, 2.4));
  kit.box('grey', 0, 1.4, LONG / 2 + 2, 0.8, 0.6, LONG - 4);   // draw bar
}
const LOADS = {
  caravan(kit) {
    kit.brick('white', 0, 2, 0, 8, 6, 11);
    [-4.1, 4.1].forEach((x) => { kit.box('blue', x, 5, 2, 0.2, 2, 3); kit.box('orange', x, 3.4, 0, 0.2, 0.8, 11); });
  },
  boat(kit) {
    kit.box('grey', 0, 2, 0, 7, 0.6, 10);
    kit.box('red', 0, 2.6, -0.5, 6, 2, 9);
    kit.brick('white', 0, 4.6, -0.5, 6.4, 0.8, 9.4);
    kit.brick('red', 0, 2.6, 5, 3.4, 2, 2);
    kit.box('blue', 0, 5.4, -1, 3, 1.8, 3);
  },
  horse(kit) {
    kit.brick('green', 0, 2, 0, 8, 1, 11);
    [-3.8, 3.8].forEach((x) => [-5, 0, 5].forEach((z) => kit.box('yellow', x, 3, z, 0.6, 3, 0.6)));
    [-3.8, 3.8].forEach((x) => kit.box('yellow', x, 6, 0, 0.6, 0.6, 11));
    kit.box('tan', 0, 5, 0, 3, 2.6, 6);
    [-1, 1].forEach((x) => [-2, 2].forEach((z) => kit.box('tan', x, 3, z, 0.8, 2, 0.8)));
    kit.box('tan', 0, 6.8, 3.4, 1.8, 3, 1.8);
    kit.box('dark', 0, 7.6, 2.3, 0.6, 2.4, 0.6);
  },
};

export function createTrailers(scene, world) {
  // Find three clear bays along the start road.
  const free = (x, z) => !world.isWater(x, z) && !world.colliders.some((c) => x > c.minX - 7 && x < c.maxX + 7 && z > c.minZ - 9 && z < c.maxZ + 9);
  const bays = [];
  for (let r = 24; r < 140 && bays.length < 3; r += 6) {
    for (let a = 0; a < 24 && bays.length < 3; a++) {
      const x = Math.round(Math.sin((a / 24) * Math.PI * 2) * r), z = Math.round(Math.cos((a / 24) * Math.PI * 2) * r);
      if (free(x, z) && bays.every((b) => Math.hypot(b.x - x, b.z - z) > 22)) bays.push({ x, z });
    }
  }
  const pad = new THREE.MeshStandardMaterial({ color: 0xf2cd37, roughness: 0.4 });
  const trailers = Object.values(LOADS).slice(0, bays.length).map((load, i) => {
    const group = new THREE.Group(), kit = createKit();
    wheels(kit);
    load(kit);
    kit.build(group);
    group.traverse((o) => { o.userData.debris = true; });
    const bay = bays[i];
    group.position.set(bay.x, 0, bay.z);
    scene.add(group);
    const mark = new THREE.Mesh(new THREE.RingGeometry(6, 7.4, 24).rotateX(-Math.PI / 2), pad);
    mark.position.set(bay.x, 0.45, bay.z);
    mark.userData.debris = true;
    scene.add(mark);
    return { group, bay, away: false, wait: true, since: 0 };
  });

  const tow = createTow(scene);
  let towed = null, type = null;
  const box = new THREE.Box3();

  function park(t) {
    t.group.visible = true;
    t.group.position.set(t.bay.x, 0, t.bay.z);
    t.group.rotation.set(0, 0, 0);
  }
  function drop() {
    if (!towed) return;
    tow.unhitch();
    park(towed);
    towed.wait = true;   // not hooked again until the car has moved off
    towed = null;
  }

  function update(car) {
    const s = car.state;
    if (s.type !== type) {
      type = s.type;
      drop();
      trailers.forEach((t) => { t.wait = true; });
      car.group.updateMatrixWorld(true);
      const q = car.group.quaternion.clone();
      car.group.quaternion.identity();
      car.group.updateMatrixWorld(true);
      box.setFromObject(car.group);
      tow.length = Math.min(14, Math.max(6, car.group.position.z - box.min.z));
      car.group.quaternion.copy(q);
    }
    if (FLIERS[s.type]) return;
    for (const t of trailers) {
      const near = Math.hypot(t.group.position.x - s.x, t.group.position.z - s.z);
      if (t.wait && Math.hypot(t.bay.x - s.x, t.bay.z - s.z) > 20) t.wait = false;
      // Only a deliberate stop beside it counts; driving past or through never picks it up.
      const stopped = t !== towed && !t.wait && s.y < 2 && near < 10 && Math.abs(s.speed) < 2;
      t.since = stopped ? t.since || performance.now() : 0;
      if (stopped && performance.now() - t.since > 800) {
        t.since = 0;
        drop();
        towed = t;
        t.away = false;
        tow.hitch(t.group, { back: LONG });
        note(660, 0, 0.15);
        note(880, 0.12, 0.2);
      }
    }
    if (!towed) return;
    const home = Math.hypot(towed.bay.x - s.x, towed.bay.z - s.z);
    if (home > 30) towed.away = true;
    if (towed.away && home < 10) { drop(); note(440, 0, 0.2); return; }
    tow.update(0, s);
  }

  return { update };
}
