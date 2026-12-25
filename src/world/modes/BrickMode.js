import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { note } from '../../fx/Sound.js';
import { showEnd, closeEnd, endOpen } from '../../fx/EndScreen.js';

// Brick building: snap pieces onto a baseplate, freely or following a picture guide (a glowing
// ghost shows where the next piece goes). It has its own little scene, so the city is neither
// updated nor drawn while it is open. A piece is [type, colour, x, z, turned]; its height comes
// from whatever is already underneath.

const SIZE = 10, TALL = 1.2, MAX = 160, SAVE = 'legoCity_bricks';
const COLOURS = [0xc91a09, 0x0055bf, 0xf2cd37, 0x287f46, 0xf4f4f4, 0xfe8a18, 0x8a5a2b, 0x2b2f38];
const [RED, BLUE, YELLOW, GREEN, WHITE, ORANGE, BROWN, BLACK] = COLOURS.keys();
// w and d are studs, h is brick heights.
const PIECES = {
  b22: { w: 2, d: 2, h: 1 }, b24: { w: 4, d: 2, h: 1 }, b14: { w: 4, d: 1, h: 1 }, b12: { w: 2, d: 1, h: 1 }, b11: { w: 1, d: 1, h: 1 },
  door: { w: 2, d: 1, h: 3 }, window: { w: 2, d: 1, h: 2 }, roof: { w: 4, d: 4, h: 2 }, cone: { w: 2, d: 2, h: 2 }, tree: { w: 2, d: 2, h: 3 }, flag: { w: 1, d: 1, h: 2 },
};
const TYPES = Object.keys(PIECES);

// The shapes, as [geometry, colour or null for the chosen colour], sitting on y 0, centred on x and z.
const box = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z);
const stud = (x, y, z) => new THREE.CylinderGeometry(0.3, 0.3, 0.22, 10).translate(x, y + 0.11, z);
function studs(w, d, y) {
  const list = [];
  for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) list.push(stud(i - (w - 1) / 2, y, j - (d - 1) / 2));
  return list;
}
function shape(type) {
  const { w, d, h } = PIECES[type], top = h * TALL;
  if (type === 'door') return [[box(1.96, top, 0.7), null], [box(1.4, top - 0.6, 0.86), 0x8a5a2b], [box(0.22, 0.22, 1, 0.45, 1.6), 0xf2cd37], ...studs(w, d, top).map((g) => [g, null])];
  if (type === 'window') return [[box(1.96, 0.3, 0.96), null], [box(1.96, 0.3, 0.96, 0, top - 0.3), null], [box(0.28, top - 0.6, 0.96, -0.84, 0.3), null], [box(0.28, top - 0.6, 0.96, 0.84, 0.3), null],
    [box(1.4, top - 0.6, 0.3, 0, 0.3), 0x7fd0ff], [box(0.12, top - 0.6, 0.4, 0, 0.3), 0xf4f4f4], ...studs(w, d, top).map((g) => [g, null])];
  if (type === 'roof') {
    const side = new THREE.Shape([[-2.2, 0], [2.2, 0], [0, top]].map(([x, y]) => new THREE.Vector2(x, y)));
    return [[new THREE.ExtrudeGeometry(side, { depth: 4.2, bevelEnabled: false }).translate(0, 0, -2.1), null]];
  }
  if (type === 'cone') return [[new THREE.ConeGeometry(1.5, top, 4).rotateY(Math.PI / 4).translate(0, top / 2, 0), null]];
  if (type === 'tree') return [[box(0.6, 1.2, 0.6), 0x8a5a2b], [new THREE.ConeGeometry(1.3, 2, 10).translate(0, 2, 0), 0x287f46], [new THREE.ConeGeometry(0.95, 1.6, 10).translate(0, 3, 0), 0x35a35a]];
  if (type === 'flag') return [[box(0.16, top, 0.16), 0x2b2f38], [box(0.9, 0.7, 0.1, 0.5, top - 0.7), null]];
  return [[box(w - 0.04, top - 0.04, d - 0.04), null], ...studs(w, d, top - 0.04).map((g) => [g, null])];
}

// Where each piece of a list comes to rest.
function footprint([type, , x, z, turned]) {
  const { w, d, h } = PIECES[type];
  return { x, z, w: turned ? d : w, d: turned ? w : d, h };
}
function rest(list, piece) {
  const a = footprint(piece);
  return list.reduce((y, p) => (p.x < a.x + a.w && a.x < p.x + p.w && p.z < a.z + a.d && a.z < p.z + p.d ? Math.max(y, p.y + p.h) : y), 0);
}
function stack(pieces) {
  const list = [];
  pieces.forEach((p) => list.push({ ...footprint(p), y: rest(list, p), piece: p }));
  return list;
}

// The guided builds, in the order the pieces go on. The front is the high-z side.
const walls = (colour) => [['door', colour, 4, 6, 0], ['b14', colour, 3, 3, 0], ['b12', colour, 3, 4, 1], ['b12', colour, 6, 4, 1], ['b11', colour, 3, 6, 0], ['b11', colour, 6, 6, 0],
  ['b14', colour, 3, 3, 0], ['window', BLUE, 3, 4, 1], ['window', BLUE, 6, 4, 1], ['b11', colour, 3, 6, 0], ['b11', colour, 6, 6, 0],
  ['b14', colour, 3, 3, 0], ['b11', colour, 3, 6, 0], ['b11', colour, 6, 6, 0]];
const PLANS = {
  HOUSE: [...walls(YELLOW), ['roof', RED, 3, 3, 0], ['tree', GREEN, 0, 6, 0], ['tree', GREEN, 8, 6, 0]],
  TOWER: [['b24', BLACK, 3, 3, 0], ['b24', BLACK, 3, 5, 0], ['b22', RED, 4, 4, 0], ['b22', WHITE, 4, 4, 0], ['b22', RED, 4, 4, 0], ['b22', WHITE, 4, 4, 0],
    ['window', BLUE, 4, 4, 0], ['window', BLUE, 4, 5, 0], ['b22', RED, 4, 4, 0], ['b22', WHITE, 4, 4, 0], ['cone', BLUE, 4, 4, 0], ['flag', RED, 4, 4, 0]],
  CASTLE: [...[1, 7].flatMap((x) => Array.from({ length: 4 }, () => ['b22', WHITE, x, 5, 0])),
    ['door', BROWN, 4, 6, 0], ['b11', WHITE, 3, 6, 0], ['b11', WHITE, 6, 6, 0], ['b11', WHITE, 3, 6, 0], ['b11', WHITE, 6, 6, 0], ['b11', WHITE, 3, 6, 0], ['b11', WHITE, 6, 6, 0],
    ['b14', WHITE, 3, 6, 0], ['b11', WHITE, 3, 6, 0], ['b11', WHITE, 6, 6, 0], ['cone', RED, 1, 5, 0], ['cone', RED, 7, 5, 0], ['flag', YELLOW, 1, 5, 0], ['flag', YELLOW, 7, 5, 0]],
  ROCKET: [['b11', RED, 3, 3, 0], ['b11', RED, 6, 3, 0], ['b11', RED, 3, 6, 0], ['b11', RED, 6, 6, 0], ['b24', WHITE, 3, 3, 0], ['b24', WHITE, 3, 5, 0],
    ['b22', WHITE, 4, 4, 0], ['b22', RED, 4, 4, 0], ['window', BLUE, 4, 4, 0], ['window', BLUE, 4, 5, 0], ['b22', WHITE, 4, 4, 0], ['cone', RED, 4, 4, 0]],
};

// A flat picture of some pieces, seen from the front corner, for the buttons.
function picture(pieces, size = 120) {
  const canvas = Object.assign(document.createElement('canvas'), { width: size, height: size });
  const g = canvas.getContext('2d');
  const list = stack(pieces).sort((a, b) => (a.y - b.y) || (a.x + a.z) - (b.x + b.z));
  const flat = (x, y, z) => [(x - z) * 0.87, (x + z) * 0.5 - y * TALL];
  const all = list.flatMap((p) => [0, p.w].flatMap((i) => [0, p.d].flatMap((j) => [0, p.h].map((k) => flat(p.x + i, p.y + k, p.z + j)))));
  const xs = all.map((a) => a[0]), ys = all.map((a) => a[1]);
  const scale = (size - 8) / Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
  g.translate(size / 2, size / 2);
  g.scale(scale, scale);
  g.translate(-(Math.min(...xs) + Math.max(...xs)) / 2, -(Math.min(...ys) + Math.max(...ys)) / 2);
  const face = (points, colour, light) => {
    g.beginPath();
    points.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...flat(...p)));
    g.closePath();
    g.fillStyle = `#${new THREE.Color(colour).multiplyScalar(light).getHexString()}`;
    g.fill();
    g.lineWidth = 0.06;
    g.strokeStyle = 'rgba(0,0,0,.35)';
    g.stroke();
  };
  for (const { x, y, z, w, d, h, piece: [type, c] } of list) {
    const colour = type === 'tree' ? COLOURS[GREEN] : COLOURS[c], t = y + h;
    if (type === 'roof' || type === 'cone' || type === 'tree') {
      const peak = type === 'roof' ? [[x + w / 2, t, z], [x + w / 2, t, z + d]] : [[x + w / 2, t, z + d / 2], [x + w / 2, t, z + d / 2]];
      face([[x, y, z + d], [x + w, y, z + d], peak[1]], colour, 0.85);
      face([[x + w, y, z + d], [x + w, y, z], peak[0], peak[1]], colour, 0.65);
      continue;
    }
    face([[x, y, z + d], [x + w, y, z + d], [x + w, t, z + d], [x, t, z + d]], colour, 0.85);
    face([[x + w, y, z + d], [x + w, y, z], [x + w, t, z], [x + w, t, z + d]], colour, 0.65);
    face([[x, t, z], [x + w, t, z], [x + w, t, z + d], [x, t, z + d]], colour, 1.1);
    if (type === 'window') face([[x + 0.3, y + 0.3, z + d], [x + w - 0.3, y + 0.3, z + d], [x + w - 0.3, t - 0.3, z + d], [x + 0.3, t - 0.3, z + d]], 0x7fd0ff, 1);
    if (type === 'door') face([[x + 0.3, y, z + d], [x + w - 0.3, y, z + d], [x + w - 0.3, t - 0.4, z + d], [x + 0.3, t - 0.4, z + d]], 0x8a5a2b, 1);
  }
  return canvas;
}

const svg = (body) => `<svg viewBox="0 0 48 48" aria-hidden="true">${body}</svg>`;
const ICONS = {
  turn: svg('<path d="M38 24a14 14 0 1 1-5-10.7"/><path d="M34 5v10H24"/>'),
  view: svg('<path d="M4 24s8-12 20-12 20 12 20 12-8 12-20 12S4 24 4 24z"/><circle cx="24" cy="24" r="6"/>'),
  undo: svg('<path d="M18 12L7 22l11 10M7 22h22a11 11 0 0 1 0 22h-6"/>'),
  clear: svg('<path d="M10 14h28M19 14V8h10v6M14 14l2 28h16l2-28"/>'),
  back: svg('<path d="M12 12l24 24M36 12L12 36"/>'),
};
const CSS = `
body.bricking :is(#controls, #left, #gold, #mission, #dog-hud, #kart-hud, #zoo, #learn) { display: none !important; }
#bricks, #bricks-pick { font-family: system-ui, sans-serif; touch-action: manipulation; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; }
#bricks { position: fixed; inset: 0; z-index: 4; pointer-events: none; }
#bricks button { pointer-events: auto; }
#bricks button, #bricks-pick button { border: 3px solid #334155; border-radius: 16px; background: #0F172A; color: #fff; padding: 4px; display: flex; flex-direction: column; align-items: center; justify-content: center; cursor: pointer; }
#bricks svg, #bricks-pick svg { width: 32px; height: 32px; fill: none; stroke: #fff; stroke-width: 4; stroke-linecap: round; stroke-linejoin: round; }
#bricks .tools { position: absolute; top: max(8px, env(safe-area-inset-top)); right: 8px; display: flex; gap: 8px; }
#bricks .tools button { width: 52px; height: 52px; }
#bricks .tools button.held { background: #B45309; }
#bricks .dock { position: absolute; left: 0; right: 0; bottom: max(8px, env(safe-area-inset-bottom)); display: flex; flex-direction: column; gap: 8px; }
#bricks .row { display: flex; gap: 8px; overflow-x: auto; padding: 4px 8px; scrollbar-width: none; pointer-events: auto; touch-action: pan-x; }
#bricks .row > :first-child { margin-left: auto; } #bricks .row > :last-child { margin-right: auto; }
#bricks .row button { flex: 0 0 auto; width: 64px; height: 64px; }
#bricks .row canvas { width: 52px; height: 52px; }
#bricks .swatch button { width: 48px; height: 48px; }
#bricks button.now { border-color: #00F2FE; box-shadow: 0 0 0 3px #00F2FE; }
#bricks.guided .swatch, #bricks.guided .free { display: none; }
#bricks.guided .row button:not(.now) { display: none; }
#bricks.guided .row { justify-content: center; padding: 10px 8px 14px; overflow: visible; }
#bricks.guided .row > * { margin: 0; }
#bricks.guided .row button.now { width: 112px; height: 112px; animation: brick-ask .6s ease-in-out infinite alternate; }
#bricks.guided .row button.now canvas { width: 96px; height: 96px; }
#bricks .count { display: none; margin: 0 auto; width: 70%; max-width: 320px; height: 16px; border: 3px solid #fff; border-radius: 10px; background: #0F172A; overflow: hidden; }
#bricks .count i { display: block; height: 100%; background: #10B981; }
#bricks.guided .count { display: block; }
@keyframes brick-ask { to { transform: scale(1.1); } }
@media (orientation: landscape) {
  #bricks .dock { left: auto; top: 72px; bottom: 8px; width: 232px; justify-content: center; }
  #bricks .row { flex-wrap: wrap; justify-content: center; overflow: visible; pointer-events: none; }
  #bricks .row > :first-child, #bricks .row > :last-child { margin: 0; }
  #bricks .row button { width: 50px; height: 50px; } #bricks .row canvas { width: 40px; height: 40px; }
  #bricks .swatch button { width: 44px; height: 44px; }
}
#bricks-pick { position: fixed; inset: 0; z-index: 6; display: flex; flex-wrap: wrap; align-content: center; justify-content: center; gap: 14px; padding: 70px 12px 12px; overflow: auto; background: rgba(15,23,42,.88); }
#bricks-pick button { width: min(44vw, 170px); height: min(30vh, 170px); min-height: 110px; color: #fff; font: 800 16px/1.2 system-ui, sans-serif; gap: 4px; }
#bricks-pick canvas { height: 75%; aspect-ratio: 1; }
#bricks-pick [data-close] { position: fixed; top: 8px; right: 8px; width: 52px; height: 52px; min-height: 0; }
#bricks[hidden], #bricks-pick[hidden] { display: none; }
`;

export function createBrickMode({ speak, award, onOpen, onClose, onRoam, onChoose }) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x1e293b);
  const camera = new THREE.PerspectiveCamera(32, 1, 1, 400);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x64748b, 2.2));
  const sun = new THREE.DirectionalLight(0xffffff, 1.4);
  sun.position.set(6, 12, 9);
  scene.add(sun);

  // One material per colour; the plate and each piece shape are built once.
  const skins = new Map();
  const skin = (hex) => skins.get(hex) || skins.set(hex, new THREE.MeshLambertMaterial({ color: hex })).get(hex);
  const shapes = {};
  function mesh(type, colour, turned, material) {
    shapes[type] ||= Object.entries(Object.groupBy(shape(type), ([, c]) => String(c))).map(([c, list]) =>
      [c === 'null' ? null : Number(c), mergeGeometries(list.map(([g]) => (g.index ? g.toNonIndexed() : g)))]);
    const g = new THREE.Group();
    for (const [c, geometry] of shapes[type]) g.add(new THREE.Mesh(geometry, material || skin(c ?? COLOURS[colour])));
    if (turned) g.rotation.y = Math.PI / 2;
    return g;
  }
  const at = (m, x, y, z, w, d) => m.position.set(x + w / 2 - SIZE / 2, y * TALL, z + d / 2 - SIZE / 2);
  const plate = new THREE.Mesh(mergeGeometries([box(SIZE, 0.6, SIZE, 0, -0.6, 0), ...studs(SIZE, SIZE, 0)].map((g) => g.toNonIndexed())), skin(0x3f9b52));
  scene.add(plate);
  const built = new THREE.Group();
  scene.add(built);
  const ghostSkin = new THREE.MeshBasicMaterial({ color: 0x00f2fe, transparent: true, opacity: 0.5, depthWrite: false });
  let ghost = null;

  let on = false, plan = null, name = null, pieces = [], type = 'b22', colour = RED, turned = 0, cursor = [4, 4], usePad = false;
  let yaw = 0, spin = 0, clock = 0, done = 0, aspect = 0, ui = null, pick = null, drops = [];

  const click = () => { note([220], 0, 0.04, 'square', 0.12); note([880], 0.03, 0.05, 'triangle', 0.1); };
  const oops = () => note([160, 130], 0, 0.1, 'triangle', 0.08);

  function redraw() {   // after any change to the list, the palette or the cursor
    const list = stack(pieces);
    while (built.children.length > list.length) built.remove(built.children.at(-1));
    for (let i = built.children.length; i < list.length; i++) {
      const p = list[i], [t, c, , , r] = p.piece, m = mesh(t, c, r);
      at(m, p.x, p.y, p.z, p.w, p.d);
      built.add(m);
    }
    if (ghost) scene.remove(ghost);
    ghost = null;
    const next = plan ? plan[pieces.length] : usePad ? [type, colour, ...fit(type, cursor[0], cursor[1], turned), turned] : null;
    if (next) {
      const f = footprint(next);
      ghost = mesh(next[0], next[1], next[4], ghostSkin);
      at(ghost, f.x, rest(list, next), f.z, f.w, f.d);
      scene.add(ghost);
    }
    ui.querySelectorAll('[data-type]').forEach((b) => b.classList.toggle('now', b.dataset.type === (next && plan ? next[0] : type)));
    ui.querySelectorAll('[data-colour]').forEach((b) => b.classList.toggle('now', Number(b.dataset.colour) === colour));
    if (plan) ui.querySelector('.count i').style.width = `${(pieces.length / plan.length) * 100}%`;
    paintPalette(plan && next ? next[1] : colour);
  }
  let painted = null;
  function paintPalette(c) {
    if (painted === c) return;
    painted = c;
    ui.querySelectorAll('[data-type]').forEach((b) => b.replaceChildren(picture([[b.dataset.type, c, 0, 0, 0]], 96)));
  }

  // Keeps a piece on the plate with (x, z) as the stud under its middle.
  function fit(t, x, z, r) {
    const { w, d } = footprint([t, 0, 0, 0, r]);
    const clamp = (v, size) => Math.max(0, Math.min(SIZE - size, v));
    return [clamp(x - Math.floor((w - 1) / 2), w), clamp(z - Math.floor((d - 1) / 2), d)];
  }

  function add(piece) {
    const list = stack(pieces);
    if (pieces.length >= MAX || rest(list, piece) + PIECES[piece[0]].h > 16) return oops();
    pieces.push(piece);
    click();
    redraw();
    const m = built.children.at(-1);
    drops.push({ m, y: m.position.y, t: 0 });
    if (!plan) return localStorage.setItem(SAVE, JSON.stringify(pieces));
    const next = plan[pieces.length];
    if (!next) {
      done = 3;
      award?.('bricks');
      note([523, 659, 784, 1047], 0.2, 0.18, 'square', 0.08);
    } else if (next[0] !== piece[0] && SAY[next[0]]) speak(SAY[next[0]]);
    return undefined;
  }
  const SAY = { door: 'Now the door.', window: 'Now the windows.', roof: 'Now the roof.', cone: 'Now the pointy top.', flag: 'Add the flag.', tree: 'Plant a tree.' };

  function place(x, z) {
    if (done) return;
    if (plan) { if (plan[pieces.length]) add([...plan[pieces.length]]); }   // anywhere on the board will do
    else add([type, colour, ...fit(type, x, z, turned), turned]);
  }
  function undo() {
    if (done || !pieces.length) return;
    pieces.pop();
    drops = [];
    note([500, 300], 0, 0.08, 'triangle', 0.08);
    redraw();
    if (!plan) localStorage.setItem(SAVE, JSON.stringify(pieces));
  }
  function rotate() { turned = turned ? 0 : 1; note([600], 0, 0.04); redraw(); }
  const turnView = () => { yaw += 1; };

  function makeUi() {
    if (ui) return;
    document.head.append(Object.assign(document.createElement('style'), { textContent: CSS }));
    ui = Object.assign(document.createElement('div'), { id: 'bricks', hidden: true });
    ui.innerHTML = `<div class="tools">${[['turn', 'Turn the piece'], ['view', 'Look round'], ['undo', 'Take one off'], ['clear', 'Hold to clear'], ['back', 'Choose a build']]
      .map(([id, label]) => `<button data-do="${id}" aria-label="${label}"${id === 'turn' || id === 'clear' ? ' class="free"' : ''}>${ICONS[id]}</button>`).join('')}</div>
      <div class="dock"><div class="count"><i></i></div>
      <div class="row swatch">${COLOURS.map((c, i) => `<button data-colour="${i}" aria-label="Colour ${i + 1}" style="background:#${c.toString(16).padStart(6, '0')}"></button>`).join('')}</div>
      <div class="row">${TYPES.map((t) => `<button data-type="${t}" aria-label="${t}"></button>`).join('')}</div></div>`;
    let hold = 0;
    ui.addEventListener('pointerdown', (e) => {
      if (e.target.closest('[data-do="clear"]')) {
        const b = e.target.closest('button');
        b.classList.add('held');
        hold = setTimeout(() => { pieces = []; drops = []; localStorage.removeItem(SAVE); oops(); redraw(); }, 900);
        for (const kind of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(kind, () => { clearTimeout(hold); b.classList.remove('held'); }, { once: true });
      }
    });
    ui.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      b.blur();
      const { type: t, colour: c, do: act } = b.dataset;
      if (t) { if (plan) place(); else { type = t; click(); redraw(); } }
      else if (c) { colour = Number(c); click(); redraw(); }
      else if (act === 'turn') rotate();
      else if (act === 'view') turnView();
      else if (act === 'undo') undo();
      else if (act === 'back') choose();
    });
    document.body.append(ui);

    // Tapping a brick or the plate builds there; dragging sideways looks round.
    const canvas = document.getElementById('scene'), ray = new THREE.Raycaster(), point = new THREE.Vector2();
    let from = null;
    canvas.addEventListener('pointerdown', (e) => { if (on) from = [e.clientX, e.clientY]; });
    canvas.addEventListener('pointerup', (e) => {
      if (!on || !from || pick || endOpen()) return;
      const dx = e.clientX - from[0], dy = e.clientY - from[1];
      from = null;
      if (Math.hypot(dx, dy) > 24) { if (Math.abs(dx) > 40) { yaw -= Math.sign(dx); } return; }
      const r = canvas.getBoundingClientRect();
      point.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
      ray.setFromCamera(point, camera);
      const hit = ray.intersectObjects([plate, ...built.children], true)[0];
      if (!hit) { if (plan) place(); return; }
      const p = hit.point.addScaledVector(hit.face.normal.clone().transformDirection(hit.object.matrixWorld), 0.4);
      usePad = false;
      cursor = [p.x, p.z].map((v) => Math.max(0, Math.min(SIZE - 1, Math.floor(v + SIZE / 2))));
      place(cursor[0], cursor[1]);
    });

    // Keys, which is also what a controller sends (controls/Gamepad.js).
    addEventListener('keydown', (e) => {
      if (!on || pick || endOpen() || !document.getElementById('settings').hidden) return;
      const moves = { KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0], KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1] };
      const does = {
        Space: () => place(cursor[0], cursor[1]), Enter: () => place(cursor[0], cursor[1]),
        KeyF: rotate, KeyX: undo, KeyV: turnView,
        KeyH: () => { type = TYPES[(TYPES.indexOf(type) + 1) % TYPES.length]; redraw(); ui.querySelector(`[data-type="${type}"]`).scrollIntoView({ inline: 'nearest', block: 'nearest' }); },
        ShiftLeft: () => { colour = (colour + 1) % COLOURS.length; redraw(); },
      };
      if (!moves[e.code] && !does[e.code]) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (!usePad) { usePad = true; redraw(); }
      if (does[e.code]) { if (!e.repeat) does[e.code](); return; }
      // Left is left on the screen, whichever way the plate has been turned.
      let [x, z] = moves[e.code];
      for (let i = ((yaw % 4) + 4) % 4; i > 0; i--) [x, z] = [z, -x];
      cursor = [cursor[0] + x, cursor[1] + z].map((v) => Math.max(0, Math.min(SIZE - 1, v)));
      redraw();
    }, true);
  }

  function choose() {
    closeChoose();
    done = 0;
    closeEnd();
    pick = Object.assign(document.createElement('div'), { id: 'bricks-pick' });
    const tile = (label, image, run) => {
      const b = Object.assign(document.createElement('button'), { type: 'button' });
      b.setAttribute('aria-label', label);
      b.append(image, label);
      b.addEventListener('click', () => { closeChoose(); run(); });
      pick.append(b);
      return b;
    };
    tile('MY OWN', picture([['b24', BLUE, 0, 0, 0], ['b22', RED, 0, 0, 0], ['b12', YELLOW, 2, 1, 0]]), () => begin(null)).dataset.drive = '';
    Object.keys(PLANS).forEach((id) => tile(id, picture(PLANS[id]), () => begin(id)));
    const close = tile('', Object.assign(document.createElement('span'), { innerHTML: ICONS.back }), () => { stop(); onRoam(); });
    close.dataset.close = '';
    close.setAttribute('aria-label', 'Close');
    document.body.append(pick);
  }
  function closeChoose() { pick?.remove(); pick = null; }

  function begin(id) {
    name = id;
    plan = id ? PLANS[id] : null;
    let saved = [];
    try { saved = JSON.parse(localStorage.getItem(SAVE)) || []; } catch { /* a damaged save starts afresh */ }
    pieces = plan ? [] : saved.filter((p) => PIECES[p?.[0]]).slice(0, MAX);
    built.clear();
    drops = [];
    done = 0; yaw = 0; turned = 0;
    ui.classList.toggle('guided', !!plan);
    redraw();
    speak(plan ? 'Tap the board to put the glowing brick on.' : 'Pick a brick, then tap the board.');
  }

  function start() {
    makeUi();
    on = true;
    aspect = 0;
    ui.hidden = false;
    document.body.classList.add('bricking');
    onOpen(scene, camera);
    begin(null);
    choose();
  }

  function stop() {
    if (!on) return;
    on = false;
    closeChoose();
    closeEnd();
    ui.hidden = true;
    document.body.classList.remove('bricking');
    onClose();
  }

  // shape: the screen's width over its height.
  function update(dt, shapeNow) {
    clock += dt;
    spin += (yaw * Math.PI / 2 + Math.PI / 5 - spin) * Math.min(1, dt * 8);
    if (ghost) ghostSkin.opacity = 0.45 + Math.sin(clock * 5) * 0.2;   // under one pulse a second
    drops = drops.filter((d) => {
      d.t = Math.min(1, d.t + dt * 6);
      d.m.position.y = d.y + (1 - d.t * d.t) * 3;
      return d.t < 1;
    });
    if (done) {   // a turn round the finished build, then well done
      done -= dt;
      spin += dt * 2;
      yaw = Math.round((spin - Math.PI / 5) / (Math.PI / 2));
      if (done <= 0) {
        done = 0;
        const again = name;
        showEnd({ title: 'YOU BUILT IT!', onAgain: () => begin(again), onChoose: () => { stop(); onChoose(); }, onRoam: () => { stop(); onRoam(); } });
      }
    }
    // Room for the buttons: they sit underneath when tall, down the side when wide.
    const wide = shapeNow > 1;
    if (aspect !== shapeNow) {
      aspect = shapeNow;
      camera.aspect = shapeNow;
      camera.setViewOffset(1000 * shapeNow, 1000, wide ? 110 * shapeNow : 0, wide ? 0 : 50, 1000 * shapeNow, 1000);
    }
    const height = built.children.reduce((h, m) => Math.max(h, m.position.y), 0) + 3;
    const half = Math.tan((camera.fov * Math.PI) / 360);
    const far = Math.max(14.5 / (2 * half * shapeNow * (wide ? 0.7 : 1)), (11 + height * 0.5) / (2 * half * (wide ? 0.85 : 0.62)));
    const look = height * 0.35;
    camera.position.set(Math.sin(spin) * far * 0.79, look + far * 0.61, Math.cos(spin) * far * 0.79);
    camera.lookAt(0, look, 0);
  }

  return { start, stop, update, get on() { return on; }, scene, camera, icon: () => picture(PLANS.HOUSE, 160).toDataURL() };
}
