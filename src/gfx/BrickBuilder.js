import * as THREE from 'three';
import { createBrickMaterial, PALETTE } from './LegoMaterials.js';

// Procedural brick kit. Positions are in stud units (cx, cz; centre of the piece), heights in world units.
// Pieces are collected per (geometry, material) pair and emitted as InstancedMesh, so a vehicle is a few draw calls.
export const PITCH = 8;
export const BRICK_H = 9.6;
export const PLATE_H = 3.2;
const STUD_R = 2.4;
const STUD_H = 1.8;

const geoCache = new Map();
function cached(key, make) {
  if (!geoCache.has(key)) geoCache.set(key, make());
  return geoCache.get(key);
}

const windowMat = new THREE.MeshPhysicalMaterial({ color: 0x9fd8ff, roughness: 0.05, metalness: 0.0, clearcoat: 1.0 });
const hubMat = new THREE.MeshPhysicalMaterial({ color: 0xb4b9c2, roughness: 0.35, metalness: 0.2 });
const tyreMat = new THREE.MeshPhysicalMaterial({ color: 0x1b1d22, roughness: 0.85 });
const chromeMat = new THREE.MeshPhysicalMaterial({ color: 0xdfe3ea, roughness: 0.2, metalness: 0.8 });

export function createBrickBuilder() {
  const batches = new Map(); // key -> { geo, material, matrices: [] }
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const p = new THREE.Vector3();
  const s = new THREE.Vector3();

  function add(key, geo, material, x, y, z, rx = 0, ry = 0, rz = 0) {
    if (!batches.has(key)) batches.set(key, { geo, material, matrices: [] });
    e.set(rx, ry, rz);
    q.setFromEuler(e);
    p.set(x, y, z);
    s.set(1, 1, 1);
    m.compose(p, q, s);
    batches.get(key).matrices.push(m.clone());
  }

  // Studs on top of a w x d piece, centred at (cx, cz), top at y.
  function studs(cx, topY, cz, w, d, color) {
    const geo = cached('stud', () => new THREE.CylinderGeometry(STUD_R, STUD_R, STUD_H, 16));
    const mat = createBrickMaterial(color);
    for (let i = 0; i < w; i++) {
      for (let j = 0; j < d; j++) {
        const x = (cx + (i - (w - 1) / 2)) * PITCH;
        const z = (cz + (j - (d - 1) / 2)) * PITCH;
        add(`stud:${color}`, geo, mat, x, topY + STUD_H / 2, z);
      }
    }
  }

  // Rectangular brick or plate. h in world units; studs on top unless noStuds.
  function brick(color, cx, baseY, cz, w, d, h = BRICK_H, { noStuds = false } = {}) {
    const geo = cached(`box:${w}:${h}:${d}`, () => new THREE.BoxGeometry(w * PITCH, h, d * PITCH));
    const mat = createBrickMaterial(color);
    add(`box:${color}:${w}:${h}:${d}`, geo, mat, cx * PITCH, baseY + h / 2, cz * PITCH);
    if (!noStuds) studs(cx, baseY + h, cz, w, d, color);
  }

  // Wedge slope: high edge at -z, low edge at +z. Covers d studs in z and w studs in x.
  function slope(color, cx, baseY, cz, w, d, h = BRICK_H) {
    const L = d * PITCH;
    const W = w * PITCH;
    const geo = cached(`slope:${w}:${d}:${h}`, () => {
      const shape = new THREE.Shape();
      shape.moveTo(0, 0);
      shape.lineTo(L, 0);
      shape.lineTo(0, h);
      shape.closePath();
      const g = new THREE.ExtrudeGeometry(shape, { depth: W, bevelEnabled: false });
      g.rotateY(-Math.PI / 2);     // shape x -> world z, depth -> world -x
      g.translate(W / 2, 0, -L / 2);
      return g;
    });
    add(`slope:${color}:${w}:${d}:${h}`, geo, createBrickMaterial(color), cx * PITCH, baseY, cz * PITCH);
  }

  // Glass pane just outside a face. (x, y, z) are world units on the face; axis is the face normal ('x' or 'z'),
  // sign is which side (+1 or -1). w is the pane width along the face.
  function windowPane(x, y, z, w, h, axis, sign) {
    const geo = cached(`win:${w}:${h}`, () => new THREE.BoxGeometry(w, h, 0.6));
    const rot = axis === 'x' ? Math.PI / 2 : 0;
    const px = axis === 'x' ? x + sign * 0.3 : x;
    const pz = axis === 'z' ? z + sign * 0.3 : z;
    add(`glass:${w}:${h}`, geo, windowMat, px, y, pz, 0, rot, 0);
  }

  // Wheel with tyre, hub, and small chrome cap. Axle along x. Position in world units.
  function wheel(x, y, z, radius = 4, width = 3) {
    const tyre = cached('tyre', () => {
      const g = new THREE.CylinderGeometry(radius, radius, width, 20);
      g.rotateZ(Math.PI / 2);
      return g;
    });
    const hub = cached('hub', () => {
      const g = new THREE.CylinderGeometry(radius * 0.55, radius * 0.55, width + 0.6, 14);
      g.rotateZ(Math.PI / 2);
      return g;
    });
    add('tyre', tyre, tyreMat, x, y, z);
    add('hub', hub, hubMat, x, y, z);
  }

  // Round tube along z, centred at (x, y, z). length in world units.
  function tube(x, y, z, radius, length, color = 'road') {
    const geo = cached(`tube:${radius}:${length}`, () => {
      const g = new THREE.CylinderGeometry(radius, radius, length, 16);
      g.rotateX(Math.PI / 2);
      return g;
    });
    add(`tube:${color}:${radius}:${length}`, geo, createBrickMaterial(color), x, y, z);
  }

  // Emit everything as InstancedMesh into parent (a THREE.Object3D).
  function build(parent, { castShadow = true } = {}) {
    const out = [];
    batches.forEach((b) => {
      const mesh = new THREE.InstancedMesh(b.geo, b.material, b.matrices.length);
      b.matrices.forEach((mx, i) => mesh.setMatrixAt(i, mx));
      mesh.instanceMatrix.needsUpdate = true;
      mesh.castShadow = castShadow;
      mesh.receiveShadow = true;
      parent.add(mesh);
      out.push(mesh);
    });
    return out;
  }

  return { brick, slope, windowPane, wheel, tube, build, PALETTE };
}
