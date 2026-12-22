import * as THREE from 'three';
import { createVertexColorMaterial } from './LegoMaterials.js';

// Loads the baked LDraw set models (assets/models, see tools/bake_ldraw.py).
const BASE = new URL('../../assets/models/', import.meta.url);
const cache = new Map();
let index;

async function load(name) {
  index ??= fetch(new URL('index.json', BASE)).then((r) => r.json());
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

// paint repaints colour groups: { range index: rgb }.
// Mesh of a model, scaled to fit inside width x depth, standing on y = 0, turned by yaw.
export async function loadModel(name, width, depth, yaw = 0, paint) {
  if (!cache.has(name)) cache.set(name, load(name));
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
