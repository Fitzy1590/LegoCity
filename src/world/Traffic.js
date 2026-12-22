import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createKit, brickColor } from '../gfx/Kit.js';
import { sizeOf } from '../vehicle/Scale.js';
import { MODELS } from '../vehicle/Models.js';

// Cars and trucks that drive the streets and burst into their own bricks when hit.
// lanes: closed loops of [x, z] road-centre corners (from the world); traffic keeps left.

const KINDS = [['red', 'yellow'], ['red', 'blue'], ['red', 'white'], ['monster', 'red'], ['tipper', 'orange'],
  ['mixer', 'purple'], ['tanker', 'red'], ['icecream', 'pink'], ['ambulance', 'white'], ['tow', 'lime']];
const SPEED = 16, KEEP_LEFT = 4, SCALE = 0.75;
const HIT = 9;          // centre distance that counts as a collision
const RESPAWN = 5;      // seconds before a wrecked car is replaced
const FAR = 230;        // beyond this from the player a car is moved closer

// A kit vehicle baked into one mesh (one draw call), plus the list of bricks it breaks into.
export function bake(type, color, material) {
  const kit = createKit(), group = new THREE.Group();
  MODELS[type](kit, color, group);
  kit.build(group);
  const geometries = [], parts = [], m = new THREE.Matrix4();
  for (const o of group.children) {
    if (!o.isInstancedMesh) continue;
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, m);
      const c = brickColor(o, i);
      const g = o.geometry.clone().applyMatrix4(m);
      g.deleteAttribute('uv');
      const colors = new Float32Array(g.attributes.position.count * 3);
      for (let v = 0; v < colors.length; v += 3) colors.set([c.r, c.g, c.b], v);
      g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      g.deleteAttribute('edged');   // only bricks have it, and merging needs them all alike
      geometries.push(g);
      const e = m.elements;
      if (o.geometry.parameters?.radiusTop !== 0.62) parts.push({ x: e[12], y: e[13], z: e[14], color: c.getHex() });
    }
  }
  const mesh = new THREE.Mesh(mergeGeometries(geometries), material);
  mesh.castShadow = true;
  mesh.scale.setScalar(SCALE * sizeOf(type));
  mesh.userData.size = SCALE * sizeOf(type);
  geometries.forEach((g) => g.dispose());
  return { mesh, parts };
}

export function createTraffic(scene, lanes) {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25 });
  // Every loop as a list of straight stretches. The world adds and drops loops as it streams.
  const made = new Map();
  let roads = [], version;
  function refresh() {
    if (roads.length && lanes.version === version) return;
    version = lanes.version;
    roads = lanes.map((points) => {
      if (!made.has(points)) {
        let length = 0;
        const legs = points.map(([x, z], i) => {
          const [nx, nz] = points[(i + 1) % points.length];
          const leg = { x, z, dx: nx - x, dz: nz - z, len: Math.hypot(nx - x, nz - z), start: length };
          length += leg.len;
          return leg;
        });
        made.set(points, { legs, length });
      }
      return made.get(points);
    });
    for (const points of made.keys()) if (!lanes.includes(points)) made.delete(points);
  }
  refresh();

  function place(road, d, out) {
    d = ((d % road.length) + road.length) % road.length;
    const leg = road.legs.findLast((l) => l.start <= d);
    const t = (d - leg.start) / leg.len, ux = leg.dx / leg.len, uz = leg.dz / leg.len;
    out.x = leg.x + leg.dx * t + uz * KEEP_LEFT;
    out.z = leg.z + leg.dz * t - ux * KEEP_LEFT;
    out.heading = Math.atan2(ux, uz);
    return out;
  }

  const spot = {};
  // Put a car on a road somewhere in view distance of the player, but not on top of them.
  function respawn(car, player) {
    for (let tries = 0; tries < 60; tries++) {
      // Loops near the player, so a huge map still has traffic where it is being looked at.
      const near = roads.filter((r) => r.legs.some((l) => Math.hypot(l.x - player.x, l.z - player.z) < 220));
      const from = near.length ? near : roads;
      car.road = from[Math.floor(Math.random() * from.length)];
      car.d = Math.random() * car.road.length;
      place(car.road, car.d, spot);
      const away = Math.hypot(spot.x - player.x, spot.z - player.z);
      if (away > 55 && away < 150) break;
    }
    car.wait = 0;
    car.mesh.visible = true;
    car.mesh.position.set(spot.x, 0.3, spot.z);
    car.mesh.rotation.set(0, spot.heading, 0);
    car.parked = car.float = car.spin = car.flat = 0;
    car.mesh.scale.setScalar(car.mesh.userData.size);
  }

  const cars = KINDS.map(([type, color]) => {
    const car = { ...bake(type, color, material), road: null, d: 0, wait: 0 };
    scene.add(car.mesh);
    respawn(car, { x: 0, z: 0 });
    return car;
  });

  // Blow a car into its bricks; a fresh one turns up shortly.
  function wreck(car, onHit) {
    const p = car.mesh.position;
    car.wait = RESPAWN;
    car.mesh.visible = false;
    car.mesh.updateMatrixWorld();
    const v = new THREE.Vector3();
    const step = Math.max(1, car.parts.length / 30);
    const pieces = [];
    for (let i = 0; i < car.parts.length; i += step) {
      const part = car.parts[Math.floor(i)];
      v.set(part.x, part.y, part.z).applyMatrix4(car.mesh.matrixWorld);
      pieces.push({ x: v.x, y: v.y, z: v.z, w: 1.8, h: 1.1, d: 2.4, color: part.color });
    }
    onHit(p.x, p.y, p.z, pieces);
  }

  // Wreck every car within r of (x, z): vehicle tricks.
  function strike(x, z, r, onHit) {
    for (const car of cars) {
      if (car.wait <= 0 && !car.towed && Math.hypot(car.mesh.position.x - x, car.mesh.position.z - z) < r) wreck(car, onHit);
    }
  }

  // Take the car nearest (x, z) off the road for the tow truck. If none is close, one drops in.
  function grab(x, z, drop = 30) {
    const far = (c) => Math.hypot(c.mesh.position.x - x, c.mesh.position.z - z);
    const car = cars.filter((c) => c.wait <= 0 && !c.towed).sort((a, b) => far(a) - far(b))[0];
    if (!car) return null;
    if (far(car) > 45) car.mesh.position.set(x, drop, z);
    car.towed = true;
    return car;
  }
  // Unhooked: it sits where it was left for a moment, then drives off somewhere else.
  function drop(car) {
    car.towed = false;
    car.parked = 6;
    car.mesh.position.y = 0.3;
  }

  // Spin any car standing on something slippery.
  function slip(x, z, r) {
    for (const car of cars) {
      if (car.wait <= 0 && !car.towed && !car.float && !car.flat && Math.hypot(car.mesh.position.x - x, car.mesh.position.z - z) < r) car.spin = 1.2;
    }
  }
  // Steamroller: flatten the nearest few cars; they pop back up after a while.
  function squash(x, z) {
    const far = (c) => Math.hypot(c.mesh.position.x - x, c.mesh.position.z - z);
    cars.filter((c) => c.wait <= 0 && !c.towed).sort((a, b) => far(a) - far(b)).slice(0, 3).forEach((c, i) => {
      if (far(c) > 30) c.mesh.position.set(x + (i - 1) * 9, 0.3, z + 20);
      c.flat = 4;
    });
  }
  // Anti-gravity: the four nearest cars drift up and settle back unharmed. Far ones come over first.
  function float(x, z) {
    const far = (c) => Math.hypot(c.mesh.position.x - x, c.mesh.position.z - z);
    cars.filter((c) => c.wait <= 0 && !c.towed).sort((a, b) => far(a) - far(b)).slice(0, 4).forEach((c, i) => {
      if (far(c) > 45) c.mesh.position.set(x + Math.cos(i * 1.7 + 0.5) * 24, 0.3, z + Math.sin(i * 1.7 + 0.5) * 24);
      c.float = 4;
    });
  }

  // player: the vehicle state. onHit(x, y, z, pieces) is called for every car wrecked.
  function update(dt, player, onHit) {
    refresh();
    for (const car of cars) {
      if (car.wait > 0) {
        car.wait -= dt;
        if (car.wait <= 0) respawn(car, player);
        continue;
      }
      if (car.towed) continue;
      if (car.flat > 0) {
        car.flat = Math.max(0, car.flat - dt);
        car.mesh.scale.y = car.mesh.userData.size * (car.flat > 0.4 ? 0.16 : 1 - car.flat * 2);
        continue;
      }
      if (car.float > 0) {
        car.float = Math.max(0, car.float - dt);
        const age = 4 - car.float;
        car.mesh.position.y = 0.3 + 15 * Math.min(1, age / 0.9, car.float / 1.2);
        car.mesh.rotation.y += dt * 1.5 * Math.min(1, car.float);
        continue;
      }
      if (car.spin > 0) {
        car.spin -= dt;
        car.mesh.rotation.y += dt * 11;
        continue;
      }
      if (car.parked > 0) {
        car.parked -= dt;
        if (car.parked <= 0) respawn(car, player);
        else if (Math.hypot(car.mesh.position.x - player.x, car.mesh.position.z - player.z) < HIT && player.y < 7 && !player.cloak) wreck(car, onHit);
        continue;
      }
      car.d += SPEED * dt;
      place(car.road, car.d, spot);
      const p = car.mesh.position, ease = Math.min(1, dt * 6);   // rounds off the corners
      p.x += (spot.x - p.x) * ease;
      p.z += (spot.z - p.z) * ease;
      const turn = Math.atan2(Math.sin(spot.heading - car.mesh.rotation.y), Math.cos(spot.heading - car.mesh.rotation.y));
      car.mesh.rotation.y += turn * ease;
      const away = Math.hypot(p.x - player.x, p.z - player.z);
      if (away > FAR) respawn(car, player);
      else if (away < HIT && player.y < 7 && !player.cloak) {
        wreck(car, onHit);
      }
    }
  }

  return { update, strike, wreck, grab, drop, slip, float, squash, cars };
}
