// KART RACE: a single race, or a Grand Prix cup of three short races with points and a trophy, on
// our own circuits against five random rivals. Land vehicles only. The tracks sit far off the city
// map, so only the race is drawn while it runs.
import { MOMENTS } from '../fx/Voices.js';
import * as THREE from 'three';
import { createKit } from '../gfx/Kit.js';
import { createStudTexture, groundDetail } from '../gfx/Textures.js';
import { MODELS } from '../vehicle/Models.js';
import { FLIERS } from '../vehicle/Plane.js';
import { BOATS } from '../vehicle/Boats.js';
import { MONSTERS } from '../vehicle/MonsterJam.js';
import { note } from '../fx/Sound.js';
import { engine, pop, boom } from '../fx/Engine.js';
import { sizeOf } from '../vehicle/Scale.js';
import { showEnd, closeEnd } from '../fx/EndScreen.js';
import { drawRoad } from './DrawRoad.js';

const AT = { x: -14000, z: 0 };
const HALF = 19;            // half the road width
const COOLDOWN = 6;
const SAMPLES = 480;
const RAINBOW = [0xc91a09, 0xfe8a18, 0xf2cd37, 0x9bbf2a, 0x0055bf, 0x8a3fc0];
// Our own circuits, each from the start line driving +z first. centre: clear infield for the podium.
const TRACKS = [
  { shape: [[0, 0], [0, 90], [30, 160], [100, 175], [160, 130], [150, 55], [200, -10], [190, -100], [110, -140], [30, -110]], centre: [100, 10], ground: 0x3f9b3f, kerb: 'red', scenery: 'trees' },
  { shape: [[0, 0], [0, 100], [40, 165], [120, 160], [145, 100], [195, 65], [215, -10], [180, -90], [95, -105], [30, -70]], centre: [95, 20], ground: 0xd9bb7b, kerb: 'orange', scenery: 'cacti' },
  { shape: [[0, 0], [0, 80], [-35, 145], [10, 210], [100, 200], [135, 125], [110, 55], [155, -10], [135, -105], [45, -115]], centre: [65, 30], ground: 0xf4f4f4, kerb: 'blue', scenery: 'pines' },
];
const CUP = [0, 1, 2];
const POINTS = [6, 5, 4, 3, 2, 1];
const PAINTS = ['blue', 'yellow', 'green', 'orange', 'white', 'lime'];
const PACE = [30, 29, 28, 27, 26];
// Weight in a shove: monsters and trucks push cars about; the motorbike gets pushed.
const HEAVY = ['fire', 'garbage', 'digger', 'dozer', 'tipper', 'mixer', 'tanker', 'logger', 'flatbed', 'snowplough', 'tractor', 'bus', 'bendybus', 'firemonster', 'semi', 'fridge', 'bdouble', 'cattletrain', 'fueltrain', 'oretrain', 'graintrain', 'logtruck', 'cartransporter', 'lowloader'];
const weight = (type) => (MONSTERS.includes(type) ? 3 : HEAVY.includes(type) ? 2 : type === 'motorbike' ? 0.6 : 1);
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
#kart-banner { position: fixed; left: 76px; right: 76px; top: max(14px, env(safe-area-inset-top)); text-align: center; font: 900 clamp(26px, 7vw, 52px)/1.1 system-ui, sans-serif; color: #fff; text-shadow: 0 4px 0 #1B1D22; pointer-events: none; animation: kart-pop .5s ease-out; }
@keyframes kart-pop { from { transform: scale(2.2); opacity: 0; } }
#kart-pick, #kart-table { position: fixed; inset: 0; z-index: 30; display: flex; flex-direction: column; align-items: center; gap: 12px; padding: 16px; box-sizing: border-box; overflow: auto; touch-action: pan-y; background: rgba(15,23,42,.94); color: #fff; font: 800 18px/1.1 system-ui, sans-serif; text-align: center; }
#kart-table { background: rgba(15,23,42,.86); }
#kart-pick > :first-child, #kart-table > :first-child { margin-top: auto; }
#kart-pick > :last-child, #kart-table > :last-child { margin-bottom: auto; }
#kart-pick h2, #kart-table h2 { margin: 0; font: 900 28px/1.1 system-ui, sans-serif; }
#kart-pick button, #kart-table button { border: 0; border-radius: 18px; color: #fff; font: 800 18px/1.1 system-ui, sans-serif; cursor: pointer; flex: none; }
#kart-pick .modes { display: flex; flex-wrap: wrap; justify-content: center; gap: 16px; }
#kart-pick .modes button { width: 150px; height: 132px; background: #0055BF; }
#kart-pick .modes button + button { background: #B45309; }
#kart-pick .modes button + button + button { background: #287F46; }
#kart-pick svg { display: block; width: 72px; height: 64px; margin: 0 auto 8px; fill: none; stroke: #fff; stroke-width: 3; stroke-linejoin: round; }
#kart-pick .cars { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; max-width: 620px; }
#kart-pick .cars button { width: 80px; height: 80px; padding: 0; background: #334155; }
#kart-pick img { width: 100%; height: 100%; }
#kart-pick > button, #kart-table > button { min-width: 200px; min-height: 56px; background: #4A4F57; }
#kart-table > button { background: #287F46; font-size: 24px; }
#kart-table div { display: flex; align-items: center; gap: 12px; width: min(340px, 100%); height: 52px; flex: none; padding: 0 12px; box-sizing: border-box; border-radius: 14px; background: #334155; }
#kart-table div.me { background: #00B8C4; color: #0F172A; }
#kart-table div img { width: 52px; height: 48px; }
#kart-table div b { margin-left: auto; font-size: 24px; }
@media (max-height: 520px) {
  #kart-pick, #kart-table { gap: 6px; padding: 8px; }
  #kart-pick .cars { max-width: 820px; gap: 6px; }
  #kart-pick .cars button { width: 72px; height: 72px; }
  #kart-table div { height: 40px; } #kart-table div img { width: 40px; height: 38px; }
  #kart-pick > button, #kart-table > button { min-height: 44px; }
}
body.kart #gold, body.kart #mission, body.kart #replay { display: none; }
body.kart-podium #controls { display: none; }
`;

export function createKart(scene, { car, effects, camera, actions, views, follow, riders, boosters, input, renderer, environment, paintOf, onStart, onChoose, onExit, rival = () => null, waitFor = () => false, onBegin = () => {} }) {
  const group = new THREE.Group();
  group.visible = false;
  scene.add(group);
  document.head.append(Object.assign(document.createElement('style'), { textContent: CSS }));

  // ---- the tracks ----
  function buildTrack({ shape, centre, ground, kerb, scenery }) {
    const root = new THREE.Group();
    const curve = new THREE.CatmullRomCurve3(shape.map(([x, z]) => new THREE.Vector3(AT.x + x * 1.25, 0, AT.z + z * 1.25)), true);
    const pts = curve.getSpacedPoints(SAMPLES).slice(0, SAMPLES);
    const tan = pts.map((p, i) => pts[(i + 1) % SAMPLES].clone().sub(pts[(i + SAMPLES - 1) % SAMPLES]).normalize());
    const len = curve.getLength(), stride = len / SAMPLES;
    const round = (d) => ((d % len) + len) % len;
    // Point d units round the lap, side units to the left.
    function point(d, side = 0, out = new THREE.Vector3()) {
      const f = round(d) / stride, i = Math.floor(f) % SAMPLES, j = (i + 1) % SAMPLES, t = f - Math.floor(f);
      out.lerpVectors(pts[i], pts[j], t);
      out.x += tan[i].z * side;
      out.z -= tan[i].x * side;
      return out;
    }
    const heading = (d) => { const t = tan[Math.floor(round(d) / stride) % SAMPLES]; return Math.atan2(t.x, t.z); };

    const tex = createStudTexture(ground);
    tex.repeat.set(400, 400);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), groundDetail(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75 })));
    floor.rotation.x = -Math.PI / 2;
    const mid = new THREE.Box3().setFromPoints(pts).getCenter(new THREE.Vector3());
    floor.position.set(mid.x, -0.05, mid.z);
    floor.receiveShadow = true;
    root.add(floor);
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
    const tarmac = new THREE.Mesh(road, groundDetail(new THREE.MeshStandardMaterial({ color: 0x666c74, roughness: 0.6 }), 0.16, 0.3));
    tarmac.receiveShadow = true;
    root.add(tarmac);
    const kit = createKit();
    for (let i = 0; i < SAMPLES; i += 3) {
      for (const s of [HALF + 1.6, -HALF - 1.6]) {
        const p = point(i * stride, s);
        if (pts.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < HALF)) continue;
        kit.brick(i % 6 ? 'white' : kerb, p.x, 0, p.z, 2.6, 1.6, 2.6);
      }
      if (i % 12 === 0) { const p = point(i * stride); kit.box('white', p.x, 0.17, p.z, 0.8, 0.1, 5, 0, heading(i * stride)); }
    }
    // Start line and gate.
    for (let i = 0; i < 18; i++) for (let j = 0; j < 2; j++) {
      kit.box((i + j) % 2 ? 'black' : 'white', AT.x - 17 + i * 2, 0.2, AT.z + j * 2, 2, 0.1, 2);
      kit.box((i + j) % 2 ? 'black' : 'white', AT.x - 17 + i * 2, 30 + j * 2, AT.z + 1, 2, 2, 1);
    }
    for (const s of [-HALF - 4, HALF + 4]) for (let h = 0; h < 17; h++) kit.brick(h % 2 ? 'white' : kerb, AT.x + s, h * 2, AT.z + 1, 3, 2, 3);
    // Scenery well clear of the road.
    for (let i = 8; i < SAMPLES; i += 20) {
      for (const s of [HALF + 16, -HALF - 16]) {
        const p = point(i * stride, s);
        if (pts.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < HALF + 9)) continue;
        if (scenery === 'cacti') {
          kit.brick('green', p.x, 0, p.z, 2.4, 11, 2.4);
          [[-2.6, 4], [2.6, 6]].forEach(([dx, y]) => { kit.box('green', p.x + dx * 0.7, y, p.z, 2.6, 1.6, 1.8); kit.brick('green', p.x + dx, y, p.z, 1.8, 4.5, 1.8); });
        } else {
          kit.cyl('brown', p.x, 3, p.z, 0.9, 6);
          const tiers = scenery === 'pines' ? [[5, 8, 'green'], [7, 6, 'green'], [9, 4, 'white'], [11, 2, 'white']] : [[5, 7, 'green'], [7, 5, 'green'], [9, 3, 'green']];
          tiers.forEach(([y, w, c]) => kit.brick(c, p.x, y, p.z, w, 1.8, w));
        }
      }
    }
    kit.build(root);
    root.traverse((o) => { o.userData.debris = true; });
    group.add(root);
    return { root, pts, tan, len, stride, round, point, heading, centre: new THREE.Vector3(AT.x + centre[0] * 1.25, 0, AT.z + centre[1] * 1.25) };
  }
  const built = [];
  let track = null;
  function useTrack(n) {
    if (drawn) drawn.root.visible = false;
    built.forEach((t) => { t.root.visible = false; });
    track = built[n] || (built[n] = buildTrack(TRACKS[n]));
    track.root.visible = true;
  }
  // A drawn road: built when drawn, and the one before is thrown away.
  let drawn = null, drawnShape = null;
  function useDrawn(shape) {
    built.forEach((t) => { t.root.visible = false; });
    if (shape !== drawnShape) {
      if (drawn) {
        drawn.root.removeFromParent();
        drawn.root.children.slice(0, 2).forEach((m) => { m.material.map?.dispose(); m.material.dispose(); m.geometry.dispose(); });
      }
      drawnShape = shape;
      drawn = buildTrack({ shape, centre: clearSpot(shape), ground: 0x3f9b3f, kerb: 'red', scenery: 'trees' });
    }
    drawn.root.visible = true;
    track = drawn;
  }
  // The podium needs a patch of grass: the one clear of the road that is closest to the middle.
  function clearSpot(shape) {
    const line = new THREE.CatmullRomCurve3(shape.map(([x, z]) => new THREE.Vector3(x, 0, z)), true).getSpacedPoints(160);
    const mid = new THREE.Box3().setFromPoints(line).getCenter(new THREE.Vector3());
    let best = [mid.x, mid.z], score = -Infinity;
    for (let x = mid.x - 220; x <= mid.x + 220; x += 20) {
      for (let z = mid.z - 220; z <= mid.z + 220; z += 20) {
        const clear = Math.min(...line.map((p) => Math.hypot(p.x - x, p.z - z)));
        const value = Math.min(clear, 45) * 100 - Math.hypot(x - mid.x, z - mid.z);
        if (value > score) { score = value; best = [x, z]; }
      }
    }
    return best;
  }
  useTrack(0);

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

  // ---- vehicles: the land ones from the garage, whatever is added there later ----
  const land = () => [...document.querySelectorAll('#garage [data-car]')].map((b) => b.dataset.car).filter((t) => MODELS[t] && !FLIERS[t] && !BOATS[t]);
  const cache = new Map();
  // Racing sizes: nothing bigger than it was drawn or longer than LONGEST, so the grid never overlaps.
  const LONGEST = 17, sizes = new Map();
  function raceSize(type) {
    if (!sizes.has(type)) {
      const g = new THREE.Group(), kit = createKit();
      MODELS[type](kit, undefined, g);
      kit.build(g);
      const length = new THREE.Box3().setFromObject(g).getSize(new THREE.Vector3()).z;
      sizes.set(type, Math.min(1, sizeOf(type), LONGEST / length));
    }
    return sizes.get(type);
  }
  function model(type, paint) {
    const key = `${type} ${paint}`;
    if (!cache.has(key)) {
      const g = new THREE.Group(), kit = createKit();
      MODELS[type](kit, paint, g);
      kit.build(g);
      g.scale.setScalar(raceSize(type));
      cache.set(key, g);
    }
    return cache.get(key).clone();
  }

  // A small picture of a vehicle, for the choice screen and the cup table. Drawn once each.
  const pictures = new Map();
  let studio = null;
  function picture(type, paint) {
    const key = `${type} ${paint}`;
    if (pictures.has(key)) return pictures.get(key);
    const SIZE = 128;
    if (!studio) {
      const room = new THREE.Scene(), light = new THREE.DirectionalLight(0xffffff, 2);
      light.position.set(-3, 5, 4);
      room.add(new THREE.HemisphereLight(0xdcebff, 0x8a7a68, 1.4), light);
      room.environment = environment;
      const rt = new THREE.WebGLRenderTarget(SIZE, SIZE);
      rt.texture.colorSpace = THREE.SRGBColorSpace;
      studio = { room, rt, eye: new THREE.PerspectiveCamera(30, 1, 1, 500), data: new Uint8Array(SIZE * SIZE * 4) };
    }
    const { room, rt, eye, data } = studio;
    const m = model(type, paint);
    room.add(m);
    const box = new THREE.Box3().setFromObject(m), mid = box.getCenter(new THREE.Vector3()), span = box.getSize(tmp).length();
    eye.position.set(mid.x + span * 1.15, mid.y + span * 0.8, mid.z + span * 1.3);
    eye.lookAt(mid);
    const was = renderer.getRenderTarget(), alpha = renderer.getClearAlpha();
    renderer.setClearAlpha(0);
    renderer.setRenderTarget(rt);
    renderer.clear();
    renderer.render(room, eye);
    renderer.readRenderTargetPixels(rt, 0, 0, SIZE, SIZE, data);
    renderer.setRenderTarget(was);
    renderer.setClearAlpha(alpha);
    room.remove(m);
    const canvas = Object.assign(document.createElement('canvas'), { width: SIZE, height: SIZE });
    const g = canvas.getContext('2d'), image = g.createImageData(SIZE, SIZE);
    for (let y = 0; y < SIZE; y++) image.data.set(data.subarray((SIZE - 1 - y) * SIZE * 4, (SIZE - y) * SIZE * 4), y * SIZE * 4);
    g.putImageData(image, 0, 0);
    const url = canvas.toDataURL();
    pictures.set(key, url);
    return url;
  }

  // ---- screen ----
  const el = (id) => Object.assign(document.createElement('div'), { id });
  const hud = el('kart-hud');
  let countEl = null, banner = null;
  const actionButton = document.querySelector('[data-action="action"]');

  let state = null;   // 'count' | 'race' | 'podium' | 'done'
  let racers = [], me = null, cup = null, laps = 3, sheet = null, chosen = null, clock = 0, cool = 0, shown = 0, lane = 5, held0 = 0, trackNo = 0, nitro = 0, slam = false, seek = null, back = null, own = null, finishers = 0;
  const podium = new THREE.Group();
  group.add(podium);
  let confetti = [], orbit = 0;
  const desired = new THREE.Vector3(), tmp = new THREE.Vector3();

  function clear() {
    closeEnd();
    sheet?.remove();
    sheet = null;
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

  // ---- choosing ----
  const button = (parent, html, pick) => {
    const b = document.createElement('button');
    b.innerHTML = html;
    b.addEventListener('click', pick);
    parent.append(b);
    return b;
  };
  let picker = null;
  const closePicker = () => { picker?.remove(); picker = null; };
  function open(title) {
    closePicker();
    picker = el('kart-pick');
    picker.innerHTML = `<h2>${title}</h2>`;
    document.body.append(picker);
    return picker;
  }
  const FLAG = '<svg viewBox="0 0 48 48"><path d="M10 44V6h30l-6 10 6 10H10"/><path fill="#fff" d="M10 6h8v10h-8zM26 6h8v10h-8zM18 16h8v10h-8z"/></svg>';
  const CUPS = '<svg viewBox="0 0 48 48"><path fill="#F2CD37" d="M14 6h20v12a10 10 0 0 1-20 0z"/><path d="M14 9H6c0 8 3 11 9 11M34 9h8c0 8-3 11-9 11M24 28v9M15 43h18v-6H15z"/></svg>';
  const PENCIL = '<svg viewBox="0 0 48 48"><path fill="#F2CD37" d="M8 40l3-11L32 8l8 8-21 21z"/><path d="M28 12l8 8M22 44c8 0 8-6 20-4"/></svg>';
  function choose() {
    const box = open('KART RACE'), modes = document.createElement('div');
    modes.className = 'modes';
    box.append(modes);
    button(modes, `${FLAG}ONE RACE`, () => pickCar(false));
    button(modes, `${CUPS}GRAND PRIX`, () => pickCar(true));
    button(modes, `${PENCIL}DRAW A ROAD`, () => drawRoad(open('DRAW A ROAD'), (shape) => pickCar(false, shape), choose));
    button(box, 'BACK', closePicker);
  }
  // Planes and boats leave their wings at home: pick something with wheels from the pictures.
  function pickCar(grand, shape) {
    const now = state ? own : car.state.type;
    chosen = null;
    if (!FLIERS[now] && !BOATS[now]) return begin(grand, undefined, shape);
    const box = open('PICK YOUR RACER'), cars = document.createElement('div');
    cars.className = 'cars';
    box.append(cars);
    for (const type of land()) {
      button(cars, `<img alt="${type}" src="${picture(type, paintOf(type))}">`, () => { chosen = type; begin(grand, undefined, shape); }).setAttribute('aria-label', type);
    }
    button(box, 'BACK', closePicker);
  }

  // Five different land vehicles, drawn afresh each time.
  function draw5(type) {
    const list = land().filter((t) => t !== type && t !== 'custom');
    for (let i = list.length - 1; i > 0; i--) {
      const k = Math.floor(Math.random() * (i + 1));
      [list[i], list[k]] = [list[k], list[i]];
    }
    return list.slice(0, 5).map((t, i) => ({ type: t, paint: t === 'red' ? PAINTS[Math.floor(Math.random() * PAINTS.length)] : undefined, pace: PACE[i], points: 0 }));
  }

  // Two players: `join` is the track the other one is already lined up on.
  function begin(grand, join, shape) {
    closePicker();
    onStart();
    if (!state) {
      const s = car.state;
      back = { x: s.x, z: s.z, heading: s.heading };
      own = s.type;
    }
    const type = chosen || (FLIERS[own] || BOATS[own] ? 'red' : own);
    cup = { grand, shape, type, race: 0, rivals: draw5(type), me: { points: 0 } };
    lane = join === undefined ? 5 : 4;   // side by side on the back row
    // A drawn road gets a number no other device shares.
    trackNo = shape ? -1 - Math.random() : join ?? (grand ? CUP[0] : Math.floor(Math.random() * TRACKS.length));
    if (shape) useDrawn(shape);
    else useTrack(trackNo);
    grid();
    held0 = performance.now();
    if (!shape) onBegin(trackNo, join !== undefined);
  }

  // Line everyone up for the next race.
  function grid() {
    clear();
    finishers = 0;
    const { type } = cup;
    laps = cup.grand || track.len > 950 ? 2 : 3;
    document.body.classList.add('kart');
    document.body.classList.remove('boating');
    car.setType(type, paintOf(type));
    car.state.size = car.group.userData.base = raceSize(type);
    car.group.scale.setScalar(car.state.size);
    group.visible = true;
    // Two columns, three rows; the player starts at the back.
    const slot = (i) => ({ d: -12 - Math.floor(i / 2) * 18, side: i % 2 ? -8 : 8 });
    racers = cup.rivals.map((entry, i) => {
      const r = { entry, type: entry.type, paint: entry.paint, ...slot(i === lane ? 5 : i), travelled: slot(i).d, lane: slot(i).side, shove: 0, pace: entry.pace, speed: 0, spin: 0, frozen: 0, y: 0, vy: 0, finished: 0, mesh: model(entry.type, entry.paint) };
      group.add(r.mesh);
      return r;
    });
    const p = slot(lane);
    me = { entry: cup.me, type, paint: paintOf(type), player: true, side: p.side, travelled: p.d, last: track.round(p.d), finished: 0 };
    racers.push(me);
    const spot = track.point(p.d, p.side);
    car.place(spot.x, spot.z, track.heading(p.d));
    racers.forEach((r) => r !== me && seat(r, 0));
    camera.position.set(spot.x - Math.sin(car.state.heading) * 52, 46, spot.z - Math.cos(car.state.heading) * 52);
    state = 'count';
    clock = 0; cool = 0; shown = 4; nitro = 0; slam = false;
    actionButton.textContent = trick(type)[1];
    document.getElementById('controls').classList.remove('armed');
    hud.innerHTML = hud.said = '';
    document.body.append(hud);
  }

  // Points so far; the player wins a tie.
  const standings = () => [cup.me, ...cup.rivals].sort((a, b) => b.points - a.points || (a === cup.me ? -1 : b === cup.me ? 1 : 0));

  // After each cup race: who is where, as pictures and points.
  function table() {
    state = 'table';
    racers.forEach((r, i) => { r.entry.points += POINTS[i]; });
    const rank = place();
    hud.remove();
    countEl?.remove();
    engine(null);
    actionButton.style.backgroundImage = '';
    sheet = el('kart-table');
    sheet.innerHTML = `<h2>YOU CAME ${PLACES[rank - 1]}!</h2>`;
    for (const entry of standings()) {
      const mine = entry === cup.me, row = document.createElement('div');
      const type = mine ? cup.type : entry.type;
      row.className = mine ? 'me' : '';
      row.innerHTML = `<img alt="${type}" src="${picture(type, mine ? paintOf(type) : entry.paint)}">${mine ? '<span>YOU</span>' : ''}<b>${entry.points}</b>`;
      sheet.append(row);
    }
    const born = performance.now();
    button(sheet, 'NEXT RACE', () => {
      if (performance.now() - born < 700) return;   // a thumb still on GO does not skip it
      trackNo = CUP[++cup.race];
      useTrack(trackNo);
      grid();
    });
    document.body.append(sheet);
    pop();
  }

  function stop() {
    closePicker();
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
    track.point(r.travelled, r.side, r.mesh.position);
    r.mesh.position.y = 0.2 + r.y;
    r.mesh.rotation.y = track.heading(r.travelled) + (r.spin > 0 ? (1 - r.spin / 1.5) * Math.PI * 2 : 0);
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
    // A player who is behind gets the same help, as long as GO is held.
    const help = held.go && !held.back && s.speed > 20 ? catchUp(me) : 1;
    if (help > 1 && nitro <= 0) Object.assign(s, { padSpeed: (held.boost ? 52 : 34) * help, padTimer: 0.1 });
    car.update(dt, held, { colliders: [], groundAt: () => 0 });
    if (state === 'count') s.speed = 0;
    // Nearest point of the track, searched round where the car was.
    let best = 0, near = Infinity;
    const { pts, tan, len: LEN, stride: STEP } = track;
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
    const d = track.round(best * STEP + along);
    let step = d - me.last;
    if (step > LEN / 2) step -= LEN;
    if (step < -LEN / 2) step += LEN;
    me.travelled += step;
    me.last = d;
    me.side = THREE.MathUtils.clamp(side, -HALF + 4, HALF - 4);
    engine(s, held, 1);
    effects.drive(s, held.go && held.boost, dt);
    return s;
  }

  // The other player takes over one rival's car for as long as they are on this track.
  function meet() {
    const them = rival(), seated = racers.find((r) => r.remote);
    if (!them || them.track !== trackNo) { if (seated) seated.remote = false; return; }
    if (seated) return;
    const r = racers.find((o) => !o.player);
    r.mesh.removeFromParent();
    r.type = r.entry.type = them.type;
    r.paint = r.entry.paint = them.paint;
    r.mesh = model(r.type, r.paint);
    group.add(r.mesh);
    Object.assign(r, { remote: true, travelled: them.travelled, side: them.side });
  }

  function driveRivals(dt) {
    meet();
    const rank = place(), s = car.state;
    for (const r of racers) {
      if (r.player) continue;
      if (r.remote) {
        const them = rival(), k = Math.min(1, dt * 10);
        r.travelled += (them.travelled - r.travelled) * k;
        r.side += (them.side - r.side) * k;
        r.y = them.y;
        seat(r, dt);
        continue;
      }
      // Catch-up: the further behind the leader, the quicker. Player behind third: the rivals ahead
      // ease off. Player in the lead: the chasers push harder.
      const behind = r.travelled < me.travelled;
      const band = rank > 3 && !behind ? 0.85 : Math.max(rank === 1 ? 1.15 : 1, catchUp(r));
      const want = state !== 'count' && r.frozen <= 0 ? r.pace * band * (r.spin > 0 ? 0.25 : 1) : 0;
      r.speed += THREE.MathUtils.clamp(want - r.speed, -80 * dt, 24 * dt);
      r.spin -= dt;
      r.frozen -= dt;
      r.travelled += r.speed * dt;
      r.vy -= 90 * dt;
      r.y = Math.max(0, r.y + r.vy * dt);
      if (!r.y) r.vy = 0;
      // A shove slides it across the road, then it eases back to its own lane.
      r.side += r.shove * dt + (r.lane - r.side) * Math.min(1, dt * 0.5);
      r.shove *= Math.max(0, 1 - dt * 5);
      r.side = THREE.MathUtils.clamp(r.side, -HALF + 5, HALF - 5);
      seat(r, dt);
    }
    bump(s);
  }

  // 1 for the leader, rising to 1.15 for a driver a long way back.
  const catchUp = (r) => 1 + Math.min(0.15, Math.max(0, Math.max(...racers.map((o) => o.travelled)) - r.travelled - 20) / 500);

  // Cars that touch push each other apart sideways, the heavier one giving less. Nobody is slowed.
  let thud = 0;
  function bump(s) {
    for (let i = 0; i < racers.length; i++) {
      for (let j = i + 1; j < racers.length; j++) {
        const a = racers[i], b = racers[j];
        let ahead = (a.travelled - b.travelled) % track.len;
        if (ahead > track.len / 2) ahead -= track.len;
        if (ahead < -track.len / 2) ahead += track.len;
        const across = a.side - b.side, overlap = 9.5 - Math.abs(across);
        if (Math.abs(ahead) > 14 || overlap <= 0 || (a.y || 0) > 4 || (b.y || 0) > 4 || (a.player || b.player) && s.y > 4) continue;
        const way = across >= 0 ? 1 : -1, wa = weight(a.type), wb = weight(b.type);
        shift(a, way * overlap * wb / (wa + wb), s);
        shift(b, -way * overlap * wa / (wa + wb), s);
        if ((a.player || b.player) && thud <= 0 && overlap > 1) { thud = 0.5; note(150, 0, 0.12, 'square', 0.1, 60); }
      }
    }
  }
  function shift(r, by, s) {
    if (r.remote) return;   // their own device moves them
    if (!r.player) { r.shove += by * 6; return; }
    const t = track.tan[Math.floor(r.last / track.stride) % SAMPLES];
    const to = THREE.MathUtils.clamp(r.side + by * 0.5, -HALF + 4, HALF - 4) - r.side;
    r.side += to;
    s.x += t.z * to; s.z -= t.x * to;
    car.group.position.x = s.x; car.group.position.z = s.z;
  }

  function finish() {
    const last = cup.grand && cup.race === CUP.length - 1;
    if (cup.grand && !last) return table();
    let rank = place(), top = racers.slice(0, 3);
    if (last) {   // the cup podium goes by points over all the races
      racers.forEach((r, i) => { r.entry.points += POINTS[i]; });
      const order = standings().map((e) => racers.find((r) => r.entry === e));
      rank = order.indexOf(me) + 1;
      top = order.slice(0, 3);
    }
    state = 'podium';
    clock = 0; orbit = 0;
    const centre = track.centre;
    hud.remove();
    countEl?.remove();
    document.body.classList.add('kart-podium');
    banner = el('kart-banner');
    banner.textContent = cup.grand
      ? (rank === 1 ? 'YOU WON THE CUP!' : `GREAT RACING! YOU CAME ${PLACES[rank - 1]}!`)
      : (rank === 1 ? 'VICTORY! YOU FINISHED 1ST!' : `HOORAY! YOU FINISHED ${PLACES[rank - 1]}!`);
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
    if (last) {   // a gold cup in front of the winner
      const z = centre.z - 17;
      stand.box('yellow', centre.x, 0, z, 6, 1.4, 6);
      stand.cyl('yellow', centre.x, 4, z, 1, 5.5);
      stand.cyl('yellow', centre.x, 9.5, z, 4, 6);
      [-5, 5].forEach((dx) => stand.box('yellow', centre.x + dx, 8, z, 1.2, 4, 1.2));
    }
    stand.build(podium);
    top.forEach((r, i) => {
      const m = model(r.type, r.paint);
      m.position.set(centre.x + steps[i][0], steps[i][1] + 0.3, centre.z);
      m.rotation.y = Math.PI;
      m.userData.base = m.position.y;
      podium.add(m);
    });
    confetti = Array.from({ length: 160 }, () => ({ x: centre.x + Math.random() * 70 - 35, y: 20 + Math.random() * 45, z: centre.z + Math.random() * 60 - 30, size: 1, spin: Math.random() * 6, c: RAINBOW[Math.floor(Math.random() * 6)] }));
    MOMENTS.fanfare(0.35);
    pop();
  }

  function celebrate(dt) {
    clock += dt;
    orbit += dt * 0.7;
    const centre = track.centre;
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
        onAgain: () => begin(cup.grand, undefined, cup.shape),
        onChoose: () => { stop(); onChoose(); },
        onRoam: stop,
      });
    }
  }

  function update(raw) {
    const dt = raw;
    if (state === 'table') return engine(null);
    car.group.visible = state === 'count' || state === 'race';
    if (!car.group.visible) return celebrate(dt);
    clock += dt;
    if (state === 'count' && !cup.shape && waitFor(trackNo) && performance.now() - held0 < 20000) clock = 0;   // hold the start for them
    if (state === 'count') {
      const left = Math.ceil(3 - clock);
      if (left < shown && left > 0) {
        shown = left;
        say(String(left));
        MOMENTS.rev(0.4, 1 + (3 - left) * 0.12);   // engines rev
      }
      if (clock >= 3) {
        state = 'race';
        clock = 0;
        say('GO!');
        MOMENTS.go(0.3);   // launch whistle
      }
    } else if (countEl && clock > 0.9) { countEl.remove(); countEl = null; }
    cool = Math.max(0, cool - dt * (place() > 3 ? 1.6 : 1));   // tricks come back sooner at the back
    thud -= dt;
    actionButton.style.backgroundImage = cool ? `conic-gradient(rgba(15,23,42,.75) ${(cool / COOLDOWN) * 360}deg, transparent 0)` : '';

    const s = drivePlayer(dt);
    driveRivals(dt);
    tricks(dt);
    bits(dt);
    actions.update(dt, car);
    boosters.update(car, input.state.boost);
    riders.follow(car.group, s.type);

    for (const r of racers) if (!r.finished && r.travelled >= laps * track.len) r.finished = ++finishers;
    racers.sort((a, b) => (a.finished || 99) - (b.finished || 99) || b.travelled - a.travelled);
    const lap = THREE.MathUtils.clamp(Math.floor(me.travelled / track.len) + 1, 1, laps);
    const text = `<b>${PLACES[place() - 1]}</b><span>LAP ${lap}/${laps}</span>`;
    if (hud.said !== text) hud.innerHTML = hud.said = text;   // compare strings: reading innerHTML back is work every frame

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
    choose, stop, update, ability, group,
    join: (n) => { stop(); onStart(); chosen = null; begin(false, n); },
    // Where this player is in the race, for the other device.
    get seat() { return state && me ? { track: trackNo, type: me.type, paint: me.paint, travelled: me.travelled, side: me.side, y: car.state.y } : null; },
    get active() { return !!state; },
    get picking() { return !!picker; },
  };
}
