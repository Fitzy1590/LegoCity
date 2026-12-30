// Race Car City: a toy-racer town far off the map, with four walled stunt tracks behind its gates.
// Drive round the town (ramps, speed strips, stars), then through a gate to race. The walls are too
// high to leave the track, loops and jumps carry the car, and there is nothing to lose: every finish
// is a trophy, better with more stars. Only this is drawn while the player is here.
import * as THREE from 'three';
import { createKit } from '../gfx/Kit.js';
import { createStudTexture, groundDetail } from '../gfx/Textures.js';
import { MODELS } from '../vehicle/Models.js';
import { RACE_SPECS } from '../vehicle/Racers.js';
import { FLIERS } from '../vehicle/Plane.js';
import { BOATS } from '../vehicle/Boats.js';
import { sizeOf } from '../vehicle/Scale.js';
import { engine, pop } from '../fx/Engine.js';
import { note } from '../fx/Sound.js';
import { MOMENTS } from '../fx/Voices.js';
import { showEnd, closeEnd } from '../fx/EndScreen.js';
import { TRACKS, buildTrack, HALF, WALL } from './RaceTracks.js';

const AT = { x: 0, z: 17000 };
const EDGE = 230;               // the town wall
const LAPS = 2;
const STARS = 14;               // on the track each lap
const SIDE = HALF - 5;          // as far across the road as a car goes
const STORE = 'legocityRaceway';
const MEDALS = [0x6b7280, 0xc47a3d, 0xdfe6ee, 0xffc21c];   // none yet, bronze, silver, gold
// The town: where each gate stands, and the ramps and speed strips between them.
const GATES = [{ x: -150, z: 30 }, { x: -62, z: 130 }, { x: 62, z: 130 }, { x: 150, z: 30 }];
const HOME = { x: 0, z: -205 };
const RAMPS = [{ x: -55, z: -40 }, { x: 55, z: -40 }].map((r) => ({ ...r, w: 26, len: 34, high: 11 }));
const STRIPS = [{ x: -55, z: -95 }, { x: 55, z: -95 }, { x: 0, z: 40 }];

const CSS = `
#race-hud { position: fixed; top: max(12px, env(safe-area-inset-top)); left: 50%; transform: translateX(-50%); display: flex; gap: 10px; align-items: center; padding: 6px 14px; border-radius: 16px; background: rgba(15,23,42,.85); color: #fff; font: 900 22px/1 system-ui, sans-serif; pointer-events: none; white-space: nowrap; }
#race-hud b { color: #F2CD37; }
#race-hud i { width: 12px; height: 12px; border-radius: 50%; border: 2px solid #00F2FE; }
#race-hud i.on { background: #00F2FE; }
body.raceway #gold, body.raceway #mission, body.raceway #replay { display: none; }
`;

const medals = () => { try { const m = JSON.parse(localStorage.getItem(STORE)); return GATES.map((_, i) => Math.min(3, Math.max(0, m?.[i] | 0))); } catch { return [0, 0, 0, 0]; } };
const save = (m) => { try { localStorage.setItem(STORE, JSON.stringify(m)); } catch { /* private mode */ } };

// Flat quads with a colour each, gathered into one mesh (one draw call).
function sheet() {
  const pos = [], col = [], c = new THREE.Color();
  const quad = (a, b, d, e, colour) => {
    c.setHex(colour);
    for (const v of [a, b, d, b, e, d]) { pos.push(v.x, v.y, v.z); col.push(c.r, c.g, c.b); }
  };
  const mesh = () => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, side: THREE.DoubleSide }));
    m.receiveShadow = true;
    return m;
  };
  return { quad, mesh };
}

function starShape() {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2, r = i % 2 ? 1.8 : 4;
    s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r);
  }
  return new THREE.ExtrudeGeometry(s, { depth: 1.2, bevelEnabled: false }).translate(0, 0, -0.6);
}

export function createRaceCity(scene, { car, effects, camera, actions, views, follow, riders, boosters, input, paintOf, sliders, onStart, onExit }) {
  const group = new THREE.Group();
  group.visible = false;
  scene.add(group);
  document.head.append(Object.assign(document.createElement('style'), { textContent: CSS }));

  let state = null;            // 'town' | 'race' | 'done'
  let town = null, run = null, back = null, own = null, clock = 0, wide = 0, boost = 0, cool = 0, away = false, hud = null;
  const starGeo = starShape();
  const starMat = new THREE.MeshStandardMaterial({ color: 0xffc21c, emissive: 0x7a5200, roughness: 0.3, metalness: 0.4 });
  const dummy = new THREE.Object3D();
  const stars = (n, parent) => {
    const m = new THREE.InstancedMesh(starGeo, starMat, n);
    m.frustumCulled = false;
    m.userData.debris = true;
    parent.add(m);
    return m;
  };

  function ground(parent, colour, x, z, size) {
    const tex = createStudTexture(colour);
    tex.repeat.set(size / 2.25, size / 2.25);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(size, size), groundDetail(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75 })));
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(x, -0.1, z);
    floor.receiveShadow = true;
    parent.add(floor);
  }

  // ---- the town ----
  function buildTown() {
    const root = new THREE.Group(), kit = createKit(), paint = sheet(), colliders = [];
    const X = (x) => AT.x + x, Z = (z) => AT.z + z;
    const solid = (x, z, w, d, top) => colliders.push({ minX: X(x) - w / 2, maxX: X(x) + w / 2, minZ: Z(z) - d / 2, maxZ: Z(z) + d / 2, top });
    const block = (colour, x, z, w, h, d) => { kit.brick(colour, X(x), 0, Z(z), w, h, d); solid(x, z, w, d, h); };
    const flat = (colour, x, z, w, d, y = 0.12) => {
      const at = (px, pz) => new THREE.Vector3(X(px), y, Z(pz));
      paint.quad(at(x - w / 2, z - d / 2), at(x - w / 2, z + d / 2), at(x + w / 2, z - d / 2), at(x + w / 2, z + d / 2), colour);
    };
    ground(root, 0x3f9b3f, AT.x, AT.z, 900);
    // Wide roads: a ring past all the gates, and the drive in from home.
    flat(0x555b63, 0, -5, 340, 310, 0.08);
    flat(0x3f9b3f, 0, -5, 236, 206, 0.1);
    flat(0x555b63, 0, -5, 36, 310, 0.12);
    flat(0x555b63, 0, -175, 36, 90, 0.11);
    flat(0x555b63, 0, -40, 300, 36, 0.13);
    for (let z = -200; z < 140; z += 16) flat(0xf4f4f4, 0, z, 1.2, 8, 0.16);
    // The wall all round, red and white.
    for (let v = -EDGE; v < EDGE; v += 10) {
      const c = Math.round((v + EDGE) / 10) % 2 ? 'white' : 'red';
      [[v + 5, -EDGE], [v + 5, EDGE], [-EDGE, v + 5], [EDGE, v + 5]].forEach(([x, z]) => kit.box(c, X(x), 0, Z(z), 10, 6, 10));
    }
    [[0, -EDGE, 2 * EDGE + 10, 10], [0, EDGE, 2 * EDGE + 10, 10], [-EDGE, 0, 10, 2 * EDGE], [EDGE, 0, 10, 2 * EDGE]].forEach(([x, z, w, d]) => solid(x, z, w, d, 40));
    // Speed strips: yellow arrows.
    for (const s of STRIPS) for (let k = -1; k <= 1; k++) {
      flat(0xffc21c, s.x - 4, s.z + k * 9, 8, 3, 0.2);
      flat(0xffc21c, s.x + 4, s.z + k * 9, 8, 3, 0.2);
      flat(0xff7a12, s.x, s.z + k * 9 + 3, 6, 3, 0.21);
    }
    // Ramps to fly off.
    for (const r of RAMPS) {
      const at = (dx, y, z) => new THREE.Vector3(X(r.x + dx), y, Z(z)), w = r.w / 2, lip = r.z + r.len;
      paint.quad(at(-w, 0.2, r.z), at(-w, r.high, lip), at(w, 0.2, r.z), at(w, r.high, lip), 0xff7a12);
      paint.quad(at(-3, 0.4, r.z + 1), at(-3, r.high + 0.2, lip), at(3, 0.4, r.z + 1), at(3, r.high + 0.2, lip), 0xf4f4f4);
      for (const dx of [-w, w]) paint.quad(at(dx, 0, r.z), at(dx, r.high, lip), at(dx, 0, lip), at(dx, 0, lip), 0xc91a09);
      paint.quad(at(-w, 0, lip), at(-w, r.high, lip), at(w, 0, lip), at(w, r.high, lip), 0x8a2a12);
      solid(r.x, lip + 1, r.w, 2, r.high - 2);
    }
    // Pit garages, a grandstand each side, giant tyres and a trophy tower.
    ['red', 'blue', 'yellow', 'lime', 'orange'].forEach((c, i) => {
      const x = -80 + i * 40;
      block(c, x, 195, 30, 16, 24);
      kit.box('black', X(x), 0, Z(182.8), 20, 11, 0.6);
      kit.brick('white', X(x), 16, Z(195), 34, 3, 28);
    });
    for (const s of [-1, 1]) for (let row = 0; row < 4; row++) {
      block(row % 2 ? 'white' : 'blue', s * (190 + row * 8), -100, 8, 5 + row * 5, 90);
      for (let n = 0; n < 9; n++) kit.box(['red', 'yellow', 'lime', 'purple'][(n + row) % 4], X(s * (190 + row * 8)), 5 + row * 5, Z(-140 + n * 10), 4, 5, 4);
    }
    for (const [x, z] of [[-105, -165], [105, -165], [-200, 110], [200, 110], [-200, -185], [200, -185]]) {
      for (let k = 0; k < 3; k++) kit.cyl('black', X(x), 4 + k * 8, Z(z), 13, 7.6);
      kit.cyl(x < 0 ? 'yellow' : 'red', X(x), 25, Z(z), 7, 2);
      solid(x, z, 24, 24, 26);
    }
    // The trophy in the middle of the town.
    block('grey', 0, -5, 26, 8, 26);
    kit.box('yellow', X(0), 8, Z(-5), 8, 10, 8);
    kit.cyl('yellow', X(0), 26, Z(-5), 10, 16);
    for (const s of [-13, 13]) kit.box('yellow', X(s), 22, Z(-5), 4, 10, 4);
    // Track gates. Each carries a toy of what is inside: a loop, a tower, a twist or a jump.
    const colour = ['orange', 'blue', 'green', 'red'];
    GATES.forEach((g, i) => {
      const c = colour[i];
      for (const s of [-22, 22]) { for (let h = 0; h < 7; h++) block(h % 2 ? 'white' : c, g.x + s, g.z, 8, 5 * (h + 1), 8); }
      kit.brick(c, X(g.x), 35, Z(g.z), 52, 6, 8);
      for (let n = 0; n < 10; n++) kit.box(n % 2 ? 'black' : 'white', X(g.x - 22.5 + n * 5), 36.5, Z(g.z - 4.4), 5, 3, 0.4);
      if (i === 0) for (let n = 0; n < 16; n++) { const a = (n / 16) * Math.PI * 2; kit.box('orange', X(g.x + Math.sin(a) * 11), 52 - Math.cos(a) * 11 - 2, Z(g.z), 5, 4, 5); }
      if (i === 1) for (let n = 0; n < 24; n++) { const a = n * 0.55; kit.box('yellow', X(g.x + Math.sin(a) * 9), 41 + n * 1.1, Z(g.z + Math.cos(a) * 9), 6, 2, 6); }
      if (i === 2) for (let n = 0; n < 12; n++) kit.box(n % 2 ? 'purple' : 'lime', X(g.x), 41 + n * 2.2, Z(g.z), 14, 2.2, 4, 0, n * 0.3);
      if (i === 3) for (let n = 0; n < 7; n++) kit.brick('red', X(g.x - 18 + n * 4), 41, Z(g.z), 4, 2 + n * 2, 8);
    });
    // The way home: a little house arch.
    for (const s of [-20, 20]) block('tan', HOME.x + s, HOME.z, 8, 26, 8);
    kit.brick('red', X(HOME.x), 26, Z(HOME.z), 56, 5, 10);
    kit.brick('red', X(HOME.x), 31, Z(HOME.z), 36, 5, 10);
    kit.brick('red', X(HOME.x), 36, Z(HOME.z), 16, 5, 10);
    kit.build(root);
    root.add(paint.mesh());
    root.traverse((o) => { o.userData.debris = true; });
    // Trophies over the gates: grey until the track is finished, then bronze, silver or gold.
    const cups = GATES.map((g) => {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(5, 2, 8, 12), new THREE.MeshStandardMaterial({ metalness: 0.6, roughness: 0.3 }));
      cup.position.set(X(g.x), 27, Z(g.z - 6));
      cup.userData.debris = true;
      root.add(cup);
      return cup;
    });
    const mesh = stars(16, root);
    group.add(root);
    const groundAt = (px, pz) => {
      const r = RAMPS.find((q) => Math.abs(px - X(q.x)) < q.w / 2 && pz >= Z(q.z) && pz <= Z(q.z + q.len));
      return r ? ((pz - Z(r.z)) / r.len) * r.high : 0;
    };
    return { root, cups, mesh, list: [], world: { colliders, groundAt } };
  }

  function scatter() {
    const spots = [[-55, 12], [55, 12], [-55, -125], [55, -125], [0, 70], [0, -100], [-170, -40], [170, -40], [-130, -90], [130, -90], [-110, 90], [110, 90], [0, 160], [-170, 160], [170, 160], [0, -150]];
    town.list = spots.map(([x, z]) => ({ x: AT.x + x, z: AT.z + z, y: Math.abs(x) === 55 && z === 12 ? 12 : 5, got: false }));
  }

  // ---- the tracks ----
  const built = [];
  function buildRide(n) {
    const def = TRACKS[n], { samples, length } = buildTrack(n), root = new THREE.Group(), paint = sheet();
    const pts = samples.map((q) => ({ at: new THREE.Vector3(AT.x + q.x, q.y + 1, AT.z + q.z), up: new THREE.Vector3(q.ux, q.uy, q.uz).normalize(), d: q.d, air: q.air, boost: q.boost, ring: q.ring }));
    const N = pts.length;
    pts.forEach((p, i) => {
      p.fwd = pts[(i + 1) % N].at.clone().sub(pts[(i + N - 1) % N].at).normalize();
      p.left = new THREE.Vector3().crossVectors(p.up, p.fwd).normalize();
    });
    const edge = (p, side, lift) => p.at.clone().addScaledVector(p.left, side).addScaledVector(p.up, lift);
    const strip = (a, b, s0, h0, s1, h1, colour) => paint.quad(edge(a, s0, h0), edge(b, s0, h0), edge(a, s1, h1), edge(b, s1, h1), colour);
    for (let i = 0; i < N; i++) {
      const a = pts[i], b = pts[(i + 1) % N];
      if (a.air) continue;
      strip(a, b, -HALF, 0, HALF, 0, def.road);
      if (i % 6 < 3) strip(a, b, -0.5, 0.12, 0.5, 0.12, 0xffffff);
      for (const s of [-HALF, HALF]) {
        const high = a.ring ? 1.5 : WALL;   // a low rim on loops, so the car shows from outside
        strip(a, b, s, 0, s, high, def.wall);
        strip(a, b, s, high, s * 1.12, high, i % 8 < 4 ? 0xffffff : def.road);
      }
      if (a.boost && i % 5 < 2) for (const s of [-1, 1]) paint.quad(edge(a, s * 9, 0.2), edge(b, s * 1, 0.2), edge(a, s * 9 - s * 3, 0.2), edge(b, 0, 0.2), 0xffd21e);
    }
    // Chequered start line and a gate over it.
    const start = pts[0];
    for (let i = 0; i < 10; i++) for (let j = 0; j < 2; j++) {
      const at = (s, f) => edge(start, s, 0.25).addScaledVector(start.fwd, f);
      paint.quad(at(-HALF + i * 3, j * 3), at(-HALF + i * 3, j * 3 + 3), at(-HALF + i * 3 + 3, j * 3), at(-HALF + i * 3 + 3, j * 3 + 3), (i + j) % 2 ? 0x111111 : 0xffffff);
      paint.quad(at(-HALF + i * 3, 0).setY(24 + j * 3), at(-HALF + i * 3, 0).setY(27 + j * 3), at(-HALF + i * 3 + 3, 0).setY(24 + j * 3), at(-HALF + i * 3 + 3, 0).setY(27 + j * 3), (i + j) % 2 ? 0x111111 : 0xffffff);
    }
    for (const s of [-HALF - 3, HALF + 3]) paint.quad(edge(start, s - 1.5, 0), edge(start, s - 1.5, 30), edge(start, s + 1.5, 0), edge(start, s + 1.5, 30), def.wall);
    root.add(paint.mesh());

    // Legs under the high parts, and toy scenery on the grass, both clear of the road.
    const near = (x, z, r, below) => pts.some((q) => q.at.y < below && Math.abs(q.at.x - x) < r && Math.abs(q.at.z - z) < r);
    const legs = [];
    for (let i = 0; i < N; i += 14) {
      const p = pts[i];
      if (!p.air && p.at.y > 8 && p.up.y > 0.8 && !near(p.at.x, p.at.z, HALF + 3, p.at.y - 10)) legs.push(p.at);
    }
    const unit = new THREE.BoxGeometry(1, 1, 1);
    const pile = (list, place) => {
      const m = new THREE.InstancedMesh(unit, new THREE.MeshStandardMaterial({ roughness: 0.5 }), list.length);
      const c = new THREE.Color();
      list.forEach((item, i) => { c.setHex(place(item, i)); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); m.setColorAt(i, c); });
      dummy.scale.set(1, 1, 1);
      dummy.rotation.set(0, 0, 0);
      root.add(m);
    };
    pile(legs, (at) => { dummy.position.set(at.x, at.y / 2 - 0.6, at.z); dummy.scale.set(4, at.y - 1, 4); return 0xc7ccd1; });
    const mid = new THREE.Box3().setFromPoints(pts.map((p) => p.at)).getCenter(new THREE.Vector3());
    const props = [];
    for (let x = mid.x - 420; x <= mid.x + 420; x += 62) {
      for (let z = mid.z - 440; z <= mid.z + 440; z += 62) {
        const px = x + ((x * 7 + z * 3) % 23), pz = z + ((x * 5 + z * 11) % 19);
        if (!near(px, pz, HALF + 20, 999)) props.push([px, pz]);
      }
    }
    pile(props, ([x, z], i) => {
      const h = 8 + (i % 5) * 7;
      dummy.position.set(x, h / 2, z);
      dummy.scale.set(9 + (i % 3) * 3, h, 9 + (i % 4) * 2);
      return [def.wall, 0xf2cd37, 0x0055bf, 0xc91a09, 0x35a352, 0xf4f4f4][i % 6];
    });
    ground(root, n === 2 ? 0x2b2f5e : 0x3f9b3f, mid.x, mid.z, 1500);
    const mesh = stars(STARS, root);
    root.traverse((o) => { o.userData.debris = true; });
    group.add(root);
    return { root, pts, length, mesh };
  }

  // Where the road is, d units round: fills out.at, out.up, out.fwd, out.left.
  const frame = () => ({ at: new THREE.Vector3(), up: new THREE.Vector3(), fwd: new THREE.Vector3(), left: new THREE.Vector3(), air: false, boost: false });
  const here = frame(), behind = frame(), ahead = frame();
  function sample(ride, d, out) {
    const { pts, length } = ride, u = ((d % length) + length) % length;
    let lo = 0, hi = pts.length - 1;
    while (lo < hi) { const m = (lo + hi + 1) >> 1; if (pts[m].d <= u) lo = m; else hi = m - 1; }
    const a = pts[lo], b = pts[(lo + 1) % pts.length], span = (lo + 1 < pts.length ? b.d : length) - a.d, t = span > 0 ? (u - a.d) / span : 0;
    out.at.lerpVectors(a.at, b.at, t);
    out.up.lerpVectors(a.up, b.up, t).normalize();
    out.fwd.lerpVectors(a.fwd, b.fwd, t).normalize();
    out.left.crossVectors(out.up, out.fwd).normalize();
    out.up.crossVectors(out.fwd, out.left);
    out.air = a.air;
    out.boost = a.boost;
    out.ring = a.ring;
    return out;
  }
  const basis = new THREE.Matrix4();
  function seat(mesh, f, side) {
    mesh.position.copy(f.at).addScaledVector(f.left, side).addScaledVector(f.up, 0.2);
    mesh.quaternion.setFromRotationMatrix(basis.makeBasis(f.left, f.up, f.fwd));
  }

  // ---- cars ----
  const sizes = new Map(), models = new Map();
  function fit(type) {
    if (!sizes.has(type)) {
      const g = new THREE.Group(), kit = createKit();
      MODELS[type](kit, undefined, g);
      kit.build(g);
      const length = new THREE.Box3().setFromObject(g).getSize(new THREE.Vector3()).z || 17;
      sizes.set(type, Math.min(sizeOf(type), 1, 21 / length));
    }
    return sizes.get(type);
  }
  function toy(type) {
    if (!models.has(type)) {
      const g = new THREE.Group(), kit = createKit();
      MODELS[type](kit, undefined, g);
      kit.build(g);
      g.scale.setScalar(fit(type));
      g.traverse((o) => { o.userData.debris = true; });
      models.set(type, g);
    }
    return models.get(type).clone();
  }

  // ---- coming and going ----
  function wear() {
    car.state.size = car.group.userData.base = fit(car.state.type);
    car.group.scale.setScalar(car.state.size);
  }
  function clearRun() {
    if (!run) return;
    run.rivals.forEach((r) => r.mesh.removeFromParent());
    run.ride.root.visible = false;
    run = null;
    hud?.remove();
    hud = null;
    camera.up.set(0, 1, 0);
  }

  // Into the town, at the home arch (or back out in front of the gate just raced).
  function enter(gate) {
    closeEnd();
    if (!state) {
      onStart();
      const s = car.state;
      back = { x: s.x, z: s.z, heading: s.heading };
      own = s.type;
      if (FLIERS[own] || BOATS[own]) {
        const list = Object.keys(RACE_SPECS), type = list[Math.floor(Math.random() * list.length)];
        car.setType(type, paintOf(type));
      }
    }
    clearRun();
    town ??= buildTown();
    state = 'town';
    group.visible = true;
    town.root.visible = true;
    document.body.classList.add('raceway');
    document.body.classList.remove('boating');
    wear();
    const g = GATES[gate];   // back out in front of it, facing the town
    car.place(AT.x + (g ? g.x : HOME.x), AT.z + (g ? g.z - 90 : HOME.z + 90), g ? Math.PI : 0);
    const won = medals();
    town.cups.forEach((c, i) => c.material.color.setHex(MEDALS[won[i]]));
    scatter();
    away = true;
    boost = 0;
    camera.position.set(car.state.x - Math.sin(car.state.heading) * 50, 40, car.state.z - Math.cos(car.state.heading) * 50);
    MOMENTS.rev(0.4, 1.1);
  }

  function race(n) {
    closeEnd();
    clearRun();
    const ride = built[n] || (built[n] = buildRide(n));
    town.root.visible = false;
    ride.root.visible = true;
    state = 'race';
    wear();
    const pool = Object.keys(RACE_SPECS).filter((t) => t !== car.state.type);
    const rivals = [0, 1, 2].map((i) => {
      const type = pool.splice(Math.floor(Math.random() * pool.length), 1)[0], mesh = toy(type);
      group.add(mesh);
      return { mesh, d: 34 + i * 26, side: [-7, 7, 0][i], lane: [-7, 7, 0][i], pace: 60 + i * 4 };
    });
    run = { n, ride, rivals, d: 0, side: 0, v: 0, moving: false, lap: 0, got: 0, list: [], sparkle: 0 };
    deal();
    hud = Object.assign(document.createElement('div'), { id: 'race-hud' });
    document.body.append(hud);
    boost = cool = wide = 0;
    sample(ride, 0, here);
    seat(car.group, here, 0);
    camera.position.copy(here.at).addScaledVector(here.fwd, -40).addScaledVector(here.up, 24);
    pop();
  }

  // Fresh stars for each lap, in rows along one lane.
  function deal() {
    const { ride } = run, gap = (ride.length - 160) / STARS;
    let lane = 0;
    run.list = Array.from({ length: STARS }, (_, i) => {
      if (i % 2 === 0) lane = (Math.floor(Math.random() * 3) - 1) * (SIDE - 2);
      return { d: 110 + i * gap, side: lane, got: false };
    });
    run.list.forEach((s, i) => {
      sample(ride, s.d, ahead);
      seat(dummy, ahead, s.side);
      dummy.position.addScaledVector(ahead.up, 4);
      dummy.updateMatrix();
      ride.mesh.setMatrixAt(i, dummy.matrix);
    });
    ride.mesh.instanceMatrix.needsUpdate = true;
  }
  const hide = (mesh, i) => {
    dummy.position.set(0, -50, 0);
    dummy.quaternion.identity();
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    mesh.instanceMatrix.needsUpdate = true;
  };
  const chime = (n) => note(660 + (n % 6) * 110, 0, 0.14, 'triangle', 0.12);

  function stop() {
    if (!state) return;
    state = null;
    clearRun();
    closeEnd();
    group.visible = false;
    document.body.classList.remove('raceway');
    car.setType(own, paintOf(own));
    car.place(back.x, back.z, back.heading);   // never leave it out here, off the map
    engine(null);
  }
  // Back to Lego City, where the player left it.
  function leave() {
    const at = { ...back };
    stop();
    onExit(at);
  }

  function ability() {
    if (cool > 0 && state === 'race') return;
    actions.trigger(car);
    if (state !== 'race') return;
    cool = 4;
    boost = 2;
    run.moving = true;
  }

  function chase(want, look, dt) {
    camera.position.lerp(want, Math.min(1, dt * 7));
    camera.lookAt(look);
  }
  const want = new THREE.Vector3(), look = new THREE.Vector3(), seen = new THREE.Vector3(), aim = new THREE.Vector3(), behindWas = new THREE.Vector3(), sky = new THREE.Vector3(0, 1, 0);

  function driveTown(dt, raw) {
    const s = car.state;
    if (boost > 0) Object.assign(s, { padSpeed: 75, padTimer: Math.max(s.padTimer, 0.1) });
    const steps = Math.max(1, Math.ceil(sliders.values.speed / 100 - 0.01));
    for (let i = 0; i < steps; i++) car.update(dt / steps, input.state, town.world);
    car.spin(dt, input.state.turn);
    boost -= dt;
    if (!s.airborne && STRIPS.some((p) => Math.abs(s.x - AT.x - p.x) < 9 && Math.abs(s.z - AT.z - p.z) < 14)) {
      if (boost <= 0) MOMENTS.go(0.2);
      boost = 1.6;
      s.speed = Math.max(s.speed, 60);
    }
    town.list.forEach((q, i) => {
      if (!q.got && Math.abs(s.x - q.x) < 8 && Math.abs(s.z - q.z) < 8 && Math.abs(s.y + 4 - q.y) < 10) { q.got = true; chime(i); }
      if (q.got) return hide(town.mesh, i);
      dummy.position.set(q.x, q.y, q.z);
      dummy.rotation.set(0, clock * 2 + i, 0);
      dummy.updateMatrix();
      town.mesh.setMatrixAt(i, dummy.matrix);
    });
    town.mesh.instanceMatrix.needsUpdate = true;
    if (town.list.every((q) => q.got)) { scatter(); MOMENTS.fanfare(0.3); dispatchEvent(new Event('celebrate')); }
    const x = s.x - AT.x, z = s.z - AT.z;
    const gate = GATES.findIndex((g) => Math.abs(x - g.x) < 17 && Math.abs(z - g.z) < 6);
    const home = Math.abs(x - HOME.x) < 16 && Math.abs(z - HOME.z) < 5;
    if (gate < 0 && !home) away = false;
    else if (!away) return home ? leave() : race(gate);

    views.lens();
    riders.driver.visible = !views.first;
    riders.follow(car.group, s.type);
    if (views.first) views.ride(car.group, s.type);
    else {
      const fx = Math.sin(s.heading), fz = Math.cos(s.heading), back = camera.aspect < 1 ? 66 : 52;
      want.set(s.x - fx * back, s.y * 0.5 + back * 0.75, s.z - fz * back);
      chase(want, look.set(s.x + fx * 12, s.y + 3, s.z + fz * 12), raw);
    }
    engine(s, input.state, 1);
    effects.drive(s, input.state.go && input.state.boost, dt);
  }

  function driveTrack(dt, raw) {
    const s = car.state, held = input.state, { ride } = run;
    if (held.go || held.boost) run.moving = true;
    sample(ride, run.d, here);
    if (here.boost && boost < 1) { boost = 1.4; MOMENTS.go(0.2); }
    boost -= dt;
    cool = Math.max(0, cool - dt);
    const steep = here.up.y < 0.75 || here.air || Math.abs(here.fwd.y) > 0.25;
    let pace = boost > 0 ? 115 : held.go && held.boost ? 95 : held.go ? 72 : held.back ? 24 : 36;
    if (steep) pace = Math.max(pace, 70);
    if (run.moving) run.v += THREE.MathUtils.clamp(pace - run.v, -60 * dt, (boost > 0 ? 140 : 45) * dt);
    run.d += run.v * dt;
    run.side = THREE.MathUtils.clamp(run.side + (held.turn || 0) * (held.steer || 1) * 24 * dt, -SIDE, SIDE);

    for (const r of run.rivals) {
      if (!run.moving) break;
      const gap = r.d - run.d;
      const target = r.pace * (gap > 90 ? 0.6 : gap < -60 ? 1.3 : 1);
      r.v = (r.v || 0) + THREE.MathUtils.clamp(target - (r.v || 0), -60 * dt, 40 * dt);
      r.d += r.v * dt;
      r.side += (r.lane - r.side) * Math.min(1, dt);
      // Bumping: push each other across the road; nobody is slowed.
      const across = run.side - r.side;
      if (Math.abs(gap) < 15 && Math.abs(across) < 9) {
        const push = (9 - Math.abs(across)) * (across >= 0 ? 1 : -1) * Math.min(1, dt * 8);
        run.side = THREE.MathUtils.clamp(run.side + push * 0.5, -SIDE, SIDE);
        r.side = THREE.MathUtils.clamp(r.side - push, -SIDE, SIDE);
      }
    }
    for (const r of run.rivals) seat(r.mesh, sample(ride, r.d, ahead), r.side);

    sample(ride, run.d, here);
    seat(car.group, here, run.side);
    Object.assign(s, { x: car.group.position.x, y: car.group.position.y, z: car.group.position.z, heading: Math.atan2(here.fwd.x, here.fwd.z), speed: run.v, airborne: here.air, vy: 0 });
    car.spin(dt, held.turn);
    run.list.forEach((q, i) => {
      if (q.got || Math.abs(run.d - run.lap * ride.length - q.d) > Math.max(6, run.v * dt) || Math.abs(run.side - q.side) > 7) return;
      q.got = true;
      hide(ride.mesh, i);
      chime(run.got++);
    });

    riders.follow(car.group, s.type);
    riders.driver.visible = !views.first;
    views.lens();
    const tall = camera.aspect < 1;
    if (views.first) {
      camera.position.copy(car.group.position).addScaledVector(here.up, 9).addScaledVector(here.fwd, 2);
      camera.up.copy(here.up);
      sample(ride, run.d + 40, ahead);
      camera.lookAt(look.copy(ahead.at).addScaledVector(ahead.up, 5));
    } else {
      const ring = here.ring, back = tall ? 46 : 36;
      if (ring) {   // a loop: step back and aside to watch the car go right round it
        const x = AT.x + ring.x, out = ring.r * (tall ? 2.6 : 2.2), far = ring.r * (tall ? 2.2 : 1.6);
        want.set(x - ring.fx * far + ring.fz * out, ring.y + ring.r * 0.5, AT.z + ring.z - ring.fz * far - ring.fx * out);
        look.set(x, ring.y + 1, AT.z + ring.z);
      } else {
        sample(ride, run.d - back, behind);
        want.copy(behind.at).addScaledVector(behind.left, run.side * 0.5).addScaledVector(behind.up, tall ? 27 : 21);
        look.copy(car.group.position).addScaledVector(here.fwd, 14).addScaledVector(here.up, 3);
      }
      // Glide between the two views; on the road behind there is no lag, so twists never leave it outside.
      wide = Math.max(0, Math.min(1, wide + (ring ? raw : -raw) * 2.5));
      if (ring) { seen.copy(want); aim.copy(look); }
      const k = wide * wide * (3 - 2 * wide);
      if (!ring) behindWas.copy(want);
      camera.position.lerpVectors(behindWas, seen, k);
      camera.up.lerp(ring ? sky : behind.up, Math.min(1, raw * 8)).normalize();
      camera.lookAt(look.lerp(aim, k));
    }
    engine(s, held, 1);
    effects.drive(s, run.moving && boost > 0, dt);

    const text = `<b>★ ${run.got}</b>${Array.from({ length: LAPS }, (_, i) => `<i class="${i <= run.lap ? 'on' : ''}"></i>`).join('')}`;
    if (hud.said !== text) hud.innerHTML = hud.said = text;
    if (run.d >= (run.lap + 1) * ride.length) {
      if (++run.lap < LAPS) { deal(); MOMENTS.rev(0.4, 1.3); }
      else finish();
    }
  }

  function finish() {
    state = 'done';
    const share = run.got / (STARS * LAPS), medal = share >= 0.75 ? 3 : share >= 0.45 ? 2 : 1;
    const won = medals(), n = run.n;
    won[n] = Math.max(won[n], medal);
    save(won);
    engine(null);
    hud.remove();
    MOMENTS.fanfare(0.35);
    showEnd({
      title: ['', 'BRONZE CUP!', 'SILVER CUP!', 'GOLD CUP!'][medal],
      count: run.got,
      labels: { choose: 'Race City', roam: 'Lego City' },
      onAgain: () => race(n),
      onChoose: () => enter(n),
      onRoam: leave,
    });
  }

  function update(raw) {
    clock += raw;
    const dt = raw * sliders.values.speed / 100;
    car.group.visible = true;
    actions.update(dt, car);
    boosters.update(car, input.state.boost);
    if (state === 'town') driveTown(dt, raw);
    else if (state === 'race') driveTrack(dt, raw);
    effects.update(raw, camera);
    follow(car.group.position);
  }

  return {
    enter: () => { if (state) stop(); enter(); }, leave, stop, update, ability, group,
    get active() { return !!state; },
    get dist() { return run?.d || 0; },
  };
}
