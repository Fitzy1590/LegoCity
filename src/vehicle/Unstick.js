import { boing } from '../fx/Engine.js';

// Driving at water or the edge of the map, the car curves back by itself. A stuck car gets bumped back onto the road or bridge by itself: GO or BACK held, going nowhere.
const WAIT = 1.5, ROOM = 5;

export function createUnstick(car, world) {
  let ax = 0, az = 0, held = 0;
  // Is the way ahead from (x, z) free of water and of anything that will not break?
  const open = (x, z, h) => Array.from({ length: 16 }, (_, i) => (i + 1) * 6).every((d) => {
    const px = x + Math.sin(h) * d, pz = z + Math.cos(h) * d;
    return !world.isWater(px, pz) && !world.colliders.some((c) => (c.wall || c.ramp) && px > c.minX - 3 && px < c.maxX + 3 && pz > c.minZ - 3 && pz < c.maxZ + 3);
  });
  // Would driving on along h run into water or off the map? Looks `far` ahead.
  const off = (x, z) => Math.max(Math.abs(x), Math.abs(z)) > world.edge - 14 || world.isWater(x, z);
  const blocked = (s, h, far) => [0.35, 0.65, 1].some((k) => off(s.x + Math.sin(h) * far * k, s.z + Math.cos(h) * far * k));
  // Turn smoothly to the nearest way that stays on land, before ever getting there.
  function steerAway(dt, s) {
    const speed = Math.abs(s.speed);
    if (speed < 3 || s.airborne || s.loop || s.y > 1.5 || off(s.x, s.z)) return;
    const bridge = world.bridge;   // the drawbridge is meant to be driven at (world/Targets.js)
    if (bridge && s.x > bridge.g0 - 40 && s.x < bridge.g1 + 40 && Math.abs(s.z - bridge.z) < bridge.halfW + 6) return;
    const way = s.speed < 0 ? s.heading + Math.PI : s.heading, far = 12 + speed * 0.5;
    if (!blocked(s, way, far)) return;
    for (let a = 0.15; a <= Math.PI; a += 0.15) {
      const side = [a, -a].find((t) => !blocked(s, way + t, far));
      if (side === undefined) continue;
      s.heading += Math.sign(side) * Math.min(a, dt * (2.4 + speed / 14));
      if (a > 1) s.speed *= 1 - Math.min(0.5, dt * 1.5);   // ease off for a sharp one
      return;
    }
  }
  return function unstick(dt, input, s) {
    steerAway(dt, s);
    if (!(input.go || input.back) || s.airborne || s.loop || Math.hypot(s.x - ax, s.z - az) > ROOM) {
      ax = s.x; az = s.z; held = 0;
      return false;
    }
    if ((held += dt) < WAIT) return false;
    held = 0;
    const inland = (v) => Math.max(70 - world.edge, Math.min(world.edge - 70, v));   // not the road under the city wall
    const road = world.roadPoint(inland(s.x), inland(s.z));
    // Carry on the way you were facing, unless that way is shut.
    let h = Math.cos(s.heading - road.heading) < 0 ? road.heading + Math.PI : road.heading;
    if (!open(road.x, road.z, h)) h += Math.PI;
    let { x, z } = road;
    if (Math.hypot(x - s.x, z - s.z) < ROOM && open(x, z, h)) { x += Math.sin(h) * 12; z += Math.cos(h) * 12; }
    car.place(x, z, h);
    ax = x; az = z;
    boing();
    return true;
  };
}
