// The open sea: its own stretch of water beyond the edge of the map, shared by the boats and the
// submarine. Boats own the surface and above; anything under it can go down to floorY.
import * as THREE from 'three';
import { createKit } from '../gfx/Kit.js';
import { createStudTexture } from '../gfx/Textures.js';
import { ripple } from '../gfx/Water.js';

export const OCEAN = { x: 14000, z: 0, radius: 1500, surfaceY: 1.8, floorY: -60 };
export const inOcean = (x, z) => Math.hypot(x - OCEAN.x, z - OCEAN.z) < OCEAN.radius + 200;

// The big islands you can moor at and walk on (world/Pirates.js): [x, z, radius, name].
export const PORTS = [[0, 920, 170, 'skull'], [-960, -300, 160, 'jungle'], [850, -640, 160, 'fort']];

// Islands, from the middle of the sea: [x, z, radius, what stands on it]. Boats bump off them.
export const ISLANDS = [...PORTS.map(([x, z, r]) => [x, z, r, 'port']),
  [-90, 190, 34, 'palms'], [60, 300, 26, 'lighthouse'], [-320, -60, 46, 'fort'], [260, -210, 30, 'palms'],
  [40, -430, 40, 'lighthouse'], [-130, -250, 38, 'village'], [330, 430, 48, 'volcano'], [-430, 180, 34, 'village'], [620, -330, 46, 'volcano'], [-260, 480, 30, 'palms'], [520, 160, 44, 'fort'], [-560, -420, 36, 'palms'],
].map(([x, z, r, kind]) => ({ x: OCEAN.x + x, z: OCEAN.z + z, r, kind }));

const WAVES = 60, SPREAD = 360;
const STEP = 6, CELLS = 100;   // fine cells round the boat, stretched out to the horizon

// Three crossing swells. The same sum runs in the water's shader and here, so things float on it.
const SWELL = [[0.07, 0.02, 1.6, 1], [-0.03, 0.11, 1.3, 0.7], [0.13, -0.12, 2.2, 0.45]];
let clock = 0;
export function waveAt(x, z) {
  if (!inOcean(x, z)) return 0.2;
  const dx = x - OCEAN.x, dz = z - OCEAN.z;
  return SWELL.reduce((h, [a, b, w, amp]) => h + Math.sin(dx * a + dz * b + clock * w) * amp, OCEAN.surfaceY);
}

// A studded sheet whose vertices rise and fall, lighter on the crests.
function sea() {
  const geometry = new THREE.PlaneGeometry(2, 2, CELLS, CELLS).rotateX(-Math.PI / 2);
  const pos = geometry.attributes.position, uv = geometry.attributes.uv;
  const stretch = (u) => u * (STEP * CELLS / 2) + u ** 5 * 1000;
  for (let i = 0; i < pos.count; i++) {
    const x = stretch(pos.getX(i)), z = stretch(pos.getZ(i));
    pos.setXYZ(i, x, 0, z);
    uv.setXY(i, x / 4, -z / 4);
  }
  geometry.computeBoundingSphere();
  const tex = createStudTexture(0x0f74c8, 256);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  const material = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, side: THREE.DoubleSide });
  const uniforms = { uTime: { value: 0 }, uOrigin: { value: new THREE.Vector2(OCEAN.x, OCEAN.z) } };
  const sum = SWELL.map(([a, b, w, amp]) => `p = dot(at, vec2(${a}, ${b})) + uTime * ${w.toFixed(2)};
    h += sin(p) * ${amp.toFixed(2)}; slope += cos(p) * ${amp.toFixed(2)} * vec2(${a}, ${b});`).join('\n');
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = `uniform float uTime; uniform vec2 uOrigin; varying float vSwell;\n${shader.vertexShader}`
      .replace('#include <beginnormal_vertex>', `vec2 at = (modelMatrix * vec4(position, 1.0)).xz - uOrigin;
        float h = 0.0, p; vec2 slope = vec2(0.0);
        ${sum}
        float calm = 1.0 - smoothstep(220.0, 300.0, length(position.xz));
        vSwell = h * calm;
        vec3 objectNormal = normalize(vec3(-slope.x * calm * 1.6, 1.0, -slope.y * calm * 1.6));`)
      .replace('#include <begin_vertex>', 'vec3 transformed = vec3(position.x, vSwell, position.z);');
    shader.fragmentShader = `varying float vSwell;\n${shader.fragmentShader}`
      .replace('#include <color_fragment>', `#include <color_fragment>
        diffuseColor.rgb *= 1.0 + vSwell * 0.22;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.75, 0.9, 1.0), smoothstep(1.4, 2.2, vSwell) * 0.5);`);
  };
  ripple(material, 'sea');
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.y = OCEAN.surfaceY;
  mesh.receiveShadow = true;
  return { mesh, uniforms };
}

function island(kit, { x, z, r, kind }) {
  kit.cyl('tan', x, 1, z, r, 2);
  kit.cyl('lime', x, 2.6, z, r * 0.7, 1.4);
  const palm = (px, pz) => {
    for (let i = 0; i < 6; i++) kit.box('brown', px + i * 0.4, 3 + i * 2, pz, 2, 2.2, 2);
    [[5, 0], [-5, 0], [0, 5], [0, -5]].forEach(([dx, dz]) =>
      kit.brick('green', px + 2.4 + dx * 0.8, 15, pz + dz * 0.8, dx ? 7 : 3, 0.8, dz ? 7 : 3));
  };
  if (kind === 'village') {
    [[-12, 0, 'red'], [6, -10, 'blue'], [8, 12, 'yellow']].forEach(([dx, dz, c]) => {
      kit.brick(c, x + dx, 3.3, z + dz, 9, 7, 9);
      kit.brick('dark', x + dx, 11.1, z + dz, 11, 2, 11);
      kit.box('brown', x + dx, 3.3, z + dz + 4.6, 2.6, 4, 0.4);
    });
    kit.box('brown', x, 0, z + r + 6, 6, 3, 18);   // jetty
  } else if (kind === 'volcano') {
    for (let i = 0; i < 6; i++) kit.cyl(i % 2 ? 'rust' : 'brown', x, 5 + i * 4, z, r * (0.62 - i * 0.08), 4);
    kit.cyl('orange', x, 27.5, z, r * 0.16, 1.4);
    [[0, 34], [3, 39], [-1, 45]].forEach(([dx, h]) => kit.cyl('grey', x + dx, h, z, 3 + h / 15, 3));
    palm(x + r * 0.75, z);
  } else if (kind === 'lighthouse') {
    for (let i = 0; i < 6; i++) kit.cyl(i % 2 ? 'red' : 'white', x, 5.5 + i * 5, z, 6 - i * 0.5, 5);
    kit.cyl('lamp', x, 35.5, z, 3, 4);
    kit.cyl('dark', x, 38.5, z, 4, 2);
  } else if (kind === 'fort') {
    for (let a = 0; a < 8; a++) {
      const px = x + Math.cos(a * Math.PI / 4) * r * 0.45, pz = z + Math.sin(a * Math.PI / 4) * r * 0.45;
      kit.brick('grey', px, 3, pz, 8, a % 2 ? 8 : 14, 8);
    }
    kit.box('dark', x, 3, z, 1, 30, 1);
    kit.box('red', x + 5, 27, z, 9, 6, 0.6);
    palm(x + r * 0.7, z);
  } else {
    palm(x - r * 0.3, z);
    palm(x + r * 0.25, z + r * 0.3);
    kit.brick('yellow', x, 3, z - r * 0.4, 5, 3, 3);   // treasure chest
  }
}

export function createOcean(scene) {
  const group = new THREE.Group();
  group.visible = false;
  scene.add(group);

  const { mesh: water, uniforms } = sea();
  group.add(water);

  const land = new THREE.Group();
  const kit = createKit();
  ISLANDS.filter((i) => i.kind !== 'port').forEach((i) => island(kit, i));
  // A ring of red and white buoys marks the edge of the sea.
  for (let a = 0; a < 90; a++) {
    const bx = OCEAN.x + Math.cos(a / 90 * Math.PI * 2) * OCEAN.radius, bz = OCEAN.z + Math.sin(a / 90 * Math.PI * 2) * OCEAN.radius;
    kit.cyl('red', bx, 2.5, bz, 3, 5);
    kit.cyl('white', bx, 7, bz, 1.6, 4);
  }
  kit.build(land);
  land.position.y = OCEAN.surfaceY - 0.4;   // beaches sit just at the waterline
  group.add(land);

  // Little white wave caps, rolling round the boat.
  const caps = new THREE.InstancedMesh(new THREE.BoxGeometry(3, 0.4, 0.8), new THREE.MeshStandardMaterial({ color: 0xbfe6ff }), WAVES);
  caps.frustumCulled = false;
  group.add(caps);
  const spots = Array.from({ length: WAVES }, (_, i) => [(i * 97.3) % SPREAD, (i * 211.7) % SPREAD, i * 1.7]);
  const dummy = new THREE.Object3D();
  // Giant ducks to bump into or blast: each is a body, a head and a beak in one shared mesh.
  const PARTS = [[0xf2cd37, 0, 2, 0, 6, 4, 8], [0xf2cd37, 0, 5.6, 2.4, 4, 3.6, 4], [0xfe8a18, 0, 5.4, 5.4, 2, 1.2, 2.4]];
  const ducks = Array.from({ length: 36 }, (_, i) => {
    const a = i * 2.4, r = i < 4 ? 80 + i * 25 : 90 + ((i * 173) % (OCEAN.radius - 160));
    return { x: OCEAN.x + Math.sin(a) * r, z: OCEAN.z + Math.cos(a) * r, turn: a * 3, gone: 0 };
  }).filter((d) => ISLANDS.every((i) => Math.hypot(d.x - i.x, d.z - i.z) > i.r + 12));
  const flock = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.3 }), ducks.length * PARTS.length);
  const tint = new THREE.Color();
  for (let i = 0; i < flock.count; i++) flock.setColorAt(i, tint.set(PARTS[i % PARTS.length][0]));
  flock.frustumCulled = false;
  group.add(flock);
  group.traverse((o) => { o.userData.debris = true; });

  const wrap = (v, around) => around + ((((v - around) % SPREAD) + SPREAD * 1.5) % SPREAD) - SPREAD / 2;
  let time = 0;
  // hits: circles [{ x, z, r }] that pop ducks. Returns the ducks popped this frame.
  function update(dt, x, z, hits = []) {
    const popped = [];
    group.visible = inOcean(x, z);
    if (!group.visible) return popped;
    time += dt;
    clock = uniforms.uTime.value = time;
    // Moves in whole cells, so the studs and the swell stay put.
    water.position.x = Math.round(x / STEP / 2) * STEP * 2;
    water.position.z = Math.round(z / STEP / 2) * STEP * 2;
    spots.forEach(([sx, sz, phase], i) => {
      const cx = wrap(sx + time * 4, x), cz = wrap(sz, z);
      dummy.position.set(cx, waveAt(cx, cz) + 0.1, cz);
      dummy.scale.setScalar(Math.max(0, Math.sin(time * 1.4 + phase)));
      dummy.updateMatrix();
      caps.setMatrixAt(i, dummy.matrix);
    });
    caps.instanceMatrix.needsUpdate = true;
    ducks.forEach((d, n) => {
      d.gone = Math.max(0, d.gone - dt);
      if (!d.gone && hits.some((h) => Math.hypot(d.x - h.x, d.z - h.z) < h.r)) { d.gone = 25; popped.push(d); }
      const bob = waveAt(d.x, d.z), sin = Math.sin(d.turn), cos = Math.cos(d.turn);
      PARTS.forEach(([, px, py, pz, w, h, l], k) => {
        dummy.position.set(d.x + px * cos + pz * sin, py + bob - 1.2, d.z + pz * cos - px * sin);
        dummy.rotation.y = d.turn;
        dummy.scale.set(w, h, l).multiplyScalar(d.gone ? 0 : 1);
        dummy.updateMatrix();
        flock.setMatrixAt(n * PARTS.length + k, dummy.matrix);
      });
    });
    dummy.rotation.y = 0;
    flock.instanceMatrix.needsUpdate = true;
    return popped;
  }
  return { update, group, water };
}
