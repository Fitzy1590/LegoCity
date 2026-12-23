import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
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

// layered: for vehicles. Where a box's face would lie exactly on an earlier box's face (the two
// then flicker), the later one is grown a hair on that side, so it always shows on top.
// Turning wheels and running tracks, for the vehicle being driven. While `rolling` is on, kits keep
// wheels apart from the body: one instanced mesh per wheel size, so it costs a draw call or two.
let rolling = false;
export function withRolling(on, make) {
  const was = rolling;
  rolling = on;
  try { make(); } finally { rolling = was; }
}
const wheelShapes = new Map();
let rubber = null;
function wheelShape(r, width) {
  const key = `${r}/${width}`;
  if (!wheelShapes.has(key)) {
    const group = new THREE.Group();
    withRolling(false, () => { const kit = createKit(); kit.wheel(0, 0, 0, r, width); kit.build(group); });
    const parts = [], m = new THREE.Matrix4();
    for (const mesh of group.children) {
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, m);
        const colour = brickColor(mesh, i), g = mesh.geometry.clone().applyMatrix4(m);
        const colours = new Float32Array(g.attributes.position.count * 3);
        for (let v = 0; v < colours.length; v += 3) colours.set([colour.r, colour.g, colour.b], v);
        g.setAttribute('color', new THREE.BufferAttribute(colours, 3));
        g.deleteAttribute('uv');
        g.deleteAttribute('edged');
        parts.push(g);
      }
      mesh.dispose();
    }
    wheelShapes.set(key, mergeGeometries(parts));
    parts.forEach((g) => g.dispose());
  }
  return wheelShapes.get(key);
}

const spot = new THREE.Object3D();
spot.rotation.order = 'YXZ';
// Where a track link is, d along the loop round a side view len long and h high.
function linkAt(t, d) {
  const { len, h } = t, round = 2 * (len + h);
  d = ((d % round) + round) % round;
  if (d < len) return [t.y + h, len / 2 - d + t.z, 0];             // top, running back
  if ((d -= len) < h) return [t.y + h - d, t.z - len / 2, Math.PI / 2];
  if ((d -= h) < len) return [t.y, t.z - len / 2 + d, 0];          // bottom, running forward
  return [t.y + d - len, t.z + len / 2, Math.PI / 2];
}
function place(mesh) {
  const { wheels, track } = mesh.userData;
  if (wheels) {
    wheels.forEach((w, i) => {
      spot.position.set(w.x, w.y, w.z);
      spot.rotation.set(w.angle, w.steer, 0);
      spot.updateMatrix();
      mesh.setMatrixAt(i, spot.matrix);
    });
  } else {
    const round = 2 * (track.len + track.h);
    for (let i = 0; i < mesh.count; i++) {
      const [y, z, tilt] = linkAt(track, (i / mesh.count) * round - track.moved);
      spot.position.set(track.x, y, z);
      spot.rotation.set(tilt, 0, 0);
      spot.updateMatrix();
      mesh.setMatrixAt(i, spot.matrix);
    }
  }
  mesh.instanceMatrix.needsUpdate = true;
}
// Rolls a vehicle's wheels and tracks on by `distance` (in the model's own units) and turns the
// front wheels to `steer` radians.
export function roll(group, distance, steer) {
  group.traverse((o) => {
    const { wheels, track } = o.userData;
    if (wheels) for (const w of wheels) {
      w.angle += distance / w.r;
      if (w.front) w.steer = steer;
    }
    if (track) track.moved -= distance;
    if (wheels || track) place(o);
  });
}

export function createKit({ layered = false } = {}) {
  const spins = rolling, wheels = [], tracks = [];
  const solids = [];
  function layer(lo, hi) {
    for (let again = true, n = 0; again && n < 6; n++) {
      again = false;
      for (const [a, b] of solids) {
        for (let k = 0; k < 3; k++) {
          const u = (k + 1) % 3, v = (k + 2) % 3;
          if (Math.min(hi[u], b[u]) - Math.max(lo[u], a[u]) < 0.05 || Math.min(hi[v], b[v]) - Math.max(lo[v], a[v]) < 0.05) continue;
          if (Math.abs(hi[k] - b[k]) < 0.02) { hi[k] = b[k] + 0.04; again = true; }
          if (Math.abs(lo[k] - a[k]) < 0.02) { lo[k] = a[k] - 0.04; again = true; }
        }
      }
    }
    solids.push([lo, hi]);
  }
  const batches = new Map();
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const p = new THREE.Vector3(), s = new THREE.Vector3();

  function add(shape, geometry, color, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) {
    // One batch per shape, each brick carrying its own colour: far fewer draw calls than one
    // batch per colour. Lamps glow, and black and glass shine differently, so they stay apart.
    const skin = color === 'lamp' || color === 'black' || color === 'glass' ? color : String(color).startsWith('neon') ? 'neon' : 'plain';
    const key = shape + skin;
    if (!batches.has(key)) batches.set(key, { geometry, skin, list: [], colors: [] });
    batches.get(key).colors.push(color);
    q.setFromEuler(e.set(rx, ry, rz));
    batches.get(key).list.push(m.compose(p.set(x, y, z), q, s.set(sx, sy, sz)).clone());
  }

  // Box with its base at y.
  function box(color, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) {
    if (layered && !rx && !ry && !rz) {
      const lo = [x - w / 2, y, z - d / 2], hi = [x + w / 2, y + h, z + d / 2];
      layer(lo, hi);
      [w, h, d] = [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]];
      [x, y, z] = [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2];
    }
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
    if (spins) { wheels.push({ x, y, z, r, width, angle: 0, steer: 0 }); return; }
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

  // Cleats round a crawler track centred at x: its bottom at y, len long, h high, w wide. They
  // move when rolling.
  function track(x, y, len, h, w, z = 0) {
    const t = { x, y, len, h, z, w, moved: 0 };
    if (spins) { tracks.push(t); return; }
    for (let at = -len / 2 + 0.6; at < len / 2; at += 1.8) box('dark', x, y + h, z + at, w, 0.35, 0.8);
  }

  function build(parent) {
    // Front wheels steer: the ones furthest forward, when there are others behind them.
    const front = Math.max(...wheels.map((w) => w.z)), back = Math.min(...wheels.map((w) => w.z));
    wheels.forEach((w) => { w.front = front - back > 1 && w.z > front - 0.5 && w.z > 0; });
    const sizes = new Map();
    for (const w of wheels) {
      const key = `${w.r}/${w.width}`;
      if (!sizes.has(key)) sizes.set(key, []);
      sizes.get(key).push(w);
    }
    const moving = (geometry, material, count, data) => {
      const mesh = new THREE.InstancedMesh(geometry, material, count);
      Object.assign(mesh.userData, data);
      place(mesh);
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.computeBoundingSphere();
      parent.add(mesh);
    };
    rubber ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4 });
    sizes.forEach((list) => moving(wheelShape(list[0].r, list[0].width), rubber, list.length, { wheels: list }));
    tracks.forEach((t) => moving(geo(`link${t.w}`, () => new THREE.BoxGeometry(t.w, 0.45, 0.8).setAttribute('edged', new THREE.Float32BufferAttribute(new Array(24).fill(1), 1))),
      createBrickMaterial('dark'), Math.floor((2 * (t.len + t.h)) / 1.6), { track: t }));
    wheels.length = tracks.length = 0;
    batches.forEach((b) => {
      const mesh = new THREE.InstancedMesh(b.geometry, createBrickMaterial(b.skin), b.list.length);
      const tint = new THREE.Color();
      b.list.forEach((mx, i) => {
        mesh.setMatrixAt(i, mx);
        // Skins with their own colour take white, so the material's colour shows as it is.
        tint.set(b.skin === 'plain' || b.skin === 'neon' ? PALETTE[b.colors[i]] : 0xffffff);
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

  return { box, brick, stud, studs, cyl, wheel, track, build };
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
