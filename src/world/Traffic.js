import { ULTRA } from '../gfx/Ultra.js';
import { sfHeight } from './SanFranHills.js';
import { inOcean } from './Ocean.js';
import { createClock } from '../net/Glide.js';
import { EDGE } from './Layout.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createKit, brickColor } from '../gfx/Kit.js';
import { sizeOf } from '../vehicle/Scale.js';
import { score } from '../fx/Score.js';
import { MODELS } from '../vehicle/Models.js';

// Cars and trucks that drive the streets and burst into their own bricks when hit. They wander
// the road grid keeping left, queue behind each other and the player, give way at junctions and
// wait at level crossings. A small pool is reused around the player.

const CITY = ['taxi', 'blackcab', 'maxitaxi', 'tuktuk', 'pedicab', 'bus', 'schoolbus', 'mailvan', 'icecream', 'police', 'garbage', 'ambulance', 'fire', 'red', 'red', 'red'];
const OUTSKIRTS = ['red', 'red', 'red', 'mailvan', 'schoolbus', 'taxi', 'monster', 'tipper', 'tow', 'mixer'];
const DESERT = ['tipper', 'tanker', 'mixer', 'red', 'monster', 'tow'];
// Emergency vehicles and the school bus keep their colours; everyone else is painted at random.
const ANY = ['red', 'blue', 'yellow', 'lime', 'orange', 'purple', 'white', 'pink', 'black'];
const COLOURS = { police: ['blue'], fire: ['red'], ambulance: ['white'], schoolbus: ['yellow'], taxi: ['yellow', 'white', 'orange'],
  blackcab: ['black'], maxitaxi: ['white', 'yellow'], tuktuk: ['green', 'red', 'blue', 'yellow'], pedicab: ['red', 'blue', 'pink', 'lime'] };
// Cars wanted round the player, cruising speed and vehicle mix, by district.
const AREAS = { downtown: [18, 14, CITY], midtown: [16, 16, CITY], suburb: [14, 18, OUTSKIRTS], desert: [4, 26, DESERT],
  airport: [0, 14, CITY], sea: [0, 14, CITY], mountain: [0, 14, CITY] };
AREAS.river = [12, 16, CITY];
AREAS.adelaide = [16, 15, CITY];
AREAS.freeway = [12, 26, OUTSKIRTS];
AREAS.mansions = [8, 14, OUTSKIRTS];
AREAS.danger = [0, 14, CITY];
AREAS.neon = [12, 18, CITY];
const ELSEWHERE = [8, 18, OUTSKIRTS];
const POOL = 18;
const GRID = 60;        // road grid; beyond the start, traffic keeps to every other road,
const MAIN = 120;       // clear of the boost ramps
const KEEP_LEFT = 4, SCALE = 0.75;
const HIT = 9;          // centre distance that counts as a collision
const RESPAWN = 5;      // seconds before a wrecked car is replaced
const FAR = 180;        // beyond this from the player a car is moved closer
const DETAIL = ULTRA ? 200 : 75;      // beyond this a car is drawn without studs or a shadow
const WAYS = [[1, 0], [0, 1], [-1, 0], [0, -1]];

// A kit vehicle baked into one mesh (one draw call), plus the list of bricks it breaks into.
export function bake(type, color, material, studs = true) {
  const kit = createKit({ layered: true }), group = new THREE.Group();
  MODELS[type](kit, color, group);
  kit.build(group);
  const geometries = [], parts = [], m = new THREE.Matrix4();
  for (const o of group.children) {
    if (!o.isInstancedMesh) continue;
    const stud = o.geometry.parameters?.radiusTop === 0.62;
    if (stud && !studs) continue;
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
      parts.push({ x: e[12], y: e[13], z: e[14], color: c.getHex(), geometry: o.geometry, matrix: m.clone() });
    }
  }
  const mesh = new THREE.Mesh(mergeGeometries(geometries), material);
  mesh.castShadow = true;
  mesh.scale.setScalar(SCALE * sizeOf(type));
  mesh.userData.size = SCALE * sizeOf(type);
  geometries.forEach((g) => g.dispose());
  return { mesh, parts };
}

export function createTraffic(scene, world, signs) {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25 });
  // One full and one stud-free shape per look, shared by every car wearing it.
  const looks = new Map();
  function look(type, color) {
    const key = `${type}/${color}`;
    if (!looks.has(key)) {
      const near = bake(type, color, material);
      looks.set(key, { colour: color, geometry: near.mesh.geometry, plain: bake(type, color, material, false).mesh.geometry, parts: near.parts, size: near.mesh.userData.size });
    }
    return looks.get(key);
  }
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  // Building a car's shape is a hitch, so each kind comes in two colours a visit, and those are built
  // ahead of time, one a call, while the garage is open.
  const paints = new Map([...new Set([...CITY, ...OUTSKIRTS, ...DESERT])].map((type) =>
    [type, COLOURS[type] || [...ANY].sort(() => Math.random() - 0.5).slice(0, 2)]));
  const unbuilt = [...paints].flatMap(([type, colours]) => colours.map((colour) => [type, colour]));

  // Whether the road from junction (x, z) towards way w is open; roads never change, so ask once.
  const roads = new Map();
  // The square streets round the start are known good, whatever stands close by them.
  const startStreet = (ax, az, bx, bz) => [60, 120, 240].some((r) =>
    [ax, az, bx, bz].every((v) => Math.abs(v) <= r) && ((ax === bx && Math.abs(ax) === r) || (az === bz && Math.abs(az) === r)));
  function open(x, z, w) {
    const [dx, dz] = WAYS[w], key = `${x},${z},${w}`;
    if (!roads.has(key)) {
      let clear = true;
      if (!startStreet(x, z, x + dx * GRID, z + dz * GRID)) clear = (dx ? z : x) % MAIN === 0 || world.districtAt(x, z) === 'adelaide';
      if (!startStreet(x, z, x + dx * GRID, z + dz * GRID))
      for (let t = 0.02; clear && t < 1; t += 0.06) clear = world.drivable(x + dx * GRID * t, z + dz * GRID * t, !dz) && !sfHeight(x + dx * GRID * t, z + dz * GRID * t);
      roads.set(key, clear);
    }
    return roads.get(key);
  }
  // Mostly straight on, sometimes a turn, and back again only at a dead end.
  function turn(x, z, w) {
    const ways = [w, w, w, (w + 1) % 4, (w + 3) % 4].filter((n) => open(x, z, n));
    return ways.length ? pick(ways) : (w + 2) % 4;
  }

  // A car's lane position: junction (x, z), t along the way w, KEEP_LEFT to the left.
  function place(car, out) {
    const [dx, dz] = WAYS[car.way];
    out.x = car.x + dx * car.t + dz * KEEP_LEFT;
    out.z = car.z + dz * car.t - dx * KEEP_LEFT;
    out.heading = Math.atan2(dx, dz);
    return out;
  }

  const spot = {};
  let area = ELSEWHERE, wanted = 0;
  const cars = Array.from({ length: POOL }, () => {
    const mesh = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([], 3)), material);
    mesh.visible = false;
    scene.add(mesh);
    return { mesh, parts: [], wait: 0.01, v: 0, stuck: 0 };
  });

  // Put a car on a road in view distance of the player, but not on top of them or another car.
  function respawn(car, player, closest = 65) {
    car.mesh.visible = false;
    car.wait = 1;
    if (cars.indexOf(car) >= wanted) return;
    for (let tries = 0; tries < 24; tries++) {
      const x = Math.round((player.x + (Math.random() - 0.5) * 300) / GRID) * GRID;
      const z = Math.round((player.z + (Math.random() - 0.5) * 300) / GRID) * GRID;
      const way = Math.floor(Math.random() * 4);
      if (inOcean(x, z) || Math.abs(x) > EDGE || !open(x, z, way)) continue;   // no roads at sea or off the map
      Object.assign(car, { x, z, way, t: 12 + Math.random() * (GRID - 30) });
      place(car, spot);
      const away = Math.hypot(spot.x - player.x, spot.z - player.z);
      if (away < closest || away > 150) continue;
      if (cars.some((c) => c !== car && c.wait <= 0 && Math.hypot(c.mesh.position.x - spot.x, c.mesh.position.z - spot.z) < 24)) continue;
      const type = pick(area[2]), shape = look(type, pick(paints.get(type)));
      car.shape = shape;
      car.type = type;
      car.colour = shape.colour;
      car.parts = shape.parts;
      car.mesh.userData.size = shape.size;
      car.mesh.geometry = away < DETAIL ? shape.geometry : shape.plain;
      car.cruise = area[1] * (0.85 + Math.random() * 0.3);
      car.v = car.cruise;
      car.next = car.halted = null;
      car.halt = 0;
      car.held = false;
      car.wait = car.parked = car.float = car.spin = car.flat = car.stuck = 0;
      car.mesh.visible = true;
      car.mesh.position.set(spot.x, 0.3, spot.z);
      car.mesh.rotation.set(0, spot.heading, 0);
      car.mesh.scale.setScalar(shape.size);
      return;
    }
  }

  // The speed a car may do now: it slows for anything in its lane ahead.
  function allowed(car, player, crossings, dt) {
    const p = car.mesh.position, [dx, dz] = WAYS[car.way];
    let v = car.cruise;
    // Something `ahead` of the car and within `wide` of its line: ease to a stop `gap` short.
    const block = (x, z, gap, wide) => {
      const ahead = (x - p.x) * dx + (z - p.z) * dz;
      if (ahead > 0 && ahead < gap + 18 && Math.abs((x - p.x) * dz - (z - p.z) * dx) < wide) v = Math.min(v, Math.max(0, ahead - gap) * 1.6);
    };
    if ((player.y < 7 || player.foot) && !player.cloak) block(player.x, player.z, HIT + 3, 5);
    for (const c of crossings) if (c.shut > 0.2) block(c.x, c.z, 13, 9);
    const left = GRID - car.t;
    // Red lights and stop signs at the junction ahead.
    car.held = false;
    const sign = signs ? signs.limit(car, car.x + dx * GRID, car.z + dz * GRID, !dz, left, dt) : Infinity;
    if (sign < v) { v = sign; car.held = true; }
    // Stuck in a tangle for a while, a car edges through the others.
    if (car.stuck > 7) return v;
    for (const o of cars) {
      if (o === car || o.wait > 0 || o.towed || o.float) continue;
      const q = o.mesh.position;
      const before = v;
      block(q.x, q.z, 13, 3.5);
      if (v < before && o.held && o.way === car.way) car.held = true;   // queueing at a light is not being stuck
      // Give way: wait while crossing traffic is in the junction ahead.
      if (left > 9 && left < 20 && (o.way - car.way) % 2 && Math.hypot(q.x - car.x - dx * GRID, q.z - car.z - dz * GRID) < 8) v = 0;
    }
    return v;
  }

  // Blow a car into its bricks; a fresh one turns up shortly.
  function wreck(car, onHit, theirs = false) {
    if (!theirs) {
      score(Math.round(car.mesh.userData.size / 0.75 * 5) * 10);   // 50 for a car, more for a truck
      api.onWreck?.(cars.indexOf(car));
    }
    const p = car.mesh.position;
    car.wait = RESPAWN;
    car.mesh.visible = false;
    car.mesh.updateMatrixWorld();
    // Its own bricks, where they stand, so that is what flies apart.
    const pieces = car.parts.map((part) => ({ geometry: part.geometry, color: part.color, matrix: part.matrix.clone().premultiply(car.mesh.matrixWorld) }));
    onHit(p.x, p.y, p.z, pieces, car.mesh.userData.size, car.mesh.rotation.y);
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

  // Two devices in one place (net/Multiplayer.js): one side's cars are copied to the other, so both
  // see the same road. `share` lists them, `mirror` takes the other side's list.
  let feed = null, mirrored = false;
  const clock = createClock();
  const share = () => cars.flatMap((c, i) => (c.wait > 0 ? [] : [[i, c.type, c.colour, c.mesh.position.x, c.mesh.position.y, c.mesh.position.z,
    c.mesh.rotation.y, c.mesh.scale.y / c.mesh.userData.size].map((v) => (typeof v === 'number' ? Math.round(v * 100) / 100 : v))]));
  function mirror(list) {
    feed = { at: performance.now(), cars: new Map() };
    clock.beat();
    for (const [i, type, colour, ...pose] of list) {
      if (cars[i] && MODELS[type] && (COLOURS[type] || ANY).includes(colour) && pose.every(Number.isFinite)) feed.cars.set(i, { type, colour, pose });
    }
  }
  // The other side wrecked car i: it flies apart here too, without points.
  function burstCar(i, onHit) { if (cars[i]?.wait <= 0) wreck(cars[i], onHit, true); }

  function follow(dt, player, onHit) {
    const ease = clock.step(dt);
    let baking = 1;   // a look not seen before takes many milliseconds to build: one a frame
    cars.forEach((car, i) => {
      const them = feed.cars.get(i);
      if (!them) { car.wait = Math.max(car.wait - dt, 0.01); car.mesh.visible = false; return; }
      if (car.wait > 0.5) { car.wait -= dt; return; }   // just wrecked here: wait for them to hear
      const [x, y, z, turned, flat] = them.pose, p = car.mesh.position;
      let fresh = !car.mesh.visible || car.type !== them.type || car.colour !== them.colour;
      if (fresh && !looks.has(`${them.type}/${them.colour}`) && !baking--) {
        if (!car.mesh.visible) { car.wait = 0.01; return; }
        fresh = false;   // keeps its old shape a few frames more
      }
      if (fresh) {
        const shape = look(them.type, them.colour);
        Object.assign(car, { shape, type: them.type, colour: them.colour, parts: shape.parts, v: 0, parked: 0, float: 0, spin: 0, flat: 0, towed: false });
        car.mesh.userData.size = shape.size;
        car.mesh.scale.setScalar(shape.size);
        car.mesh.visible = true;
        p.set(x, y, z);
        car.mesh.rotation.set(0, turned, 0);
      }
      car.wait = 0;
      p.x += (x - p.x) * ease;
      p.y += (y - p.y) * ease;
      p.z += (z - p.z) * ease;
      car.mesh.rotation.y += Math.atan2(Math.sin(turned - car.mesh.rotation.y), Math.cos(turned - car.mesh.rotation.y)) * ease;
      car.mesh.scale.y = car.mesh.userData.size * flat;
      const away = Math.hypot(p.x - player.x, p.z - player.z);
      car.mesh.castShadow = away < DETAIL;
      car.mesh.geometry = away < DETAIL ? car.shape.geometry : car.shape.plain;
      if (away < HIT && player.y < 7 && !player.cloak && flat > 0.9) wreck(car, onHit);
    });
  }

  // player: the vehicle state. onHit(x, y, z, pieces, size, heading) is called for every car wrecked.
  // crossings: level crossings, whose `shut` runs from 0 (open) to 1. hide: modes with no traffic.
  function update(dt, player, onHit, crossings = [], hide = false) {
    // The start streets count as town, wherever the seed has put the districts.
    const home = Math.abs(player.x) < 300 && Math.abs(player.z) < 300;
    area = home ? AREAS.midtown : AREAS[world.districtAt(player.x, player.z)] || ELSEWHERE;
    const first = !wanted;
    wanted = hide ? 0 : area[0];
    if (!hide && feed && performance.now() - feed.at < 1500) { mirrored = true; follow(dt, player, onHit); return; }
    // Back on its own: the copied cars make way for local ones.
    if (mirrored) { mirrored = false; cars.forEach((c) => { c.wait = 0.01; c.mesh.visible = false; }); }
    for (let i = 0; i < cars.length; i++) {
      const car = cars[i];
      if (hide) {
        if (car.wait <= 0 && !car.towed) { car.wait = 1; car.mesh.visible = false; }
        continue;
      }
      if (car.wait > 0) {
        car.wait -= dt;
        if (car.wait <= 0) respawn(car, player, first ? 30 : 65);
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
      const target = allowed(car, player, crossings, dt);
      car.v += Math.max(-40 * dt, Math.min(10 * dt, target - car.v));
      car.stuck = car.held ? 0 : car.v < 1 ? car.stuck + dt : car.stuck > 7 ? car.stuck - dt * 3 : 0;
      car.t += car.v * dt;
      if (car.t >= GRID) {
        const [dx, dz] = WAYS[car.way];
        car.x += dx * GRID;
        car.z += dz * GRID;
        car.t -= GRID;
        car.way = turn(car.x, car.z, car.way);
      }
      place(car, spot);
      const p = car.mesh.position, ease = Math.min(1, dt * 6);   // rounds off the corners
      p.x += (spot.x - p.x) * ease;
      p.z += (spot.z - p.z) * ease;
      p.y = 0.3;
      const swing = Math.atan2(Math.sin(spot.heading - car.mesh.rotation.y), Math.cos(spot.heading - car.mesh.rotation.y));
      car.mesh.rotation.y += swing * ease;
      const away = Math.hypot(p.x - player.x, p.z - player.z);
      car.mesh.castShadow = away < DETAIL;
      car.mesh.geometry = away < DETAIL ? car.shape.geometry : car.shape.plain;
      if (away > FAR || (i >= wanted && away > 90)) respawn(car, player);
      else if (away < HIT && player.y < 7 && !player.cloak) {
        wreck(car, onHit);
      }
    }
  }

  function prime() {
    const next = unbuilt.pop();
    if (next) look(...next);
  }

  const api = { update, prime, strike, wreck, grab, drop, slip, float, squash, cars, share, mirror, burstCar, onWreck: null };
  return api;
}
