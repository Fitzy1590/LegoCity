import * as THREE from 'three';
import { createKit } from '../gfx/Kit.js';
import { note } from '../fx/Sound.js';
import { addBoost, inJumpLane } from './Jumps.js';
import { AIRPORT, AIRPORT2, hash, roadsAt, districtAt } from './Layout.js';
import { carriage } from './Train.js';
import { MOMENTS } from '../fx/Voices.js';

// The long railway: one closed line snaking round the city, a different shape every load. City.js
// lays it chunk by chunk with level crossings, and ramps and pads that jump the car over the trains.
const R = 720, WIDE = 240, FINE = 60;       // radius is 420..1020, clear of the start area's own loop
const CHUNK = 120, STEP = 4.5, SPEED = 34, TRAINS = 6, GAP = 17, CARS = 5;

const lobes = [4, 5, 6][Math.floor(hash(3, 7) * 3)];
const radiusOf = (p1, p2) => (a) => R + WIDE * Math.sin(lobes * a + p1) + FINE * Math.sin((2 * lobes + 1) * a + p2);

// The line round one shape: the west side as it comes, the east side swapped for a loop whose two
// river crossings run straight and square, half way between road bridges (and between roads).
const A0 = 1.3, EAST = 900;
const gap = (z) => (z > 510 ? 630 : 390);
function lineFor(f) {
  const polar = (a) => [Math.cos(a) * f(a), Math.sin(a) * f(a)];
  const dense = [];
  for (let a = A0; a < Math.PI * 2 - A0; a += 0.004) dense.push(polar(a));
  const north = gap(polar(A0)[1]), south = -gap(-polar(-A0)[1]);
  const way = [polar(-A0 - 0.12), polar(-A0), ...[320, 380, 440, 500, 560].map((x) => [x, south]), [EAST - 80, south * 0.75], [EAST, 0],
    [EAST - 80, north * 0.75], ...[560, 500, 440, 380, 320].map((x) => [x, north]), polar(A0), polar(A0 + 0.12)];
  const curve = new THREE.CatmullRomCurve3(way.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
  const first = 1 / (way.length - 1), at = new THREE.Vector3();
  for (let t = first; t < 1 - first; t += 0.0008) { curve.getPoint(t, at); dense.push([at.x, at.z]); }
  // Even steps of STEP all the way round: [x, z, heading].
  const even = [];
  let left = 0;
  dense.forEach(([x, z], n) => {
    const [nx, nz] = dense[(n + 1) % dense.length], run = Math.hypot(nx - x, nz - z);
    for (; left < run; left += STEP) even.push([x + (nx - x) * (left / run), z + (nz - z) * (left / run)]);
    left -= run;
  });
  return even.map(([x, z], n) => { const [nx, nz] = even[(n + 1) % even.length]; return [x, z, Math.atan2(nx - x, nz - z)]; });
}

// The line never crosses an airport: where it would, it swings round, inside the airport if there is
// room between it and the start, otherwise outside. BESIDE is the gap left to the apron.
const BESIDE = 30, TURN = 900;   // TURN: how quickly it may move in or out, units per radian
function dodge(f) {
  const around = [AIRPORT, AIRPORT2].map((a) => {
    const x0 = a.x - 530 - BESIDE, x1 = a.x + 530 + BESIDE, z0 = a.z - 210 - BESIDE, z1 = a.z + 210 + BESIDE;
    const inside = Math.abs(a.z) - 210 - BESIDE > 400;
    // How near and how far the airport is along each bearing from the start.
    const edge = Array.from({ length: 720 }, (_, i) => {
      const t = (i / 720) * Math.PI * 2, c = Math.cos(t) || 1e-9, s = Math.sin(t) || 1e-9;
      const near = Math.max(Math.min(x0 / c, x1 / c), Math.min(z0 / s, z1 / s), 0);
      const far = Math.min(Math.max(x0 / c, x1 / c), Math.max(z0 / s, z1 / s));
      return far > near && near < R + WIDE + FINE + BESIDE ? { t, r: inside ? near - 20 : far + 20 } : null;
    }).filter(Boolean);
    return { inside, edge };
  });
  const limit = (a) => around.reduce((r, { inside, edge }) => edge.reduce((v, e) => {
    if (inside ? e.r >= v : e.r <= v) return v;   // too far out to matter: skips most of a million sums at start-up
    const d = a - e.t, away = TURN * Math.max(0, Math.abs(d - Math.round(d / (Math.PI * 2)) * Math.PI * 2) - 0.05);
    return inside ? Math.min(v, e.r + away) : Math.max(v, e.r - away);
  }, r), f(a));
  // Rounded off, so there are no sharp corners.
  const table = Array.from({ length: 1600 }, (_, i) => limit((i / 1600) * Math.PI * 2));
  const soft = table.map((_, i) => { let sum = 0; for (let k = -8; k <= 8; k++) sum += table[(i + k + 1600) % 1600]; return sum / 17; });
  return (a) => {
    const u = ((((a / (Math.PI * 2)) % 1) + 1) % 1) * 1600, i = Math.floor(u);
    return soft[i % 1600] + (soft[(i + 1) % 1600] - soft[i % 1600]) * (u - i);
  };
}

// Of a few shapes, take the one that runs through the fewest jumps.
let points, fewest = Infinity;
for (let n = 0; n < 40 && fewest; n++) {
  const line = lineFor(dodge(radiusOf(hash(n, 11) * 7, hash(n, 23) * 7)));
  const hits = line.filter(([x, z]) => inJumpLane(x, z, 16, 16) || districtAt(x, z) === 'airport').length;
  if (hits < fewest) { fewest = hits; points = line; }
}
const LAP = points.length * STEP;

// The points in squares of 40, so "is this near the line?" stays quick.
const near = new Map();
points.forEach((p) => {
  const key = `${Math.floor(p[0] / 40)},${Math.floor(p[1] / 40)}`;
  if (!near.has(key)) near.set(key, []);
  near.get(key).push(p);
});
export function nearRail(x, z, margin) {
  const reach = Math.ceil(margin / 40), i = Math.floor(x / 40), j = Math.floor(z / 40);
  for (let a = i - reach; a <= i + reach; a++)
    for (let b = j - reach; b <= j + reach; b++)
      if (near.get(`${a},${b}`)?.some(([px, pz]) => Math.hypot(px - x, pz - z) < margin)) return true;
  return false;
}

// Ramps across the line, about every 280 units, from alternate sides. Each needs a clear run.
const ramps = [];
for (let n = 20, side = 1; n < points.length; n += 62) {
  const [x, z, h] = points[n];
  const across = Math.abs(Math.cos(h)) > Math.abs(Math.sin(h)) ? [side * Math.sign(Math.cos(h)), 0] : [0, side * Math.sign(Math.sin(h))];
  const at = (u) => [x + across[0] * u, z + across[1] * u];
  let clear = true;
  for (let u = -90; u <= 80; u += 10) {
    const [px, pz] = at(u);
    if (Math.max(Math.abs(px), Math.abs(pz)) < 290 || inJumpLane(px, pz, 16, 16) || ['airport', 'river', 'freeway'].includes(districtAt(px, pz))) { clear = false; break; }
  }
  if (!clear) continue;
  ramps.push({ at, across });
  side = -side;
}

const corridor = (x, z, w, d) => ramps.some(({ at, across }) => {
  const [ox, oz] = at(0), u = (x - ox) * across[0] + (z - oz) * across[1], v = (x - ox) * across[1] - (z - oz) * across[0];
  const along = (across[0] ? w : d) / 2, side = (across[0] ? d : w) / 2;
  return u > -95 - along && u < 85 + along && Math.abs(v) < 9 + side;
});
// Should a building w by d at (x, z) be left out?
export const railBlocked = (x, z, w, d) => nearRail(x, z, 9 + Math.max(w, d) / 2) || corridor(x, z, w, d);

// What lies in each chunk: sleepers, level crossings, ramps and pads.
const cells = new Map();
const cell = (x, z) => {
  const key = `${Math.floor(x / CHUNK)},${Math.floor(z / CHUNK)}`;
  if (!cells.has(key)) cells.set(key, { track: [], crossings: [], ramps: [], pads: [] });
  return cells.get(key);
};
const crossed = [];
points.forEach((p, n) => {
  cell(p[0], p[1]).track.push(p);
  const [x, z] = p, [nx, nz] = points[(n + 1) % points.length];
  // Where this step passes over a road line, if that road is really there.
  [[x, nx, z, nz, false], [z, nz, x, nx, true]].forEach(([u, nu, v, nv, alongX]) => {
    const line = Math.floor(Math.max(u, nu) / 60) * 60;
    if (line <= Math.min(u, nu)) return;
    const w = v + (nv - v) * ((line - u) / (nu - u)), mid = Math.floor(w / 60) * 60 + 30;
    if (!(alongX ? roadsAt(mid, line + 30)[0] : roadsAt(line + 30, mid)[1])) return;
    const c = alongX ? { x: w, z: line, alongX } : { x: line, z: w, alongX };
    if (crossed.some((o) => Math.hypot(o.x - c.x, o.z - c.z) < 22)) return;
    crossed.push(c);
    cell(c.x, c.z).crossings.push(c);
  });
});
ramps.forEach(({ at, across }) => {
  const [sx, sz] = at(-51), heading = Math.atan2(across[0], across[1]);
  cell(sx, sz).ramps.push({ x: sx, z: sz, dir: across });
  const pad = (u, kind, turn) => { const [x, z] = at(u); cell(x, z).pads.push({ x, z, kind, heading: heading + turn }); };
  pad(-76, 1, 0);           // orange speed pad into the ramp
  pad(22, 5, Math.PI);      // purple jump pad for the way back
});

// The station: the point of the line nearest the start that no ramp crosses. Drive onto it to drive a train.
let stop = -1;
points.forEach(([x, z], n) => {
  if (!corridor(x, z, 24, 24) && !inJumpLane(x, z, 20, 20) && (stop < 0 || Math.hypot(x, z) < Math.hypot(points[stop][0], points[stop][1]))) stop = n;
});
const [STX, STZ, STH] = points[stop];

export const liveCrossings = new Set();

// River, or a block of sea.
const wet = (x, z) => districtAt(x, z) === 'river' || districtAt(Math.floor(x / 60) * 60 + 30, Math.floor(z / 60) * 60 + 30) === 'sea';

// Lay chunk (i, j)'s share of the line. Returns what City.js has to remember, or null.
export function buildRail(scene, i, j) {
  const here = cells.get(`${i},${j}`);
  if (!here) return null;
  const kit = createKit();
  here.track.forEach(([x, z, h], k) => {
    if (wet(x, z)) {
      // A rail bridge: a solid deck, a red girder truss either side and a stone pier now and then.
      const sx = Math.cos(h), sz = -Math.sin(h);
      kit.box('grey', x, 0.05, z, 13, 0.3, STEP + 0.8, 0, h);
      [-6.8, 6.8].forEach((o) => {
        const px = x + sx * o, pz = z + sz * o;
        kit.box('red', px, 0, pz, 1, 0.9, STEP + 0.8, 0, h);
        kit.box('red', px, 4.2, pz, 0.7, 0.6, STEP + 0.3, 0, h);
        if (k % 2 === 0) kit.box('red', px, 0.9, pz, 0.6, 3.4, 0.6, 0, h);
      });
      if (k % 5 === 0) kit.box('tan', x, 0, z, 17, 0.45, 2.6, 0, h);
    }
    // A gravel bed (boards where a road crosses it), close wooden sleepers and two steel rails.
    const road = here.crossings.some((c) => Math.hypot(c.x - x, c.z - z) < 10);
    if (road) kit.box('dark', x, 0.2, z, 9.4, 0.4, STEP + 0.4, 0, h);
    else {
      if (!wet(x, z)) kit.box('grey', x, 0.1, z, 11.5, 0.3, STEP + 0.6, 0, h);
      [-STEP / 4, STEP / 4].forEach((v) => kit.box('brown', x + Math.sin(h) * v, 0.4, z + Math.cos(h) * v, 9, 0.25, 1.2, 0, h));
    }
    [-2.8, 2.8].forEach((o) => kit.box('dark', x + Math.cos(h) * o, 0.6, z - Math.sin(h) * o, 0.7, 0.45, STEP + 0.3, 0, h));
  });
  here.crossings.forEach(({ x, z, alongX }) => [-1, 1].forEach((s) => {
    const px = alongX ? x + s * 9 : x - s * 9, pz = alongX ? z - s * 9 : z + s * 9;
    kit.box('dark', px, 0, pz, 1.2, 5, 1.2);
    kit.box('white', px, 6.4, pz, 3.6, 0.7, 0.3, 0, 0, 0.7);
    kit.box('white', px, 6.4, pz, 3.6, 0.7, 0.3, 0, 0, -0.7);
  }));
  const before = scene.children.length;
  const jumps = here.ramps.map((r) => addBoost(kit, r.x, r.z, r.dir));
  kit.build(scene);
  scene.children.slice(before).forEach((m) => { m.userData.debris = true; });
  here.crossings.forEach((c) => liveCrossings.add(c));
  return { crossings: here.crossings, pads: here.pads, jumps };
}

export function createRailway(scene, effects, { car, world }) {
  // All the barriers and lamps of the standing crossings are three draws.
  const MAX = 120, dummy = new THREE.Object3D();
  const instanced = (geometry, color, basic) => {
    const m = new THREE.InstancedMesh(geometry, new (basic ? THREE.MeshBasicMaterial : THREE.MeshStandardMaterial)({ color }), MAX);
    m.count = 0;
    m.userData.debris = true;
    m.frustumCulled = false;
    scene.add(m);
    return m;
  };
  const arms = instanced(new THREE.BoxGeometry(16, 0.8, 0.8).translate(8, 0, 0), 0xd9261c);
  const lamp = new THREE.SphereGeometry(0.9, 8, 6);
  const lamps = [instanced(lamp, 0x551111, true), instanced(lamp, 0x551111, true)];

  const trains = Array.from({ length: 2 }, () => Array.from({ length: CARS }, (_, i) => {
    const kit = createKit(), g = new THREE.Group();
    carriage(kit, i);
    kit.build(g);
    g.visible = false;
    scene.add(g);
    return g;
  }));

  // Steam from the engines' chimneys: one pool of soft white puffs, drawn in one go.
  const PUFFS = 48;
  const steam = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.75, depthWrite: false }), PUFFS);
  steam.userData.debris = true;
  steam.frustumCulled = false;
  steam.count = 0;
  scene.add(steam);
  const puffs = [];
  let puffAt = [0, 0], puffing = 0, rolled = 0;
  function puff(engine, big) {
    const h = engine.rotation.y;
    if (puffs.length >= PUFFS) puffs.shift();
    puffs.push({ x: engine.position.x + Math.sin(h) * 4.5 + Math.random() - 0.5, y: 11.6, z: engine.position.z + Math.cos(h) * 4.5 + Math.random() - 0.5,
      age: 0, life: 1.4 + Math.random() * 0.5, size: big ? 2.6 : 1.5 });
  }
  function smoke(dt) {
    for (let i = puffs.length - 1; i >= 0; i--) if ((puffs[i].age += dt) > puffs[i].life) puffs.splice(i, 1);
    puffs.forEach((p, i) => {
      const t = p.age / p.life;
      dummy.position.set(p.x, p.y + p.age * 9, p.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(p.size * (0.6 + t * 1.8) * Math.min(1, (1 - t) * 3));
      dummy.updateMatrix();
      steam.setMatrixAt(i, dummy.matrix);
    });
    dummy.scale.setScalar(1);
    steam.count = puffs.length;
    steam.instanceMatrix.needsUpdate = true;
  }

  // The station: a gold square on the rails under an arch.
  const sign = createKit();
  sign.box('yellow', STX, 0.6, STZ, 9, 0.3, 14, 0, STH);
  [-7, 7].forEach((o) => sign.box('red', STX + Math.cos(STH) * o, 0, STZ - Math.sin(STH) * o, 1.6, 15, 1.6, 0, STH));
  sign.box('yellow', STX, 15, STZ, 17, 3, 2, 0, STH);
  const before = scene.children.length;
  sign.build(scene);
  scene.children.slice(before).forEach((m) => { m.userData.debris = true; });

  // Shown only while driving a train.
  const off = document.createElement('button');
  off.id = 'get-off';
  off.hidden = true;
  off.setAttribute('aria-label', 'Get off the train');
  off.style.cssText = 'position:fixed;left:16px;bottom:130px;width:88px;height:88px;border-radius:50%;border:4px solid #fff;background:#0b0e14;padding:16px;z-index:6;touch-action:manipulation';
  off.innerHTML = '<svg viewBox="0 0 32 32" width="100%" height="100%" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M13 5H6v22h7M14 16h13M21 10l6 6-6 6"/></svg>';
  document.body.append(off);
  const offset = new Array(TRAINS).fill(0);   // how far each train has been driven off its timetable
  let driving = -1, pace = 0, rest = 0, left = false, was = null, summoned = false;
  off.addEventListener('click', () => { left = true; });
  function leave() {
    driving = -1;
    off.hidden = true;
    car.group.visible = true;
    rest = 6;
  }

  // Glide between the track points: snapping to them made the train shudder along.
  const where = (d) => {
    const f = (((d % LAP) + LAP) % LAP) / STEP, i = Math.floor(f) % points.length, u = f % 1;
    const [ax, az, ah] = points[i], [bx, bz, bh] = points[(i + 1) % points.length];
    return [ax + (bx - ax) * u, az + (bz - az) * u, ah + Math.atan2(Math.sin(bh - ah), Math.cos(bh - ah)) * u];
  };
  let d = 0, time = 0, toot = 0, hurt = 0;
  function update(dt, s, input = {}) {
    d += SPEED * dt;
    rest -= dt;
    if (driving >= 0) {
      // Something else moved the car (the menu, STUNT or walking): the drive is over.
      if (s.type !== was.type || Math.hypot(s.x - was.x, s.z - was.z) > 30) leave();
      else if (left) {
        const out = world.roadPoint(s.x, s.z);
        car.place(out.x, out.z, out.heading);
        leave();
      }
    } else if (summoned || (rest <= 0 && s.type !== 'walker' && s.type !== 'giant' && !s.seat && !s.airborne && s.y < 2 && Math.hypot(s.x - STX, s.z - STZ) < 9)) {
      // Climb aboard: the first train becomes yours, waiting at the station.
      driving = 0;
      pace = 0;
      offset[0] = stop * STEP - d;
      off.hidden = false;
      car.group.visible = false;
      was = { x: STX, z: STZ, type: s.type };
    }
    left = summoned = false;
    if (driving >= 0) {
      pace = input.go ? Math.min(input.boost ? 90 : 60, pace + 24 * dt) : Math.max(0, pace - (input.back ? 60 : 14) * dt);
      offset[driving] += (pace - SPEED) * dt;
      // Wheels over the rail joints: clickety-clack, quicker and louder with speed.
      rolled += pace * dt;
      if (rolled >= 13) {
        rolled %= 13;
        MOMENTS.clack(0.16 + Math.min(pace, 90) / 450);
      }
      const [x, z, h] = where(d + (driving * LAP) / TRAINS + offset[driving]);
      Object.assign(s, { x, z, y: 0, heading: h, speed: 0, airborne: false, vy: 0 });
      was = { x, z, type: s.type };
    }
    time += dt;
    toot -= dt;
    hurt -= dt;
    // The two trains nearest the car are the ones drawn.
    const near = Array.from({ length: TRAINS }, (_, n) => {
      const head = d + (n * LAP) / TRAINS + offset[n], [x, z] = where(head);
      return { n, head, dist: Math.hypot(x - s.x, z - s.z) };
    }).sort((a, b) => a.dist - b.dist);
    const cars = [];
    trains.forEach((set, n) => set.forEach((g, i) => {
      g.visible = near[n].dist < 520;
      if (!g.visible) return;
      const [x, z, h] = where(near[n].head - i * GAP);
      g.position.set(x, 0.4, z);
      g.rotation.y = h;
      cars.push(g);
    }));

    // The engines puff as they go, harder the faster they run.
    trains.forEach((set, n) => {
      if (!set[0].visible) return;
      const speed = near[n].n === driving ? pace : SPEED;
      puffAt[n] += dt * (2 + speed / 10);
      if (puffAt[n] >= 1) {
        puffAt[n] = 0;
        puff(set[0], false);
        if (near[n].n === driving && speed > 4) MOMENTS.chuff(0.16);
      }
      if (near[n].n === driving && puffing > 0) puff(set[0], true);
    });
    puffing -= dt;
    smoke(dt);

    // Run into a train and it bowls you into the air; nothing ever holds the car.
    if (driving < 0 && rest < 4 && hurt <= 0 && s.y < 9) {
      for (const g of cars) {
        const dx = s.x - g.position.x, dz = s.z - g.position.z, h = g.rotation.y;
        const along = dx * Math.sin(h) + dz * Math.cos(h), side = dx * Math.cos(h) - dz * Math.sin(h);
        if (Math.abs(along) > 9 || Math.abs(side) > 6) continue;
        const out = (side < 0 ? -1 : 1) * (9 - Math.abs(side));
        Object.assign(s, { x: s.x + Math.cos(h) * out, z: s.z - Math.sin(h) * out, airborne: true, vy: 46, airtime: 0, y: s.y + 0.5, speed: -s.speed * 0.4 });
        effects.explode(s.x, s.y + 3, s.z, 60);
        hurt = 1.2;
        break;
      }
    }

    let n = 0;
    for (const c of liveCrossings) {
      if (n + 2 > MAX) break;
      const closed = cars.some((g) => Math.hypot(g.position.x - c.x, g.position.z - c.z) < 38);
      c.shut = (c.shut || 0) + ((closed ? 1 : 0) - (c.shut || 0)) * Math.min(1, dt * 4);
      [-1, 1].forEach((side) => {
        const px = c.alongX ? c.x + side * 9 : c.x - side * 9, pz = c.alongX ? c.z - side * 9 : c.z + side * 9;
        dummy.position.set(px, 4.4, pz);
        dummy.rotation.set(0, c.alongX ? (side > 0 ? -Math.PI / 2 : Math.PI / 2) : (side > 0 ? 0 : Math.PI), 1.45 * (1 - c.shut), 'YXZ');
        dummy.updateMatrix();
        arms.setMatrixAt(n, dummy.matrix);
        dummy.position.y = 5.6;
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        lamps[side > 0 ? 1 : 0].setMatrixAt(n >> 1, dummy.matrix);
        n++;
      });
    }
    arms.count = n;
    arms.instanceMatrix.needsUpdate = true;
    lamps.forEach((m, k) => {
      m.count = n >> 1;
      m.instanceMatrix.needsUpdate = true;
      m.material.color.setHex(Math.floor(time * 3) % 2 === k && cars.length ? 0xff2a1a : 0x551111);
    });

    if (toot <= 0 && near[0].dist < 130) {
      toot = 9;
      [370, 466].forEach((f) => note(f, 0, 0.5, 'triangle', 0.08));
    }
  }

  function horn() {
    if (driving < 0) return;
    MOMENTS.steamHorn(0.45);
    puffing = 0.5;   // and a big burst of steam
  }
  // The TRAIN game mode: climb aboard at once, from anywhere.
  function drive() {
    if (driving >= 0) leave();
    summoned = true;
    rest = 0;
  }

  // The garage: step off beside the track, on the nearest road.
  function quit() {
    summoned = false;   // asked for but not yet aboard
    if (driving < 0) return;
    const out = world.roadPoint(car.state.x, car.state.z);
    car.place(out.x, out.z, out.heading);
    leave();
  }

  return { update, horn, drive, quit, get driving() { return driving >= 0; }, station: { x: STX - Math.sin(STH) * 30, z: STZ - Math.cos(STH) * 30, heading: STH } };
}
