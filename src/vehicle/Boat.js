// Car turns into a boat: drive onto water and a brick hull appears under the vehicle.
// Drive back onto land and it is a car again.
import * as THREE from 'three';
import { createKit } from '../gfx/Kit.js';
import { createFoam } from '../fx/Foam.js';
import { FLIERS } from './Plane.js';
import { BOATS } from './Boats.js';
import { waveAt } from '../world/Ocean.js';
import { createWake } from '../fx/Wake.js';

export function createBoat(scene) {
  const hull = new THREE.Group();
  hull.visible = false;
  scene.add(hull);
  const kit = createKit();
  kit.box('red', 0, 0, -1, 13, 1.4, 20);
  kit.box('white', 0, 1.4, -1, 14, 1.4, 21);
  [-6.6, 6.6].forEach((x) => kit.brick('blue', x, 2.8, -1, 1.2, 1.2, 21));
  kit.brick('blue', 0, 2.8, -11, 13, 1.2, 1.2);
  [[11, 10.5], [13.5, 7], [15.5, 3.5]].forEach(([z, w]) => {   // pointed bow
    kit.box('red', 0, 0, z, w - 1, 1.4, 2.6);
    kit.brick('white', 0, 1.4, z, w, 1.6, 2.6);
  });
  kit.box('dark', 0, 0.4, -12.4, 3, 3.4, 2);   // outboard motor
  kit.build(hull);
  hull.traverse((o) => { o.userData.debris = true; });

  const foam = createFoam(scene), trail = createWake(scene);
  let time = 0, wake = 0;

  // A real boat sits down in the water, rides the swell, throws spray and leaves a wake.
  function ride(dt, car, s, type) {
    const length = type.radius * 3.6, width = type.radius * 1.1, draft = Math.min(1.8, type.radius * 0.2);
    const fx = Math.sin(s.heading), fz = Math.cos(s.heading), half = length / 2;
    const at = (along, across) => waveAt(s.x + fx * along + fz * across, s.z + fz * along - fx * across);
    const front = at(half, 0), back = at(-half, 0);
    car.group.position.y += (front + back + at(0, 0) * 2) / 4 - draft;
    car.group.rotation.x += (back - front) / length * 0.8;
    car.group.rotation.z += (at(0, width) - at(0, -width)) / (width * 2) * 0.35;
    const power = Math.min(1, Math.max(0, (Math.abs(s.speed) - 3) / 22));
    const moving = power > 0 && !s.airborne;
    trail.update(dt, moving ? { x: s.x - fx * half * 0.85, z: s.z - fz * half * 0.85, heading: s.heading, width, power: 0.35 + power * 0.65 } : null);
    wake += dt;
    if (wake > 0.05 && moving && s.speed > 8) {   // spray off both sides of the bow
      wake = 0;
      [-1, 1].forEach((side) => {
        const x = s.x + fx * half * 0.8 + fz * side * width * 0.7, z = s.z + fz * half * 0.8 - fx * side * width * 0.7;
        foam.puff(x + Math.random() * 2 - 1, waveAt(x, z), z + Math.random() * 2 - 1, 0.6 + power * type.radius * 0.11);
      });
    }
  }

  function update(dt, car, world) {
    const s = car.state;
    if (BOATS[s.type]) {
      hull.visible = false;
      ride(dt, car, s, BOATS[s.type]);
      foam.update(dt);
      return true;
    }
    trail.update(dt, null);
    const afloat = !FLIERS[s.type] && !s.loop && s.y < 1.5 && world.isWater(s.x, s.z);
    hull.visible = afloat;
    if (afloat) {
      time += dt;
      const bob = Math.sin(time * 3) * 0.3;
      hull.position.set(s.x, 0.2 + bob, s.z);
      hull.rotation.y = s.heading;
      car.group.position.y = 2.2 + bob;
      wake += dt;
      if (wake > 0.04 && Math.abs(s.speed) > 6) {
        wake = 0;
        const x = s.x - Math.sin(s.heading) * 13, z = s.z - Math.cos(s.heading) * 13;
        for (let i = 0; i < 2; i++) foam.puff(x + Math.random() * 8 - 4, 0.5, z + Math.random() * 8 - 4, 2);
      }
    }
    foam.update(dt);
    return afloat;
  }
  return { update };
}
