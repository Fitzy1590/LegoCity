// Car turns into a boat: drive onto water and a brick hull appears under the vehicle.
// Drive back onto land and it is a car again.
import * as THREE from 'three';
import { createKit } from '../gfx/Kit.js';
import { createFoam } from '../fx/Foam.js';
import { FLIERS } from './Plane.js';
import { BOATS } from './Boats.js';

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

  const foam = createFoam(scene);
  let time = 0, wake = 0;

  // A real boat only needs to bob, rock and leave a wake.
  function ride(dt, car, s, length) {
    time += dt;
    const big = Math.min(1, 24 / length);
    car.group.position.y += 0.2 + Math.sin(time * 2.2) * 0.5 * big;
    car.group.rotation.x += Math.sin(time * 1.7) * 0.03 * big;
    wake += dt;
    if (wake > 0.04 && Math.abs(s.speed) > 6 && !s.airborne) {
      wake = 0;
      const back = length * 0.5, x = s.x - Math.sin(s.heading) * back, z = s.z - Math.cos(s.heading) * back;
      for (let i = 0; i < 2; i++) foam.puff(x + Math.random() * 10 - 5, 0.5, z + Math.random() * 10 - 5, 2);
    }
  }

  function update(dt, car, world) {
    const s = car.state;
    if (BOATS[s.type]) {
      hull.visible = false;
      ride(dt, car, s, BOATS[s.type].radius * 3.6);
      foam.update(dt);
      return true;
    }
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
