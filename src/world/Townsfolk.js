// The people and creatures that walk the themed towns: zombies in Spooky Hollow, cowboys out West.
// Only those of the town you are in, one instanced mesh a kind, so a whole crowd is a few draws.
// Drive into one and it bursts into bricks; another wanders along later.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PALETTE } from '../gfx/LegoMaterials.js';
import { districtAt } from './Layout.js';
import { sfHeight } from './SanFranHills.js';
import { person, horse } from './Themes.js';

const sides = (f) => { f(-1); f(1); };
const beast = (c, w, h, len, extra) => (k) => {
  sides((s) => sides((t) => k.box(c, s * w * 0.35, 0, t * len * 0.35, 0.8, h, 0.8)));
  k.box(c, 0, h, 0, w, h * 0.9, len);
  k.box(c, 0, h * 1.6, len / 2 + 0.6, w * 0.75, w * 0.75, w * 0.75);
  sides((s) => k.box('black', s * w * 0.2, h * 1.6 + w * 0.45, len / 2 + 0.6 + w * 0.38, 0.35, 0.35, 0.2));
  extra?.(k, h, len / 2 + 0.6, w * 0.75);
};
const who = (shirt, legs, hat, hc, extra) => (k) => { person(k, 0, 0, shirt, legs, hat, hc); extra?.(k); };
const arms = (c) => (k) => sides((s) => k.box(c, s * 1.8, 3.9, 1.7, 0.9, 0.9, 2.8));

// Kinds by town. A function, or [function, how high it floats].
// City people: everyday colours, and the odd vehicle that is part of the place.
const crowd = (...rows) => rows.map(([shirt, legs, hat, hc]) => who(shirt, legs, hat || 'none', hc));
const ride = (body, roof) => (k) => { k.box(body, 0, 1.2, 0, 4.4, 2.6, 9); k.box('glass', 0, 3.8, -0.4, 4.2, 2, 5.4); k.box(roof, 0, 5.8, -0.4, 4.6, 0.6, 6); sides((s) => sides((t) => k.cyl('black', s * 2.2, 1.2, t * 2.8, 1.2, 0.8, 'x'))); };

// Dinosaurs for Dino Island: much bigger than people.
const rex = (k) => { sides((s) => { k.box('green', s * 2.2, 0, 0, 2, 7, 3); k.box('green', s * 2.2, 0, 1.5, 2.2, 1, 3); k.box('green', s * 2.6, 9, 4.5, 0.9, 0.9, 3); }); k.box('green', 0, 6, -1, 6, 6, 10); k.box('green', 0, 7, -9, 3, 3, 8); k.box('green', 0, 11, 4, 4, 5, 4); k.box('green', 0, 14, 7, 5, 4.4, 7); k.box('red', 0, 13.6, 9, 4, 0.8, 5); sides((s) => { k.box('yellow', s * 2.55, 16.6, 7, 0.3, 1.2, 1.2); [8, 10].forEach((t) => k.box('white', s * 1.6, 13.2, t, 0.6, 1.2, 0.6)); }); };
const longneck = (k) => { sides((s) => sides((t) => k.box('sage', s * 2.6, 0, t * 4, 2, 6, 2))); k.box('sage', 0, 5, 0, 7, 6, 12); n5((i) => k.box('sage', 0, 9 + i * 3, 6 + i * 1.6, 2.6, 3.4, 2.6)); k.box('sage', 0, 23, 14.4, 3.4, 3, 5); sides((s) => k.box('black', s * 1.75, 24.6, 15.4, 0.3, 0.8, 0.8)); n5((i) => k.box('sage', 0, 8 - i * 1.3, -7 - i * 2.4, 3 - i * 0.5, 3 - i * 0.45, 3)); };
const trike = (k) => { sides((s) => sides((t) => k.box('orange', s * 2.4, 0, t * 3.4, 1.8, 3, 1.8))); k.box('orange', 0, 2.6, 0, 6.4, 5, 10); k.box('orange', 0, 3, 7, 4.4, 4, 5); k.box('brick', 0, 4, 4.8, 9, 7, 1); sides((s) => { k.box('white', s * 1.6, 6.4, 9.4, 0.8, 0.8, 4.4, -0.3); k.box('black', s * 2.25, 5.4, 8, 0.3, 0.8, 0.8); }); k.box('white', 0, 4.2, 10, 0.8, 1.6, 0.8); };
const n5 = (f) => { for (let i = 0; i < 5; i++) f(i); };

const FOLK = {
  sanfran: [...crowd(['orange', 'dark'], ['lime', 'white', 'cap', 'blue'], ['white', 'black']),
    (k) => { k.box('red', 0, 1.6, 0, 5.4, 3, 13); k.box('tan', 0, 7.4, 0, 5.8, 1, 11); sides((s) => [-5, -2, 1, 4].forEach((z) => k.box('brown', s * 2.4, 4.6, z, 0.5, 2.8, 0.5))); sides((s) => sides((t) => k.cyl('black', s * 2.4, 1.2, t * 4.4, 1.2, 0.9, 'x'))); }],
  venice: [...crowd(['white', 'black', 'sombrero', 'tan'], ['red', 'dark'], ['pink', 'white']), beast('grey', 1.4, 1, 1.8, (k) => k.box('yellow', 0, 2, 2.4, 0.3, 0.3, 0.8))],
  glenelg: [...crowd(['yellow', 'blue', 'cap', 'white'], ['pink', 'white'], ['blue', 'orange']), beast('white', 1.6, 1.4, 2.4, (k) => k.box('orange', 0, 3.4, 3.6, 0.5, 0.4, 1))],
  dinoisle: [rex, longneck, trike],
  toys: [who('red', 'blue', 'tall', 'yellow'), who('green', 'green', 'helmet'), (k) => { k.box('grey', 0, 1.6, 0, 4, 4, 3); k.box('red', 0, 5.6, 0, 3, 2.6, 2.6); sides((s) => { k.box('dark', s * 1.1, 0, 0, 1.4, 1.6, 2.4); k.box('yellow', s * 0.7, 6.6, 1.4, 0.8, 0.8, 0.2); }); k.box('yellow', 0, 2.8, 1.6, 2, 1.6, 0.2); }],
  newyork: [...crowd(['dark', 'black'], ['red', 'blue', 'cap', 'blue']), ride('yellow', 'yellow')],
  paris: [...crowd(['white', 'black', 'cap', 'black'], ['red', 'dark']), who('blue', 'black', 'cap', 'black', (k) => k.box('tan', 2, 2.6, 0.6, 0.7, 5, 0.7, 0, 0, -0.3))],
  rome: [...crowd(['white', 'tan'], ['green', 'brown'], ['red', 'red', 'horns'])],
  london: [...crowd(['red', 'black', 'tall', 'black'], ['dark', 'dark']), ride('black', 'black')],
  singapore: [...crowd(['pink', 'white'], ['lime', 'dark', 'cap', 'white'], ['white', 'blue'])],
  manila: [...crowd(['white', 'dark'], ['yellow', 'blue', 'sombrero', 'tan']), ride('grey', 'red')],
  sydney: [...crowd(['yellow', 'green', 'cap', 'green'], ['blue', 'tan']), beast('brick', 2.6, 3.2, 2.4, (k) => k.box('brick', 0, 1.6, -2.6, 1, 1, 3.6, -0.5))],
  dubai: [...crowd(['white', 'white', 'sombrero', 'white'], ['black', 'black']), beast('tan', 2.4, 3.4, 4, (k) => k.box('tan', 0, 6, -0.4, 2, 1.8, 1.8))],
  rio: [...crowd(['yellow', 'blue'], ['lime', 'white', 'tall', 'pink'], ['pink', 'orange', 'tall', 'yellow'])],
  india: [...crowd(['orange', 'white', 'tall', 'orange'], ['pink', 'purple']), ride('yellow', 'green')],
  mawson: [...crowd(['blue', 'dark'], ['red', 'blue', 'cap', 'white'], ['lime', 'black']), ride('lime', 'white')],
  spooky: [
    (k) => { sides((s) => k.box('dark', s * 0.7, 0, 0, 1.2, 2.4, 1.3)); k.box('purple', 0, 2.4, 0, 2.8, 2.8, 1.6); arms('lime')(k); k.cyl('lime', 0, 6.1, 0, 1.2, 1.9); k.box('red', -0.45, 6.3, 1.15, 0.4, 0.4, 0.2); k.box('black', 0.45, 6.3, 1.15, 0.4, 0.4, 0.2); k.box('black', 0, 5.5, 1.15, 1, 0.3, 0.2); },  // zombie
    (k) => { sides((s) => { k.box('white', s * 0.6, 0, 0, 0.4, 2.6, 0.4); k.box('white', s * 1.5, 2.4, 0, 0.35, 2.8, 0.35); }); k.box('white', 0, 2.6, 0, 0.4, 2.8, 0.4); [3.2, 4, 4.8].forEach((y) => k.box('white', 0, y, 0, 2.2, 0.35, 0.8)); k.cyl('white', 0, 6.2, 0, 1.2, 1.7); sides((s) => k.box('black', s * 0.45, 6.3, 1.1, 0.45, 0.5, 0.2)); },  // skeleton
    who('black', 'black', 'tall', 'black', (k) => { k.cyl('black', 0, 7.2, 0, 2.2, 0.35); k.box('brown', 2.2, 0, 0.8, 0.35, 8, 0.35); k.box('tan', 2.2, 0, 0.8, 1.6, 1.8, 0.8); }),  // witch
    [(k) => { k.cyl('white', 0, 3, 0, 1.8, 4); k.cyl('white', 0, 5.6, 0, 1.4, 1.4); sides((s) => { k.box('black', s * 0.6, 4.4, 1.7, 0.6, 0.9, 0.3); k.box('white', s * 2.2, 3, 0, 1.4, 0.8, 0.8); }); }, 2.5],  // ghost
    (k) => { who('black', 'black', 'none')(k); k.box('red', 0, 1.6, -1.1, 4, 4, 0.4); k.box('black', 0, 7, -0.2, 2.4, 0.7, 2); sides((s) => k.box('white', s * 0.3, 5.3, 1.1, 0.2, 0.5, 0.2)); },  // vampire
    (k) => { who('green', 'brown', 'none')(k); k.cyl('orange', 0, 6.6, 0, 1.9, 2.8); sides((s) => k.box('black', s * 0.6, 7, 1.85, 0.6, 0.6, 0.2)); k.box('black', 0, 5.9, 1.85, 1.6, 0.4, 0.2); k.box('green', 0, 8, 0, 0.5, 1, 0.5); },  // pumpkin head
    [(k) => { k.box('black', 0, 0, 0, 1, 1, 1.4); sides((s) => k.box('black', s * 1.8, 0.5, 0, 2.8, 0.25, 1.4, 0, 0, s * 0.35)); }, 13],  // bat
  ],
  west: [who('red', 'blue', 'cowboy', 'brown'), who('dark', 'black', 'cowboy', 'black', (k) => k.box('yellow', 0.6, 4, 0.9, 0.8, 0.8, 0.2)), (k) => horse(k, 0, 0, 'brown')],
  beach: [who('yellow', 'yellow', 'none'), who('blue', 'red', 'cap', 'white', (k) => k.box('orange', 2.6, 0, 0, 0.6, 8, 2)), beast('red', 3.4, 1, 1.8, (k) => sides((s) => k.box('red', s * 2.4, 1.6, 1.4, 1.2, 1.2, 1.2)))],
  pirate: [who('red', 'black', 'cowboy', 'black', (k) => k.box('black', 0.45, 6.2, 1.2, 0.8, 0.7, 0.2)), who('white', 'brown', 'cap', 'red', (k) => k.box('grey', 2.4, 2.6, 1.6, 0.3, 0.5, 3.6)), who('blue', 'white', 'tall', 'black', (k) => k.box('green', -2.2, 5.6, 0, 1, 1.6, 1))],
  candy: [who('brick', 'brick', 'none', '', (k) => { k.cyl('brick', 0, 6.1, 0, 1.3, 2); sides((s) => k.box('white', s * 1.8, 3, 0.6, 0.9, 0.4, 0.2)); k.box('red', 0, 4, 0.9, 0.6, 0.6, 0.2); }), who('pink', 'white', 'tall', 'pink'), (k) => { k.cyl('lime', 0, 2.6, 0, 2, 4.4); k.cyl('lime', 0, 5.8, 0, 1.6, 2); sides((s) => { k.cyl('lime', s * 1.2, 7, 0, 0.7, 1); k.box('black', s * 0.6, 6, 1.55, 0.4, 0.4, 0.2); }); }],
  viking: [who('grey', 'brown', 'horns', '', (k) => k.cyl('red', 2.2, 3.6, 0.8, 1.8, 0.5, 'z')), who('red', 'brown', 'horns', '', (k) => { k.box('brown', 2.3, 2, 0.6, 0.4, 5, 0.4); k.box('grey', 2.3, 5.8, 1.2, 0.5, 1.8, 1.6); }), beast('white', 3, 1.8, 3.4)],
  sakura: [who('red', 'red', 'sombrero', 'tan'), who('black', 'black', 'cap', 'black', (k) => k.box('grey', 2.2, 3, 1.6, 0.25, 0.4, 3.4)), beast('white', 3.4, 1.8, 2.6, (k, h, front, w) => sides((s) => { k.box('black', s * w * 0.4, h * 1.6 + w, front, 0.9, 0.9, 0.6); k.box('black', s * 1.2, h * 1.1, -0.6, 0.9, 1.2, 1.4); }))],
  space: [who('white', 'white', 'helmet'), who('lime', 'lime', 'none', '', (k) => { k.cyl('lime', 0, 6.4, 0, 1.7, 2.6); sides((s) => { k.box('black', s * 0.7, 6.6, 1.55, 0.9, 1.2, 0.3); k.box('lime', s * 0.9, 7.6, 0, 0.25, 1.6, 0.25); }); }), (k) => { sides((s) => k.box('dark', s * 0.9, 0, 0, 1.1, 2, 2)); k.box('grey', 0, 2, 0, 3.4, 3.2, 2.4); k.box('grey', 0, 5.4, 0, 2.4, 2, 2); k.box('neonCyan', 0, 6, 1.05, 1.8, 0.6, 0.2); k.box('red', 0, 7.4, 0, 0.3, 1.4, 0.3); }],
  jungle: [who('tan', 'tan', 'cowboy', 'sand'), beast('brown', 2.4, 1.6, 2.2, (k) => k.box('brown', 0, 3, -2.2, 0.5, 3.4, 0.5)), beast('orange', 3, 2, 4.4, (k, h, front, w) => { [-1.2, 0.2, 1.6].forEach((z) => k.box('black', 0, h * 1.9, z, 3.1, 0.15, 0.5)); sides((s) => k.box('orange', s * w * 0.35, h * 1.6 + w, front, 0.6, 0.7, 0.4)); })],
  fiesta: [who('black', 'black', 'sombrero', 'tan', (k) => { k.box('brick', 1.2, 2.8, 1.4, 2.6, 2, 0.8); k.box('brown', 3, 4, 1.4, 2, 0.5, 0.4); }), who('pink', 'pink', 'none', '', (k) => k.cyl('pink', 0, 1.6, 0, 2.6, 2.2)), beast('grey', 2.6, 2.4, 4, (k, h, front, w) => { sides((s) => k.box('grey', s * w * 0.35, h * 1.6 + w, front, 0.5, 1.8, 0.4)); k.box('red', 0, h * 1.95, 0, 3, 0.4, 2); })],
  santa: [who('red', 'red', 'tall', 'red', (k) => { k.box('white', 0, 4.4, 0.95, 2.2, 1.4, 0.5); k.box('black', 0, 2.9, 0.9, 2.9, 0.6, 0.2); }), who('green', 'red', 'tall', 'green'), beast('brown', 2.6, 2.6, 4, (k, h, front, w) => { sides((s) => k.box('tan', s * w * 0.6, h * 1.6 + w, front, 0.35, 2.2, 1.4)); k.box('red', 0, h * 1.75, front + w * 0.55, 0.7, 0.7, 0.4); }), (k) => { k.cyl('black', 0, 2.6, 0, 1.6, 4.2); k.box('white', 0, 0.8, 1.45, 2, 3.4, 0.4); k.cyl('black', 0, 5.6, 0, 1.1, 1.8); k.box('orange', 0, 5.3, 1.3, 0.7, 0.4, 0.8); sides((s) => k.box('orange', s * 0.8, 0, 0.6, 1, 0.5, 1.4)); }],
  greek: [who('white', 'white', 'none', '', (k) => k.cyl('lime', 0, 7.2, 0, 1.35, 0.4)), who('red', 'tan', 'horns', '', (k) => { k.box('brown', 2.3, 0, 0.6, 0.3, 9, 0.3); k.cyl('yellow', -2.2, 3.6, 0.8, 1.8, 0.5, 'z'); }), beast('tan', 2.6, 1.8, 3, (k, h, front, w) => sides((s) => k.box('grey', s * w * 0.3, h * 1.6 + w, front, 0.35, 1.2, 0.35)))],
};

// One merged, painted shape from the same calls a building kit takes.
function shape(draw) {
  const parts = [];
  const add = (g, colour, x, y, z) => {
    const flat = g.toNonIndexed(), c = new THREE.Color(PALETTE[colour] ?? PALETTE.black), n = flat.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
    flat.setAttribute('color', new THREE.BufferAttribute(a, 3));
    flat.deleteAttribute('uv');
    g.dispose();
    parts.push(flat.translate(x, y, z));
  };
  // As gfx/Kit.js: box and brick stand on y; cyl is centred on it.
  const box = (c, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) => add(new THREE.BoxGeometry(w, h, d).rotateX(rx).rotateY(ry).rotateZ(rz), c, x, y + h / 2, z);
  const cyl = (c, x, y, z, r, len, axis = 'y') => {
    const g = new THREE.CylinderGeometry(r, r, len, 8);
    if (axis === 'x') g.rotateZ(Math.PI / 2);
    if (axis === 'z') g.rotateX(Math.PI / 2);
    add(g, c, x, y, z);
  };
  draw({ box, cyl, brick: box, stud() {}, studs() {} });
  return mergeGeometries(parts);
}

// Exploding pumpkins, sitting about the roads of Spooky Hollow.
const PUMPKINS = 14;
function pumpkin(k) {
  k.cyl('neonOrange', 0, 2, 0, 2.6, 3.6);
  sides((s) => k.cyl('orange', s * 1.5, 2, 0, 1.7, 3.2));
  k.box('green', 0, 3.8, 0, 0.8, 1.4, 0.8);
  sides((t) => { sides((s) => k.box('black', s * 1, 2.2, t * 2.6, 0.9, 0.9, 0.3)); k.box('black', 0, 0.9, t * 2.6, 2.6, 0.6, 0.3); });
}

const CROWD = 24, NEAR = 40, FAR = 170;

export function createTownsfolk(scene, burst, effects) {
  const material = new THREE.MeshLambertMaterial({ vertexColors: true });
  const towns = {};   // built the first time you go there
  const dummy = new THREE.Object3D();
  let town = null, crowd = [], time = 0, boom = 0;
  function meshes(id) {
    return (towns[id] ||= FOLK[id].map((kind) => {
      const [draw, float = 0] = Array.isArray(kind) ? kind : [kind];
      const m = new THREE.InstancedMesh(shape(draw), material, Math.ceil(CROWD / FOLK[id].length));
      m.count = 0;
      m.userData.debris = true;   // world/Smash.js leaves them alone: they burst here
      m.frustumCulled = false;
      scene.add(m);
      return { mesh: m, float };
    }));
  }
  const spawn = (w, s) => {
    const a = Math.random() * Math.PI * 2, r = NEAR + Math.random() * (FAR - NEAR) * 0.7;
    Object.assign(w, { x: s.x + Math.cos(a) * r, z: s.z + Math.sin(a) * r, heading: Math.random() * Math.PI * 2, wait: 0 });
  };
  const gourds = new THREE.InstancedMesh(shape(pumpkin), material, PUMPKINS);
  gourds.count = 0;
  gourds.userData.debris = true;
  gourds.frustumCulled = false;
  scene.add(gourds);
  let patch = [];
  // On a road, near enough to drive into.
  const sow = (p, s) => {
    const along = Math.random() < 0.5, lane = Math.round(((along ? s.z : s.x) + (Math.random() - 0.5) * 140) / 60) * 60 + (Math.random() - 0.5) * 8;
    const run = (along ? s.x : s.z) + (Math.random() < 0.5 ? -1 : 1) * (25 + Math.random() * 110);
    Object.assign(p, { x: along ? run : lane, z: along ? lane : run, wait: 0 });
  };
  function pumpkins(dt, s) {
    if (town !== 'spooky') { gourds.count = 0; patch = []; return; }
    if (!patch.length) patch = Array.from({ length: PUMPKINS }, () => { const p = {}; sow(p, s); return p; });
    let used = 0;
    for (const p of patch) {
      if (p.wait > 0) { if ((p.wait -= dt) <= 0) sow(p, s); continue; }
      const far = Math.hypot(p.x - s.x, p.z - s.z);
      if (far > FAR || districtAt(p.x, p.z) !== 'spooky') { sow(p, s); continue; }
      if (far < 6 && Math.abs(s.speed) > 4 && (s.y || 0) < 7) {
        p.wait = 5;
        effects.explode(p.x, 1, p.z, 35);
        burst.spawn(p.x, 2, p.z, 30);
        continue;
      }
      dummy.position.set(p.x, 0, p.z);
      dummy.rotation.set(0, p.x, 0);
      dummy.scale.setScalar(1.2);
      dummy.updateMatrix();
      gourds.setMatrixAt(used++, dummy.matrix);
    }
    gourds.count = used;
    gourds.instanceMatrix.needsUpdate = true;
  }
  return function update(dt, s) {
    time += dt;
    boom -= dt;
    const there = FOLK[districtAt(s.x, s.z)] ? districtAt(s.x, s.z) : null;
    if (there !== town) {
      if (town) towns[town].forEach((t) => { t.mesh.count = 0; });
      town = there;
      crowd = town ? Array.from({ length: CROWD }, (_, i) => {
        const w = { kind: i % FOLK[town].length, pace: 2.5 + Math.random() * 3, beat: Math.random() * 6 };
        spawn(w, s);
        return w;
      }) : [];
    }
    pumpkins(dt, s);
    if (!town) return;
    const kinds = meshes(town), used = kinds.map(() => 0);
    for (const w of crowd) {
      if (w.wait > 0) { if ((w.wait -= dt) <= 0) spawn(w, s); else continue; }
      const { float } = kinds[w.kind], far = Math.hypot(w.x - s.x, w.z - s.z);
      if (far > FAR) { spawn(w, s); continue; }
      // Zombies and ghosts shuffle after you; everyone else just strolls.
      if (town === 'spooky' && far < 70) w.heading = Math.atan2(s.x - w.x, s.z - w.z);
      else if (Math.random() < dt * 0.25) w.heading += (Math.random() - 0.5) * 3;
      if (!(town === 'spooky' && far < 9)) {
        w.x += Math.sin(w.heading) * w.pace * dt;
        w.z += Math.cos(w.heading) * w.pace * dt;
      }
      if (far < 5.5 && Math.abs(s.speed) > 8 && (s.y || 0) < 6 + float) {
        w.wait = 6;
        if (boom <= 0) { boom = 0.3; burst.spawn(w.x, float + 2, w.z, 25); }
        continue;
      }
      const step = time * w.pace * 2 + w.beat;
      dummy.position.set(w.x, float ? float + Math.sin(time * 2 + w.beat) * 1.2 : sfHeight(w.x, w.z) + Math.abs(Math.sin(step)) * 0.5, w.z);
      dummy.rotation.set(0, w.heading, float ? 0 : Math.sin(step) * 0.08);
      dummy.scale.setScalar(1.25);
      dummy.updateMatrix();
      kinds[w.kind].mesh.setMatrixAt(used[w.kind]++, dummy.matrix);
    }
    kinds.forEach((k, i) => { k.mesh.count = used[i]; k.mesh.instanceMatrix.needsUpdate = true; });
  };
}
