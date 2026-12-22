// Breaks whatever stands on a collider: its bricks (or its whole model) vanish and become rubble.
import * as THREE from 'three';
import { brickColor } from '../gfx/Kit.js';
import { crumble } from '../fx/Engine.js';

const PIECES = 30;
const PAD = 2.5;    // awnings and trim stick out past the collider
const FLOOR = 0.7;  // road paint and base slabs stay
const CELL = 16;

// Where people stand. Their bricks are never broken, by anything.
const people = new Set();
export function spare(x, z) {
  for (let dx = -2; dx <= 2; dx++) for (let dz = -1; dz <= 1; dz++) people.add(`${Math.round(x) + dx},${Math.round(z) + dz}`);
}

export function createSmash(scene, burst) {
  const v = new THREE.Vector3(), tint = new THREE.Color();
  const gone = new THREE.Matrix4().makeScale(0, 0, 0);

  // Every standing brick filed by ground square, so a hit only looks at its neighbours instead
  // of every brick in the city. Built once, shortly after the world has been made.
  let grid = null;
  function file(o) {
    // Only scene-level kits hold world positions; vehicle kits are local to their group.
    if (!o.isInstancedMesh || o.userData.debris) return;
    const a = o.instanceMatrix.array, keys = (o.userData.cells = new Set());
    for (let i = 0; i < o.count; i++) {
      const x = a[i * 16 + 12], y = a[i * 16 + 13], z = a[i * 16 + 14];
      if (y < FLOOR || (y < 7 && people.has(`${Math.round(x)},${Math.round(z)}`))) continue;
      const key = `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`;
      if (!grid.has(key)) grid.set(key, []);
      grid.get(key).push({ o, i, x, y, z });
      keys.add(key);
    }
  }
  function index() {
    if (grid) return grid;
    grid = new Map();
    scene.children.forEach(file);
    return grid;
  }
  setTimeout(index, 500);

  // `keep` remembers what was there, so it can be put back later (giants; see update below).
  const fallen = [], REBUILD = 30, AWAY = 90;
  function smash(c, car, keep) {
    const was = keep ? { c, parts: [], age: 0 } : null;
    if (was) fallen.push(was);
    const found = [];
    const cells = index();
    const spans = new Map();   // mesh -> [first, last] instance changed, to upload only that
    for (let gx = Math.floor((c.minX - PAD) / CELL); gx <= Math.floor((c.maxX + PAD) / CELL); gx++) {
      for (let gz = Math.floor((c.minZ - PAD) / CELL); gz <= Math.floor((c.maxZ + PAD) / CELL); gz++) {
        for (const part of cells.get(`${gx},${gz}`) || []) {
          const { o, i, x, y, z } = part;
          if (part.gone || x < c.minX - PAD || x > c.maxX + PAD || z < c.minZ - PAD || z > c.maxZ + PAD) continue;
          part.gone = true;
          // Studs vanish with their brick. Column lengths of the matrix are the part's size.
          if (o.geometry.parameters?.radiusTop !== 0.62) {
            const a = o.instanceMatrix.array, k = i * 16;
            found.push({
              x, y, z, color: brickColor(o, i).getHex(),
              w: Math.hypot(a[k], a[k + 1], a[k + 2]), h: Math.hypot(a[k + 4], a[k + 5], a[k + 6]),
              d: Math.hypot(a[k + 8], a[k + 9], a[k + 10]),
            });
          }
          if (was) {
            const matrix = new THREE.Matrix4();
            o.getMatrixAt(i, matrix);
            was.parts.push({ part, matrix });
          }
          o.setMatrixAt(i, gone);
          const span = spans.get(o);
          if (!span) spans.set(o, [i, i]);
          else spans.set(o, [Math.min(span[0], i), Math.max(span[1], i)]);
        }
      }
    }
    spans.forEach(([first, last], o) => {
      o.instanceMatrix.addUpdateRange(first * 16, (last - first + 1) * 16);
      o.instanceMatrix.needsUpdate = true;
    });
    // Set models and parked cars are single meshes: hide them and scatter their colours.
    if (c.obj) {
      c.obj.updateWorldMatrix(true, true);
      const meshes = [];
      c.obj.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) meshes.push(o); });
      // Points taken from the model's own surface, each with the colour found there.
      for (const o of meshes) {
        const pos = o.geometry.attributes.position, groups = o.geometry.groups, mats = [].concat(o.material);
        for (let i = 0; i < PIECES; i++) {
          const at = Math.floor(Math.random() * pos.count);
          const g = groups.find((r) => at >= r.start && at < r.start + r.count);
          v.fromBufferAttribute(pos, at).applyMatrix4(o.matrixWorld);
          const paint = o.geometry.attributes.color;   // baked models keep their colours per point
          const color = paint ? tint.fromBufferAttribute(paint, at).getHex() : (mats[g ? g.materialIndex : 0] || mats[0]).color.getHex();
          found.push({ x: v.x, y: v.y, z: v.z, w: 1.2, h: 0.8, d: 1.6, color });
        }
      }
      c.obj.visible = false;
    }
    const step = Math.max(1, found.length / PIECES);
    const pieces = [];
    for (let i = 0; i < found.length; i += step) pieces.push(found[Math.floor(i)]);
    crumble();
    burst.shatter(pieces, Math.sin(car.heading) * car.speed, Math.cos(car.heading) * car.speed);
  }
  // A huge blast at (bx, bz) that the city comes back from. Call step(dt, front) with the shockwave's
  // radius: bricks it has passed are thrown (the biggest number that can fly; the rest just vanish
  // until later). rebuild(k) flies them home as k goes 0 to 1, and restore() puts everything back.
  smash.blast = (bx, bz, radius, flying = 1500) => {
    const cells = index(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), at = new THREE.Vector3(), size = new THREE.Vector3();
    const list = [];
    for (let gx = Math.floor((bx - radius) / CELL); gx <= Math.floor((bx + radius) / CELL); gx++) {
      for (let gz = Math.floor((bz - radius) / CELL); gz <= Math.floor((bz + radius) / CELL); gz++) {
        for (const p of cells.get(`${gx},${gz}`) || []) {
          const dist = Math.hypot(p.x - bx, p.z - bz);
          if (!p.gone && dist < radius) list.push({ ...p, dist });
        }
      }
    }
    list.sort((a, b) => a.dist - b.dist);
    // Every so many-th brick flies, spread over the whole blast; studs never do.
    const bricks = list.filter((p) => p.o.geometry.parameters?.radiusTop !== 0.62);
    const every = Math.max(1, Math.ceil(bricks.length / flying));
    bricks.forEach((p, n) => { p.flies = n % every === 0; });
    const meshes = new Set(list.map((p) => p.o));
    const upload = () => meshes.forEach((o) => { o.instanceMatrix.clearUpdateRanges(); o.instanceMatrix.needsUpdate = true; });
    let hit = 0, back = 0;
    const air = [];
    const put = (p, x, y, z, turn) => {
      e.set(p.spin[0] * turn, p.spin[1] * turn, p.spin[2] * turn);
      m.compose(at.set(x, y, z), q.setFromEuler(e).multiply(p.q), size.copy(p.size));
      p.o.setMatrixAt(p.i, m);
    };
    function step(dt, front) {
      for (; hit < list.length && list[hit].dist <= front; hit++) {
        const p = list[hit];
        p.home = p.o.instanceMatrix.array.slice(p.i * 16, p.i * 16 + 16);
        if (!p.flies) { p.o.setMatrixAt(p.i, gone); continue; }
        m.fromArray(p.home).decompose(at, q, size);
        const out = 1 - p.dist / radius, a = Math.atan2(p.z - bz, p.x - bx) + (Math.random() - 0.5);
        Object.assign(p, { q: q.clone(), size: size.clone(), px: p.x, py: p.y, pz: p.z, t: 0,
          vx: Math.cos(a) * (14 + out * 34), vy: 18 + out * 40 + Math.random() * 20, vz: Math.sin(a) * (14 + out * 34),
          spin: [Math.random() * 8 - 4, Math.random() * 8 - 4, Math.random() * 8 - 4] });
        air.push(p);
      }
      for (const p of air) {
        if (p.py <= 0.5 && p.vy <= 0) continue;   // landed
        p.t += dt;
        p.vy -= 36 * dt;
        p.px += p.vx * dt;
        p.py = Math.max(0.5, p.py + p.vy * dt);
        p.pz += p.vz * dt;
        put(p, p.px, p.py, p.pz, p.t);
      }
      upload();
    }
    function rebuild(k) {
      const ease = k * k * (3 - 2 * k), left = 1 - ease;
      for (const p of air) put(p, p.x + (p.px - p.x) * left, p.y + (p.py - p.y) * left + Math.sin(ease * Math.PI) * 12, p.z + (p.pz - p.z) * left, p.t * left);
      // The ones that only vanished come back in a ring spreading from the middle.
      for (; back < hit * ease; back++) if (!list[back].flies) list[back].o.instanceMatrix.array.set(list[back].home, list[back].i * 16);
      upload();
    }
    function restore() {
      for (let n = 0; n < hit; n++) list[n].o.instanceMatrix.array.set(list[n].home, list[n].i * 16);
      upload();
      hit = back = 0;
      air.length = 0;
    }
    return { step, rebuild, restore, count: list.length, bytes: [...meshes].reduce((n, o) => n + o.instanceMatrix.array.byteLength, 0) };
  };
  // Knocked-down buildings come back after a while, once the player has moved away.
  smash.update = (dt, x, z, colliders) => {
    for (let n = fallen.length - 1; n >= 0; n--) {
      const was = fallen[n], { c } = was;
      was.age += dt;
      if (was.age < REBUILD || Math.hypot(x - (c.minX + c.maxX) / 2, z - (c.minZ + c.maxZ) / 2) < AWAY) continue;
      fallen.splice(n, 1);
      // A district taken down since then is gone for good, collider and all.
      const alive = was.parts.filter(({ part }) => part.o.parent);
      if (!alive.length && !c.obj?.parent) continue;
      for (const { part, matrix } of alive) {
        part.gone = false;
        part.o.setMatrixAt(part.i, matrix);
        part.o.instanceMatrix.addUpdateRange(part.i * 16, 16);
        part.o.instanceMatrix.needsUpdate = true;
      }
      if (c.obj) c.obj.visible = true;
      colliders.push(c);
    }
  };
  // Parts of the city built later (far districts) are filed as they appear.
  smash.add = (meshes) => { if (grid) meshes.forEach(file); };
  // Parts taken down again are forgotten.
  smash.remove = (meshes) => {
    if (!grid) return;
    const gone = new Set(meshes), keys = new Set();
    meshes.forEach((m) => m.userData.cells?.forEach((k) => keys.add(k)));
    keys.forEach((k) => {
      const left = grid.get(k).filter((p) => !gone.has(p.o));
      if (left.length) grid.set(k, left);
      else grid.delete(k);
    });
  };
  return smash;
}
