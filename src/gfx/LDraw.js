import * as THREE from 'three';
import { createColorMaterial } from './LegoMaterials.js';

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
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Int16Array(raw), 3));
  ranges.forEach(([, , start, count], i) => geo.addGroup(start, count, i));
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return { geo, mats: ranges.map(([rgb, alpha]) => createColorMaterial(rgb, alpha)) };
}

// paint repaints colour groups: { range index: rgb }.
// Mesh of a model, scaled to fit inside width x depth, standing on y = 0, turned by yaw.
export async function loadModel(name, width, depth, yaw = 0, paint) {
  if (!cache.has(name)) cache.set(name, load(name));
  const { geo, mats } = await cache.get(name);
  const mesh = new THREE.Mesh(geo, paint ? mats.map((m, i) => (i in paint ? createColorMaterial(paint[i]) : m)) : mats);
  const size = geo.boundingBox.getSize(new THREE.Vector3());
  const side = Math.abs(Math.sin(yaw)) > 0.5;
  mesh.scale.setScalar(Math.min(width / (side ? size.z : size.x), depth / (side ? size.x : size.z)));
  mesh.rotation.y = yaw;
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}
