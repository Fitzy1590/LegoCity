import * as THREE from 'three';
import { note } from '../fx/Sound.js';
import { MOMENTS } from '../fx/Voices.js';

// Learning challenges: every five minutes of driving in free roam, one short spoken question with a
// picture at the screen edge. Numbers and letters are answered by driving through the right arch,
// shapes and colours by tapping. A wrong answer just goes away; nothing can be failed. The menu
// switch turns it off (on unless turned off, remembered on the device).

const EVERY = 300, LASTS = 15, LIMIT = 45;   // seconds: of driving between challenges; of driving to answer; at most
const KEY = 'legoCity_learningMode', PLAYED = 'legoCity_learningTime';

const WORDS = { B: 'bus', C: 'car', D: 'dog', F: 'fish', S: 'sun', T: 'tree' };
const SHAPES = {
  square: '<rect x="9" y="9" width="30" height="30"/>',
  circle: '<circle cx="24" cy="24" r="17"/>',
  triangle: '<path d="M24 6L43 40H5z"/>',
};
const COLOURS = { red: '#c91a09', blue: '#0055bf', yellow: '#f2cd37', green: '#287f46' };
const svg = (body, fill = '#fff') => `<svg viewBox="0 0 48 48" aria-hidden="true" fill="${fill}">${body}</svg>`;
const brick = (colour) => svg('<path d="M6 18h36v22H6z M10 10h10v8H10z M28 10h10v8H28z"/>', colour);

const CSS = `
#learn { position: fixed; top: 124px; left: 12px; z-index: 6; display: flex; flex-direction: column; align-items: flex-start; gap: 8px; }
#learn[hidden], #learn [hidden], body.in-garage #learn, body.walking #learn, body.nohud #learn { display: none; }
#learn button { border: 0; border-radius: 16px; background: #0F172A; color: #fff; padding: 0; display: flex; align-items: center; justify-content: center; font: 900 44px/1 system-ui, sans-serif; touch-action: manipulation; }
#learn .ask { width: 76px; height: 76px; border: 4px solid #00F2FE; padding: 8px; box-sizing: border-box; }
#learn svg { width: 100%; height: 100%; display: block; }
#learn .picks { display: flex; flex-direction: column; gap: 10px; }
#learn .picks button { width: 68px; height: 68px; padding: 8px; box-sizing: border-box; border: 3px solid #fff; }
#learn .keep { min-height: 48px; width: 76px; font: 800 12px/1.15 system-ui, sans-serif; border: 2px solid #10B981; padding: 6px; }
@media (orientation: landscape) and (max-height: 500px) { #learn { top: 96px; } #learn .picks { flex-direction: row; } }
`;

const shuffle = (a) => a.map((v) => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(([, v]) => v);
// The right answer and two different wrong ones, in any order.
const three = (all, right) => shuffle([right, ...shuffle(all.filter((v) => v !== right)).slice(0, 2)]);

export function createLearning(scene, { world, speak, award, burst, repaint, button }) {
  let on = true, played = 0, saved = 0;
  try {
    on = localStorage.getItem(KEY) !== 'false';
    played = Number(localStorage.getItem(PLAYED)) || 0;
  } catch { /* private mode: on, from nothing */ }
  const keep = (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } };

  document.head.append(Object.assign(document.createElement('style'), { textContent: CSS }));
  const ui = Object.assign(document.createElement('div'), { id: 'learn', hidden: true });
  ui.innerHTML = '<button class="ask" aria-label="Say it again"></button><div class="picks"></div><button class="keep">KEEP<br>DRIVING</button>';
  document.body.append(ui);
  const [ask, picks, skip] = ui.children;

  const root = new THREE.Group();
  scene.add(root);
  let now = null, car = null;

  const box = new THREE.BoxGeometry(1, 1, 1);
  const post = new THREE.MeshStandardMaterial({ color: 0x0055bf, roughness: 0.35 });
  // A brick arch with a big number or letter over it.
  function arch(x, z, heading, text) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = heading;
    for (const [dx, y, w, h] of [[-4, 4, 1, 8], [4, 4, 1, 8], [0, 8.5, 9, 1]]) {
      const m = new THREE.Mesh(box, post);
      m.position.set(dx, y, 0);
      m.scale.set(w, h, 1);
      m.userData.debris = true;
      g.add(m);
    }
    const canvas = Object.assign(document.createElement('canvas'), { width: 128, height: 128 });
    const c = canvas.getContext('2d');
    c.fillStyle = '#F2CD37';
    c.fillRect(4, 4, 120, 120);
    c.fillStyle = '#0F172A';
    c.font = '900 96px system-ui, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(text, 64, 70);
    const sign = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas), depthTest: false }));   // seen past buildings
    sign.scale.set(7, 7, 1);
    sign.position.set(0, 12.5, 0);
    sign.renderOrder = 9;
    g.add(sign);
    root.add(g);
    return g;
  }
  function clearArches() {
    for (const g of [...root.children]) {
      g.traverse((o) => { if (o.isSprite) { o.material.map.dispose(); o.material.dispose(); } });
      root.remove(g);
    }
  }
  // Three arches side by side across the road ahead.
  function lay() {
    clearArches();
    // Down the road the car is on, so they stand square across the view. Off the road, or across it, straight ahead.
    let ux = Math.sin(car.heading), uz = Math.cos(car.heading), from = car;
    const road = world.roadPoint(car.x, car.z), rx = Math.sin(road.heading), rz = Math.cos(road.heading), way = rx * ux + rz * uz;
    if (Math.abs(way) > 0.8 && Math.hypot(road.x - car.x, road.z - car.z) < 16) {
      ux = rx * Math.sign(way);
      uz = rz * Math.sign(way);
      from = road;
    }
    const mx = from.x + ux * 55, mz = from.z + uz * 55;
    now.arches = now.choices.map((v, i) => {
      const side = (i - 1) * 10, g = arch(mx + uz * side, mz - ux * side, Math.atan2(ux, uz), v);
      g.userData.value = v;
      return g;
    });
  }

  function end() {
    if (!now) return;
    now = null;
    ui.hidden = true;
    clearArches();
  }
  function right() {
    const { kind, answer } = now;
    end();
    [523, 659, 784, 1047].forEach((f, i) => note(f, i * 0.1, 0.15, 'triangle', 0.12));
    MOMENTS.fanfare(0.2);
    burst.shatter(Array.from({ length: 30 }, (_, i) => ({ x: car.x + Math.random() * 10 - 5, y: 4 + Math.random() * 6, z: car.z + Math.random() * 10 - 5, w: 1.2, h: 0.8, d: 1.2, color: [0xc91a09, 0xf2cd37, 0x0055bf, 0x287f46][i % 4] })), 0, 0);
    if (kind === 'colour') repaint(answer);
    Object.assign(car, { padSpeed: 66, padTimer: 3 });   // a burst of nitro
    speak(kind === 'letter' ? `${answer} is for ${WORDS[answer]}.` : `${answer}.`);
    award('learn');
  }
  function wrong(remove) {
    remove();
    note(260, 0, 0.18, 'sine', 0.09, 200);
    speak(now.words);
  }

  const KINDS = {
    number() {
      const all = ['1', '2', '3', '4', '5', '6', '7', '8', '9'], answer = all[Math.floor(Math.random() * 9)];
      return { answer, choices: three(all, answer), words: `Drive through number ${answer}.`, ask: answer, drive: true };
    },
    letter() {
      const all = Object.keys(WORDS), answer = all[Math.floor(Math.random() * all.length)];
      return { answer, choices: three(all, answer), words: `Drive through ${answer}. ${answer} is for ${WORDS[answer]}.`, ask: answer, drive: true };
    },
    shape() {
      const all = Object.keys(SHAPES), answer = all[Math.floor(Math.random() * 3)];
      return { answer, choices: shuffle(all), words: `Tap the ${answer}.`, ask: svg(SHAPES[answer], '#00F2FE'), face: (v) => svg(SHAPES[v]) };
    },
    colour() {
      const all = Object.keys(COLOURS), answer = all[Math.floor(Math.random() * all.length)];
      return { answer, choices: three(all, answer), words: `Tap the ${answer} brick.`, ask: brick(COLOURS[answer]), face: (v) => brick(COLOURS[v]) };
    },
  };

  function launch(kind = Object.keys(KINDS)[Math.floor(Math.random() * 4)]) {
    end();
    now = { kind, ...KINDS[kind](), driven: 0, age: 0, arches: [] };
    ask.innerHTML = now.ask;
    picks.replaceChildren(...(now.drive ? [] : now.choices.map((v) => {
      const b = document.createElement('button');
      b.innerHTML = now.face(v);
      b.setAttribute('aria-label', v);
      b.addEventListener('click', () => { if (now) (v === now.answer ? right() : wrong(() => b.remove())); });
      return b;
    })));
    ui.hidden = false;
    if (now.drive) lay();
    [880, 1175].forEach((f, i) => note(f, i * 0.12, 0.14, 'triangle', 0.1));
    speak(now.words);
  }
  ask.addEventListener('click', () => now && speak(now.words));
  skip.addEventListener('click', end);

  function paint() {
    button.classList.toggle('off', !on);
    button.setAttribute('aria-pressed', on);
  }
  button.addEventListener('click', () => {
    on = !on;
    keep(KEY, on);
    paint();
    if (!on) end();
  });
  paint();

  // free: in free roam, in something that drives, on the ground of the city. s: the vehicle's state.
  function update(dt, s, free) {
    car = s;
    if (!free || !on) return end();
    const moving = Math.abs(s.speed) > 3;
    if (!now) {
      if (!moving) return;
      played += dt;
      if (played - saved > 5 || played < saved) keep(PLAYED, saved = played);
      if (played >= EVERY && !s.airborne) {
        keep(PLAYED, saved = played = 0);
        launch();
      }
      return;
    }
    now.age += dt;
    if (moving) now.driven += dt;
    if (now.driven > LASTS || now.age > LIMIT) return end();
    for (const g of now.arches) {
      if (!g.visible || s.y > 8 || Math.hypot(g.position.x - s.x, g.position.z - s.z) > 5) continue;
      if (g.userData.value === now.answer) return right();
      wrong(() => { g.visible = false; });
    }
    // Driven past them all: put them ahead again.
    if (now.arches.length && now.arches.every((g) => Math.hypot(g.position.x - s.x, g.position.z - s.z) > 110)) lay();
  }
  return { update, stop: end, launch, get active() { return !!now; }, get now() { return now; } };
}
