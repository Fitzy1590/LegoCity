import * as THREE from 'three';

// The performance spec's three goals, and where each one lives:
// 1. Dynamic resolution: Adaptive.js (re-exported here), with FSR in Upscale.js.
// 2. Glossy ABS plastic: below. Clearcoat costs a second reflection per pixel, so only the vehicle
//    being driven wears it; the city keeps the cheaper material.
// 3. Instancing and batching: Kit.js (bricks), City.js (ground), fx/Mud.js, world/Train.js (gates).
export { createAdaptive as DynamicResolutionManager } from './Adaptive.js';

const coats = new Map();
function absMaterial(plain) {
  if (!coats.has(plain)) {
    const m = new THREE.MeshPhysicalMaterial({ clearcoat: 0.5, clearcoatRoughness: 0.08 });
    THREE.MeshStandardMaterial.prototype.copy.call(m, plain);
    m.defines = { STANDARD: '', PHYSICAL: '' };   // copy() leaves only the plain material's
    m.onBeforeCompile = plain.onBeforeCompile;    // the moulded edges
    coats.set(plain, m);
  }
  return coats.get(plain);
}

// Call each frame: models are rebuilt on repaint and when the detailed one arrives. Glass and lamps
// keep their own material (other code looks for them), and so does anything see-through.
export function gloss(group, skip) {
  group.traverse((o) => {
    const m = o.material;
    if (!o.isMesh || !m?.isMeshStandardMaterial || m.isMeshPhysicalMaterial || m.transparent || skip.includes(m) || o.userData.mud) return;
    o.material = absMaterial(m);
  });
}
