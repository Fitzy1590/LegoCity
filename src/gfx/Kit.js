import * as THREE from 'three';
import { createBrickMaterial, PALETTE } from './LegoMaterials.js';

// Brick kit in world units with real stud geometry. Everything is batched into InstancedMeshes,
// one per (shape, colour). One stud = S units.
export const S = 2;

const geos = new Map();
const geo = (key, make) => geos.get(key) || geos.set(key, make()).get(key);
const unitBox = () => geo('box', () => {
  const g = new THREE.BoxGeometry(1, 1, 1);
  g.setAttribute('edged', new THREE.Float32BufferAttribute(new Array(g.attributes.position.count).fill(1), 1));
  return g;
});
const unitCyl = () => geo('cyl', () => new THREE.CylinderGeometry(1, 1, 1, 14));
// A stud's underside sits on its brick and is never seen, so it is left off: a quarter fewer triangles.
const unitStud = () => geo('stud', () => {
  const g = new THREE.CylinderGeometry(0.62, 0.62, 0.4, 7);
  g.setIndex(Array.from(g.index.array.slice(0, g.groups[2].start)));
  g.clearGroups();
  return g;
});

export function createKit() {
  const batches = new Map();
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const p = new THREE.Vector3(), s = new THREE.Vector3();

  function add(shape, geometry, color, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) {
    // One batch per shape, each brick carrying its own colour: far fewer draw calls than one
    // batch per colour. Lamps glow, and black and glass shine differently, so they stay apart.
    const skin = color === 'lamp' || color === 'black' || color === 'glass' ? color : 'plain';
    const key = shape + skin;
    if (!batches.has(key)) batches.set(key, { geometry, skin, list: [], colors: [] });
    batches.get(key).colors.push(color);
    q.setFromEuler(e.set(rx, ry, rz));
    batches.get(key).list.push(m.compose(p.set(x, y, z), q, s.set(sx, sy, sz)).clone());
  }

  // Box with its base at y.
  function box(color, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) {
    add('b', unitBox(), color, x, y + h / 2, z, w, h, d, rx, ry, rz);
  }
  function stud(color, x, y, z, rx = 0, ry = 0, rz = 0) {
    add('s', unitStud(), color, x, y, z, 1, 1, 1, rx, ry, rz);
  }
  // Grid of studs covering a w x d top face at height y.
  function studs(color, x, y, z, w, d) {
    const nx = Math.max(1, Math.floor(w / S)), nz = Math.max(1, Math.floor(d / S));
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < nz; j++)
        stud(color, x + (i - (nx - 1) / 2) * S, y + 0.2, z + (j - (nz - 1) / 2) * S);
  }
  // Studded brick: box plus studs on top.
  function brick(color, x, y, z, w, h, d) {
    box(color, x, y, z, w, h, d);
    studs(color, x, y + h, z, w, d);
  }
  // Cylinder centred at (x, y, z), axis 'x', 'y' or 'z'.
  function cyl(color, x, y, z, r, len, axis = 'y') {
    add('c', unitCyl(), color, x, y, z, r, len, r,
      axis === 'z' ? Math.PI / 2 : 0, 0, axis === 'x' ? Math.PI / 2 : 0);
  }
  // Wheel with treads, grey rim and hub. Axis along x.
  function wheel(x, y, z, r, width) {
    cyl('black', x, y, z, r, width, 'x');
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      add('b', unitBox(), 'black', x, y + Math.cos(a) * r, z + Math.sin(a) * r,
        width * 0.95, r * 0.2, r * 0.3, a);
    }
    cyl('grey', x, y, z, r * 0.55, width + 0.3, 'x');
    cyl('dark', x, y, z, r * 0.25, width + 0.6, 'x');
    for (let i = 0; i < 5; i++) {   // spokes on both faces of the rim
      const a = (i / 5) * Math.PI * 2;
      add('b', unitBox(), 'white', x, y + Math.cos(a) * r * 0.36, z + Math.sin(a) * r * 0.36, width + 0.42, r * 0.36, r * 0.11, a);
    }
  }

  function build(parent) {
    batches.forEach((b) => {
      const mesh = new THREE.InstancedMesh(b.geometry, createBrickMaterial(b.skin), b.list.length);
      const tint = new THREE.Color();
      b.list.forEach((mx, i) => {
        mesh.setMatrixAt(i, mx);
        // Skins with their own colour take white, so the material's colour shows as it is.
        tint.set(b.skin === 'plain' ? PALETTE[b.colors[i]] : 0xffffff);
        // No two bricks are moulded quite alike: a few per cent of shade, the same every time.
        const at = mx.elements;
        if (b.skin === 'plain') tint.multiplyScalar(0.93 + 0.11 * Math.abs(Math.sin(at[12] * 12.9898 + at[13] * 4.1414 + at[14] * 78.233) * 43758.5453 % 1));
        mesh.setColorAt(i, tint);
      });
      mesh.castShadow = b.geometry !== unitStud();   // stud shadows are invisible and cost a full pass
      mesh.receiveShadow = true;
      mesh.computeBoundingSphere();
      parent.add(mesh);
    });
    batches.clear();
  }

  return { box, brick, stud, studs, cyl, wheel, build };
}

// The colour of one brick in a built batch.
export function brickColor(mesh, i, out = new THREE.Color()) {
  if (!mesh.instanceColor) return out.copy(mesh.material.color);
  mesh.getColorAt(i, out);
  return out.multiply(mesh.material.color);
}

// Every part of a built model where it is now, ready to be broken apart (fx/BrickBurst.js).
export function piecesOf(group) {
  const pieces = [];
  group.updateMatrixWorld(true);
  group.traverse((o) => {
    if (!o.isInstancedMesh) return;
    for (let i = 0; i < o.count; i++) {
      const matrix = new THREE.Matrix4();
      o.getMatrixAt(i, matrix);
      pieces.push({ geometry: o.geometry, matrix: matrix.premultiply(o.matrixWorld), color: brickColor(o, i).getHex() });
    }
  });
  return pieces;
}
