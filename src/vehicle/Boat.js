// How a boat sits in the water: it rides the swell, throws spray and leaves a wake.
import { createFoam } from '../fx/Foam.js';
import { BOATS } from './Boats.js';
import { waveAt } from '../world/Ocean.js';
import { createWake } from '../fx/Wake.js';

export function createBoat(scene) {
  const foam = createFoam(scene), trail = createWake(scene);
  let wake = 0;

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

  // Returns whether the vehicle is afloat: only boats ever are.
  function update(dt, car) {
    const s = car.state;
    if (BOATS[s.type]) {
      ride(dt, car, s, BOATS[s.type]);
      foam.update(dt);
      return true;
    }
    trail.update(dt, null);
    foam.update(dt);
    return false;
  }
  return { update };
}
