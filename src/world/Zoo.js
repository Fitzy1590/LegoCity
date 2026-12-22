import * as THREE from 'three';
import { createKit } from '../gfx/Kit.js';
import { note } from '../fx/Sound.js';

// The zoo: twelve animals in open pens beside a path. On foot, walk up to one and a hand and a
// carrot appear: pat it or feed it. Each answers in its own way. Vehicles cannot hurt them: they
// step out of the way. Every pat, feed and horn call also raises an 'animal' event for the sounds.

const legs = (kit, c, u, v, h, t = 1.4) => [-u, u].forEach((x) => [-v, v].forEach((z) => kit.box(c, x, 0, z, t, h, t)));
const eyes = (kit, x, y, z, s = 0.6) => [-x, x].forEach((u) => kit.box('black', u, y, z, s, s, 0.3));

// name, draw (facing +z), mouth [y, z], food colour, call [from Hz, to Hz], and how it shows joy:
// move(g, t) with t counting seconds since it started.
const ANIMALS = [
  { name: 'giraffe', mouth: [27, 9], food: 'green', call: [220, 330], move: (g, t) => { g.rotation.x = Math.sin(t * 4) * 0.14; },
    draw: (kit) => {
      legs(kit, 'yellow', 2, 3, 8);
      kit.brick('yellow', 0, 8, 0, 6, 5, 9);
      for (let i = 0; i < 6; i++) kit.box(i % 2 ? 'orange' : 'yellow', 0, 13 + i * 2.2, 3 + i * 0.4, 2.2, 2.3, 2.2);
      kit.brick('yellow', 0, 26, 6.6, 3, 2.6, 4.6);
      [-0.8, 0.8].forEach((u) => kit.cyl('brown', u, 29.6, 5.4, 0.35, 1.8));
      eyes(kit, 1.6, 27.6, 8, 0.6);
      [[3.1, 10, -2], [-3.1, 11, 1], [3.1, 9, 2]].forEach(([u, y, v]) => kit.box('brown', u, y, v, 0.3, 2, 2));
    } },
  { name: 'elephant', mouth: [3, 14], food: 'orange', call: [180, 620], move: (g, t) => { g.position.y = Math.abs(Math.sin(t * 5)) * 1.4; g.rotation.x = -Math.abs(Math.sin(t * 2.5)) * 0.2; },
    draw: (kit) => {
      legs(kit, 'grey', 3, 3.5, 6, 3);
      kit.brick('grey', 0, 6, 0, 10, 8, 12);
      kit.brick('grey', 0, 8, 8, 7, 7, 5);
      [-5.2, 5.2].forEach((u) => kit.box('grey', u, 8, 7, 3.6, 7, 1));
      for (let i = 0; i < 5; i++) kit.box('grey', 0, 10 - i * 2, 11 + i * 0.5, 2, 2.2, 2);
      [-2, 2].forEach((u) => kit.box('white', u, 7.4, 11.6, 0.8, 0.8, 4));
      eyes(kit, 2, 12.6, 10.6, 0.8);
    } },
  { name: 'lion', mouth: [6, 7.5], food: 'red', call: [240, 70], move: (g, t) => { const k = 1 + Math.abs(Math.sin(t * 3)) * 0.18; g.scale.set(k, k, k); },
    draw: (kit) => {
      legs(kit, 'tan', 1.8, 2.8, 3);
      kit.brick('tan', 0, 3, 0, 5.4, 4, 8);
      kit.brick('orange', 0, 4, 4.4, 7.4, 7, 2.4);
      kit.box('tan', 0, 5, 5.8, 4.4, 4.4, 1.6);
      kit.box('brown', 0, 6.4, 6.8, 1.4, 1, 0.5);
      eyes(kit, 1.2, 8, 6.7);
      kit.box('tan', 0, 6, -5.4, 0.8, 0.8, 3.4);
      kit.box('brown', 0, 5.6, -7.4, 1.6, 1.6, 1.4);
    } },
  { name: 'zebra', mouth: [8, 8], food: 'green', call: [700, 420], move: (g, t) => { g.rotation.x = -Math.abs(Math.sin(t * 4)) * 0.35; g.position.y = Math.abs(Math.sin(t * 4)) * 1.6; },
    draw: (kit) => {
      legs(kit, 'white', 1.5, 3, 4.6, 1.1);
      for (let i = 0; i < 6; i++) kit.box(i % 2 ? 'black' : 'white', 0, 4.6, -3.6 + i * 1.44, 4.4, 3.8, 1.46);
      for (let i = 0; i < 3; i++) kit.box(i % 2 ? 'black' : 'white', 0, 7.8 + i * 1.3, 3.8 + i * 0.5, 2.2, 1.4, 2);
      kit.box('white', 0, 10, 6.2, 2.4, 2.2, 3.4);
      kit.box('black', 0, 9.8, 8, 2.2, 1.6, 0.8);
      kit.box('black', 0, 11.4, 4.6, 0.6, 2, 2.4);
      eyes(kit, 0.9, 11.2, 7.9);
    } },
  { name: 'monkey', mouth: [7.4, 3], food: 'yellow', call: [600, 1100], move: (g, t) => { g.position.y = Math.abs(Math.sin(t * 7)) * 5; g.rotation.y += Math.min(1, t) * Math.PI * 4; },
    draw: (kit) => {
      [-1.2, 1.2].forEach((u) => kit.box('brown', u, 0, 0, 1.2, 2.6, 1.4));
      kit.brick('brown', 0, 2.6, 0, 4, 4, 3);
      kit.box('tan', 0, 3, 1.6, 2.4, 2.8, 0.3);
      kit.box('brown', 0, 6.6, 0.2, 3.8, 3.6, 3.2);
      kit.box('tan', 0, 6.8, 2, 2.8, 2.8, 0.6);
      [-2.4, 2.4].forEach((u) => { kit.box('tan', u, 8, 0, 1, 1.6, 1); kit.box('brown', u * 1.15, 3, 0, 1, 4, 1.2); });
      eyes(kit, 0.7, 8.4, 2.4);
      for (let i = 0; i < 4; i++) kit.box('brown', 0, 2.8 + i * 1.3, -2.2 - (i % 3) * 0.6, 0.7, 1.4, 0.7);
    } },
  { name: 'panda', mouth: [7.6, 3.6], food: 'lime', call: [340, 280], move: (g, t) => { g.rotation.z = Math.sin(t * 5) * 0.35; },
    draw: (kit) => {
      [-2.2, 2.2].forEach((u) => kit.box('black', u, 0, 1.2, 2, 2, 3.4));
      kit.brick('white', 0, 1, 0, 6, 5, 5);
      [-3.4, 3.4].forEach((u) => kit.box('black', u, 3, 0.6, 1.4, 3, 2.2));
      kit.brick('white', 0, 6, 0.4, 5.6, 4.6, 4.6);
      [-2.4, 2.4].forEach((u) => kit.box('black', u, 10.4, 0, 1.8, 1.8, 1.2));
      [-1.4, 1.4].forEach((u) => kit.box('black', u, 8.6, 2.8, 1.5, 1.6, 0.2));
      kit.box('black', 0, 7.6, 3, 1.2, 0.8, 0.5);
    } },
  { name: 'penguin', mouth: [6.6, 3.2], food: 'glass', call: [900, 620], move: (g, t) => { g.rotation.z = Math.sin(t * 11) * 0.28; g.position.y = Math.abs(Math.sin(t * 11)) * 0.8; },
    draw: (kit) => {
      [-1.1, 1.1].forEach((u) => kit.box('orange', u, 0, 0.8, 1.6, 0.7, 2.4));
      kit.brick('black', 0, 0.7, 0, 4.4, 6, 3.4);
      kit.box('white', 0, 1.2, 1.8, 3, 4.8, 0.3);
      kit.brick('black', 0, 6.7, 0, 3.6, 3, 3.2);
      kit.box('orange', 0, 7, 2.2, 1.2, 0.8, 1.4);
      eyes(kit, 0.8, 8.4, 1.7);
      [-2.6, 2.6].forEach((u) => kit.box('black', u, 2.4, 0, 0.6, 3.8, 1.8));
    } },
  { name: 'hippo', mouth: [4.6, 9], food: 'red', call: [110, 90], move: (g, t) => { const k = Math.abs(Math.sin(t * 3.5)); g.scale.set(1 + k * 0.12, 1 - k * 0.12, 1 + k * 0.08); },
    draw: (kit) => {
      legs(kit, 'purple', 2.8, 3.2, 2.6, 2.4);
      kit.brick('purple', 0, 2.6, -0.5, 8.6, 5.6, 10);
      kit.brick('purple', 0, 3.4, 6, 6.4, 4.4, 4);
      kit.box('pink', 0, 3.4, 8.2, 6, 1.4, 0.4);
      [-2.2, 2.2].forEach((u) => { kit.box('purple', u, 8.2, 4.6, 1.2, 1.4, 1); kit.box('black', u * 0.7, 6.4, 8.1, 0.7, 0.7, 0.3); });
      eyes(kit, 2, 7.2, 8.05, 0.7);
    } },
  { name: 'crocodile', mouth: [2.6, 10], food: 'pink', call: [130, 260], move: (g, t) => { g.rotation.y += Math.sin(t * 9) * 0.3; },
    draw: (kit) => {
      legs(kit, 'green', 2.6, 3, 1.2, 1.4);
      kit.brick('green', 0, 1.2, 0, 4.6, 2.4, 9);
      kit.box('green', 0, 2.2, 7.2, 3.4, 1.4, 5.4);
      kit.box('green', 0, 0.7, 7.2, 3.2, 1, 5.4);
      for (let i = 0; i < 4; i++) [-1.5, 1.5].forEach((u) => kit.box('white', u, 1.7, 5.4 + i * 1.3, 0.4, 0.5, 0.5));
      [-1.2, 1.2].forEach((u) => { kit.box('lime', u, 3.6, 4.6, 1.2, 1.2, 1.2); kit.box('black', u, 4, 5.2, 0.5, 0.5, 0.2); });
      for (let i = 0; i < 4; i++) kit.box('green', 0, 1.6, -5.6 - i * 2, 3.4 - i * 0.7, 1.8 - i * 0.3, 2.2);
    } },
  { name: 'flamingo', mouth: [9, 4.6], food: 'orange', call: [520, 780], move: (g, t) => { g.rotation.y += t * 7; },
    draw: (kit) => {
      [-0.6, 0.6].forEach((u) => kit.box('orange', u, 0, 0, 0.4, 5, 0.4));
      kit.brick('pink', 0, 5, -0.4, 3.2, 2.6, 4.6);
      for (let i = 0; i < 4; i++) kit.box('pink', 0, 7.4 + i * 1.1, 1.8 + (i % 2) * 0.5, 0.9, 1.2, 0.9);
      kit.box('pink', 0, 11.6, 2.4, 1.8, 1.6, 2);
      kit.box('black', 0, 11.4, 4, 0.8, 0.8, 1.4);
      eyes(kit, 0.6, 12.4, 3.4, 0.4);
    } },
  { name: 'kangaroo', mouth: [10, 3.6], food: 'lime', call: [300, 500], move: (g, t) => { g.position.y = Math.abs(Math.sin(t * 6)) * 7; },
    draw: (kit) => {
      [-1.6, 1.6].forEach((u) => kit.box('orange', u, 0, 0.8, 1.4, 1, 4));
      [-1.6, 1.6].forEach((u) => kit.box('orange', u, 1, -0.6, 1.6, 2.6, 2));
      kit.brick('orange', 0, 3, 0, 3.8, 5.4, 3.4);
      kit.box('tan', 0, 3.4, 1.8, 2.6, 3, 0.4);
      kit.box('brown', 0, 5.8, 2.3, 1.2, 1.4, 1);
      kit.box('orange', 0, 8.4, 0.8, 2.6, 2.6, 3);
      [-0.8, 0.8].forEach((u) => kit.box('orange', u, 11, 0, 0.7, 2.4, 0.8));
      eyes(kit, 0.8, 10, 2.4, 0.5);
      for (let i = 0; i < 4; i++) kit.box('orange', 0, 3.4 - i * 0.9, -2.4 - i * 1.6, 1.6 - i * 0.2, 1.4, 1.8);
    } },
  { name: 'tortoise', mouth: [2.6, 6.8], food: 'green', call: [160, 200], move: (g, t) => { g.rotation.y += t * 2.2; g.position.y = Math.abs(Math.sin(t * 3)); },
    draw: (kit) => {
      legs(kit, 'lime', 2.8, 2.6, 1.6, 1.6);
      kit.brick('brown', 0, 1.6, 0, 7, 2, 7.6);
      kit.brick('green', 0, 3.6, 0, 5.4, 1.8, 6);
      kit.brick('brown', 0, 5.4, 0, 3, 1.2, 3.6);
      kit.box('lime', 0, 2, 5.2, 2.2, 2, 2.8);
      eyes(kit, 0.8, 3.2, 6.7, 0.5);
    } },
];

const ICONS = {
  pat: '<path d="M8 18V9a2 2 0 014 0v6V6a2 2 0 014 0v9V7a2 2 0 014 0v9-6a2 2 0 014 0v11c0 6-4 9-9 9s-7-3-10-10c-1-3 2-4 3-2z"/>',
  feed: '<path d="M6 27c1-7 8-16 13-15s3 4 3 4c1 4-10 10-16 11z" fill="#fe8a18"/><path d="M20 12c0-5 2-8 5-8 0 3-1 5-3 7 3-2 6-2 8 0-2 3-5 4-8 3" fill="#10b981"/>',
};

export function createZoo(scene, group, x, z, { fixed, flat }) {
  flat(group, 0x4a9e45, x, z, 116, 116, 0.14);
  flat(group, 0xd9b56c, x, z, 116, 14, 0.22);
  flat(group, 0xd9b56c, x - 18, z, 7, 112, 0.21);
  flat(group, 0xd9b56c, x + 18, z, 7, 112, 0.21);
  flat(group, 0x2f9be8, x - 36, z - 44, 28, 22, 0.24);
  fixed(group, (kit) => {
    // Low rails behind and between the pens, and a tall gate at each end of the path.
    [-55, 55].forEach((v) => kit.box('brown', x, 1.6, z + v, 110, 0.5, 0.4));
    for (let u = -54; u <= 54; u += 9) [-55, 55].forEach((v) => kit.box('brown', x + u, 0, z + v, 0.8, 3, 0.8));
    [-56, 56].forEach((u) => {
      [-9, 9].forEach((v) => kit.box('red', x + u, 0, z + v, 2.4, 17, 2.4));
      kit.brick('yellow', x + u, 17, z, 3, 4, 22);
    });
  });

  const animals = ANIMALS.map((a, i) => {
    const col = i % 3, row = Math.floor(i / 3);
    const home = { x: x + (col - 1) * 36, z: z + [-42, -20, 20, 42][row] };
    const g = fixed(new THREE.Group(), a.draw);
    const face = home.z < z ? 0 : Math.PI;   // towards the path
    g.position.set(home.x, 0, home.z);
    g.rotation.y = face;
    group.add(g);
    const top = new THREE.Box3().setFromObject(g).max.y;
    return { ...a, g, home, face, top, at: { x: home.x, z: home.z }, t: 0, joy: 0 };
  });

  // Hearts for a pat and a bite of food for a feed: one of each, moved to whoever is being visited.
  const hearts = fixed(new THREE.Group(), (kit) => [[0, 0], [-3, 2.4], [2.6, 3.6]].forEach(([u, v]) => {
    kit.box('pink', u - 0.6, v + 0.6, 0, 1.3, 1.3, 0.8);
    kit.box('pink', u + 0.6, v + 0.6, 0, 1.3, 1.3, 0.8);
    kit.box('pink', u, v - 0.2, 0, 1.2, 1, 0.8);
  }));
  const bite = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.2, 2.2), new THREE.MeshStandardMaterial({ roughness: 0.5 }));
  const COLOURS = { green: 0x287f46, orange: 0xfe8a18, red: 0xc91a09, yellow: 0xf2cd37, lime: 0x9bbf2a, glass: 0x9fd8ff, pink: 0xe4509a };
  hearts.visible = bite.visible = false;
  bite.userData.debris = true;
  group.add(hearts, bite);

  const buttons = document.createElement('div');
  buttons.id = 'zoo';
  buttons.hidden = true;
  buttons.style.cssText = 'position:fixed;left:0;right:0;bottom:38%;display:flex;justify-content:center;gap:24px;z-index:6;pointer-events:none';
  for (const [what, icon] of Object.entries(ICONS)) {
    const b = document.createElement('button');
    b.dataset.zoo = what;
    b.setAttribute('aria-label', what === 'pat' ? 'Pat' : 'Feed');
    b.style.cssText = 'pointer-events:auto;width:88px;height:88px;border-radius:50%;border:4px solid #fff;background:#0f172a;padding:14px;touch-action:manipulation';
    b.innerHTML = `<svg viewBox="0 0 34 34" width="100%" height="100%" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round">${icon}</svg>`;
    b.addEventListener('click', () => visit(what));
    buttons.append(b);
  }
  document.body.append(buttons);
  document.head.insertAdjacentHTML('beforeend', '<style>#zoo[hidden]{display:none!important}</style>');   // the flex row must still hide

  let near = null, shown = null, clock = 0, what = '';
  function call(a, why) {
    window.dispatchEvent(new CustomEvent('animal', { detail: { kind: a.name, what: why } }));
    note(a.call[0], 0, 0.5, 'triangle', 0.09, a.call[1]);
  }
  function visit(kind) {
    const a = near;
    if (!a) return;
    what = kind;
    shown = a;
    clock = 0;
    a.joy = 2.2;
    a.t = 0;
    call(a, kind);
  }

  function update(dt, s) {
    const onFoot = s.type === 'walker';
    near = null;
    let best = 16;
    for (const a of animals) {
      // Anything driving nearby: step aside, and wander home once it has gone.
      let tx = a.home.x, tz = a.home.z;
      const dx = a.home.x - s.x, dz = a.home.z - s.z, d = Math.hypot(dx, dz);
      if (!onFoot && d < 14 && s.y < 12) {
        tx += (dx / (d || 1)) * (16 - d);
        tz += (dz / (d || 1)) * (16 - d);
      }
      const k = Math.min(1, dt * 8);
      a.at.x += (tx - a.at.x) * k;
      a.at.z += (tz - a.at.z) * k;
      a.g.position.set(a.at.x, 0, a.at.z);
      a.g.rotation.set(0, a.face, 0);
      a.g.scale.setScalar(1);
      if (a.joy > 0) {
        a.joy -= dt;
        a.t += dt;
        a.move(a.g, a.t);
      }
      if (onFoot && d < best) {
        best = d;
        near = a;
      }
    }
    buttons.hidden = !near;
    hearts.visible = bite.visible = false;
    if (!shown) return;
    clock += dt;
    if (clock > 2.2) {
      shown = null;
      return;
    }
    const { x: ax, z: az } = shown.at, fz = Math.cos(shown.face), [y, out] = shown.mouth;
    if (what === 'pat') {
      hearts.visible = true;
      hearts.position.set(ax, shown.top + 1 + clock * 3, az);
    } else {
      bite.visible = clock < 1.6;
      bite.material.color.setHex(COLOURS[shown.food]);
      bite.position.set(ax, y, az + fz * (out + 1));
      bite.scale.setScalar(Math.max(0.1, 1 - clock / 1.8) * (1 + Math.abs(Math.sin(clock * 14)) * 0.25));
    }
  }

  // A vehicle's horn: the animals nearby call back.
  function horn(s) {
    const heard = animals.filter((a) => Math.hypot(s.x - a.home.x, s.z - a.home.z) < 60);
    heard.forEach((a) => { a.joy = 1.4 + Math.random() * 0.6; a.t = 0; });
    if (heard.length) call(heard[Math.floor(Math.random() * heard.length)], 'call');
  }

  return { update, horn, hide: () => { buttons.hidden = true; } };
}
