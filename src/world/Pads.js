import { sfHeight } from './SanFranHills.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { note } from '../fx/Sound.js';
import { hash } from './Layout.js';
import { siteAt } from './Sites.js';

// Boost pads on the roads. The colour always means the same thing:
//   square arrow pads go fast:  green, orange (faster), red (fastest)
//   round pads throw you up:    light blue, pink (higher), purple (highest)
const KINDS = [
  { colour: 0x22b84a, speed: 62 }, { colour: 0xfe8a18, speed: 80 }, { colour: 0xe0201a, speed: 102 },
  { colour: 0x38c8ff, up: 45 }, { colour: 0xff58b8, up: 64 }, { colour: 0x8a3fe0, up: 88 },
];
const REACH = 6.5, MAX = 160;

// One merged shape per kind, so each colour costs a single draw however many pads there are.
function shape(kind) {
  const parts = [];
  const add = (g, colour) => {
    const c = new THREE.Color(colour), n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    parts.push(g.index ? g.toNonIndexed() : g);
  };
  if (kind.speed) {
    add(new THREE.BoxGeometry(10, 0.3, 11), kind.colour);
    [-3, 0.5, 4].forEach((z) => [-1, 1].forEach((s) => add(new THREE.BoxGeometry(4.6, 0.2, 1.2).rotateY(s * 0.65).translate(s * 1.8, 0.25, z - 1), 0xffffff)));
  } else {
    add(new THREE.CylinderGeometry(5.6, 6, 0.5, 20), kind.colour);
    add(new THREE.CylinderGeometry(3.6, 3.6, 0.7, 20), 0xffffff);
    add(new THREE.CylinderGeometry(2.2, 2.2, 0.9, 20), kind.colour);
  }
  return mergeGeometries(parts);
}

export function createPads(scene, world) {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, emissive: 0x222222 });
  const meshes = KINDS.map((kind) => {
    const m = new THREE.InstancedMesh(shape(kind), material, MAX);
    m.count = 0;
    m.userData.debris = true;   // never smashed
    m.frustumCulled = false;
    m.receiveShadow = true;
    scene.add(m);
    return m;
  });
  const groups = new Map();   // chunk, or 'start', to its pads
  const dummy = new THREE.Object3D();
  function redraw() {
    meshes.forEach((m) => { m.count = 0; });
    groups.forEach((pads) => pads.forEach((p) => {
      const m = meshes[p.kind];
      if (m.count >= MAX) return;
      dummy.position.set(p.x, 0.5, p.z);
      dummy.rotation.y = p.heading;
      dummy.updateMatrix();
      m.setMatrixAt(m.count++, dummy.matrix);
    }));
    meshes.forEach((m) => { m.instanceMatrix.needsUpdate = true; });
  }

  // All six kinds along the start area's own roads.
  groups.set('start', [[0, 24, 0], [60, 30, 3], [-60, -30, 1], [30, -60, 4], [-90, 60, 2], [180, 30, 5], [-180, -90, 0], [90, -180, 3]]
    .map(([x, z, kind]) => ({ x, z, kind, heading: Math.abs(z) === 60 || Math.abs(z) === 180 ? Math.PI / 2 : 0 })));
  redraw();

  // Three pads on the roads round each streamed chunk.
  function add(chunk) {
    const pads = [];
    for (let i = 0; i < 3; i++) {
      const r = hash(chunk.x + i * 17, chunk.z - i * 5);
      const at = world.roadPoint(chunk.x + (hash(chunk.z, i) - 0.5) * 110, chunk.z + (hash(i, chunk.x) - 0.5) * 110);
      if (Math.abs(at.x - chunk.x) > 60 || Math.abs(at.z - chunk.z) > 60 || Math.max(Math.abs(at.x), Math.abs(at.z)) > world.edge - 30 || siteAt(at.x, at.z) || sfHeight(at.x, at.z)) continue;
      pads.push({ x: at.x, z: at.z, kind: Math.floor(r * KINDS.length), heading: at.heading });
    }
    pads.push(...(chunk.rail?.pads || []));   // those beside the railway
    groups.set(chunk, pads);
    redraw();
  }
  function drop(chunk) {
    if (groups.delete(chunk)) redraw();
  }

  let wait = 0;
  function update(dt, car) {
    const s = car.state;
    wait -= dt;
    if (wait > 0 || s.airborne || s.loop || s.y > 2) return;
    for (const pads of groups.values()) {
      for (const p of pads) {
        if (Math.abs(s.x - p.x) > REACH || Math.abs(s.z - p.z) > REACH) continue;
        const kind = KINDS[p.kind];
        wait = 0.6;
        if (kind.speed) {
          Object.assign(s, { padSpeed: kind.speed, padTimer: 2 });
          note(300, 0, 0.3, 'sawtooth', 0.05, kind.speed * 12);
        } else {
          Object.assign(s, { airborne: true, vy: kind.up, airtime: 0, y: s.y + 0.5 });
          note(220, 0, 0.35, 'square', 0.05, kind.up * 14);
        }
        return;
      }
    }
  }

  // True when no pad lies within reach of (x, z).
  const clear = (x, z, reach) => [...groups.values()].every((pads) => pads.every((p) => Math.hypot(p.x - x, p.z - z) > reach));

  return { add, drop, update, clear };
}
