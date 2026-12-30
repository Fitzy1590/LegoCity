import * as THREE from 'three';
import { PALETTE } from '../gfx/LegoMaterials.js';
import { adelaideBlock } from './AdelaideMap.js';
import { CORE, EDGE, FREEWAY, districtAt, hash, roadsAt } from './Layout.js';
import { themeBlock, themeGround } from './Themes.js';
import { railBlocked } from './Rail.js';
import { ULTRA } from '../gfx/Ultra.js';
import { siteAt } from './Sites.js';
import { LOTS, cityAt, lotAt, outline, special } from './Buildings.js';
import { mansion } from './Estates.js';
import { neonBlock } from './Neon.js';
import { RAIL } from './Train.js';

// The distant city: one plain box or cone per building, with no studs or shadows, drawn wherever the
// detailed chunks are not. Three draw calls, however far it reaches. Heights and colours use the same
// rules as City.js, so a building keeps its shape as the car gets near.
const CHUNK = 120;
export const REACH = 1100;   // two and a half times the distance the detailed city is built to
const HEAVY = 20000;         // triangles; set models this big are not drawn beyond NEAR
const NEAR = 320;
const STUDS = ULTRA ? 600 : 200;           // studs further than this are about a pixel: their bricks stay, they go

const pick = (list, r) => list[Math.floor(r * list.length) % list.length];

export function createFarCity(scene, built, grounds, road) {
  const unit = (geo) => geo.translate(0, 0.5, 0);
  const material = new THREE.MeshLambertMaterial();
  // Rows of windows painted on the walls of the taller stand-ins, so the skyline is not bare blocks.
  const walls = new THREE.MeshLambertMaterial();
  walls.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec4 vWall;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec4 at = modelMatrix * instanceMatrix * vec4(position, 1.0);
        float tall = length(instanceMatrix[1].xyz);
        vWall = vec4(at.x + at.z, at.y, abs(normal.y), tall);`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec4 vWall;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        if (vWall.z < 0.5 && vWall.w > 10.0) {
          vec2 cell = vec2(vWall.x / 4.5, vWall.y / 7.0);
          float pane = step(0.3, fract(cell.x)) * step(0.35, fract(cell.y)) * step(fract(cell.y), 0.78);
          float near = clamp(1.6 - fwidth(cell.x) * 4.0, 0.0, 1.0);
          diffuseColor.rgb *= mix(0.9, mix(1.0, 0.55, pane), near);
        }`);
  };
  const layer = (geo, room, skin = material) => {
    const mesh = new THREE.InstancedMesh(geo, skin, room);
    mesh.frustumCulled = false;
    mesh.userData.debris = true;   // scenery only: never smashed
    mesh.setColorAt(0, new THREE.Color());
    mesh.count = 0;
    scene.add(mesh);
    return mesh;
  };
  const boxes = layer(unit(new THREE.BoxGeometry(1, 1, 1)), 9000, walls);
  const cones = layer(unit(new THREE.ConeGeometry(0.7, 1, 4, 1, true).rotateY(Math.PI / 4)), 9000);
  const floors = layer(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), 6000);

  const m = new THREE.Matrix4(), tint = new THREE.Color();
  // What one chunk's stand-ins are never changes, so each is worked out once and kept: working out the
  // whole skyline again every time a chunk was built was a hitch.
  const cache = new Map();
  let into = null;
  const put = (...a) => into.push(a);
  // One chunk's parts as ready-made instance data, so putting the skyline together is only copying.
  function pack(parts) {
    return [boxes, cones, floors].map((mesh) => {
      const mine = parts.filter((p) => p[0] === mesh);
      const matrices = new Float32Array(mine.length * 16), colors = new Float32Array(mine.length * 3);
      mine.forEach(([, color, x, y, z, w, h, d], i) => {
        m.makeScale(w, h, d).setPosition(x, y, z).toArray(matrices, i * 16);
        tint.set(typeof color === 'string' ? PALETTE[color] : color).toArray(colors, i * 3);
      });
      return { mesh, matrices, colors };
    });
  }
  function place({ mesh, matrices, colors }) {
    const n = Math.min(matrices.length / 16, mesh.instanceMatrix.count - mesh.count);
    if (n <= 0) return;
    const full = n * 16 === matrices.length;
    mesh.instanceMatrix.array.set(full ? matrices : matrices.subarray(0, n * 16), mesh.count * 16);
    mesh.instanceColor.array.set(full ? colors : colors.subarray(0, n * 3), mesh.count * 3);
    mesh.count += n;
  }
  const box = (...a) => put(boxes, ...a);
  const cone = (...a) => put(cones, ...a);
  const tree = (x, z) => cone(hash(x, z) > 0.5 ? 'leaf' : 'green', x, 3, z, 8, 8, 8);
  const home = (x, z, wall, roof) => { box(wall, x, 0, z, 18, 9, 16); cone(roof, x, 9, z, 19, 6, 17); };

  const stand = (draw) => outline(draw).forEach(([c, ...at]) => box(c === 'glass' || c === 'lamp' ? 'sand' : c, ...at));

  function block(type, x, z) {
    const r = hash(x, z);
    if (type === 'downtown' || type === 'midtown') {
      if (r > 0.86) return [[-16, -16], [16, 16]].forEach(([dx, dz]) => tree(x + dx, z + dz));
      if (special(x, z)) return stand(cityAt(x, z).draw);
      [-11, 11].forEach((dx, i) => {
        const n = type === 'downtown' ? 5 + Math.floor(hash(x + dx, z) * 8) : 2 + Math.floor(hash(x + dx, z) * 4);
        box(pick(['white', 'sand', 'dark', 'brick', 'tan', 'blue', 'grey'], hash(z, x + i)), x + dx, 0, z, 18, n * 7, 36);
      });
    } else if (type === 'suburb') {
      LOTS.forEach(([dx, dz], i) => {
        if (hash(x + dx, z + dz) > 0.8) return tree(x + dx, z + dz);
        const lot = lotAt(x, z, dx, dz, i);
        if (lot.draw) stand((k) => lot.draw(k, x + dx, z + dz, lot.wall, lot.top));
        else home(x + dx, z + dz, lot.wall, lot.top);
      });
    } else if (type === 'forest' || type === 'dino' || type === 'snow' || type === 'kingdom' || (type === 'country' && r <= 0.4)) {
      if (type === 'snow' && r > 0.6) return home(x, z, 'brick', 'white');
      for (let i = 0; i < 4; i++) tree(x + (hash(x, i) - 0.5) * 36, z + (hash(z, i) - 0.5) * 36);
    } else if (type === 'country') {
      if (r > 0.75) home(x, z, 'red', 'dark');
    } else if (type === 'desert') {
      if (r > 0.8 && r <= 0.9) cone('tan', x, 0, z, 26, 16, 26);
    } else if (type === 'canyon') {
      if (r > 0.45) box('orange', x, 0, z, 18, 4.5 * (2 + Math.floor(hash(z, x) * 4)), 16);
    } else if (type === 'fair') {
      if (r > 0.5) cone(pick(['red', 'blue', 'green', 'orange'], hash(z, x)), x, 0, z, 20, 17, 20);
    } else if (themeGround[type]) {
      // One stand-in outline for each building, not for the whole block.
      let on;
      const kit = { box: (...a) => on.box(...a), brick: (...a) => on.brick(...a), cyl: (...a) => on.cyl(...a), stud() {}, studs() {} };
      themeBlock(kit, type, x, z, (px, pz, w, d, top, draw) => { if (top > 8) stand((k) => { on = k; draw(); }); });
    } else if (type === 'neon') {
      stand((k) => neonBlock(k, x, z, (px, pz, w, d, top, draw) => { if (top) draw(); }));
    } else if (type === 'mansions') {
      stand((k) => mansion(k, x, z, (px, pz, w, d, top, draw) => { if (top) draw(); }));
    } else if (type === 'harbour') {
      box('grey', x, 0, z, 30, 8, 20);
    }
  }

  function rebuild(cx, cz) {
    boxes.count = cones.count = floors.count = 0;
    const span = Math.ceil(REACH / CHUNK);
    for (let i = cx - span; i <= cx + span; i++) {
      for (let j = cz - span; j <= cz + span; j++) {
        if (Math.hypot(i - cx, j - cz) * CHUNK > REACH || built.has(`${i},${j}`)) continue;
        const key = `${i},${j}`;
        if (!cache.has(key)) cache.set(key, pack(work(i, j)));
        cache.get(key).forEach(place);
      }
    }
    for (const mesh of [boxes, cones, floors]) {
      // Only the part in use goes to the graphics chip.
      for (const [data, size] of [[mesh.instanceMatrix, 16], [mesh.instanceColor, 3]]) {
        data.clearUpdateRanges();
        data.addUpdateRange(0, mesh.count * size);
        data.needsUpdate = true;
      }
    }
    if (cache.size > 2000) cache.clear();   // a very long drive
  }

  function work(i, j) {
    into = [];
    for (const dx of [30, 90]) {
      for (const dz of [30, 90]) {
        const x = i * CHUNK + dx, z = j * CHUNK + dz;
        if ((Math.abs(x) < CORE && Math.abs(z) < CORE) || Math.abs(x) > EDGE || Math.abs(z) > EDGE) continue;
        let type = districtAt(x, z);
        if (type === 'adelaide') {
          const what = adelaideBlock(x, z);
          if (what !== 'oval') put(floors, grounds[what === 'water' ? 'river' : what === 'downtown' || what === 'midtown' ? 'paving' : 'park'], x, 0.12, z, 60, 1, 60);
          type = what;
        }
        if (type === 'airport') {   // only the street round the outside
          const [low, left] = roadsAt(x, z);
          if (low) put(floors, road, x, 0.24, z - 30, 60, 1, 16);
          if (left) put(floors, road, x - 30, 0.23, z, 16, 1, 60);
          continue;
        }
        if (siteAt(x, z)) continue;
        if (grounds[type]) {
          const size = themeGround[type] || ['sea', 'desert', 'river', 'freeway', 'mountain', 'danger', 'parafield', 'lake'].includes(type) ? 60 : 44;
          put(floors, grounds[type], x, 0.12, z, size, 1, size);
        }
        const [low, left] = roadsAt(x, z);
        if (low) put(floors, road, x, 0.24, z - 30, 60, 1, 16);
        if (left) put(floors, road, x - 30, 0.23, z, 16, 1, 60);
        if (type === 'freeway' && x > FREEWAY.x) put(floors, road, FREEWAY.x, 0.25, z, 36, 1, 60);
        if (!['river', 'freeway', 'water', 'oval', 'park', 'green', 'square', 'parliament', 'landmark'].includes(type) && Math.max(Math.abs(x), Math.abs(z)) !== RAIL && !railBlocked(x, z, 30, 30)) block(type, x, z);   // railways stay clear
      }
    }
    return into;
  }

  // Studs, and the big set models in the start area, are left out once far behind. Layers, not `visible`,
  // so a smashed model stays smashed.
  let coarseRound;
  function trim(x, z) {
    for (const o of scene.children) {
      const far = Math.hypot(o.position.x - x, o.position.z - z) > NEAR;
      if (o.isInstancedMesh && o.geometry.parameters?.radiusTop === 0.62) {
        const s = o.boundingSphere;
        if (s) o.layers.set(Math.hypot(s.center.x - x, s.center.z - z) - s.radius > STUDS ? 1 : 0);
        continue;
      }
      // Round parts past that distance take half the sides: too small on screen to tell.
      if (o.isInstancedMesh && o.geometry.parameters?.radiusTop === 1 && o.geometry.parameters.radialSegments % 7 === 0) {
        const s = o.boundingSphere;
        o.userData.round ??= o.geometry;
        if (s) o.geometry = Math.hypot(s.center.x - x, s.center.z - z) - s.radius > STUDS ? (coarseRound ??= new THREE.CylinderGeometry(1, 1, 1, 7)) : o.userData.round;
        continue;
      }
      o.traverse((c) => {
        if (c.isMesh && !c.isInstancedMesh && c.geometry.attributes.position.count > HEAVY * 3) c.layers.set(far ? 1 : 0);
      });
    }
  }

  // Chunks just beyond reach are worked out a couple a frame, so they are ready before they show.
  let queue = [], centre = '';
  function ahead(cx, cz) {
    if (centre !== `${cx},${cz}`) {
      centre = `${cx},${cz}`;
      queue = [];
      const span = Math.ceil(REACH / CHUNK) + 1;
      for (let i = cx - span; i <= cx + span; i++) {
        for (let j = cz - span; j <= cz + span; j++) if (Math.hypot(i - cx, j - cz) * CHUNK <= REACH + CHUNK && !cache.has(`${i},${j}`)) queue.push([i, j]);
      }
    }
    for (let n = 0; n < 2 && queue.length; n++) {
      const [i, j] = queue.pop();
      if (!cache.has(`${i},${j}`)) cache.set(`${i},${j}`, pack(work(i, j)));
    }
  }

  let last = '', at = 0;
  // Called each frame. Rebuilds at most twice a second, and only when something changed.
  return function update(x, z, version) {
    const on = scene.userData.farView !== false;
    boxes.visible = cones.visible = floors.visible = on;
    const cx = Math.floor(x / CHUNK), cz = Math.floor(z / CHUNK), key = `${on},${cx},${cz},${version}`;
    const now = performance.now();
    if (on) ahead(cx, cz);
    if (key === last || now - at < 500) return;
    last = key;
    at = now;
    trim(x, z);
    if (on) rebuild(cx, cz);
  };
}
