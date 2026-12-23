// Horses: whistle and yours gallops over, hop on and it gallops by itself; the player only steers.
// A horse stands on world.groundAt, so it climbs any hill, and it never knocks anything down.
import * as THREE from 'three';
import { createKit } from '../gfx/Kit.js';
import { PALETTE } from '../gfx/LegoMaterials.js';
import { MOMENTS } from '../fx/Voices.js';

export const HORSES = {
  bay: { name: 'Bay', coat: 'brown', mane: 'black' },
  blackie: { name: 'Black', coat: 'black', mane: 'dark' },
  snow: { name: 'White', coat: 'white', mane: 'grey' },
  ginger: { name: 'Chestnut', coat: 'orange', mane: 'brown' },
  dapple: { name: 'Dapple', coat: 'grey', mane: 'white', spots: 'white' },
  goldie: { name: 'Palomino', coat: 'yellow', mane: 'white' },
  paint: { name: 'Patches', coat: 'white', mane: 'brown', spots: 'brown' },
  pony: { name: 'Pony', coat: 'tan', mane: 'brown', scale: 0.75 },
  big: { name: 'Big Shire', coat: 'brown', mane: 'black', socks: 'white', scale: 1.25 },
  unicorn: { name: 'Unicorn', coat: 'white', mane: 'pink', horn: 'yellow' },
  star: { name: 'Midnight', coat: 'purple', mane: 'blue', horn: 'white', spots: 'yellow' },
  zebra: { name: 'Zebra', coat: 'white', mane: 'black', stripes: 'black' },
};
export const SADDLES = {
  red: ['red', 'yellow'], blue: ['blue', 'white'], black: ['black', 'grey'], pink: ['pink', 'white'],
  green: ['green', 'tan'], purple: ['purple', 'yellow'], gold: ['yellow', 'orange'], cowboy: ['tan', 'brown'],
  rainbow: ['red', 'orange', 'yellow', 'green', 'blue', 'purple'],
};
const SEAT = 6.4, HIP = 1.8;      // saddle top on a full size horse, and the rider's own hip height
const COME = 40, NEAR = 12, FAR = 220;
const CALL = [0.5, -0.5, 1.1, -1.1, 2.4, -2.4, Math.PI];   // where it can appear, in view first

function build(horse, saddle) {
  const h = HORSES[horse], cloth = SADDLES[saddle];
  const group = new THREE.Group(), body = createKit(), head = createKit();
  body.box(h.coat, 0, 3.2, 0, 2.6, 2.8, 6);
  if (h.spots) for (const [y, z] of [[4.4, -2], [3.6, 1.8], [5, 1.2], [3.8, -0.6]]) body.box(h.spots, 0, y, z, 2.7, 0.7, 0.9);
  if (h.stripes) for (const z of [-2.2, -0.9, 0.4, 1.7]) body.box(h.stripes, 0, 3.15, z, 2.7, 2.9, 0.4);
  body.box(h.mane, 0, 3.6, -3.5, 0.9, 2.4, 1);                       // tail
  body.box(cloth[1], 0, 5.95, -0.2, 2.9, 0.25, 3);                   // blanket
  cloth.slice(0, cloth.length > 2 ? 6 : 1).forEach((c, i, all) => body.box(c, 0, 6.15, -1.3 + (i + 0.5) * (2.2 / all.length), 2.2, 0.35, 2.2 / all.length));
  body.box(cloth[0], 0, 6.5, -1.3, 1.6, 0.6, 0.4);
  if (saddle === 'cowboy') body.cyl('brown', 0, 6.8, 0.95, 0.25, 0.9);
  for (const x of [-1.5, 1.5]) body.box(cloth[1], x, 4, 0, 0.2, 2, 0.3);   // stirrup straps
  body.build(group);

  const neck = new THREE.Group();
  neck.position.set(0, 5.2, 2.6);
  head.box(h.coat, 0, 0, 0.3, 1.4, 3, 1.6);
  head.box(h.coat, 0, 2.4, 1.4, 1.6, 1.6, 2.8);
  head.box(h.mane, 0, 0.6, -0.7, 0.5, 3.6, 0.7);
  head.box(h.mane, 0, 4, 0.9, 0.8, 0.5, 1);
  for (const x of [-0.5, 0.5]) head.box(h.coat, x, 4, 0.3, 0.4, 0.8, 0.4);
  for (const x of [-0.85, 0.85]) head.box('black', x, 3.3, 1.8, 0.15, 0.4, 0.4);
  if (h.horn) for (let i = 0; i < 3; i++) head.box(h.horn, 0, 4 + i * 0.7, 1.8, 0.6 - i * 0.15, 0.7, 0.6 - i * 0.15);
  head.build(neck);
  group.add(neck);

  const legs = [[-0.85, 2.3], [0.85, 2.3], [-0.85, -2.3], [0.85, -2.3]].map(([x, z]) => {
    const leg = new THREE.Group(), part = createKit();
    part.box(h.coat, 0, -3.4, 0, 0.8, 3.4, 0.9);
    part.box(h.socks || 'black', 0, -3.4, 0, 0.95, h.socks ? 1.1 : 0.5, 1.05);
    part.build(leg);
    leg.position.set(x, 3.4, z);
    group.add(leg);
    return leg;
  });
  group.scale.setScalar(h.scale || 1);
  return { group, legs, neck };
}

// Side-on pictures for the picker, so nobody has to read.
const hex = (name) => `#${PALETTE[name].toString(16).padStart(6, '0')}`;
const rect = (c, x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1" fill="${hex(c)}"/>`;
const svg = (body) => `<svg viewBox="0 0 64 48" width="72" height="54" aria-hidden="true">${body}</svg>`;
function horsePicture(h) {
  const k = h.scale || 1;
  return svg(`<g transform="translate(32 46) scale(${k * 0.9}) translate(-32 -46)">`
    + [14, 21, 37, 44].map((x) => rect(h.coat, x, 30, 5, 16) + rect(h.socks || 'black', x, 42, 5, 4)).join('')
    + rect(h.mane, 7, 20, 6, 17) + rect(h.coat, 11, 20, 39, 14) + rect(h.coat, 40, 9, 10, 16) + rect(h.coat, 42, 6, 19, 10)
    + rect(h.mane, 37, 6, 6, 19) + rect('black', 52, 9, 3, 3)
    + (h.spots ? [[17, 23], [30, 27], [40, 22]].map(([x, y]) => rect(h.spots, x, y, 6, 5)).join('') : '')
    + (h.stripes ? [18, 27, 36].map((x) => rect(h.stripes, x, 20, 3, 14)).join('') : '')
    + (h.horn ? `<path d="M47 6l5-9 2 9z" fill="${hex(h.horn)}"/>` : '') + '</g>');
}
function saddlePicture(cloth) {
  const stripes = cloth.length > 2 ? cloth : [cloth[0]];
  return svg(rect(cloth[1], 8, 30, 48, 6) + stripes.map((c, i) => rect(c, 14 + i * (36 / stripes.length), 20, 36 / stripes.length, 11)).join('')
    + rect(cloth[0], 12, 12, 8, 12) + rect(cloth[0], 46, 15, 6, 9) + rect('grey', 29, 36, 3, 8) + rect('grey', 25, 43, 11, 3));
}

export function createHorses(scene, walker) {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem('legocity.horse')) || {}; } catch { /* damaged save: start fresh */ }
  let horse = HORSES[saved.horse] ? saved.horse : 'bay', saddle = SADDLES[saved.saddle] ? saved.saddle : 'red';
  let model = null, mode = 'away', stride = 0, waited = 0;   // away, coming, waiting, ridden
  const at = { x: 0, y: 0, z: 0, heading: 0 };

  function remake() {
    const seen = model?.group.visible;
    if (model) scene.remove(model.group);
    model = build(horse, saddle);
    model.group.visible = !!seen;
    scene.add(model.group);
    if (mode === 'ridden') walker.state.seat = SEAT * (HORSES[horse].scale || 1) - HIP;
  }

  function button(box, id, name, picture, picked) {
    const b = document.createElement('button');
    b.className = 'btn';
    b.setAttribute('aria-label', name);
    b.innerHTML = picture;
    b.classList.toggle('picked', picked);
    b.addEventListener('click', () => {
      if (box === 'horse') horse = id; else saddle = id;
      for (const other of b.parentElement.children) other.classList.toggle('picked', other === b);
      localStorage.setItem('legocity.horse', JSON.stringify({ horse, saddle }));
      if (model) remake();
      if (box === 'horse') MOMENTS.neigh?.();
    });
    return b;
  }
  document.getElementById('horse-list').append(...Object.entries(HORSES).map(([id, h]) => button('horse', id, h.name, horsePicture(h), id === horse)));
  document.getElementById('saddle-list').append(...Object.entries(SADDLES).map(([id, c]) => button('saddle', id, `${id} saddle`, saddlePicture(c), id === saddle)));

  const gap = () => Math.hypot(at.x - walker.state.x, at.z - walker.state.z);
  const blocked = (world, x, z) => world.isWater?.(x, z)
    || world.colliders.some((c) => c.top > world.groundAt(x, z) + 1 && x > c.minX - 3 && x < c.maxX + 3 && z > c.minZ - 3 && z < c.maxZ + 3);

  function whistle(world) {
    if (mode === 'ridden') return;
    MOMENTS.whistle?.();
    if (!model) remake();
    const s = walker.state;
    if (mode === 'away' || gap() > 60) {
      const turn = CALL.find((a) => !blocked(world, s.x + Math.sin(s.heading + a) * 26, s.z + Math.cos(s.heading + a) * 26)) ?? Math.PI;
      at.x = s.x + Math.sin(s.heading + turn) * 26;
      at.z = s.z + Math.cos(s.heading + turn) * 26;
    } else if (gap() < 6) MOMENTS.neigh?.();
    mode = 'coming';
    waited = 0;
    model.group.visible = true;
  }

  function mount() {
    if (!model || mode === 'ridden' || gap() > NEAR || walker.state.type !== 'walker' || walker.state.airborne) return false;
    mode = 'ridden';
    Object.assign(walker.state, { x: at.x, z: at.z, seat: SEAT * (HORSES[horse].scale || 1) - HIP, halt: false, airborne: true, vy: 0 });
    MOMENTS.neigh?.();
    return true;
  }

  // The horse stays where it was; the rider steps down beside it.
  function dismount(world) {
    if (mode !== 'ridden') return;
    mode = 'waiting';
    const s = walker.state;
    s.seat = 0;
    if (!world) return;
    const spot = walker.clearSpot(s, world);
    Object.assign(s, { x: spot.x, z: spot.z, speed: 0, airborne: true, vy: 0 });
  }

  function hide() {
    walker.state.seat = 0;
    mode = 'away';
    if (model) model.group.visible = false;
  }

  function update(dt, world) {
    if (mode === 'away') return;
    const s = walker.state;
    let speed = 0, air = false;
    if (mode === 'ridden' && (!s.seat || s.type !== 'walker')) { s.seat = 0; mode = 'waiting'; }
    if (mode === 'ridden') {
      Object.assign(at, { x: s.x, y: s.y, z: s.z, heading: s.heading });
      speed = s.speed;
      air = s.airborne;
    } else {
      if (mode === 'coming') {
        // It runs straight to you, through anything, and never breaks it. After a few seconds it is simply there.
        const d = gap(), step = Math.min(COME * dt, Math.max(0, d - 6));
        waited += dt;
        if (d > 0.1) at.heading = Math.atan2(s.x - at.x, s.z - at.z);
        if (waited > 6) { at.x = s.x - Math.sin(at.heading) * 6; at.z = s.z - Math.cos(at.heading) * 6; } else {
          at.x += Math.sin(at.heading) * step;
          at.z += Math.cos(at.heading) * step;
          speed = COME;
        }
        if (gap() <= 6.5) { mode = 'waiting'; speed = 0; MOMENTS.neigh?.(); }
      } else if (gap() > FAR) return hide();
      at.y = world.groundAt(at.x, at.z);
    }
    const before = Math.sin(stride);
    stride += Math.abs(speed) * dt * 0.42;
    if (speed && !air && before * Math.sin(stride) < 0) MOMENTS.hoof?.();
    const swing = speed && !air ? Math.sin(stride) : 0;
    model.legs.forEach((leg, i) => { leg.rotation.x = air ? (i < 2 ? -0.9 : 0.9) : Math.sin(stride + (i < 2 ? 0 : 2.4) + (i % 2) * 0.5) * (swing ? 0.8 : 0); });
    model.neck.rotation.x = 0.35 + swing * 0.12;
    model.group.position.set(at.x, at.y + Math.abs(swing) * 0.5, at.z);
    model.group.rotation.set(0, at.heading, 0);
  }

  return {
    whistle, mount, dismount, hide, update,
    get riding() { return mode === 'ridden'; },
    get near() { return (mode === 'waiting' || mode === 'coming') && !walker.state.airborne && gap() < NEAR; },
  };
}

// First person on horseback (controls/Views.js); third person is the vehicles' own chase camera (main.js aim).
export const RIDE_VIEW = { eye: 13, nose: 0, back: 34, up: 17 };
