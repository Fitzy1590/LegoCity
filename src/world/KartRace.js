// KART RACE: three laps of our own circuit against five rivals, with a trick per vehicle and a
// podium at the end. The track sits far off the city map, so only the race is drawn while it runs.
import * as THREE from 'three';
import { createKit } from '../gfx/Kit.js';
import { createStudTexture } from '../gfx/Textures.js';
import { bake } from './Traffic.js';
import { FLIERS } from '../vehicle/Plane.js';
import { BOATS } from '../vehicle/Boats.js';
import { MONSTERS } from '../vehicle/MonsterJam.js';
import { note } from '../fx/Sound.js';
import { engine, pop, boom } from '../fx/Engine.js';
import { showEnd, closeEnd } from '../fx/EndScreen.js';

const AT = { x: -14000, z: 0 };
const LAPS = 3;
const HALF = 19;            // half the road width
const COOLDOWN = 6;
const SAMPLES = 480;
const RAINBOW = [0xc91a09, 0xfe8a18, 0xf2cd37, 0x9bbf2a, 0x0055bf, 0x8a3fc0];
// The circuit, from the start line, driving +z first.
const SHAPE = [[0, 0], [0, 90], [30, 160], [100, 175], [160, 130], [150, 55], [200, -10], [190, -100], [110, -140], [30, -110]];
// Five of these line up against the player.
const RIVALS = [['fire', 'red'], ['garbage', 'green'], ['red', 'blue'], ['monster', 'orange'], ['police', 'white'], ['digger', 'yellow']];
const PACE = [30, 29, 28, 27, 26];
const PLACES = ['1ST', '2ND', '3RD', '4TH', '5TH', '6TH'];

// Which race trick a vehicle gets; anything not listed gets a turbo.
function trick(type) {
  if (['fire', 'firemonster', 'tanker'].includes(type)) return ['water', 'WATER'];
  if (['garbage', 'tipper', 'logger', 'flatbed', 'mixer'].includes(type)) return ['studs', 'DUMP'];
  if (['police', 'sheriff', 'ambulance'].includes(type)) return ['flare', 'FLARE'];
  if (['digger', 'dozer', 'snowplough'].includes(type)) return ['scoop', 'SCOOP'];
  if (MONSTERS.includes(type) || type === 'bouncy') return ['slam', 'SLAM'];
  return ['nitro', 'NITRO'];
}

const CSS = `
#kart-hud { position: fixed; top: max(12px, env(safe-area-inset-top)); left: 50%; transform: translateX(-50%); display: flex; gap: 14px; padding: 8px 16px; border-radius: 16px; background: rgba(15,23,42,.85); color: #fff; font: 900 24px/1 system-ui, sans-serif; pointer-events: none; white-space: nowrap; }
#kart-hud b { color: #F2CD37; }
#kart-count { position: fixed; left: 0; right: 0; top: 26%; text-align: center; font: 900 min(34vw, 30vh)/1 system-ui, sans-serif; color: #F2CD37; -webkit-text-stroke: 5px #1B1D22; pointer-events: none; animation: kart-pop .5s ease-out; }
#kart-banner { position: fixed; left: 8px; right: 8px; top: max(14px, env(safe-area-inset-top)); text-align: center; font: 900 clamp(26px, 7vw, 52px)/1.1 system-ui, sans-serif; color: #fff; text-shadow: 0 4px 0 #1B1D22; pointer-events: none; animation: kart-pop .5s ease-out; }
@keyframes kart-pop { from { transform: scale(2.2); opacity: 0; } }
body.kart #gold, body.kart #mission, body.kart #replay { display: none; }
body.kart-podium #controls, body.kart-podium #hud-top { display: none; }
`;

export function createKart(scene, { car, effects, camera, actions, views, follow, riders, boosters, input, paintOf, onStart, onChoose, onExit }) {
  const group = new THREE.Group();
  group.visible = false;
  scene.add(group);
  document.head.append(Object.assign(document.createElement('style'), { textContent: CSS }));

  // ---- the track ----
  const curve = new THREE.CatmullRomCurve3(SHAPE.map(([x, z]) => new THREE.Vector3(AT.x + x * 1.25, 0, AT.z + z * 1.25)), true);
  const pts = curve.getSpacedPoints(SAMPLES).slice(0, SAMPLES);
  const tan = pts.map((p, i) => pts[(i + 1) % SAMPLES].clone().sub(pts[(i + SAMPLES - 1) % SAMPLES]).normalize());
  const LEN = curve.getLength(), STEP = LEN / SAMPLES;
  const wrap = (d) => ((d % LEN) + LEN) % LEN;
  // Point d units round the lap, side units to the left.
  function at(d, side = 0, out = new THREE.Vector3()) {
    const f = wrap(d) / STEP, i = Math.floor(f) % SAMPLES, j = (i + 1) % SAMPLES, t = f - Math.floor(f);
    out.lerpVectors(pts[i], pts[j], t);
    out.x += tan[i].z * side;
    out.z -= tan[i].x * side;
    return out;
  }
  const headingAt = (d) => { const t = tan[Math.floor(wrap(d) / STEP) % SAMPLES]; return Math.atan2(t.x, t.z); };

  const tex = createStudTexture(0x3f9b3f);
  tex.repeat.set(400, 400);
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75 }));
  grass.rotation.x = -Math.PI / 2;
  grass.position.set(AT.x + 110, -0.05, AT.z + 20);
  grass.receiveShadow = true;
  group.add(grass);
  const verts = [], index = [];
  for (let i = 0; i <= SAMPLES; i++) {
    const p = pts[i % SAMPLES], t = tan[i % SAMPLES];
    for (const s of [HALF, -HALF]) verts.push(p.x + t.z * s, 0.15, p.z - t.x * s);
    if (i < SAMPLES) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const road = new THREE.BufferGeometry();
  road.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  road.setIndex(index);
  road.setAttribute('normal', new THREE.Float32BufferAttribute(verts.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  const tarmac = new THREE.Mesh(road, new THREE.MeshStandardMaterial({ color: 0x666c74, roughness: 0.6 }));
  tarmac.receiveShadow = true;
  group.add(tarmac);
  const kit = createKit();
  for (let i = 0; i < SAMPLES; i += 3) {
    for (const s of [HALF + 1.6, -HALF - 1.6]) {
      const p = at(i * STEP, s);
      kit.brick(i % 6 ? 'white' : 'red', p.x, 0, p.z, 2.6, 1.6, 2.6);
    }
    if (i % 12 === 0) { const p = at(i * STEP); kit.box('white', p.x, 0.17, p.z, 0.8, 0.1, 5, 0, headingAt(i * STEP)); }
  }
  // Start line and gate.
  for (let i = 0; i < 18; i++) for (let j = 0; j < 2; j++) {
    kit.box((i + j) % 2 ? 'black' : 'white', AT.x - 17 + i * 2, 0.2, AT.z + j * 2, 2, 0.1, 2);
    kit.box((i + j) % 2 ? 'black' : 'white', AT.x - 17 + i * 2, 30 + j * 2, AT.z + 1, 2, 2, 1);
  }
  for (const s of [-HALF - 4, HALF + 4]) for (let h = 0; h < 17; h++) kit.brick(h % 2 ? 'white' : 'blue', AT.x + s, h * 2, AT.z + 1, 3, 2, 3);
  // Trees well clear of the road.
  for (let i = 8; i < SAMPLES; i += 20) {
    for (const s of [HALF + 16, -HALF - 16]) {
      const p = at(i * STEP, s);
      if (pts.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < HALF + 9)) continue;
      kit.cyl('brown', p.x, 3, p.z, 0.9, 6);
      [[5, 7], [7, 5], [9, 3]].forEach(([y, w]) => kit.brick('green', p.x, y, p.z, w, 1.8, w));
    }
  }
  kit.build(group);
  group.traverse((o) => { o.userData.debris = true; });

  // ---- shared bits: dropped studs, sparks, the flare and the thrown barriers ----
  const dummy = new THREE.Object3D(), color = new THREE.Color();
  const pool = (geometry, n) => {
    const mesh = new THREE.InstancedMesh(geometry, new THREE.MeshStandardMaterial({ roughness: 0.3 }), n);
    for (let i = 0; i < n; i++) mesh.setColorAt(i, color.set(RAINBOW[i % 6]));
    mesh.count = 0;
    mesh.frustumCulled = false;
    mesh.userData.debris = true;
    group.add(mesh);
    return mesh;
  };
  const studMesh = pool(new THREE.BoxGeometry(2, 1.2, 4), 30), sparkMesh = pool(new THREE.BoxGeometry(1, 1, 1), 260);
  let studs = [], sparks = [];
  const spark = (x, y, z, vx, vy, vz, c, size = 1, life = 0.8, gravity = 40) => {
    if (sparks.length < 260) sparks.push({ x, y, z, vx, vy, vz, c, size, life, gravity });
  };
  function draw(mesh, list) {
    list.forEach((q, i) => {
      dummy.position.set(q.x, q.y, q.z);
      dummy.rotation.set(q.spin || q.life * 6, q.spin || q.life * 4, 0);
      dummy.scale.setScalar(q.size || 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, color.set(q.c));
    });
    mesh.count = list.length;
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor.needsUpdate = true;
  }
  const flare = new THREE.Mesh(new THREE.IcosahedronGeometry(2.2, 1), new THREE.MeshBasicMaterial());
  flare.visible = false;
  group.add(flare);
  const barriers = [0, 1, 2].map(() => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(6, 2.4, 2), new THREE.MeshStandardMaterial({ color: 0xfe8a18, roughness: 0.3 }));
    m.visible = false;
    group.add(m);
    return { mesh: m, target: null, t: 0, from: new THREE.Vector3() };
  });

  // ---- rivals, built once the first time they are needed ----
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25 });
  const baked = new Map();
  function model(type, paint) {
    const key = type + paint;
    if (!baked.has(key)) baked.set(key, bake(type, paint, material));
    const m = baked.get(key).mesh.clone();
    m.scale.setScalar(1);
    return m;
  }
  // Baked now, so starting a race never stalls.
  RIVALS.forEach(([type, paint]) => model(type, paint));

  // ---- screen ----
  const el = (id) => Object.assign(document.createElement('div'), { id });
  const hud = el('kart-hud');
  let countEl = null, banner = null;
  const actionButton = document.querySelector('[data-action="action"]');

  let state = null;   // 'count' | 'race' | 'podium' | 'done'
  let racers = [], me = null, clock = 0, cool = 0, shown = 0, nitro = 0, slam = false, seek = null, back = null, own = null, finishers = 0;
  const podium = new THREE.Group();
  group.add(podium);
  let confetti = [], orbit = 0;
  const desired = new THREE.Vector3(), tmp = new THREE.Vector3();
  const centre = new THREE.Vector3(AT.x + 100, 0, AT.z + 10);

  function clear() {
    closeEnd();
    racers.forEach((r) => r.mesh?.removeFromParent());
    racers = [];
    podium.clear();
    studs = []; sparks = []; confetti = [];
    studMesh.count = sparkMesh.count = 0;
    flare.visible = false; seek = null;
    barriers.forEach((b) => { b.mesh.visible = false; b.target = null; });
    countEl?.remove(); banner?.remove(); hud.remove();
    countEl = banner = null;
    document.body.classList.remove('kart-podium');
    actionButton.style.backgroundImage = '';
  }

  function start() {
    onStart();
    if (!state) {
      const s = car.state;
      back = { x: s.x, z: s.z, heading: s.heading };
      own = s.type;
    }
    clear();
    finishers = 0;
    document.body.classList.add('kart');
    document.body.classList.remove('boating');
    // Planes and boats leave their wings at home: a race car stands in.
    const type = FLIERS[own] || BOATS[own] ? 'red' : own;
    car.setType(type, paintOf(type));
    group.visible = true;
    const rivals = RIVALS.filter(([t]) => t !== type).slice(0, 5);
    // Two columns, three rows; the player starts at the back.
    const slot = (i) => ({ d: -12 - Math.floor(i / 2) * 18, side: i % 2 ? -8 : 8 });
    racers = rivals.map(([t, paint], i) => {
      const r = { type: t, paint, ...slot(i), travelled: slot(i).d, pace: PACE[i], speed: 0, spin: 0, frozen: 0, y: 0, vy: 0, finished: 0, mesh: model(t, paint) };
      group.add(r.mesh);
      return r;
    });
    const p = slot(5);
    me = { type, paint: paintOf(type), player: true, travelled: p.d, last: wrap(p.d), finished: 0 };
    racers.push(me);
    const spot = at(p.d, p.side);
    car.place(spot.x, spot.z, headingAt(p.d));
    racers.forEach((r) => r !== me && seat(r, 0));
    camera.position.set(spot.x - Math.sin(car.state.heading) * 52, 46, spot.z - Math.cos(car.state.heading) * 52);
    state = 'count';
    clock = 0; cool = 0; shown = 4; nitro = 0; slam = false;
    actionButton.textContent = trick(type)[1];
    document.getElementById('controls').classList.remove('armed');
    hud.innerHTML = '';
    document.body.append(hud);
  }

  function stop() {
    if (!state) return;
    state = null;
    clear();
    group.visible = false;
    document.body.classList.remove('kart');
    car.setType(own, paintOf(own));
    onExit(back);
  }

  function say(text) {
    countEl?.remove();
    countEl = el('kart-count');
    countEl.textContent = text;
    document.body.append(countEl);
  }

  function seat(r, dt) {
    at(r.travelled, r.side, r.mesh.position);
    r.mesh.position.y = 0.2 + r.y;
    r.mesh.rotation.y = headingAt(r.travelled) + (r.spin > 0 ? (1 - r.spin / 1.5) * Math.PI * 2 : 0);
    if (r.frozen > 0 && dt && Math.random() < 0.6) {
      const p = r.mesh.position;
      spark(p.x + Math.random() * 8 - 4, 4 + Math.random() * 6, p.z + Math.random() * 8 - 4, 0, 8, 0, Math.random() < 0.5 ? 0x7fd0ff : 0xfff3b0, 0.9, 0.25, 0);
    }
  }

  const spinOut = (r) => { if (r.spin <= 0) { r.spin = 1.5; boom(12); } };
  const place = () => racers.indexOf(me) + 1;

  function ability() {
    if (state !== 'race' || cool > 0) return;
    cool = COOLDOWN;
    const s = car.state, [kind] = trick(s.type);
    // The vehicle's own trick from the ACTION button, plus what it does in a race.
    if (s.type !== 'tow') actions.trigger(car);
    const others = racers.filter((r) => !r.player);
    const fx = Math.sin(s.heading), fz = Math.cos(s.heading);
    if (kind === 'nitro') { nitro = s.type === 'tow' ? 1.5 : 3; Object.assign(s, { padSpeed: 68, padTimer: nitro }); }
    if (kind === 'water') nitro = -2.5;   // the stream stays on this long; see update
    if (kind === 'studs') {
      for (let i = 0; i < 10; i++) {
        studs.push({ x: s.x - fx * (16 + (i % 3) * 3) + (i - 4.5) * 2 * fz, y: 3 + i % 4, z: s.z - fz * (16 + (i % 3) * 3) - (i - 4.5) * 2 * fx, vy: 6, spin: i, c: RAINBOW[i % 6], life: 9 });
      }
      studs = studs.slice(-30);
    }
    if (kind === 'slam') { Object.assign(s, { airborne: true, vy: 30, airtime: 0, y: s.y + 0.5 }); slam = true; }
    if (kind === 'flare') {
      const lead = others.reduce((a, b) => (b.travelled > a.travelled ? b : a));
      seek = lead;
      flare.visible = true;
      flare.position.set(s.x, 8, s.z);
    }
    if (kind === 'scoop') {
      const near = others.map((r) => [r, r.mesh.position.distanceTo(car.group.position)]).sort((a, b) => a[1] - b[1]);
      barriers.forEach((b, i) => {
        b.target = near[i][0];
        b.t = -0.4 - i * 0.12;   // wait for the arm to swing
        b.from.set(s.x + fx * 10, 3, s.z + fz * 10);
      });
    }
  }
  window.addEventListener('keydown', (e) => { if (e.code === 'Space' && !e.repeat) ability(); });

  function tricks(dt) {
    const s = car.state, others = racers.filter((r) => !r.player);
    if (nitro < 0) {   // water cannon
      nitro = Math.min(0, nitro + dt);
      const fx = Math.sin(s.heading), fz = Math.cos(s.heading);
      for (let i = 0; i < 3; i++) {
        const v = 55 + Math.random() * 30 + Math.max(0, s.speed);
        spark(s.x + fx * 8, s.y + 8, s.z + fz * 8, fx * v + (Math.random() - 0.5) * 14, 6 + Math.random() * 8, fz * v + (Math.random() - 0.5) * 14, i ? 0x2f9be8 : 0x7fd0ff, 1.3, 0.7);
      }
      for (const r of others) {
        const dx = r.mesh.position.x - s.x, dz = r.mesh.position.z - s.z, ahead = dx * fx + dz * fz;
        if (ahead > 0 && ahead < 60 && Math.abs(dx * fz - dz * fx) < 11) spinOut(r);
      }
    } else if (nitro > 0) {
      nitro = Math.max(0, nitro - dt);
      spark(s.x - Math.sin(s.heading) * 9, 3, s.z - Math.cos(s.heading) * 9, 0, 3, 0, RAINBOW[Math.floor(performance.now() / 60) % 6], 2.2, 0.9, 0);
    }
    if (slam && !s.airborne) {
      slam = false;
      boom(30);
      for (let i = 0; i < 40; i++) {
        const a = (i / 40) * Math.PI * 2;
        spark(s.x + Math.sin(a) * 6, 1.5, s.z + Math.cos(a) * 6, Math.sin(a) * 55, 4, Math.cos(a) * 55, i % 2 ? 0xf2cd37 : 0xf4f4f4, 1.8, 0.5, 10);
      }
      others.forEach((r) => { if (r.mesh.position.distanceTo(car.group.position) < 40) { r.vy = 38; spinOut(r); } });
    }
    if (seek) {
      tmp.copy(seek.mesh.position).setY(6).sub(flare.position);
      const far = tmp.length(), move = 120 * dt;
      flare.material.color.setHex(Math.floor(performance.now() / 90) % 2 ? 0xff2030 : 0x2060ff);
      if (far <= move + 3) {
        seek.frozen = 1.5;
        seek = null;
        flare.visible = false;
        note(1500, 0, 0.3, 'sawtooth', 0.06, 200);
      } else flare.position.addScaledVector(tmp, move / far);
    }
    for (const b of barriers) {
      if (!b.target) continue;
      b.t += dt;
      const t = Math.max(0, b.t / 0.6);
      b.mesh.visible = true;
      b.mesh.position.lerpVectors(b.from, b.target.mesh.position, Math.min(1, t));
      b.mesh.position.y += Math.sin(Math.min(1, t) * Math.PI) * 14;
      b.mesh.rotation.set(t * 7, t * 5, 0);
      if (t >= 1) { spinOut(b.target); b.target = null; b.mesh.visible = false; }
    }
    studs = studs.filter((q) => {
      q.life -= dt;
      q.vy -= 50 * dt;
      q.y = Math.max(0.8, q.y + q.vy * dt);
      if (q.y === 0.8 && q.vy < 0) q.vy = 0;
      if (q.y > 1) q.spin += dt * 8;
      const hit = others.find((r) => r.spin <= 0 && Math.hypot(r.mesh.position.x - q.x, r.mesh.position.z - q.z) < 5);
      if (hit) { hit.vy = 22; spinOut(hit); }
      return q.life > 0 && !hit;
    });
  }

  function bits(dt) {
    sparks = sparks.filter((q) => {
      q.life -= dt;
      q.vy -= q.gravity * dt;
      q.x += q.vx * dt; q.y = Math.max(0.5, q.y + q.vy * dt); q.z += q.vz * dt;
      return q.life > 0;
    });
    draw(sparkMesh, sparks);
    draw(studMesh, studs);
  }

  function drivePlayer(dt) {
    const s = car.state;
    const held = state === 'race' ? input.state : {};
    car.update(dt, held, { colliders: [], groundAt: () => 0 });
    if (state === 'count') s.speed = 0;
    // Nearest point of the track, searched round where the car was.
    let best = 0, near = Infinity;
    const around = Math.floor(me.last / STEP);
    for (let k = -20; k <= 20; k++) {
      const i = (around + k + SAMPLES) % SAMPLES, d = (s.x - pts[i].x) ** 2 + (s.z - pts[i].z) ** 2;
      if (d < near) { near = d; best = i; }
    }
    const p = pts[best], t = tan[best];
    const along = (s.x - p.x) * t.x + (s.z - p.z) * t.z, side = (s.x - p.x) * t.z - (s.z - p.z) * t.x;
    // The kerbs are walls: slide along them, never off the road.
    const over = side - THREE.MathUtils.clamp(side, -HALF + 4, HALF - 4);
    if (over) {
      s.x -= t.z * over; s.z += t.x * over;
      car.group.position.x = s.x; car.group.position.z = s.z;
    }
    const d = wrap(best * STEP + along);
    let step = d - me.last;
    if (step > LEN / 2) step -= LEN;
    if (step < -LEN / 2) step += LEN;
    me.travelled += step;
    me.last = d;
    engine(s, held, 1);
    effects.drive(s, held.go && held.boost, dt);
    return s;
  }

  function driveRivals(dt) {
    const rank = place(), s = car.state;
    for (const r of racers) {
      if (r.player) continue;
      // Behind third: rivals ease off. In the lead: the chasers push harder.
      const band = rank > 3 ? 0.85 : rank === 1 && r.travelled < me.travelled ? 1.15 : 1;
      const want = state !== 'count' && r.frozen <= 0 ? r.pace * band * (r.spin > 0 ? 0.25 : 1) : 0;
      r.speed += THREE.MathUtils.clamp(want - r.speed, -80 * dt, 24 * dt);
      r.spin -= dt;
      r.frozen -= dt;
      r.travelled += r.speed * dt;
      r.vy -= 90 * dt;
      r.y = Math.max(0, r.y + r.vy * dt);
      if (!r.y) r.vy = 0;
      seat(r, dt);
      // Bumping is soft: both get nudged apart sideways.
      const p = r.mesh.position, gap = Math.hypot(p.x - s.x, p.z - s.z);
      if (gap < 9 && s.y < 4 && r.y < 4) {
        const push = (9 - gap) / (gap || 1);
        s.x += (s.x - p.x) * push * 0.5; s.z += (s.z - p.z) * push * 0.5;
        r.side = THREE.MathUtils.clamp(r.side + (r.side > 0 ? 1 : -1) * dt * 8, -HALF + 5, HALF - 5);
      }
    }
  }

  function finish() {
    state = 'podium';
    clock = 0; orbit = 0;
    const rank = place(), top = racers.slice(0, 3);
    hud.remove();
    countEl?.remove();
    document.body.classList.add('kart-podium');
    banner = el('kart-banner');
    banner.textContent = rank === 1 ? 'VICTORY! YOU FINISHED 1ST!' : `HOORAY! YOU FINISHED ${PLACES[rank - 1]}!`;
    document.body.append(banner);
    racers.forEach((r) => { if (r.mesh) r.mesh.visible = false; });
    car.group.visible = riders.driver.visible = false;
    studs = []; sparks = [];
    flare.visible = false;
    barriers.forEach((b) => { b.mesh.visible = false; b.target = null; });
    const stand = createKit();
    // Gold in the middle and highest, silver to the left, bronze to the right, seen from the start side.
    const steps = [[0, 12, 'yellow'], [14, 8, 'white'], [-14, 5, 'orange']];
    steps.forEach(([x, h, c], i) => {
      stand.brick(c, centre.x + x, 0, centre.z, 13, h, 18);
      for (let n = 0; n <= i; n++) stand.box('black', centre.x + x + (n - i / 2) * 2.4, h / 2 - 1.5, centre.z - 9.2, 1.2, 3, 0.4);
    });
    stand.build(podium);
    top.forEach((r, i) => {
      const m = model(r.type, r.paint);
      m.position.set(centre.x + steps[i][0], steps[i][1] + 0.3, centre.z);
      m.rotation.y = Math.PI;
      m.userData.base = m.position.y;
      podium.add(m);
    });
    confetti = Array.from({ length: 160 }, () => ({ x: centre.x + Math.random() * 70 - 35, y: 20 + Math.random() * 45, z: centre.z + Math.random() * 60 - 30, size: 1, spin: Math.random() * 6, c: RAINBOW[Math.floor(Math.random() * 6)] }));
    [523, 659, 784, 1047, 784, 1047].forEach((f, i) => note(f, i * 0.16, 0.18, 'triangle', 0.15));
    pop();
  }

  function celebrate(dt) {
    clock += dt;
    orbit += dt * 0.7;
    engine(null);
    actions.update(dt, car);
    const far = camera.aspect < 1 ? 118 : 74;   // a phone held upright needs to stand further off
    camera.position.set(centre.x - Math.sin(orbit) * far, far * 0.62, centre.z - Math.cos(orbit) * far);
    camera.lookAt(centre.x, 11, centre.z);
    podium.children.filter((o) => o.userData.base).forEach((m, i) => {
      m.position.y = m.userData.base + Math.abs(Math.sin(clock * (5 - i))) * (3 - i * 0.8);
    });
    if (Math.floor(clock / 2) !== Math.floor((clock - dt) / 2)) note([392, 494], 0, 0.3, 'square', 0.06);   // the winner's horn
    confetti.forEach((q) => { q.y -= 11 * dt; q.spin += dt * 5; if (q.y < 0.6) q.y += 55; });
    draw(sparkMesh, confetti);
    studMesh.count = 0;
    follow(centre);
    if (clock > 7 && state === 'podium') {
      state = 'done';
      const title = banner.textContent;
      banner.remove();
      showEnd({
        title,
        onAgain: start,
        onChoose: () => { stop(); onChoose(); },
        onRoam: stop,
      });
    }
  }

  function update(raw) {
    const dt = raw;
    car.group.visible = state === 'count' || state === 'race';
    if (!car.group.visible) return celebrate(dt);
    clock += dt;
    if (state === 'count') {
      const left = Math.ceil(3 - clock);
      if (left < shown && left > 0) {
        shown = left;
        say(String(left));
        note(70, 0, 0.5, 'sawtooth', 0.16, 190);   // engines rev
      }
      if (clock >= 3) {
        state = 'race';
        clock = 0;
        say('GO!');
        note(900, 0, 0.6, 'square', 0.09, 2200);   // launch whistle
      }
    } else if (countEl && clock > 0.9) { countEl.remove(); countEl = null; }
    cool = Math.max(0, cool - dt);
    actionButton.style.backgroundImage = cool ? `conic-gradient(rgba(15,23,42,.75) ${(cool / COOLDOWN) * 360}deg, transparent 0)` : '';

    const s = drivePlayer(dt);
    driveRivals(dt);
    tricks(dt);
    bits(dt);
    actions.update(dt, car);
    boosters.update(car, input.state.boost);
    riders.follow(car.group, s.type);

    for (const r of racers) if (!r.finished && r.travelled >= LAPS * LEN) r.finished = ++finishers;
    racers.sort((a, b) => (a.finished || 99) - (b.finished || 99) || b.travelled - a.travelled);
    const lap = THREE.MathUtils.clamp(Math.floor(me.travelled / LEN) + 1, 1, LAPS);
    const text = `<b>${PLACES[place() - 1]}</b><span>LAP ${lap}/${LAPS}</span>`;
    if (hud.innerHTML !== text) hud.innerHTML = text;

    views.lens();
    riders.driver.visible = !views.first;
    if (views.first) views.ride(car.group, s.type);
    else {
      const fx = Math.sin(s.heading), fz = Math.cos(s.heading);
      desired.set(s.x - fx * 52, s.y * 0.5 + 46, s.z - fz * 52);
      camera.position.lerp(desired, Math.min(1, raw * 4));
      camera.lookAt(s.x + fx * 10, s.y + 2, s.z + fz * 10);
    }
    effects.update(dt, camera);
    follow(car.group.position);
    if (me.finished) finish();
  }

  return {
    start, stop, update, ability, group,
    get active() { return !!state; },
  };
}
