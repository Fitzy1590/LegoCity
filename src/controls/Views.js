// First person for vehicles and the walker, and the walker's third person camera.
// The vehicles' third person chase camera stays in main.js and remains the default.
import * as THREE from 'three';
import { FLIERS } from '../vehicle/Plane.js';

const BACK = 28, UP = 18, MAX_UP = 56;   // walker third person
const EYE = 5.2;            // walker eye height
const AHEAD = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.07, Math.PI, 0, 'YXZ'));

export function createViews(camera, setBlur) {
  const box = new THREE.Box3(), seat = new THREE.Vector3(), eye = new THREE.Vector3(), aim = new THREE.Vector3();
  const tilt = new THREE.Euler();
  let fitted = '', first = false, cut = false, yaw = 0;
  // How far to glide this frame: all the way just after a switch.
  const ease = (k) => { const step = cut ? 1 : k; cut = false; return step; };

  // A wide lens in first person; the usual one (see SceneSetup.resize) otherwise.
  function lens() {
    const tall = camera.aspect < 1;
    const fov = first ? (tall ? 74 : 60) : (tall ? 52 : 36);
    setBlur(!first);
    if (camera.fov === fov) return;
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }

  // Where the driver looks from, in the vehicle's own space. Refitted when the model changes.
  function fit(vehicle, type) {
    const id = type + vehicle.children.map((m) => m.id).join();
    if (id === fitted) return;
    fitted = id;
    const { position, quaternion, scale } = vehicle;
    const was = [position.clone(), quaternion.clone(), scale.clone()];
    position.set(0, 0, 0); quaternion.identity(); scale.set(1, 1, 1);
    vehicle.updateMatrixWorld(true);
    box.setFromObject(vehicle);
    position.copy(was[0]); quaternion.copy(was[1]); scale.copy(was[2]);
    // Aircraft look from the nose, so wings and tail never fill the screen.
    if (FLIERS[type]) seat.set(0, box.max.y * 0.6, box.max.z + 0.5);
    else seat.set(0, box.max.y + 1.2, box.max.z * 0.2);
  }

  function ride(vehicle, type) {
    fit(vehicle, type);
    vehicle.updateMatrixWorld(true);
    camera.position.copy(vehicle.localToWorld(eye.copy(seat)));
    if (!FLIERS[type]) camera.quaternion.copy(vehicle.quaternion).multiply(AHEAD);
    else {
      // In the air, tip and roll only partly and look down, so the city stays in the picture.
      const r = vehicle.rotation;
      camera.quaternion.setFromEuler(tilt.set(r.x * 0.3 - 0.2, r.y + Math.PI, -r.z * 0.5, 'YXZ'));
    }
  }

  // `giant` (vehicle/Giants.js) sets a taller eye and a camera much further back.
  function walk(dt, s, colliders, giant) {
    const fx = Math.sin(s.heading), fz = Math.cos(s.heading);
    const high = giant?.eye ?? EYE, far = giant?.back ?? BACK, mid = giant ? giant.eye * 0.4 : 4;
    if (first) {
      const nose = giant?.nose ?? 0;
      camera.position.set(s.x + fx * nose, s.y + high, s.z + fz * nose);
      camera.lookAt(s.x + fx * (nose + high * 4), s.y + high * 0.45, s.z + fz * (nose + high * 4));
      return;
    }
    // Rise over anything between the figure and the camera, rather than look through it.
    // Giants are tall enough to see over, and flatten the rest.
    let up = giant?.up ?? UP;
    for (const c of giant?.scale > 2 ? [] : colliders) {
      for (let k = 0.15; k <= 1; k += 0.05) {
        const x = s.x - fx * BACK * k, z = s.z - fz * BACK * k;
        if (x > c.minX - 1 && x < c.maxX + 1 && z > c.minZ - 1 && z < c.maxZ + 1) up = Math.max(up, (c.top + 3 - s.y - 4) / k);
      }
    }
    // The camera swings round behind gently, so turning never whirls the picture.
    const swing = Math.atan2(Math.sin(s.heading - yaw), Math.cos(s.heading - yaw));
    yaw += cut ? swing : swing * Math.min(1, dt * 3.5);
    // Giants are seen from a little to one side, so their shape shows.
    const turn = yaw - (giant?.side ?? (giant?.scale ? 0.65 : 0));
    camera.position.lerp(aim.set(s.x - Math.sin(turn) * far, s.y + mid + Math.min(up, MAX_UP), s.z - Math.cos(turn) * far), ease(Math.min(1, dt * 6)));
    camera.lookAt(s.x + Math.sin(yaw) * 6, s.y + mid, s.z + Math.cos(yaw) * 6);
  }

  return {
    get first() { return first; },
    toggle() { first = !first; cut = true; return first; },
    snap() { cut = true; },
    ease,
    lens, ride, walk,
  };
}
