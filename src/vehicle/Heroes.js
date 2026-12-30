// Our own space heroes and villains for walking mode, each with a glowing sword.
// All original: their own names, shapes and colours.
import { MOMENTS } from '../fx/Voices.js';
import * as THREE from 'three';
import { fig } from './Accessories.js';
import { GIANTS, createGiants } from './Giants.js';

export const SWORDS = { cyan: 0x00f2fe, green: 0x3bff6a, blue: 0x3a6bff, purple: 0xb45cff, red: 0xff2d2d, orange: 0xff9a1f, pink: 0xff5cc8 };

const box = (k, c, x, y, z, w, h, d) => k.box(c, x, y, z, w, h, d);
const suit = (k, legs, torso, head, extra) => fig(k, { legs, torso, head, hands: head, extra: () => extra(k) });
const belt = (k, c) => box(k, c, 0, 1.8, 0, 2.5, 0.4, 1.4);

export const HEROES = {
  zip: { name: 'SKY ZIP', colour: 'cyan', power: 'web', draw: (k) => suit(k, 'dark', 'orange', 'white', () => {
    box(k, 'dark', 0, 5.4, 0, 2.3, 0.7, 2.2); box(k, 'glass', 0, 4.4, 0.95, 2, 0.7, 0.2); box(k, 'white', 0, 2.3, 0.7, 0.5, 1.8, 0.15); box(k, 'white', 0, 3.2, 0.72, 1.6, 0.4, 0.15); belt(k, 'white');
  }) },
  kite: { name: 'NIGHT KITE', colour: 'purple', power: 'glide', draw: (k) => suit(k, 'dark', 'dark', 'tan', () => {
    box(k, 'purple', 0, 4.6, -0.2, 2.3, 1.4, 2); box(k, 'glass', 0, 4.5, 0.95, 1.8, 0.5, 0.2); box(k, 'yellow', 0, 2.6, 0.7, 0.9, 0.9, 0.15); box(k, 'yellow', 0, 3.2, 0.72, 1.8, 0.35, 0.15); belt(k, 'yellow');
  }) },
  nova: { name: 'CAPTAIN NOVA', colour: 'cyan', draw: (k) => suit(k, 'blue', 'orange', 'yellow', () => {
    box(k, 'white', 0, 5.5, 0, 2.3, 0.5, 2.2); box(k, 'glass', 0, 4.6, 0.95, 1.9, 0.8, 0.2); box(k, 'white', 0, 2.6, 0.7, 1.2, 1, 0.2); belt(k, 'white');
  }) },
  zara: { name: 'ZARA COMET', colour: 'pink', draw: (k) => suit(k, 'purple', 'purple', 'tan', () => {
    [0, 1, 2].forEach((i) => box(k, 'pink', 0, 5.5 + i * 0.6, -0.2 - i * 0.4, 2 - i * 0.5, 0.7, 1.8 - i * 0.3)); box(k, 'yellow', 0, 2.8, 0.7, 0.8, 0.8, 0.15); belt(k, 'yellow');
  }) },
  bolt: { name: 'BOLT BOT', colour: 'blue', draw: (k) => suit(k, 'dark', 'grey', 'grey', () => {
    box(k, 'grey', 0, 3.9, 0, 2.2, 2, 1.9); box(k, 'lamp', -0.45, 4.9, 0.98, 0.55, 0.55, 0.15); box(k, 'lamp', 0.45, 4.9, 0.98, 0.55, 0.55, 0.15);
    box(k, 'black', 0, 4.2, 0.98, 1.2, 0.3, 0.15); box(k, 'dark', 0, 5.9, 0, 0.25, 1, 0.25); box(k, 'red', 0, 6.9, 0, 0.6, 0.5, 0.6); box(k, 'blue', 0, 2.3, 0.7, 1.4, 1, 0.15);
  }) },
  ribbit: { name: 'RIBBIT RANGER', colour: 'green', draw: (k) => suit(k, 'brown', 'tan', 'lime', () => {
    [-0.6, 0.6].forEach((x) => { box(k, 'lime', x, 5.4, 0.2, 0.9, 0.9, 0.9); box(k, 'black', x, 5.7, 0.68, 0.35, 0.35, 0.1); }); box(k, 'red', 0, 3.6, 0, 2.5, 0.5, 1.5); belt(k, 'brown');
  }) },
  rex: { name: 'ROCKET REX', colour: 'orange', draw: (k) => suit(k, 'red', 'red', 'red', () => {
    box(k, 'red', 0, 4, 1.1, 1.3, 0.8, 1.1); box(k, 'white', 0, 3.95, 1.6, 1, 0.25, 0.2); [0, 1, 2].forEach((i) => box(k, 'yellow', 0, 5.5, 0.5 - i * 0.6, 0.35, 0.8 - i * 0.15, 0.4));
    [-0.6, 0.6].forEach((x) => { k.cyl('grey', x, 2.9, -1.1, 0.45, 2); box(k, 'orange', x, 1.3, -1.1, 0.5, 0.6, 0.5); });
  }) },
  luma: { name: 'LUMA STAR', colour: 'purple', draw: (k) => suit(k, 'white', 'blue', 'yellow', () => {
    k.cyl('yellow', 0, 5.6, 0, 1.05, 0.3); [-0.7, 0, 0.7].forEach((x) => box(k, 'yellow', x, 5.6, 0.6, 0.35, x ? 0.8 : 1.3, 0.3)); box(k, 'white', 0, 0.6, -0.9, 2.6, 3.2, 0.25); belt(k, 'yellow');
  }) },
  vex: { name: 'COUNT VEXO', colour: 'red', draw: (k) => suit(k, 'dark', 'purple', 'sand', () => {
    [-0.9, 0.9].forEach((x) => { box(k, 'orange', x, 5.4, 0, 0.45, 0.9, 0.45); box(k, 'orange', x * 1.35, 6.2, 0, 0.35, 0.7, 0.35); }); box(k, 'dark', 0, 3.6, -0.8, 3.2, 1.6, 0.3); box(k, 'black', 0, 4.15, 0.95, 1.1, 0.2, 0.1); belt(k, 'orange');
  }) },
  gloop: { name: 'GLOOP', colour: 'orange', draw: (k) => suit(k, 'green', 'lime', 'pink', () => {
    box(k, 'white', 0, 4.55, 0.9, 1.3, 1.1, 0.2); box(k, 'black', 0, 4.85, 1.02, 0.5, 0.5, 0.1); box(k, 'pink', 0.4, 5.5, 0, 0.35, 0.9, 0.35); box(k, 'lime', 0.4, 6.4, 0, 0.6, 0.6, 0.6); belt(k, 'purple');
  }) },
};

// Handle at the origin, blade up. Unlit colours, so the blade glows day and night.
function makeSword(onTop) {
  const sword = new THREE.Group();
  const part = (r, len, y, mat) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 8), mat); m.position.y = y; sword.add(m); return m; };
  const metal = new THREE.MeshBasicMaterial({ color: 0x9aa4ad });
  const core = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const glow = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.65, blending: THREE.AdditiveBlending, depthWrite: false });
  part(0.26, 1.2, 0, metal);
  part(0.17, 4.2, 2.7, core);
  part(0.36, 4.4, 2.75, glow);
  // The first person sword is drawn over everything, so it never sinks into a wall.
  if (onTop) sword.children.forEach((m, i) => { m.material.depthTest = false; m.material.transparent = true; m.renderOrder = 20 + i; });
  sword.tint = (hex) => glow.color.setHex(hex);
  return sword;
}

const SWING_TIME = 0.35, REACH = 7;

export function createHeroes(scene, walker, burst) {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem('legocity.hero')) || {}; } catch { /* damaged save: start fresh */ }
  let who = saved.who === 'driver' || HEROES[saved.who] || GIANTS[saved.who] ? saved.who : 'nova';
  let colour = SWORDS[saved.colour] ? saved.colour : 'cyan';
  const held = makeSword(false), view = makeSword(true);
  held.scale.setScalar(1.3);
  view.visible = false;
  scene.add(view);
  let swinging = 0;
  const giants = createGiants(walker, burst, scene), act = document.getElementById('swing');

  const sheet = document.getElementById('heroes');
  const mark = () => sheet.querySelectorAll('[data-hero], [data-sword]')
    .forEach((b) => b.classList.toggle('picked', b.dataset.hero === who || b.dataset.sword === colour));
  const button = (attr, value, text) => {
    const b = document.createElement('button');
    b.className = 'btn';
    b.dataset[attr] = value;
    b.textContent = text;
    return b;
  };
  document.getElementById('hero-list').append(...Object.entries(HEROES).map(([id, h]) => button('hero', id, h.name)), button('hero', 'driver', 'MY DRIVER'),
    ...Object.entries(GIANTS).map(([id, g]) => button('hero', id, g.name)));
  document.getElementById('sword-list').append(...Object.entries(SWORDS).map(([name, hex]) => {
    const b = button('sword', name, '');
    b.setAttribute('aria-label', `${name} sword`);
    b.style.background = `#${hex.toString(16).padStart(6, '0')}`;
    return b;
  }));
  function save() {
    held.tint(SWORDS[colour]);
    view.tint(SWORDS[colour]);
    localStorage.setItem('legocity.hero', JSON.stringify({ who, colour }));
    mark();
  }
  save();

  // Dress the walker: the chosen hero with a sword, or the garage driver without one.
  function dress(driver) {
    const hero = HEROES[who], giant = GIANTS[who];
    giants.clear();
    walker.dress(hero || giant ? who : driver, hero?.draw, giant);
    const armed = hero && !hero.power;
    held.removeFromParent();
    if (armed) {   // in the hand, so it swings with the arm
      const hand = walker.hand;
      (hand || walker.group).add(held);
      held.position.set(hand ? -0.1 : -1.6, hand ? -1.7 : 2.1, 0.4);
    }
    // The second round button swings a sword, or does a giant's special move.
    document.body.classList.toggle('sword', !!(armed || giant));
    act.textContent = giant ? giant.special : 'SWING';
    act.style.fontSize = act.textContent.length > 6 ? '12px' : '';   // long words stay inside the circle
    if (giant) giants.roar(giant);
  }

  sheet.addEventListener('click', (e) => {
    const h = e.target.closest('[data-hero]'), s = e.target.closest('[data-sword]');
    if (h) { who = h.dataset.hero; colour = HEROES[who]?.colour || colour; }
    if (s) colour = s.dataset.sword;
    if (h || s) save();
  });

  // Knocks over bricks and small things just ahead: never walls or tall buildings.
  function swing(world) {
    if (GIANTS[who]) return giants.special(GIANTS[who], world);
    if (!HEROES[who] || HEROES[who].power || swinging > 0) return;
    swinging = SWING_TIME;
    MOMENTS.swoosh(0.3);
    const s = walker.state, fx = Math.sin(s.heading), fz = Math.cos(s.heading);
    const x = s.x + fx * 4, z = s.z + fz * 4, list = world.colliders;
    for (let i = list.length - 1; i >= 0; i--) {
      const c = list[i];
      if (c.wall || c.top > 14 || s.y >= c.top) continue;
      if (Math.hypot(x - Math.max(c.minX, Math.min(x, c.maxX)), z - Math.max(c.minZ, Math.min(z, c.maxZ))) > REACH / 2) continue;
      world.smash(c, { heading: s.heading, speed: 18 });
      list.splice(i, 1);
    }
  }

  const hand = new THREE.Vector3();
  function update(dt, camera, first) {
    swinging = Math.max(0, swinging - dt);
    const arc = swinging ? Math.sin((1 - swinging / SWING_TIME) * Math.PI) : 0;
    held.rotation.set(0.5 + arc * 1.6, 0, 0.15 - arc * 0.6);
    view.visible = first && !!HEROES[who] && !HEROES[who].power;
    if (!view.visible) return;
    // Low and to the right of the picture, clear of the buttons; narrower screens pull it in.
    const half = Math.tan((camera.fov * Math.PI) / 360) * 4;
    camera.updateMatrixWorld();
    view.position.copy(camera.localToWorld(hand.set(half * camera.aspect * 0.36, -half * 0.36, -4)));
    view.quaternion.copy(camera.quaternion);
    view.rotateZ(0.35 + arc * 1.3);
    view.rotateX(-0.45 - arc * 0.9);
    view.scale.setScalar(0.45);
  }

  return {
    dress, swing, update,
    get power() { return HEROES[who]?.power; },
    use(id) { const was = who; who = id; colour = HEROES[id]?.colour || colour; save(); return was; },
    get giant() { return GIANTS[who]; },
    person() { if (GIANTS[who]) { who = 'driver'; save(); } },   // giants don't ride
    step: giants.update,
    roar: () => GIANTS[who] && giants.roar(GIANTS[who]),
    hide: () => { view.visible = false; giants.clear(); },
  };
}
