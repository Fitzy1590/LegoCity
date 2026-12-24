import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CITY } from './Layout.js';
import { toWorld } from './AdelaideMap.js';
import { namedTowns } from './TownSigns.js';

// Giant Christmas trees standing on street corners round every city, with presents under them that
// blow up when driven into or shot. Only the few trees near the player are drawn.

const POOL = 4, SEE = 900, GIFTS = 12, BACK = 40;
const WRAP = [0xc91a09, 0x0055bf, 0x287f46, 0xfe8a18, 0x8a3fc0, 0xe4509a];
const BITS = 0xf2cd37;

// One mesh from many coloured shapes, so a whole tree is a single draw.
function paint(geometry, color) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  const c = new THREE.Color(color), n = g.attributes.position.count;
  g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [c.r, c.g, c.b]).flat(), 3));
  g.deleteAttribute('uv');
  return g;
}

function treeShape() {
  const parts = [paint(new THREE.CylinderGeometry(3, 3.8, 18, 10).translate(0, 9, 0), 0x6b4423)];
  const tiers = [[19, 19, 23], [16, 17, 35], [13, 16, 46], [9.5, 14, 56], [6, 11, 65]];   // radius, height, middle
  tiers.forEach(([r, h, y], t) => {
    parts.push(paint(new THREE.ConeGeometry(r, h, 14).translate(0, y, 0), t % 2 ? 0x2e9e4f : 0x1f7a3a));
    for (let i = 0; i < 9 - t; i++) {   // baubles round the hem of each tier
      const a = (i / (9 - t)) * Math.PI * 2 + t * 0.7, out = r * 0.84;
      parts.push(paint(new THREE.SphereGeometry(1.5, 8, 6).translate(Math.cos(a) * out, y - h * 0.32, Math.sin(a) * out), [0xc91a09, 0xf2cd37, 0x00b8ff, 0xf4f4f4][(i + t) % 4]));
    }
  });
  const star = new THREE.Shape(Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * Math.PI * 2, d = i % 2 ? 2.4 : 6;
    return new THREE.Vector2(Math.sin(a) * d, Math.cos(a) * d);
  }));
  parts.push(paint(new THREE.ExtrudeGeometry(star, { depth: 1.6, bevelEnabled: false }).translate(0, 74, -0.8), 0xffd21f));
  return mergeGeometries(parts);
}

export function createChristmas(scene, { world, effects, burst, shots, glowing, gold }) {
  // The street corner nearest (x, z) that has roads both ways.
  function corner(x, z, taken) {
    const bx = Math.round(x / 60) * 60, bz = Math.round(z / 60) * 60;
    for (let r = 0; r <= 4; r++) for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) {
      const px = bx + i * 60, pz = bz + j * 60;
      if (Math.max(Math.abs(i), Math.abs(j)) === r && !taken.some((t) => t.x === px && t.z === pz)
        && world.drivable(px, pz, true) && world.drivable(px, pz, false)) return { x: px, z: pz };
    }
    return null;
  }
  let sites = null;
  function find() {
    sites = [{ x: 0, z: 180 }];   // one in view from the start
    const add = (x, z) => { const at = corner(x, z, sites); if (at) sites.push(at); };
    const around = (x, z, d) => [[d, d], [-d, d], [d, -d], [-d, -d]].forEach(([i, j]) => add(x + i, z + j));
    around(CITY.x, CITY.z, 180);
    add(CITY.x, CITY.z);
    [[180, 180], [-180, 600], [180, 960]].forEach(([e, n]) => add(...toWorld(e, n)));
    namedTowns().forEach((t) => { add(t.x - 120, t.z); add(t.x + 180, t.z + 120); });
    sites.forEach((s) => { s.gone = new Array(GIFTS).fill(0); });
  }

  const skin = new THREE.MeshLambertMaterial({ vertexColors: true });
  const shape = treeShape();
  const trees = Array.from({ length: POOL }, () => {
    const m = new THREE.Mesh(shape, skin);
    m.visible = false;
    m.userData.debris = true;
    scene.add(m);
    return m;
  });
  const instanced = (geometry, material) => {
    const m = new THREE.InstancedMesh(geometry, material, POOL * GIFTS);
    m.userData.debris = true;
    m.frustumCulled = false;
    m.count = 0;
    scene.add(m);
    return m;
  };
  const boxes = instanced(new THREE.BoxGeometry(4.6, 4, 4.6), new THREE.MeshLambertMaterial());
  const ribbons = instanced(mergeGeometries([new THREE.BoxGeometry(4.8, 4.2, 0.9), new THREE.BoxGeometry(0.9, 4.2, 4.8),
    new THREE.BoxGeometry(2.6, 1, 1).translate(0, 2.5, 0)]), new THREE.MeshLambertMaterial({ color: BITS }));

  // Where present k sits: three up each of the four roads out from the trunk, clear of the buildings.
  const spot = (s, k) => {
    const arm = (k % 4) * Math.PI / 2, [out, side] = [[14, -5.5], [14, 5.5], [23, 0]][Math.floor(k / 4)];
    return { x: s.x + Math.cos(arm) * out - Math.sin(arm) * side, z: s.z + Math.sin(arm) * out + Math.cos(arm) * side, turn: k * 0.4 };
  };
  const dummy = new THREE.Object3D(), tint = new THREE.Color();
  let near = [], since = 1;
  function draw() {
    let n = 0;
    near.forEach((s) => {
      for (let k = 0; k < GIFTS; k++) {
        if (s.gone[k]) continue;
        const p = spot(s, k);
        dummy.position.set(p.x, 2.1, p.z);
        dummy.rotation.y = p.turn;
        dummy.updateMatrix();
        boxes.setMatrixAt(n, dummy.matrix);
        ribbons.setMatrixAt(n, dummy.matrix);
        boxes.setColorAt(n, tint.setHex(WRAP[k % WRAP.length]));
        n++;
      }
    });
    boxes.count = ribbons.count = n;
    boxes.instanceMatrix.needsUpdate = ribbons.instanceMatrix.needsUpdate = true;
    if (boxes.instanceColor) boxes.instanceColor.needsUpdate = true;
  }

  // player: the vehicle or walker state.
  function update(dt, player) {
    if (!sites) find();
    let changed = false;
    for (const s of sites) for (let k = 0; k < GIFTS; k++) if (s.gone[k] && (s.gone[k] = Math.max(0, s.gone[k] - dt)) === 0) changed = true;
    since += dt;
    if (since > 0.5) {
      since = 0;
      const away = (s) => Math.hypot(s.x - player.x, s.z - player.z);
      const now = sites.filter((s) => away(s) < SEE).sort((a, b) => away(a) - away(b)).slice(0, POOL);
      if (now.length !== near.length || now.some((s, i) => s !== near[i])) changed = true;
      near = now;
      trees.forEach((t, i) => {
        t.visible = !!near[i];
        if (near[i]) t.position.set(near[i].x, 0, near[i].z);
      });
    }
    const hits = shots();
    for (const s of near) {
      const d = Math.hypot(player.x - s.x, player.z - s.z);
      if (d > 120) continue;
      // The trunk is solid: slide round it.
      if (d < 5.5 && d > 0.01 && player.y < 12) {
        player.x = s.x + ((player.x - s.x) / d) * 5.5;
        player.z = s.z + ((player.z - s.z) / d) * 5.5;
        player.speed *= 0.6;
      }
      for (let k = 0; k < GIFTS; k++) {
        if (s.gone[k]) continue;
        const p = spot(s, k);
        const rammed = player.y < 8 && Math.hypot(player.x - p.x, player.z - p.z) < (glowing() ? 16 : 5);
        if (!rammed && !hits.some((h) => Math.hypot(h.x - p.x, h.z - p.z) < h.r + 4)) continue;
        s.gone[k] = BACK;
        changed = true;
        effects.explode(p.x, 3, p.z, 14);
        burst.shatter(Array.from({ length: 8 }, (_, i) => ({ x: p.x + (i % 2) * 2 - 1, y: 1.5 + (i % 4), z: p.z + Math.floor(i / 4) * 2 - 1, w: 1.2, h: 0.8, d: 1.2, color: i % 3 ? WRAP[k % WRAP.length] : BITS })),
          Math.sin(player.heading) * player.speed * 0.5, Math.cos(player.heading) * player.speed * 0.5);
        gold(1);
      }
    }
    if (changed) draw();
  }

  return { update };
}
