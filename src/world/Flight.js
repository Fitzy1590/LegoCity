// Passenger plane mode: take off from the home airport, fly through five big rings and land at the
// airport across the map. Built for a small child: the rings are huge, a missed one just waits, and
// near the far airport the plane lines itself up and glides down. No words over the middle.
import * as THREE from 'three';
import { AIRPORT, AIRPORT2 } from './Layout.js';
import { note } from '../fx/Sound.js';
import { picture } from '../ui/Pictures.js';
import { showEnd } from '../fx/EndScreen.js';

const PLANES = [['airliner', 'Big plane'], ['b737', '737'], ['b747', '747'], ['a380', 'A380']];
const RINGS = 5, RING = 24;       // how many, and how wide (radius)
const HEIGHT = 180;               // near the top of a holding-GO climb (195), so every ring is flown through
const NEAR = 45, TALL = 45;       // how close counts as through
const WAIT = 2.2;                 // seconds on the runway before the end screen
const CSS = `
#fly-pick { position: fixed; inset: 0; z-index: 40; display: flex; flex-wrap: wrap; align-content: center; justify-content: center; gap: 16px; padding: 16px; background: rgba(15,23,42,.85); }
#fly-pick[hidden] { display: none; }
#fly-pick button { width: min(42vw, 230px); height: min(32vw, 170px); border: 0; border-radius: 18px; background: #1E293B; color: #fff; font: 800 18px/1 system-ui, sans-serif; box-shadow: 0 6px 0 rgba(0,0,0,.45); }
#fly-pick img { display: block; width: 100%; height: calc(100% - 28px); object-fit: contain; }
`;

export function createFlight(scene, { world, missions, jumpTo, ride, speak }) {
  const home = world.runway, away = world.runway2;
  // The way there: a smooth curve from just past one runway to short of the other.
  const curve = new THREE.CubicBezierCurve3(
    new THREE.Vector3(AIRPORT.x + 100, HEIGHT, AIRPORT.z), new THREE.Vector3(AIRPORT.x + 800, HEIGHT, AIRPORT.z),
    new THREE.Vector3(AIRPORT2.x - 1500, HEIGHT, AIRPORT2.z), new THREE.Vector3(AIRPORT2.x - 900, HEIGHT, AIRPORT2.z));
  const torus = new THREE.TorusGeometry(RING, 2.2, 8, 32);
  const next = new THREE.MeshBasicMaterial({ color: 0x39ff88 }), later = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
  const rings = Array.from({ length: RINGS }, (_, i) => {
    const t = (i + 1) / RINGS, m = new THREE.Mesh(torus, later);
    curve.getPointAt(t, m.position);
    const way = curve.getTangentAt(t);
    m.rotation.y = Math.atan2(way.x, way.z);
    m.visible = false;
    m.userData.debris = true;
    scene.add(m);
    return m;
  });

  const card = document.getElementById('mission'), goal = document.getElementById('mission-goal');
  const tally = document.getElementById('mission-count'), time = card.querySelector('.time');
  let type = null, giveBack = null, got = 0, down = 0, over = false;

  const tune = (notes) => notes.forEach((f, i) => note(f, i * 0.12, 0.16, 'triangle', 0.13));
  function mark() {
    rings.forEach((m, i) => { m.visible = i >= got; m.material = i === got ? next : later; });
    tally.textContent = '●'.repeat(got) + '○'.repeat(RINGS - got);
    if (got < RINGS) return missions.aim(rings[got].position);
    goal.textContent = 'LAND THE PLANE';
    missions.aim({ x: AIRPORT2.x - 250, z: AIRPORT2.z });
  }

  function stop() {
    if (!type) return;
    type = null;
    rings.forEach((m) => { m.visible = false; });
    missions.aim(null);
    card.hidden = true;
    time.style.display = '';
    giveBack();
  }

  function start(plane) {
    stop();
    giveBack = ride(plane);
    jumpTo(home, 'AIRPORT');
    type = plane;
    got = down = 0;
    over = false;
    card.hidden = false;
    time.style.display = 'none';
    document.getElementById('mission-gauge').hidden = true;
    picture(document.getElementById('mission-pic'), `assets/thumbs/${plane}.webp`);
    goal.textContent = 'FLY THROUGH THE RINGS';
    mark();
    speak('Press go. Fly through the rings.');
  }

  // The last leg: unless the child is steering, line up with the runway, and always come down.
  function glide(dt, s, input) {
    const x = Math.max(AIRPORT2.x - 300, Math.min(AIRPORT2.x + 400, s.x + 150));
    if (!input.turn) {
      const turn = Math.atan2(x - s.x, AIRPORT2.z - s.z) - s.heading;
      s.heading += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 1.6);
    }
    const out = Math.hypot(Math.max(0, AIRPORT2.x - 300 - s.x), s.z - AIRPORT2.z) + Math.max(0, s.x - AIRPORT2.x - 300);
    const ground = world.groundAt(s.x, s.z), height = ground + out * 0.3;
    if (s.y > height) s.y = Math.max(height, s.y - 40 * dt);
    s.airborne = s.y > ground + 0.05;
  }

  function update(dt, s, input) {
    if (!type || over) {
      if (type) s.speed = 0;
      return;
    }
    if (got < RINGS) {
      const p = rings[got].position;
      if (Math.hypot(p.x - s.x, p.z - s.z) < NEAR && Math.abs(p.y - s.y) < TALL) {
        got++;
        tune([659, 880]);
        mark();
        if (got === RINGS) speak('Now land at the airport.');
      }
      return;
    }
    const dx = Math.abs(s.x - AIRPORT2.x), dz = Math.abs(s.z - AIRPORT2.z);
    if (!down && Math.hypot(dx, dz) < 900) glide(dt, s, input);
    if (!down && (s.airborne || dx > 530 || dz > 210)) return;
    if (!down) {
      tune([523, 659, 784]);
      missions.aim(null);
    }
    // Touched down: brake to a stop whatever is held.
    down += dt;
    s.speed = Math.max(0, Math.min(s.speed, 24) - 12 * dt);
    s.y = world.groundAt(s.x, s.z);
    s.airborne = false;
    if (down < WAIT) return;
    over = true;
    card.hidden = true;
    tune([523, 659, 784, 1047, 784, 1047]);
    speak('You landed. Well done.');
    showEnd({
      title: 'WELL DONE!', count: '★★★', labels: { again: 'Fly again' },
      onAgain: () => start(type),
      onChoose: () => { stop(); missions.open(); },
      onRoam: () => { const at = { x: s.x, z: s.z, heading: s.heading }; stop(); jumpTo(at, ''); },
    });
  }

  // Which plane? Four big pictures.
  const sheet = Object.assign(document.createElement('div'), { id: 'fly-pick', hidden: true });
  document.head.append(Object.assign(document.createElement('style'), { textContent: CSS }));
  for (const [id, name] of PLANES) {
    const b = document.createElement('button');
    b.dataset.fly = id;
    b.append(picture(Object.assign(new Image(), { alt: '' }), `assets/thumbs/${id}.webp`), name);
    b.addEventListener('click', () => { sheet.hidden = true; start(id); });
    sheet.append(b);
  }
  sheet.addEventListener('click', (e) => { if (e.target === sheet) sheet.hidden = true; });
  document.body.append(sheet);
  document.getElementById('mission-stop').addEventListener('click', stop);

  return { choose: () => { sheet.hidden = false; }, start, update, stop, get on() { return !!type; } };
}
