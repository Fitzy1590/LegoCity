// A name for every town, on a welcome arch over the roads that lead in. Only the few arches near
// the player are drawn. Nothing solid: everything drives underneath.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ADELAIDE } from './AdelaideMap.js';
import { CITY, EDGE, NEON, SEED, THEMES, THEME_HALF, TOWNS, districtAt, roadsAt, townNear } from './Layout.js';
import { railBlocked } from './Rail.js';

const FIRST = ['Sunny', 'Maple', 'Rocket', 'Honey', 'Pebble', 'Rainbow', 'Turtle', 'Willow', 'Button', 'Cherry', 'Dino', 'Puddle', 'Moon', 'Tiger', 'Apple', 'Bubble'];
const LAST = ['ville', ' Town', ' Bay', ' Hills', ' Springs', ' Park', ' Creek', 'field', ' Valley', ' Junction', ' City', ' Falls'];
// No two the same until all 192 are used.
const name = (i) => { const n = ((i + (SEED % 192)) * 37) % 192; return FIRST[n % 16] + LAST[Math.floor(n / 16)]; };
const NEAR = 420, POOL = 4, CELL = 600;

// The road nearest (x, z) that runs across the way in (along: 'x' or 'z'), looking a little further
// out each try; null if there is none, say at sea.
function road(x, z, along) {
  for (const step of [0, 60, -60, 120, -120]) {
    const at = along === 'z'
      ? { x: Math.round(x / 60) * 60, z: Math.floor((z + step) / 60) * 60 + 30 }
      : { x: Math.floor((x + step) / 60) * 60 + 30, z: Math.round(z / 60) * 60 };
    const there = along === 'z' ? roadsAt(at.x + 30, at.z)[1] : roadsAt(at.x, at.z + 30)[0];
    if (there && !railBlocked(at.x, at.z, 26, 26) && !['airport', 'river', 'sea', 'freeway'].includes(districtAt(at.x + 1, at.z + 1))) return at;
  }
  return null;
}

// Every named town but Brick City and Adelaide: its middle and how far out it reaches.
let named = null;
export function namedTowns() {
  if (named) return named;
  named = [];
  let n = 0;
  for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) {
    const town = townNear(i * TOWNS, j * TOWNS);
    if (town && districtAt(town.x, town.z) === 'downtown') named.push({ name: name(n++), x: town.x, z: town.z, r: 900 });
  }
  // Little city centres out in the countryside.
  for (let i = -18; i <= 18; i++) for (let j = -18; j <= 18; j++) {
    const x = (i + 0.5) * CELL, z = (j + 0.5) * CELL, town = townNear(x, z);
    if (Math.max(Math.abs(x), Math.abs(z)) > EDGE - 300 || Math.hypot(x - CITY.x, z - CITY.z) < 1700 || (town && Math.hypot(x - town.x, z - town.z) < 1200)) continue;
    if (districtAt(x, z) === 'downtown') named.push({ name: name(n++), x, z, r: CELL / 2 });
  }
  return named;
}

function places() {
  const list = [];
  // Four ways in: on the roads that run through the middle, r out from it.
  // A way in with no road (desert, sea) is tried again further in.
  const ways = (town, x, z, rx, rz = rx) => [[0, -1], [0, 1], [-1, 0], [1, 0]].forEach(([i, j]) => {
    const along = i ? 'x' : 'z';
    for (const share of [1, 0.66, 0.36]) {
      const at = road(x + i * rx * share, z + j * rz * share, along);
      if (at) return list.push({ ...at, along, town });
    }
    return 0;
  });
  ways('Brick City', CITY.x, CITY.z, 800);
  ways('Brick City', CITY.x, CITY.z, 1400);
  list.push({ x: 0, z: 20, along: 'z', town: 'Brick City' });   // in view at the start
  ways('Adelaide', ADELAIDE.x - (ADELAIDE.west + ADELAIDE.east) / 2, ADELAIDE.z + (ADELAIDE.south + ADELAIDE.north) / 2,
    (ADELAIDE.east - ADELAIDE.west) / 2 + 30, (ADELAIDE.north - ADELAIDE.south) / 2 + 30);
  // Neon Tokyo's arches stand on the streets beside the highways.
  const mx = (NEON.x0 + NEON.x1) / 2 - 60;
  list.push({ x: mx, z: NEON.z0 + 30, along: 'z', town: 'Neon Tokyo' }, { x: mx, z: NEON.z1 - 30, along: 'z', town: 'Neon Tokyo' },
    { x: NEON.x0 + 30, z: 60, along: 'x', town: 'Neon Tokyo' }, { x: NEON.x1 - 30, z: 60, along: 'x', town: 'Neon Tokyo' });
  THEMES.forEach((t) => ways(t.name, t.x, t.z, THEME_HALF));
  namedTowns().forEach((t) => ways(t.name, t.x, t.z, t.r === 900 ? 870 : t.r));
  return list;
}

export function createTownSigns(scene) {
  let all = null;
  const posts = new THREE.MeshLambertMaterial({ color: 0xf4f4f4 });
  const legs = mergeGeometries([-10.5, 10.5].map((u) => new THREE.BoxGeometry(1.4, 17, 1.4).translate(u, 8.5, 0)));
  // One face each way, so the name reads the right way round from both sides.
  const board = mergeGeometries([0, Math.PI].map((turn) => new THREE.PlaneGeometry(22, 7).translate(0, 0, 0.3).rotateY(turn)));
  const arches = Array.from({ length: POOL }, () => {
    const canvas = Object.assign(document.createElement('canvas'), { width: 512, height: 160 });
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    const g = new THREE.Group();
    const sign = new THREE.Mesh(board, new THREE.MeshBasicMaterial({ map }));
    sign.position.y = 14;
    g.add(new THREE.Mesh(legs, posts), sign);
    g.traverse((m) => { m.userData.debris = true; });
    g.visible = false;
    scene.add(g);
    return { g, canvas, map, shown: '' };
  });
  function paint(arch, town) {
    const c = arch.canvas.getContext('2d');
    c.fillStyle = '#ffffff';
    c.fillRect(0, 0, 512, 160);
    c.fillStyle = '#1f7a3d';
    c.fillRect(8, 8, 496, 144);
    c.fillStyle = '#ffffff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = '700 30px system-ui, sans-serif';
    c.fillText('WELCOME TO', 256, 40);
    c.font = '900 68px system-ui, sans-serif';
    c.fillText(town.toUpperCase(), 256, 101, 470);
    arch.map.needsUpdate = true;
    arch.shown = town;
  }
  let next = 0;
  const update = (dt, s) => {
    next -= dt;
    if (next > 0) return;
    next = 0.5;
    all ??= places();
    const near = all.map((p) => [Math.hypot(p.x - s.x, p.z - s.z), p]).filter(([d]) => d < NEAR).sort((a, b) => a[0] - b[0]);
    arches.forEach((arch, i) => {
      const p = near[i]?.[1];
      arch.g.visible = !!p;
      if (!p) return;
      arch.g.position.set(p.x, 0, p.z);
      arch.g.rotation.y = p.along === 'z' ? 0 : Math.PI / 2;
      if (arch.shown !== p.town) paint(arch, p.town);
    });
  };
  update.places = () => (all ??= places());
  return update;
}
