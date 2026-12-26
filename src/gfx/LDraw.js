import * as THREE from 'three';
import { createVertexColorMaterial } from './LegoMaterials.js';

// Loads the baked LDraw set models (assets/models, see tools/bake_ldraw.py).
const BASE = new URL('../../assets/models/', import.meta.url);
const cache = new Map();
let index;

async function load(name) {
  index ??= fetch(new URL('index.json', BASE)).then((r) => r.json()).catch((e) => { index = undefined; throw e; });
  const { ranges } = (await index)[name];
  const res = await fetch(new URL(`${name}.bin.gz`, BASE));
  if (!res.ok) throw new Error(`Model ${name}: ${res.status}`);
  const raw = await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  // Solid colours go first, in one group, so the whole model draws at once; see-through ones follow.
  const source = new Int16Array(raw), position = new Int16Array(source.length);
  const spans = [];
  let at = 0;
  const place = (i) => {
    const [rgb, alpha, start, count] = ranges[i];
    position.set(source.subarray(start * 3, (start + count) * 3), at * 3);
    spans[i] = { rgb, alpha, start: at, count };
    at += count;
  };
  ranges.forEach(([, alpha], i) => { if (alpha === 1) place(i); });
  const solid = at;
  ranges.forEach(([, alpha], i) => { if (alpha < 1) place(i); });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(position, 3));
  geo.addGroup(0, solid, 0);
  if (at > solid) geo.addGroup(solid, at - solid, 1);
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return { geo, spans, glass: at > solid, painted: new Map() };
}

// The model's shape with its colour per point; paint repaints ranges. Shapes share their points.
function colored({ geo, spans, painted }, paint) {
  const key = JSON.stringify(paint || 0);
  if (!painted.has(key)) {
    const colors = new Uint16Array(geo.attributes.position.count * 4), c = new THREE.Color();
    spans.forEach(({ rgb, alpha, start, count }, i) => {
      c.set(paint && i in paint ? paint[i] : rgb);
      const v = [c.r, c.g, c.b, alpha].map((x) => Math.round(x * 65535));
      for (let k = start; k < start + count; k++) colors.set(v, k * 4);
    });
    const own = new THREE.BufferGeometry();
    own.setAttribute('position', geo.attributes.position);
    own.setAttribute('color', new THREE.BufferAttribute(colors, 4, true));
    geo.groups.forEach((g) => own.addGroup(g.start, g.count, g.materialIndex));
    own.boundingBox = geo.boundingBox;
    own.boundingSphere = geo.boundingSphere;
    painted.set(key, own);
  }
  return painted.get(key);
}

// A big model's shadow is drawn from a coarse copy: corners closer than `cell` are welded together and
// the triangles that vanish are dropped. The shadow looks the same and costs a fraction.
const HEAVY = 20000;   // triangles
const coarse = new WeakMap();
function coarsen(position, box, cell) {
  if (coarse.has(position)) return coarse.get(position);
  const ids = new Map(), seen = new Set(), corner = [], out = [];
  const p = new THREE.Vector3();
  const id = (v) => {
    p.fromBufferAttribute(position, v).sub(box.min).divideScalar(cell).round();
    const key = p.x * 1048576 + p.y * 1024 + p.z;
    if (!ids.has(key)) { ids.set(key, corner.length / 3); corner.push(position.getX(v), position.getY(v), position.getZ(v)); }
    return ids.get(key);
  };
  for (let v = 0; v < position.count; v += 3) {
    const a = id(v), b = id(v + 1), c = id(v + 2);
    if (a === b || b === c || a === c) continue;
    const low = Math.min(a, b, c), high = Math.max(a, b, c);
    const key = low * 17179869184 + (a + b + c - low - high) * 131072 + high;
    if (seen.has(key)) continue;
    seen.add(key);
    for (const i of [a, b, c]) out.push(corner[i * 3], corner[i * 3 + 1], corner[i * 3 + 2]);
  }
  const geo = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(out, 3));
  coarse.set(position, geo);
  return geo;
}

// Gives a big model a child that only casts its shadow: it draws nothing in the picture itself.
export function castCoarsely(mesh) {
  const { position } = mesh.geometry.attributes;
  if (position.count <= HEAVY * 3) return;
  const own = coarsen(position, mesh.geometry.boundingBox, 0.5 / mesh.scale.x);
  const unseen = new THREE.Mesh(own, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
  unseen.onBeforeRender = () => own.setDrawRange(0, 0);
  unseen.onAfterRender = () => own.setDrawRange(0, Infinity);
  unseen.castShadow = true;
  unseen.userData.debris = true;   // never smashed
  mesh.add(unseen);
  mesh.castShadow = false;
}

// paint repaints colour groups: { range index: rgb }.
// Mesh of a model, scaled to fit inside width x depth, standing on y = 0, turned by yaw.
export async function loadModel(name, width, depth, yaw = 0, paint) {
  // A failed load is forgotten, so the model is tried again when it is next asked for.
  if (!cache.has(name)) cache.set(name, load(name).catch((e) => { cache.delete(name); throw e; }));
  const model = await cache.get(name);
  const geo = colored(model, paint);
  if (!model.glass) geo.clearGroups();
  const mesh = new THREE.Mesh(geo, model.glass ? [createVertexColorMaterial(), createVertexColorMaterial(true)] : createVertexColorMaterial());
  const size = geo.boundingBox.getSize(new THREE.Vector3());
  const side = Math.abs(Math.sin(yaw)) > 0.5;
  mesh.scale.setScalar(Math.min(width / (side ? size.z : size.x), depth / (side ? size.x : size.z)));
  mesh.rotation.y = yaw;
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}
