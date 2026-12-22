import * as THREE from 'three';
import { createScene } from './gfx/SceneSetup.js';
import { createInput } from './controls/InputHandler.js';
import { createWorld } from './world/World.js';
import { createVehicle } from './vehicle/Vehicle.js';
import { createBrickBurst } from './fx/BrickBurst.js';
import { showComic } from './fx/ComicText.js';
import { createStuntSet } from './world/StuntSet.js';

const CRASH_SPEED = 15;   // impact speed that triggers a brick burst
const AIR_TIME = 0.35;    // airtime in seconds that counts as a jump

const canvas = document.getElementById('scene');
const { scene, camera, update } = createScene(canvas);
const input = createInput(document);
const world = createWorld(scene);
const car = createVehicle(scene);
const burst = createBrickBurst(scene);
const stunts = createStuntSet(scene);

// Garage turntable: a grey disc under the car, shown only while the garage is open.
const turntable = new THREE.Mesh(
  new THREE.CylinderGeometry(30, 30, 1, 48),
  new THREE.MeshPhysicalMaterial({ color: 0x9aa3ad, roughness: 0.4, metalness: 0.1 })
);
turntable.receiveShadow = true;
turntable.visible = false;
scene.add(turntable);

// Tilt-shift chase camera: fixed offset from the car, eased.
// Steep and on the +x/+z side, so the line to the car crosses no building in the starting area.
const OFFSET = new THREE.Vector3(45, 190, 45);
const GARAGE_OFFSET = new THREE.Vector3(26, 22, 26);   // close turntable view
const target = new THREE.Vector3();
const desired = new THREE.Vector3();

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
  }
  burst.update(dt);
  stunts.update(now / 1000);

  if (s.crashed > CRASH_SPEED) {
    burst.spawn(s.x, s.y + 6, s.z, s.crashed);
    showComic('crash');
    bulletUntil = now + BULLET_MS;
  }
  if (s.landedAir > AIR_TIME) showComic('air');
  if (s.landedAir > MEGA_AIR) bulletUntil = now + BULLET_MS;
  if (s.loopEntered) bulletUntil = now + BULLET_MS;
  turntable.visible = inGarage;
  if (inGarage) turntable.position.set(car.group.position.x, -0.5, car.group.position.z);

  target.set(s.x, s.y, s.z);
  desired.copy(target).add(inGarage ? GARAGE_OFFSET : OFFSET);
  camera.position.lerp(desired, Math.min(1, dt * 4));
  camera.lookAt(target.x, 2, target.z);

  update();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
