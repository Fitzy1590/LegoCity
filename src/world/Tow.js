// Shared towing: makes any object follow the vehicle like a trailer. The object faces +z and
// its origin is its axle. state is the vehicle state (x, y, z, heading).
import * as THREE from 'three';

export function createTow(scene) {
  const hitchAt = new THREE.Vector3(), dir = new THREE.Vector3(), axle = new THREE.Vector3();
  let towed = null, long = 9, length = 8, fresh = false;
  const tow = {
    get towed() { return towed; },
    // length: the vehicle's centre to its tow bar, set by the caller when the vehicle changes.
    set length(v) { length = v; },
    hitch(object, { back = 9 } = {}) {
      towed = object;
      long = back;
      fresh = true;
      if (!object.parent) scene.add(object);
    },
    unhitch() {
      const was = towed;
      towed = null;
      return was;
    },
    update(dt, s) {
      if (!towed) return;
      const fx = Math.sin(s.heading), fz = Math.cos(s.heading);
      hitchAt.set(s.x - fx * length, s.y, s.z - fz * length);
      if (fresh) axle.copy(hitchAt).addScaledVector(dir.set(fx, 0, fz), -long);
      fresh = false;
      towed.visible = !s.loop;
      dir.subVectors(hitchAt, axle).setY(0);
      if (dir.lengthSq() < 0.01) dir.set(fx, 0, fz);
      dir.normalize();
      axle.copy(hitchAt).addScaledVector(dir, -long);
      towed.position.set(axle.x, s.y, axle.z);
      towed.rotation.set(0, Math.atan2(dir.x, dir.z), 0);
    },
  };
  return tow;
}
