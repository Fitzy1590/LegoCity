import * as THREE from 'three';
import { createScene } from './gfx/SceneSetup.js';
import { createInput } from './controls/InputHandler.js';
import { createWorld } from './world/World.js';
import { createEffects } from './fx/Effects.js';
import { createSmash } from './world/Smash.js';
import { createVehicle } from './vehicle/Vehicle.js';
import { createBrickBurst } from './fx/BrickBurst.js';
import { createStuntSet } from './world/StuntSet.js';
import { createGarage } from './world/Garage.js';
import { createParty } from './world/Party.js';
import { createTraffic } from './world/Traffic.js';
import { createActions, ACTIONS } from './fx/Actions.js';
import { horn } from './fx/Sound.js';
import { JUMPS } from './world/Jumps.js';
import { RUNWAY } from './vehicle/Plane.js';
import { createPickups } from './world/Pickups.js';
import { createExtras, speak, award } from './fx/Extras.js';

const CRASH_SPEED = 15;   // impact speed that triggers a brick burst
const JUMP_AIR = 0.12;    // airtime in seconds before the balloons come out

const canvas = document.getElementById('scene');
const { scene, camera, follow, update, toggleNight, showScene, environment } = createScene(canvas);
// The top-right button switches between day and night.
document.querySelector('[aria-label="Night"]').addEventListener('click', toggleNight);
const input = createInput(document);
const world = createWorld(scene);
const car = createVehicle(scene);
const burst = createBrickBurst(scene);
const effects = createEffects(scene);
world.smash = createSmash(scene, burst);
world.city.onBuild = world.smash.add;
const stunts = createStuntSet(scene);
const party = createParty(scene, world.finish);
// Road loops for traffic come from the world; these squares cover the current street grid.
const square = (r, way) => [[-r, -r], [way * r, -way * r], [r, r], [-way * r, way * r]];
const traffic = createTraffic(scene, world.lanes || [square(60, 1), square(60, -1), square(120, 1), square(120, -1), square(240, 1)]);
let cheered = false, dirt = 0;

// Chase camera: behind and above the car, eased, looking a little ahead so the city fills the view.
const CHASE_BACK = 56, CHASE_UP = 64, LOOK_AHEAD = 14;
const target = new THREE.Vector3();
const desired = new THREE.Vector3();
const lookAt = new THREE.Vector3();
let camHeading = 0;
let lastX = 0;
camera.position.set(0, CHASE_UP, -CHASE_BACK);   // start in place, no fly-in

// Horn and ACTION: each vehicle has its own.
const actions = createActions(scene);
const actionButton = document.querySelector('[data-action="action"]');
function beep() { horn(car.state.type); }
function label() { actionButton.textContent = (ACTIONS[car.state.type] || ACTIONS.red).label; }
input.on('horn', (down) => { if (down) beep(); });
input.on('action', (down) => { if (down) actions.trigger(car); });

// Bullet time: 0.2x for 2.5 s after a crash or a mega jump.
const BULLET_SCALE = 0.2;
const BULLET_MS = 2500;
const MEGA_AIR = 0.8;
let bulletUntil = 0;

// Garage: its own full screen. Pick a vehicle and a paint colour, honk, spin it, then GO.
// The choice and each vehicle's colour are remembered on the device.
const garageUI = document.getElementById('garage');
const garage = createGarage(environment);
const saved = JSON.parse(localStorage.getItem('legocity.garage') || '{}');
let picked = saved.car || 'red';
const paint = saved.paint || {};
const mark = (attr, value) => garageUI.querySelectorAll(`[${attr}]`)
  .forEach((b) => b.classList.toggle('picked', b.getAttribute(attr) === value));
function choose() {
  car.setType(picked, paint[picked]);
  garage.show(picked, paint[picked]);
  mark('data-car', picked);
  mark('data-paint', paint[picked]);
  label();
  localStorage.setItem('legocity.garage', JSON.stringify({ car: picked, paint }));
}
function setGarage(open) {
  garageUI.hidden = !open;
  document.body.classList.toggle('in-garage', open);
  showScene(open ? garage.scene : scene, open ? garage.camera : camera);
  if (open) choose();
}
if (saved.car) car.setType(picked, paint[picked]);
label();
document.getElementById('menu').addEventListener('click', () => setGarage(garageUI.hidden));
garageUI.addEventListener('click', (e) => {
  const pick = e.target.closest('[data-car]'), swatch = e.target.closest('[data-paint]');
  if (pick) picked = pick.dataset.car;
  if (swatch) paint[picked] = swatch.dataset.paint;
  if (pick || swatch) choose();
  if (pick) beep();   // hear the new vehicle
  if (e.target.closest('[data-honk]')) beep();
  if (e.target.closest('[data-spin]')) garage.spinFast();
  if (e.target.closest('[data-drive]')) {
    setGarage(false);
    // The plane starts on the runway, ready to take off.
    if (picked === 'plane' && !car.state.airborne) jumpTo(world.runway || RUNWAY, 'AIRPORT');
  }
});
// Drag across the workshop to turn the vehicle.
let dragX = null;
canvas.addEventListener('pointerdown', (e) => { dragX = e.clientX; });
window.addEventListener('pointerup', () => { dragX = null; });
window.addEventListener('pointermove', (e) => {
  if (dragX === null || garageUI.hidden) return;
  garage.turn((e.clientX - dragX) * 0.015);
  dragX = e.clientX;
});

// STUNT button: hop to the run-up of the next big jump.
let nextJump = 0;
const stuntName = document.getElementById('stunt-name');
document.getElementById('stunt').addEventListener('click', () => {
  const j = JUMPS[nextJump];
  nextJump = (nextJump + 1) % JUMPS.length;
  const at = world.jumps.startOf(j);
  jumpTo(at, j.name);
});
function jumpTo(at, name) {
  car.place(at.x, at.z, at.heading);
  camHeading = at.heading;
  world.city.warp(at.x, at.z);
  camera.position.set(at.x - Math.sin(at.heading) * CHASE_BACK, CHASE_UP, at.z - Math.cos(at.heading) * CHASE_BACK);
  say(name);
}
function say(text) {
  speak(text.toLowerCase());
  if (/^(GIANT|ROCKET|BOING|MAGNET)/.test(text)) award('power');
  if (/GOLD/.test(text)) award('gold');
  stuntName.textContent = text;
  stuntName.hidden = false;
  clearTimeout(stuntName.timer);
  stuntName.timer = setTimeout(() => { stuntName.hidden = true; }, 2500);
}
const pickups = createPickups(scene, world.lanes, say);
const extras = createExtras(canvas, say);

let last = performance.now();
function loop(now) {
  const raw = Math.min((now - last) / 1000, 0.05);
  last = now;
  const dt = now < bulletUntil ? raw * BULLET_SCALE : raw;

  const inGarage = !garageUI.hidden;
  if (inGarage) {
    garage.update(raw, canvas.clientWidth / canvas.clientHeight);
    update();
    requestAnimationFrame(loop);
    return;
  }
  const s = car.update(dt, input.state, world);
  effects.drive(s, input.state.go && input.state.boost, dt);
  actions.update(dt, car);
  burst.update(dt, car.state);
  stunts.update(now / 1000);
  world.city.update(s.x, s.z);
  pickups.update(dt, car);
  world.jumps.update(now / 1000, s, effects, party);

  if (s.crashed > CRASH_SPEED) {
    const reach = Math.sign(s.speed || 1) * 12;   // just past the nose, where the hit is
    effects.explode(s.x + Math.sin(s.heading) * reach, s.y, s.z + Math.cos(s.heading) * reach, s.crashed);
    // Slow motion at most every 8 s, or ploughing through a street would crawl.
    if (now > bulletUntil + 8000) bulletUntil = now + BULLET_MS;
  }
  if (s.sprung >= 0) party.bounce(s.sprung);
  if (!s.airborne || s.type === 'plane') cheered = false;
  else if (!cheered && s.airtime > JUMP_AIR) {
    cheered = true;
    party.celebrate(s.x, s.y, s.z, s.heading);
    speak('Wow! Great jump!');
    award('jump');
  }
  // Arena: the wheels throw up clumps of dirt.
  const A = world.arena;
  dirt += raw;
  if (dirt > 0.1 && !s.airborne && Math.abs(s.speed) > 12 && Math.abs(s.x - A.x) < 22 && Math.abs(s.z - A.z) < 22) {
    dirt = 0;
    burst.shatter(Array.from({ length: 6 }, () => ({ x: s.x + Math.random() * 8 - 4, y: 1, z: s.z + Math.random() * 8 - 4, w: 1, h: 0.8, d: 1, color: 0x7a4522 })),
      -Math.sin(s.heading) * s.speed, -Math.cos(s.heading) * s.speed);
  }
  party.update(dt);
  traffic.update(dt, s, (x, y, z, pieces) => {
    effects.explode(x, y, z, Math.max(30, Math.abs(s.speed)));
    burst.shatter(pieces, Math.sin(s.heading) * s.speed, Math.cos(s.heading) * s.speed);
    s.speed *= 0.8;
  });
  // Crossing the finish line: confetti cannons.
  const F = world.finish;
  if (Math.abs(s.z - F.z) < 8 && (lastX - F.x) * (s.x - F.x) < 0) party.confetti();
  lastX = s.x;
  if (s.jump) bulletUntil = 0;   // big flights are already floaty
  else if (s.landedAir > MEGA_AIR && s.landedAir < 2) bulletUntil = now + BULLET_MS;
  if (s.loopEntered) bulletUntil = now + BULLET_MS;

  target.set(s.x, s.y, s.z);
  if (s.loop) {
    // Side view while looping, so the whole circle is visible.
    desired.set(world.loop.cx + 18, world.loop.R + 14, world.loop.cz + 66);
    lookAt.set(world.loop.cx, world.loop.R, world.loop.cz);
  } else if (s.type === 'plane' && s.airborne) {
    // Flying: follow from behind and a little above, looking well ahead over the city.
    const turn = Math.atan2(Math.sin(s.heading - camHeading), Math.cos(s.heading - camHeading));
    camHeading += turn * Math.min(1, raw * 3);
    const fx = Math.sin(camHeading), fz = Math.cos(camHeading);
    desired.set(s.x - fx * 62, s.y + 34, s.z - fz * 62);
    lookAt.set(s.x + fx * 30, s.y - 10, s.z + fz * 30);
  } else if (s.jump && s.airborne) {
    // Big air: a low side view, so the height, the hoop and what is underneath all show.
    const fx = Math.sin(s.heading), fz = Math.cos(s.heading);
    camHeading = s.heading;
    desired.set(s.x - fx * 46 + fz * 40, s.y + 16, s.z - fz * 46 - fx * 40);
    lookAt.set(s.x + fx * 12, s.y - 6, s.z + fz * 12);
  } else {
    const turn = Math.atan2(Math.sin(s.heading - camHeading), Math.cos(s.heading - camHeading));
    camHeading += turn * Math.min(1, raw * 3);
    const fx = Math.sin(camHeading), fz = Math.cos(camHeading);
    desired.set(s.x - fx * CHASE_BACK, s.y + CHASE_UP, s.z - fz * CHASE_BACK);
    lookAt.set(s.x + fx * (camera.aspect < 1 ? 4 : LOOK_AHEAD), s.y + 4, s.z + fz * (camera.aspect < 1 ? 4 : LOOK_AHEAD));
    // Rise until the line from the car to the camera clears every building.
    for (const c of world.colliders) {
      if (c.top < 15) continue;   // trees, lamps and parked cars stay in view
      for (let t = 0.2; t <= 1; t += 0.05) {
        const x = s.x + (desired.x - s.x) * t, z = s.z + (desired.z - s.z) * t;
        if (x > c.minX - 2 && x < c.maxX + 2 && z > c.minZ - 2 && z < c.maxZ + 2) {
          desired.y = Math.max(desired.y, s.y + (c.top + 8 - s.y) / t);
        }
      }
    }
    desired.y = Math.min(desired.y, s.y + 110);
  }
  camera.position.lerp(desired, Math.min(1, raw * (s.type === 'plane' ? 8 : 4)));   // the plane is fast: stay with it
  camera.lookAt(lookAt);
  effects.update(dt, camera);
  follow(target);

  update();
  extras.frame();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
