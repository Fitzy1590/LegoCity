import * as THREE from 'three';
import { createKit } from '../gfx/Kit.js';
import { note } from '../fx/Sound.js';

// The zoo: twelve animals in pens beside a path. On foot, walk up to one and a hand and its food
// appear: pat it (F) or feed it (E). Six of them make up the tour, each with a happiness heart; when
// all six are full a 'zoo-complete' event is raised. Vehicles cannot hurt the animals: they step out
// of the way. Every pat, feed and horn call also raises an 'animal' event for the sounds.

const legs = (kit, c, u, v, h, t = 1.4) => [-u, u].forEach((x) => [-v, v].forEach((z) => kit.box(c, x, 0, z, t, h, t)));
const eyes = (kit, x, y, z, s = 0.6) => [-x, x].forEach((u) => kit.box('black', u, y, z, s, s, 0.3));

// name, draw (facing +z), mouth [y, z], food colour, call [from Hz, to Hz], and how it shows joy:
// move(g, t) with t counting seconds since it started.
const ANIMALS = [
  { name: 'giraffe', mouth: [27, 9], food: 'leaves', call: [220, 330], start: 25, pivot: [0, 13, 3],
    move: (g, t, p) => { p.rotation.x = Math.sin(Math.min(1, t / 2.2) * Math.PI) * 1.35; },   // the long neck comes down
    part: (kit) => {
      for (let i = 0; i < 6; i++) kit.box(i % 2 ? 'orange' : 'yellow', 0, i * 2.2, i * 0.4, 2.2, 2.3, 2.2);
      kit.brick('yellow', 0, 13, 3.6, 3, 2.6, 4.6);
      [-0.8, 0.8].forEach((u) => kit.cyl('brown', u, 16.6, 2.4, 0.35, 1.8));
      eyes(kit, 1.6, 14.6, 5, 0.6);
    },
    draw: (kit) => {
      legs(kit, 'yellow', 2, 3, 8);
      kit.brick('yellow', 0, 8, 0, 6, 5, 9);
      [[3.1, 10, -2], [-3.1, 11, 1], [3.1, 9, 2]].forEach(([u, y, v]) => kit.box('brown', u, y, v, 0.3, 2, 2));
    } },
  { name: 'elephant', mouth: [3, 14], food: 'apple', start: 30, spray: true, call: [180, 620], move: (g, t) => { g.position.y = Math.abs(Math.sin(t * 5)) * 1.4; g.rotation.x = -Math.abs(Math.sin(t * 2.5)) * 0.2; },
    draw: (kit) => {
      legs(kit, 'grey', 3, 3.5, 6, 3);
      kit.brick('grey', 0, 6, 0, 10, 8, 12);
      kit.brick('grey', 0, 8, 8, 7, 7, 5);
      [-5.2, 5.2].forEach((u) => kit.box('grey', u, 8, 7, 3.6, 7, 1));
      for (let i = 0; i < 5; i++) kit.box('grey', 0, 10 - i * 2, 11 + i * 0.5, 2, 2.2, 2);
      [-2, 2].forEach((u) => kit.box('white', u, 7.4, 11.6, 0.8, 0.8, 4));
      eyes(kit, 2, 12.6, 10.6, 0.8);
    } },
  { name: 'lion', mouth: [6, 7.5], food: 'meat', call: [240, 70], start: 20, pivot: [0, 6, -4],
    // A happy roar and a wagging tail.
    move: (g, t, p) => { const k = 1 + Math.abs(Math.sin(t * 3)) * 0.18; g.scale.set(k, k, k); p.rotation.y = Math.sin(t * 12) * 0.8; },
    part: (kit) => { kit.box('tan', 0, 0, -1.4, 0.8, 0.8, 3.4); kit.box('brown', 0, -0.4, -3.4, 1.6, 1.6, 1.4); },
    draw: (kit) => {
      legs(kit, 'tan', 1.8, 2.8, 3);
      kit.brick('tan', 0, 3, 0, 5.4, 4, 8);
      kit.brick('orange', 0, 4, 4.4, 7.4, 7, 2.4);
      kit.box('tan', 0, 5, 5.8, 4.4, 4.4, 1.6);
      kit.box('brown', 0, 6.4, 6.8, 1.4, 1, 0.5);
      eyes(kit, 1.2, 8, 6.7);
    } },
  { name: 'zebra', mouth: [8, 8], food: 'leaves', call: [700, 420], move: (g, t) => { g.rotation.x = -Math.abs(Math.sin(t * 4)) * 0.35; g.position.y = Math.abs(Math.sin(t * 4)) * 1.6; },
    draw: (kit) => {
      legs(kit, 'white', 1.5, 3, 4.6, 1.1);
      for (let i = 0; i < 6; i++) kit.box(i % 2 ? 'black' : 'white', 0, 4.6, -3.6 + i * 1.44, 4.4, 3.8, 1.46);
      for (let i = 0; i < 3; i++) kit.box(i % 2 ? 'black' : 'white', 0, 7.8 + i * 1.3, 3.8 + i * 0.5, 2.2, 1.4, 2);
      kit.box('white', 0, 10, 6.2, 2.4, 2.2, 3.4);
      kit.box('black', 0, 9.8, 8, 2.2, 1.6, 0.8);
      kit.box('black', 0, 11.4, 4.6, 0.6, 2, 2.4);
      eyes(kit, 0.9, 11.2, 7.9);
    } },
  { name: 'monkey', mouth: [7.4, 3], food: 'banana', call: [600, 1100], start: 10,
    move: (g, t) => { g.position.z -= Math.min(1, t * 3) * 3; g.position.y = Math.abs(Math.sin(t * 6)) * 12; },   // up and down the rope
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
  { name: 'panda', mouth: [7.6, 3.6], food: 'bamboo', call: [340, 280], start: 15,
    // A roll right over and back, about its middle.
    move: (g, t) => { const a = Math.sin(Math.min(1, t / 2.2) * Math.PI) * Math.PI * 2; g.rotation.z = a; g.position.x += Math.sin(a) * 6; g.position.y = (1 - Math.cos(a)) * 6; },
    draw: (kit) => {
      [-2.2, 2.2].forEach((u) => kit.box('black', u, 0, 1.2, 2, 2, 3.4));
      kit.brick('white', 0, 1, 0, 6, 5, 5);
      [-3.4, 3.4].forEach((u) => kit.box('black', u, 3, 0.6, 1.4, 3, 2.2));
      kit.brick('white', 0, 6, 0.4, 5.6, 4.6, 4.6);
      [-2.4, 2.4].forEach((u) => kit.box('black', u, 10.4, 0, 1.8, 1.8, 1.2));
      [-1.4, 1.4].forEach((u) => kit.box('black', u, 8.6, 2.8, 1.5, 1.6, 0.2));
      kit.box('black', 0, 7.6, 3, 1.2, 0.8, 0.5);
    } },
  { name: 'penguin', mouth: [6.6, 3.2], food: 'fish', call: [900, 620], start: 40,
    // Waddle to the pool, dive under, and come back.
    move: (g, t) => { const k = Math.sin(Math.min(1, t / 2.2) * Math.PI); g.position.x -= k * 13; g.position.y = k > 0.75 ? -(k - 0.75) * 28 : Math.abs(Math.sin(t * 11)) * 0.8; g.rotation.z = Math.sin(t * 11) * 0.28; },
    draw: (kit) => {
      [-1.1, 1.1].forEach((u) => kit.box('orange', u, 0, 0.8, 1.6, 0.7, 2.4));
      kit.brick('black', 0, 0.7, 0, 4.4, 6, 3.4);
      kit.box('white', 0, 1.2, 1.8, 3, 4.8, 0.3);
      kit.brick('black', 0, 6.7, 0, 3.6, 3, 3.2);
      kit.box('orange', 0, 7, 2.2, 1.2, 0.8, 1.4);
      eyes(kit, 0.8, 8.4, 1.7);
      [-2.6, 2.6].forEach((u) => kit.box('black', u, 2.4, 0, 0.6, 3.8, 1.8));
    } },
  { name: 'hippo', mouth: [4.6, 9], food: 'apple', call: [110, 90], move: (g, t) => { const k = Math.abs(Math.sin(t * 3.5)); g.scale.set(1 + k * 0.12, 1 - k * 0.12, 1 + k * 0.08); },
    draw: (kit) => {
      legs(kit, 'purple', 2.8, 3.2, 2.6, 2.4);
      kit.brick('purple', 0, 2.6, -0.5, 8.6, 5.6, 10);
      kit.brick('purple', 0, 3.4, 6, 6.4, 4.4, 4);
      kit.box('pink', 0, 3.4, 8.2, 6, 1.4, 0.4);
      [-2.2, 2.2].forEach((u) => { kit.box('purple', u, 8.2, 4.6, 1.2, 1.4, 1); kit.box('black', u * 0.7, 6.4, 8.1, 0.7, 0.7, 0.3); });
      eyes(kit, 2, 7.2, 8.05, 0.7);
    } },
  { name: 'crocodile', mouth: [2.6, 10], food: 'meat', call: [130, 260], move: (g, t) => { g.rotation.y += Math.sin(t * 9) * 0.3; },
    draw: (kit) => {
      legs(kit, 'green', 2.6, 3, 1.2, 1.4);
      kit.brick('green', 0, 1.2, 0, 4.6, 2.4, 9);
      kit.box('green', 0, 2.2, 7.2, 3.4, 1.4, 5.4);
      kit.box('green', 0, 0.7, 7.2, 3.2, 1, 5.4);
      for (let i = 0; i < 4; i++) [-1.5, 1.5].forEach((u) => kit.box('white', u, 1.7, 5.4 + i * 1.3, 0.4, 0.5, 0.5));
      [-1.2, 1.2].forEach((u) => { kit.box('lime', u, 3.6, 4.6, 1.2, 1.2, 1.2); kit.box('black', u, 4, 5.2, 0.5, 0.5, 0.2); });
      for (let i = 0; i < 4; i++) kit.box('green', 0, 1.6, -5.6 - i * 2, 3.4 - i * 0.7, 1.8 - i * 0.3, 2.2);
    } },
  { name: 'flamingo', mouth: [9, 4.6], food: 'fish', call: [520, 780], move: (g, t) => { g.rotation.y += t * 7; },
    draw: (kit) => {
      [-0.6, 0.6].forEach((u) => kit.box('orange', u, 0, 0, 0.4, 5, 0.4));
      kit.brick('pink', 0, 5, -0.4, 3.2, 2.6, 4.6);
      for (let i = 0; i < 4; i++) kit.box('pink', 0, 7.4 + i * 1.1, 1.8 + (i % 2) * 0.5, 0.9, 1.2, 0.9);
      kit.box('pink', 0, 11.6, 2.4, 1.8, 1.6, 2);
      kit.box('black', 0, 11.4, 4, 0.8, 0.8, 1.4);
      eyes(kit, 0.6, 12.4, 3.4, 0.4);
    } },
  { name: 'kangaroo', mouth: [10, 3.6], food: 'leaves', call: [300, 500], move: (g, t) => { g.position.y = Math.abs(Math.sin(t * 6)) * 7; },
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
  { name: 'tortoise', mouth: [2.6, 6.8], food: 'leaves', call: [160, 200], move: (g, t) => { g.rotation.y += t * 2.2; g.position.y = Math.abs(Math.sin(t * 3)); },
    draw: (kit) => {
      legs(kit, 'lime', 2.8, 2.6, 1.6, 1.6);
      kit.brick('brown', 0, 1.6, 0, 7, 2, 7.6);
      kit.brick('green', 0, 3.6, 0, 5.4, 1.8, 6);
      kit.brick('brown', 0, 5.4, 0, 3, 1.2, 3.6);
      kit.box('lime', 0, 2, 5.2, 2.2, 2, 2.8);
      eyes(kit, 0.8, 3.2, 6.7, 0.5);
    } },
];

// What each likes, drawn for the feed button and built in bricks for the tray.
const FOODS = {
  apple: { icon: '<circle cx="17" cy="20" r="10" fill="#c91a09"/><path d="M17 10V4M17 8c3-4 7-3 7-3-1 4-4 4-7 3" fill="#10b981"/>',
    draw: (kit) => { kit.box('red', 0, 0, 0, 2.2, 2, 2.2); kit.box('green', 0, 2, 0, 0.5, 0.8, 0.5); } },
  banana: { icon: '<path d="M6 10c0 12 10 20 23 15-9 0-15-6-17-17z" fill="#f2cd37"/>',
    draw: (kit) => [-1.1, 0, 1.1].forEach((u, i) => kit.box('yellow', u, i === 1 ? 0 : 0.5, 0, 1.2, 1, 1)) },
  fish: { icon: '<path d="M4 17c5-8 15-8 20 0-5 8-15 8-20 0zm20 0l7-6v12z" fill="#2f9be8"/><circle cx="10" cy="15" r="1.5"/>',
    draw: (kit) => { kit.box('blue', 0, 0, 0, 2.6, 1.3, 1); kit.box('glass', -2, 0.1, 0, 1, 1.8, 0.8); } },
  meat: { icon: '<path d="M20 20l7 7" stroke-width="4"/><circle cx="26" cy="30" r="2.5" fill="#fff"/><circle cx="30" cy="26" r="2.5" fill="#fff"/><path d="M5 14c0-8 10-12 15-6s3 10-1 14-14 0-14-8z" fill="#a0522d"/>',
    draw: (kit) => { kit.box('red', 0, 0, 0, 2.6, 1.8, 2); kit.box('white', 2, 0.6, 0, 1.6, 0.6, 0.6); } },
  bamboo: { icon: '<path d="M11 31V3M22 31V8" stroke="#9bbf2a" stroke-width="6"/><path d="M8 12h6M8 22h6M19 18h6" />',
    draw: (kit) => [-0.7, 0.7].forEach((u) => kit.box('lime', u, 0, 0, 0.8, 4, 0.8)) },
  leaves: { icon: '<path d="M6 28C6 12 16 5 30 5c0 15-9 24-24 23z" fill="#10b981"/><path d="M6 28L24 11"/>',
    draw: (kit) => [[0, 0], [-1.2, 0.8], [1.2, 0.8]].forEach(([u, y]) => kit.box('green', u, y, 0, 1.6, 0.7, 1.6)) },
};
const HAND = '<path d="M8 18V9a2 2 0 014 0v6V6a2 2 0 014 0v9V7a2 2 0 014 0v9-6a2 2 0 014 0v11c0 6-4 9-9 9s-7-3-10-10c-1-3 2-4 3-2z"/>';
const HEART = 'M17 29C6 21 3 16 3 11a7 7 0 0114-2 7 7 0 0114 2c0 5-3 10-14 18z';
const svg = (inner) => `<svg viewBox="0 0 34 34" width="100%" height="100%" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round">${inner}</svg>`;
// A heart that fills from the bottom as the animal gets happier.
const meter = (id) => svg(`<clipPath id="${id}"><rect x="0" y="34" width="34" height="34"/></clipPath><path d="${HEART}" fill="#334155"/><path d="${HEART}" fill="#f472b6" clip-path="url(#${id})"/>`);
const fill = (el, value) => el.querySelector('rect').setAttribute('y', 29 - (value / 100) * 25);

export function createZoo(scene, group, x, z, { fixed, flat, camera, reward }) {
  flat(group, 0x4a9e45, x, z, 116, 116, 0.14);
  flat(group, 0xd9b56c, x, z, 116, 14, 0.22);
  flat(group, 0xd9b56c, x - 18, z, 7, 112, 0.21);
  flat(group, 0xd9b56c, x + 18, z, 7, 112, 0.21);
  fixed(group, (kit) => {
    // Low rails behind and between the pens, and a tall gate at each end of the path.
    [-55, 55].forEach((v) => kit.box('brown', x, 1.6, z + v, 110, 0.5, 0.4));
    for (let u = -54; u <= 54; u += 9) [-55, 55].forEach((v) => kit.box('brown', x + u, 0, z + v, 0.8, 3, 0.8));
    [-56, 56].forEach((u) => {
      [-9, 9].forEach((v) => kit.box('red', x + u, 0, z + v, 2.4, 17, 2.4));
      [-9, 9].forEach((v) => kit.brick('yellow', x + u, 17, z + v, 4, 3, 4));   // post tops: no bar to block the view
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
    let p = null;
    if (a.part) {
      p = fixed(new THREE.Group(), a.part);
      p.position.set(...a.pivot);
      g.add(p);
    }
    const top = new THREE.Box3().setFromObject(g).max.y;
    return { ...a, g, p, home, face, top, at: { x: home.x, z: home.z }, t: 0, joy: 0, happy: a.start };
  });
  const tour = animals.filter((a) => a.start !== undefined);   // the six whose happiness counts

  // Their corners: a feeding tray each, the lion's tree, the monkey's rope, the panda's bamboo and
  // the penguin's ice slide and pool.
  const home = (name) => animals.find((a) => a.name === name).home;
  const trayZ = (a) => a.home.z + Math.cos(a.face) * (a.mouth[1] + 3);
  flat(group, 0x2f9be8, home('penguin').x - 13, home('penguin').z, 10, 12, 0.26);
  fixed(group, (kit) => {
    tour.forEach((a) => kit.box('brown', a.home.x, 0, trayZ(a), 5, 0.7, 3.4));
    const lion = home('lion'), monkey = home('monkey'), panda = home('panda'), penguin = home('penguin');
    kit.cyl('brown', lion.x + 10, 6, lion.z - 4, 1.2, 12);
    [13, 10, 6].forEach((w, i) => kit.brick('green', lion.x + 10, 12 + i * 2.2, lion.z - 4, w, 2.2, w));
    [-6, 6].forEach((u) => kit.box('brown', monkey.x + u, 0, monkey.z - 3, 1.2, 20, 1.2));
    kit.box('brown', monkey.x, 20, monkey.z - 3, 14, 1.2, 1.2);
    kit.box('tan', monkey.x, 4, monkey.z - 3, 0.4, 16, 0.4);
    [[7, -5], [9, -2], [8, 3], [-8, -4], [-9, 1]].forEach(([u, v], i) => kit.cyl('lime', panda.x + u, 5 + (i % 3), panda.z + v, 0.5, 10 + (i % 3) * 2));
    kit.box('white', penguin.x - 6, 3, penguin.z - 5, 10, 0.8, 4, 0, 0, 0.5);
    kit.box('white', penguin.x - 2, 0, penguin.z - 5, 3, 5, 4);
  });

  // The elephant's trunk full of water.
  const water = fixed(new THREE.Group(), (kit) => {
    for (let i = 0; i < 12; i++) kit.box('glass', (i % 3 - 1) * i * 0.25, Math.sin((i / 11) * Math.PI) * 8, i * 1.3, 0.9, 0.9, 0.9);
  });
  water.visible = false;
  group.add(water);

  // Hearts for a pat and a bite of food for a feed: one of each, moved to whoever is being visited.
  const hearts = fixed(new THREE.Group(), (kit) => [[0, 0], [-3, 2.4], [2.6, 3.6]].forEach(([u, v]) => {
    kit.box('pink', u - 0.6, v + 0.6, 0, 1.3, 1.3, 0.8);
    kit.box('pink', u + 0.6, v + 0.6, 0, 1.3, 1.3, 0.8);
    kit.box('pink', u, v - 0.2, 0, 1.2, 1, 0.8);
  }));
  const snacks = Object.fromEntries(Object.entries(FOODS).map(([name, food]) => {
    const g = fixed(new THREE.Group(), food.draw);
    g.visible = false;
    group.add(g);
    return [name, g];
  }));
  hearts.visible = false;
  group.add(hearts);

  const buttons = document.createElement('div');
  buttons.id = 'zoo';
  buttons.hidden = true;
  buttons.style.cssText = 'position:fixed;left:16px;bottom:130px;display:flex;flex-direction:column;gap:12px;z-index:6;pointer-events:none';
  const gauge = document.createElement('div');
  gauge.style.cssText = 'width:88px;height:56px';
  gauge.innerHTML = meter('zoo-near');
  buttons.append(gauge);
  const pads = {};
  for (const what of ['pat', 'feed']) {
    const b = document.createElement('button');
    b.dataset.zoo = what;
    b.setAttribute('aria-label', what === 'pat' ? 'Pat' : 'Feed');
    b.style.cssText = 'pointer-events:auto;width:88px;height:88px;border-radius:50%;border:4px solid #fff;background:#0f172a;padding:14px;touch-action:manipulation';
    b.innerHTML = svg(HAND);
    b.addEventListener('click', () => visit(what));
    buttons.append(b);
    pads[what] = b;
  }
  // The tour: one small heart for each of the six, across the top.
  const strip = document.createElement('div');
  strip.id = 'zoo-tour';
  strip.hidden = true;
  strip.style.cssText = 'position:fixed;left:50%;top:14px;transform:translateX(-50%);display:flex;gap:2px;z-index:6;padding:4px 8px;border-radius:16px;background:rgba(15,23,42,.85)';
  strip.innerHTML = tour.map((a, i) => `<span style="width:30px;height:30px">${meter(`zoo-h${i}`)}</span>`).join('');
  document.body.append(strip);
  const showTour = () => tour.forEach((a, i) => fill(strip.children[i], a.happy));
  showTour();
  // The little "+10" stud that floats up from a happy animal.
  const score = document.createElement('div');
  score.id = 'zoo-score';
  score.hidden = true;
  score.style.cssText = 'position:fixed;z-index:6;pointer-events:none;transform:translate(-50%,-50%);font:800 22px system-ui,sans-serif;color:#0f172a;background:#f2cd37;border:3px solid #fff;border-radius:50%;width:56px;height:56px;display:grid;place-items:center';
  score.textContent = '+10';
  document.body.append(score);
  addEventListener('keydown', (e) => {
    if (near && !e.repeat && (e.code === 'KeyE' || e.code === 'KeyF')) visit(e.code === 'KeyE' ? 'feed' : 'pat');
  });
  document.body.append(buttons);
  document.head.insertAdjacentHTML('beforeend', '<style>#zoo[hidden],#zoo-tour[hidden],#zoo-score[hidden]{display:none!important}</style>');   // the flex box must still hide

  let near = null, shown = null, clock = 0, what = '', done = false, scored = false, from = { x: 0, z: 0 }, me = from;
  const spot = new THREE.Vector3();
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
    from = { x: me.x, z: me.z };
    call(a, kind);
    scored = a.happy !== undefined && a.happy < 100;
    if (!scored) return;
    a.happy = Math.min(100, a.happy + (kind === 'feed' ? 25 : 15));
    reward(10);
    showTour();
    if (done || tour.some((t) => t.happy < 100)) return;
    done = true;
    setTimeout(() => window.dispatchEvent(new CustomEvent('zoo-complete')), 2000);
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
      a.p?.rotation.set(0, 0, 0);
      if (a.joy > 0) {
        a.joy -= dt;
        a.t += dt;
        a.move(a.g, a.t, a.p);
      }
      if (onFoot && d < best) {
        best = d;
        near = a;
      }
    }
    me = s;
    buttons.hidden = !near;
    strip.hidden = !onFoot || Math.hypot(s.x - x, s.z - z) > 80;
    if (near) {
      if (buttons.dataset.at !== near.name) {
        buttons.dataset.at = near.name;
        pads.feed.innerHTML = svg(FOODS[near.food].icon);
      }
      gauge.hidden = near.happy === undefined;
      if (near.happy !== undefined) fill(gauge, near.happy);
    }
    hearts.visible = water.visible = false;
    score.hidden = true;
    Object.values(snacks).forEach((g) => { g.visible = false; });
    if (!shown) return;
    clock += dt;
    if (clock > 2.2) {
      shown = null;
      return;
    }
    const { x: ax, z: az } = shown.at, fz = Math.cos(shown.face);
    if (scored && clock < 1.4) {
      spot.set(ax, shown.top + 2 + clock * 4, az).project(camera);
      score.hidden = spot.z > 1;
      score.style.left = `${((spot.x + 1) / 2) * innerWidth}px`;
      score.style.top = `${Math.max(70, ((1 - spot.y) / 2) * innerHeight)}px`;
    }
    if (what === 'pat') {
      hearts.visible = true;
      hearts.position.set(ax, shown.top + 1 + clock * 3, az);
      return;
    }
    // Thrown into the tray, then munched up.
    const snack = snacks[shown.food], k = Math.min(1, clock / 0.5), tz = trayZ(shown);
    snack.visible = clock < 1.9;
    snack.position.set(from.x + (shown.home.x - from.x) * k, 0.7 + Math.sin(k * Math.PI) * 9 + (1 - k) * 4, from.z + (tz - from.z) * k);
    snack.scale.setScalar(clock < 0.7 ? 1 : Math.max(0.1, 1 - (clock - 0.7) / 1.2) * (1 + Math.abs(Math.sin(clock * 14)) * 0.2));
    if (shown.spray && clock > 0.7) {
      water.visible = true;
      water.position.set(ax, 11, az + fz * 12);
      water.rotation.y = shown.face + Math.sin(clock * 6) * 0.25;
    }
  }

  // A vehicle's horn: the animals nearby call back.
  function horn(s) {
    const heard = animals.filter((a) => Math.hypot(s.x - a.home.x, s.z - a.home.z) < 60);
    heard.forEach((a) => { a.joy = 1.4 + Math.random() * 0.6; a.t = 0; });
    if (heard.length) call(heard[Math.floor(Math.random() * heard.length)], 'call');
  }

  const reset = () => {
    tour.forEach((a) => { a.happy = a.start; });
    done = false;
    showTour();
  };
  return { update, horn, reset, entrance: { x: x - 45, z, heading: Math.PI / 2 }, hide: () => { buttons.hidden = strip.hidden = score.hidden = true; } };
}
