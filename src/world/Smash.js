// Breaks whatever stands on a collider: its bricks (or its whole model) vanish and become rubble.
import * as THREE from 'three';
import { brickColor } from '../gfx/Kit.js';
import { crumble } from '../fx/Engine.js';

const PIECES = 30;
const PAD = 2.5;    // awnings and trim stick out past the collider
const FLOOR = 0.7;  // road paint and base slabs stay
const CELL = 16;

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
      if (y < FLOOR) continue;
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

  function smash(c, car) {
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
          const color = paint ? tint.fromBufferAttribute(paint, at).getHex() : mats[g ? g.materialIndex : 0].color.getHex();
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
