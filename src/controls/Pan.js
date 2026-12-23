// Look around: the controller's right stick, or a mouse drag on the picture.
// The turn is laid over whatever camera the game has set, for the drawn frame only, so the chase
// and walking cameras carry on underneath. It swings back behind once you are moving again.
import * as THREE from 'three';

const STICK_YAW = 2.4, STICK_PITCH = 1.4;   // radians a second at full push
const MOUSE = 0.006;                        // radians per pixel dragged
const DEAD = 0.15;
const LOW = 0.1, HIGH = 1.4;                // how low and high the third-person camera may go
const WAIT = 1.5;                           // seconds of leaving it alone before it swings back

export function createPan(camera, canvas) {
  let yaw = 0, pitch = 0, toYaw = 0, toPitch = 0, idle = WAIT, finger = null, x = 0, y = 0, turned = false;
  const position = new THREE.Vector3(), quaternion = new THREE.Quaternion();
  const UP = new THREE.Vector3(0, 1, 0), right = new THREE.Vector3(), arm = new THREE.Vector3();
  const spin = new THREE.Quaternion(), tip = new THREE.Quaternion();

  // Right drag always; left drag too, unless the clean screen is using it to drive.
  canvas.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || finger !== null) return;
    if (e.button !== 2 && (e.button !== 0 || document.body.classList.contains('nohud'))) return;
    finger = e.pointerId;
    x = e.clientX;
    y = e.clientY;
    canvas.setPointerCapture(finger);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerId !== finger) return;
    toYaw -= (e.clientX - x) * MOUSE;
    toPitch += (e.clientY - y) * MOUSE;
    x = e.clientX;
    y = e.clientY;
    idle = 0;
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(type, (e) => { if (e.pointerId === finger) finger = null; });

  const push = (v = 0) => Math.sign(v) * Math.max(0, Math.abs(v) - DEAD) / (1 - DEAD);

  // Puts the game's own camera back; call before the next frame moves it.
  function restore() {
    if (!turned) return;
    camera.position.copy(position);
    camera.quaternion.copy(quaternion);
    turned = false;
  }

  // Call just before drawing. `centre` is what the camera circles; `first` turns the head instead.
  function apply(dt, centre, speed, first) {
    let sx = 0, sy = 0, reset = false;
    for (const p of navigator.getGamepads?.() || []) {
      if (!p) continue;
      sx += push(p.axes[2]);
      sy += push(p.axes[3]);
      reset ||= p.buttons[11]?.pressed;   // press the right stick to look ahead again
    }
    if (sx || sy) {
      toYaw -= Math.max(-1, Math.min(1, sx)) * STICK_YAW * dt;
      toPitch += Math.max(-1, Math.min(1, sy)) * STICK_PITCH * dt;
      idle = 0;
    } else if (finger === null) idle += dt;
    toPitch = Math.max(-0.6, Math.min(0.9, toPitch));
    if (reset || (idle > WAIT && Math.abs(speed) > 4)) {
      toYaw = Math.atan2(Math.sin(toYaw), Math.cos(toYaw));   // the short way round
      yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw));
      const k = Math.min(1, dt * (reset ? 8 : 2));
      toYaw -= toYaw * k;
      toPitch -= toPitch * k;
    }
    const k = Math.min(1, dt * 12);
    yaw += Math.atan2(Math.sin(toYaw - yaw), Math.cos(toYaw - yaw)) * k;
    pitch += (toPitch - pitch) * k;
    if (Math.abs(yaw) < 0.001 && Math.abs(pitch) < 0.001) return;

    position.copy(camera.position);
    quaternion.copy(camera.quaternion);
    turned = true;
    spin.setFromAxisAngle(UP, yaw);
    right.set(1, 0, 0).applyQuaternion(camera.quaternion).applyQuaternion(spin);
    let lift = -pitch;   // about the camera's right-hand axis, so negative is up and over
    if (!first) {
      arm.copy(camera.position).sub(centre);
      const now = Math.atan2(arm.y, Math.hypot(arm.x, arm.z));
      lift = -(Math.max(Math.min(LOW, now), Math.min(Math.max(HIGH, now), now + pitch)) - now);
    }
    tip.setFromAxisAngle(right, lift).multiply(spin);
    camera.quaternion.premultiply(tip);
    if (!first) camera.position.copy(arm.applyQuaternion(tip).add(centre));
    camera.updateMatrixWorld();
  }

  return { apply, restore };
}
