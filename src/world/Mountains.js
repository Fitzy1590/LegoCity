import * as THREE from 'three';
import { PALETTE } from '../gfx/LegoMaterials.js';
import { hash, MOUNTAINS } from './Layout.js';

// Snowy peaks, rocky foothills and a volcano at the far edge of the map. The ground is one mesh on
// a grid, and height() reads that same grid, so what you see is exactly what you drive and climb.
const R = MOUNTAINS.r, CELLS = 112, STEP = (2 * R) / CELLS;
// [x, z from the middle, height, foot radius]
const PEAKS = [[-300, -150, 300, 540], [150, -430, 235, 420], [-540, 280, 185, 340], [180, 300, 95, 270], [560, 330, 130, 300], [-110, 540, 70, 230], [-640, -260, 140, 300]];
export const VOLCANO = { x: MOUNTAINS.x + 480, z: MOUNTAINS.z - 120, r: 430, h: 270, rim: 70, deep: 55 };
const SNOW = 130;

const cone = (x, z, px, pz, h, r) => { const d = Math.hypot(x - px, z - pz); return d < r ? h * (1 - d / r) ** 1.25 : 0; };
// Smooth lumps, the same every time for a seed.
function noise(x, z) {
  const i = Math.floor(x), j = Math.floor(z), u = (x - i) ** 2 * (3 - 2 * (x - i)), v = (z - j) ** 2 * (3 - 2 * (z - j));
  const a = hash(i, j) * (1 - u) + hash(i + 1, j) * u, b = hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u;
  return a * (1 - v) + b * v;
}
function shape(x, z) {
  const dx = x - MOUNTAINS.x, dz = z - MOUNTAINS.z, edge = Math.min(1, Math.max(0, (R - Math.hypot(dx, dz)) / 120));
  if (!edge) return 0;
  let h = 0;
  for (const [px, pz, ph, pr] of PEAKS) h = Math.max(h, cone(dx, dz, px, pz, ph, pr));
  h += (noise(x / 90, z / 90) - 0.45) * Math.min(34, h * 0.3);
  const V = VOLCANO, d = Math.hypot(x - V.x, z - V.z);
  const lip = V.h * (1 - V.rim / V.r) ** 1.25;
  const fire = d < V.rim ? lip - V.deep * (1 - (d / V.rim) ** 2) : cone(x, z, V.x, V.z, V.h, V.r);
  return Math.max(0, Math.max(h, fire) * edge);
}

let grid = null;
function heights() {
  if (grid) return grid;
  grid = new Float32Array((CELLS + 1) ** 2);
  for (let j = 0; j <= CELLS; j++)
    for (let i = 0; i <= CELLS; i++) grid[j * (CELLS + 1) + i] = shape(MOUNTAINS.x - R + i * STEP, MOUNTAINS.z - R + j * STEP);
  return grid;
}
// Height of the ground here; 0 away from the mountains.
export function height(x, z) {
  const u = (x - MOUNTAINS.x + R) / STEP, v = (z - MOUNTAINS.z + R) / STEP;
  if (u < 0 || v < 0 || u >= CELLS || v >= CELLS) return 0;
  const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, g = heights(), at = j * (CELLS + 1) + i;
  const h00 = g[at], h10 = g[at + 1], h01 = g[at + CELLS + 1], h11 = g[at + CELLS + 2];
  return a + b < 1 ? h00 + (h10 - h00) * a + (h01 - h00) * b : h11 + (h01 - h11) * (1 - a) + (h10 - h11) * (1 - b);
}
const snowy = (x, z, h) => h > SNOW + (noise(x / 40, z / 40) - 0.5) * 40 && Math.hypot(x - VOLCANO.x, z - VOLCANO.z) > VOLCANO.r * 0.7;
export const hill = (x, z) => { const h = height(x, z); return h > 0.05 ? { h, snow: snowy(x, z, h) } : null; };
// How high aircraft may go here: clear of the peaks, coming up gently from far off.
export function lift(x, z) {
  const d = Math.hypot(x - MOUNTAINS.x, z - MOUNTAINS.z);
  return d > R + 700 ? 0 : 330 * Math.min(1, (R + 700 - d) / 600);
}

export function createMountains(scene) {
  const group = new THREE.Group();
  group.visible = false;
  scene.add(group);
  const add = (mesh) => { mesh.userData.debris = true; mesh.receiveShadow = false; group.add(mesh); return mesh; };
  let built = false, lava, streamMap, sparks, smoke, tracks, clock = 0, burst = 0, laid = 0;
  const flying = [], puffs = [], last = new THREE.Vector2(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), size = new THREE.Vector3(), pos = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);

  function build() {
    built = true;
    const points = [], colours = [], tint = new THREE.Color();
    const corner = (i, j) => { const x = MOUNTAINS.x - R + i * STEP, z = MOUNTAINS.z - R + j * STEP; return [x, heights()[j * (CELLS + 1) + i], z]; };
    const face = (...three) => {
      const [x, h, z] = [0, 1, 2].map((k) => (three[0][k] + three[1][k] + three[2][k]) / 3);
      if (h < 0.05) return;
      const fire = Math.hypot(x - VOLCANO.x, z - VOLCANO.z), steep = Math.max(...three.map((p) => p[1])) - Math.min(...three.map((p) => p[1]));
      const name = fire < VOLCANO.r * 0.7 ? (steep > 12 || hash(x, z) > 0.7 ? 'dark' : 'brown') : snowy(x, z, h) ? (steep > 17 ? 'grey' : 'white') : h > 75 || steep > 13 ? 'grey' : h > 35 ? 'leaf' : 'green';
      tint.set(PALETTE[name]).multiplyScalar(0.92 + hash(z, x) * 0.16);
      for (const p of three) { points.push(p[0], p[1] + 0.2, p[2]); colours.push(tint.r, tint.g, tint.b); }
    };
    for (let j = 0; j < CELLS; j++)
      for (let i = 0; i < CELLS; i++) {
        face(corner(i, j), corner(i, j + 1), corner(i + 1, j));
        face(corner(i + 1, j + 1), corner(i + 1, j), corner(i, j + 1));
      }
    const land = new THREE.BufferGeometry();
    land.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
    land.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
    land.computeVertexNormals();
    // The higher the ground, the less the haze hides it, so the peaks stand out from a distance.
    const rock = new THREE.MeshLambertMaterial({ vertexColors: true });
    rock.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying float vPeak;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPeak = position.y;');
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vPeak;')
        .replace('#include <fog_fragment>', 'gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, smoothstep(fogNear, fogFar, vFogDepth) * (1.0 - 0.75 * smoothstep(20.0, 130.0, vPeak)));');
    };
    add(new THREE.Mesh(land, rock));

    // Brick pines on the lower slopes, and studded boulders.
    const many = (geo, list, colour) => {
      const mesh = add(new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial(), list.length));
      list.forEach(([x, y, z, s], i) => { mesh.setMatrixAt(i, m.compose(pos.set(x, y, z), q.setFromAxisAngle(up, hash(x, z) * 6), size.setScalar(s))); mesh.setColorAt(i, tint.set(PALETTE[colour(x, y, z)])); });
      return mesh;
    };
    const pines = [], rocks = [];
    for (let n = 0; n < 2600 && pines.length < 520; n++) {
      const a = hash(n, 1) * 6.283, d = Math.sqrt(hash(n, 2)) * (R - 30), x = MOUNTAINS.x + Math.cos(a) * d, z = MOUNTAINS.z + Math.sin(a) * d, h = height(x, z);
      if (Math.hypot(x - VOLCANO.x, z - VOLCANO.z) < VOLCANO.r * 0.75) { if (rocks.length < 90 && h > 3) rocks.push([x, h + 1, z, 3 + hash(n, 3) * 4]); } else if (h < SNOW + 30) pines.push([x, h, z, 0.8 + hash(n, 4) * 0.7]);
    }
    const pine = new THREE.ConeGeometry(5, 14, 6).translate(0, 8, 0);
    many(pine, pines, (x, y, z) => (y > SNOW - 20 ? 'white' : hash(z, x) > 0.5 ? 'leaf' : 'green'));
    many(new THREE.BoxGeometry(1, 0.7, 1), rocks, () => 'dark');

    // Lava: a lake in the crater and three glowing streams down the sides.
    const paint = document.createElement('canvas');
    paint.width = paint.height = 128;
    const g = paint.getContext('2d');
    g.fillStyle = '#e8420a';
    g.fillRect(0, 0, 128, 128);
    for (let n = 0; n < 60; n++) {
      g.fillStyle = ['#ff8a00', '#ffc21c', '#b51f04', '#ff6a00'][n % 4];
      g.fillRect(hash(n, 7) * 118, hash(n, 8) * 118, 8 + hash(n, 9) * 22, 8 + hash(n, 10) * 18);
    }
    streamMap = new THREE.CanvasTexture(paint);
    streamMap.colorSpace = THREE.SRGBColorSpace;
    streamMap.wrapS = streamMap.wrapT = THREE.RepeatWrapping;
    lava = new THREE.MeshBasicMaterial({ map: streamMap, side: THREE.DoubleSide });
    const lake = add(new THREE.Mesh(new THREE.CircleGeometry(VOLCANO.rim * 0.82, 20).rotateX(-Math.PI / 2), lava));
    lake.position.set(VOLCANO.x, height(VOLCANO.x, VOLCANO.z) + 18, VOLCANO.z);
    for (const [turn, wide] of [[0.6, 17], [2.7, 13], [4.5, 15]]) {
      const at = [], uv = [], index = [];
      for (let k = 0, d = VOLCANO.rim * 0.9; d < VOLCANO.r * 0.93; k++, d += 9) {
        const a = turn + Math.sin(d / 55) * 0.18, x = VOLCANO.x + Math.cos(a) * d, z = VOLCANO.z + Math.sin(a) * d;
        const half = wide / 2 * (1 + 0.5 * d / VOLCANO.r);
        for (const side of [-1, 1]) {
          const px = x - Math.sin(a) * half * side, pz = z + Math.cos(a) * half * side;
          at.push(px, height(px, pz) + 1.6, pz);
          uv.push(side / 2 + 0.5, k / 5);
        }
        if (k) index.push(2 * k - 2, 2 * k - 1, 2 * k, 2 * k, 2 * k - 1, 2 * k + 1);
      }
      const stream = new THREE.BufferGeometry();
      stream.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
      stream.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      stream.setIndex(index);
      add(new THREE.Mesh(stream, lava));
    }
    const loose = (geo, material, n) => {
      const mesh = add(new THREE.InstancedMesh(geo, material, n));
      mesh.frustumCulled = false;
      mesh.count = 0;
      return mesh;
    };
    sparks = loose(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xff8a10 }), 90);
    smoke = loose(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshLambertMaterial({ color: 0x5b5e63, transparent: true, opacity: 0.6, depthWrite: false }), 22);
    tracks = loose(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x9fb3c8 }), 240);
    for (let i = 0; i < 22; i++) puffs.push(i / 22);
  }

  function spurt(n, hard) {
    for (let i = 0; i < n && flying.length < 90; i++) {
      const a = Math.random() * 6.283, out = Math.random() * 30 * hard;
      flying.push({ x: VOLCANO.x, y: height(VOLCANO.x, VOLCANO.z) + 20, z: VOLCANO.z, vx: Math.cos(a) * out, vy: 45 + Math.random() * 60 * hard, vz: Math.sin(a) * out, s: 2 + Math.random() * 5 });
    }
  }

  // Lay a mark in the snow under whoever is moving.
  function track(s) {
    if (!s || s.airborne || Math.hypot(s.x - last.x, s.z - last.y) < 3.4) return;
    last.set(s.x, s.z);
    const h = height(s.x, s.z);
    if (!h || !snowy(s.x, s.z, h)) return;
    const side = [Math.cos(s.heading) * 2, -Math.sin(s.heading) * 2];
    for (const k of [-1, 1]) {
      const x = s.x + side[0] * k, z = s.z + side[1] * k;
      tracks.setMatrixAt(laid % 240, m.compose(pos.set(x, height(x, z) + 0.45, z), q.setFromAxisAngle(up, s.heading), size.set(1.3, 1, 3.6)));
      laid++;
    }
    tracks.count = Math.min(laid, 240);
    tracks.instanceMatrix.needsUpdate = true;
  }

  // s: whoever the player is (car or walker). Also keeps the camera out of the hillside.
  function update(dt, s, camera) {
    const near = Math.hypot(camera.position.x - MOUNTAINS.x, camera.position.z - MOUNTAINS.z) < R + 1400;
    group.visible = near;
    if (!near) return;
    if (!built) build();
    const floor = height(camera.position.x, camera.position.z);
    if (floor && camera.position.y < floor + 7) camera.position.y = floor + 7;
    clock += dt;
    streamMap.offset.y = -clock * 0.22;
    burst -= dt;
    if (burst <= 0) {
      burst = 5 + Math.random() * 4;
      spurt(50, 1.3);
      const far = Math.hypot(camera.position.x - VOLCANO.x, camera.position.z - VOLCANO.z);
      if (far < 900) window.dispatchEvent(new CustomEvent('volcano', { detail: { near: 1 - far / 900 } }));
    } else if (Math.random() < dt * 9) spurt(2, 0.7);
    for (let i = flying.length - 1; i >= 0; i--) {
      const p = flying[i];
      p.vy -= 55 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      if (p.vy < 0 && p.y < height(p.x, p.z)) flying.splice(i, 1);
    }
    flying.forEach((p, i) => sparks.setMatrixAt(i, m.compose(pos.set(p.x, p.y, p.z), q.setFromAxisAngle(up, p.s), size.setScalar(p.s))));
    sparks.count = flying.length;
    sparks.instanceMatrix.needsUpdate = true;
    const top = height(VOLCANO.x, VOLCANO.z) + 40;
    puffs.forEach((start, i) => {
      const k = (start + clock * 0.06) % 1;
      smoke.setMatrixAt(i, m.compose(pos.set(VOLCANO.x + k * 90 + Math.sin(i * 7) * 14, top + k * 190, VOLCANO.z + Math.cos(i * 5) * 14), q.identity(), size.setScalar(10 + 34 * Math.sin(k * Math.PI * 0.9))));
    });
    smoke.count = puffs.length;
    smoke.instanceMatrix.needsUpdate = true;
    track(s);
  }

  return { update };
}
