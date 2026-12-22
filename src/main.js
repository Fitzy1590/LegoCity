import * as THREE from 'three';
import { createScene } from './gfx/SceneSetup.js';
import { createInput } from './controls/InputHandler.js';
import { createWorld } from './world/World.js';
import { createEffects } from './fx/Effects.js';
import { createSmash } from './world/Smash.js';
import { createVehicle } from './vehicle/Vehicle.js';
import { createBrickBurst } from './fx/BrickBurst.js';
import { showComic } from './fx/ComicText.js';
import { createStuntSet } from './world/StuntSet.js';

const CRASH_SPEED = 15;   // impact speed that triggers a brick burst
const AIR_TIME = 0.35;    // airtime in seconds that counts as a jump

const canvas = document.getElementById('scene');
const { scene, camera, follow, update, toggleNight } = createScene(canvas);
// The top-right button switches between day and night.
document.querySelector('[aria-label="Night"]').addEventListener('click', toggleNight);
const input = createInput(document);
const world = createWorld(scene);
const car = createVehicle(scene);
const burst = createBrickBurst(scene);
const effects = createEffects(scene);
world.smash = createSmash(scene, burst);
const stunts = createStuntSet(scene);

// Garage turntable: a grey disc under the car, shown only while the garage is open.
const turntable = new THREE.Mesh(
  new THREE.CylinderGeometry(13, 13, 1, 48),
  new THREE.MeshPhysicalMaterial({ color: 0x9aa3ad, roughness: 0.4, metalness: 0.1 })
);
turntable.receiveShadow = true;
turntable.visible = false;
scene.add(turntable);

// Chase camera: behind and above the car, eased, looking a little ahead so the city fills the view.
const CHASE_BACK = 56, CHASE_UP = 64, LOOK_AHEAD = 14;
const GARAGE_OFFSET = new THREE.Vector3(14, 46, 26);   // close turntable view
const target = new THREE.Vector3();
const desired = new THREE.Vector3();
const lookAt = new THREE.Vector3();
let camHeading = 0;
let lastX = 0;
camera.position.set(0, CHASE_UP, -CHASE_BACK);   // start in place, no fly-in

// Horn: a short two-tone square-wave beep via Web Audio, created on first press.
let audioCtx = null;
input.on('horn', (down) => {
  if (!down) return;
  audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
  [440, 554].forEach((f, i) => {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'square';
    osc.frequency.value = f;
    gain.gain.value = 0.08;
    osc.connect(gain).connect(audioCtx.destination);
    const t = audioCtx.currentTime + i * 0.15;
    osc.start(t);
    osc.stop(t + 0.14);
  });
});

// Bullet time: 0.2x for 2.5 s after a crash or a mega jump.
const BULLET_SCALE = 0.2;
const BULLET_MS = 2500;
const MEGA_AIR = 0.8;
let bulletUntil = 0;

// Garage: menu button opens the picker; choosing a car rebuilds it; DRIVE closes the garage.
const garage = document.getElementById('garage');
document.getElementById('menu').addEventListener('click', () => { garage.hidden = false; });
garage.addEventListener('click', (e) => {
  const pick = e.target.closest('[data-car]');
  if (pick) car.setType(pick.dataset.car);
  if (e.target.closest('[data-drive]')) garage.hidden = true;
});

let last = performance.now();
function loop(now) {
  const raw = Math.min((now - last) / 1000, 0.05);
  last = now;
  const dt = now < bulletUntil ? raw * BULLET_SCALE : raw;

  // Garage open: car turns on the spot in a close view. Otherwise drive.
  const inGarage = !garage.hidden;
  let s;
  if (inGarage) {
    s = car.state;
    car.group.rotation.y += raw * 0.8;
  } else {
    s = car.update(dt, input.state, world);
    effects.drive(s, input.state.go && input.state.boost, dt);
  }
  burst.update(dt, inGarage ? null : car.state);
  stunts.update(now / 1000);

  if (s.crashed > CRASH_SPEED) {
    effects.explode(s.x + Math.sin(s.heading) * 6, s.y, s.z + Math.cos(s.heading) * 6, s.crashed);
    // Slow motion at most every 8 s, or ploughing through a street would crawl.
    if (now > bulletUntil + 8000) bulletUntil = now + BULLET_MS;
  }
  if (s.landedAir > AIR_TIME) showComic('air');
  // Crossing the finish line: confetti burst and a WIN popup.
  const F = world.finish;
  if (!inGarage && Math.abs(s.z - F.z) < 8 && (lastX - F.x) * (s.x - F.x) < 0) {
    burst.spawn(F.x, 14, F.z, 30);
    showComic('win');
  }
  lastX = s.x;
  if (s.landedAir > MEGA_AIR) bulletUntil = now + BULLET_MS;
  if (s.loopEntered) bulletUntil = now + BULLET_MS;
  turntable.visible = inGarage;
  if (inGarage) turntable.position.set(car.group.position.x, -0.5, car.group.position.z);

  target.set(s.x, s.y, s.z);
  if (inGarage) {
    desired.copy(target).add(GARAGE_OFFSET);
    lookAt.set(s.x, s.y - 3, s.z);   // look low, so the car sits above the garage sheet
  } else if (s.loop) {
    // Side view while looping, so the whole circle is visible.
    desired.set(world.loop.cx + 18, world.loop.R + 14, world.loop.cz + 66);
    lookAt.set(world.loop.cx, world.loop.R, world.loop.cz);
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
  camera.position.lerp(desired, Math.min(1, raw * 4));
  camera.lookAt(lookAt);
  effects.update(dt, camera);
  follow(target);

  update();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
