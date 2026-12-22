// Towing: whatever is hitched trails behind the vehicle like a trailer.
// One shared method: hitch(object, { back, length, lift }), unhitch(), update(dt, vehicleState).
// back: vehicle centre to the hook. length: hook to the object's centre. lift: raise its nose.
export function createHitch() {
  let towed = null;
  function hitch(object, { back = 12, length = 8, lift = 0 } = {}) {
    towed = { object, back, length, lift, k: 0, x: object.position.x, y: object.position.y, z: object.position.z };
  }
  function unhitch() {
    const object = towed?.object;
    if (object) object.rotation.x = 0;
    towed = null;
    return object;
  }
  function update(dt, s) {
    if (!towed) return;
    const { object, back, length, lift } = towed;
    towed.k = Math.min(1, towed.k + dt * 1.4);   // winched in over most of a second
    const hx = s.x - Math.sin(s.heading) * back, hz = s.z - Math.cos(s.heading) * back;
    let dx = hx - object.position.x, dz = hz - object.position.z;
    const d = Math.hypot(dx, dz);
    if (towed.k < 1 || d < 0.01) { dx = Math.sin(s.heading); dz = Math.cos(s.heading); } else { dx /= d; dz /= d; }
    const tx = hx - dx * length, tz = hz - dz * length, ty = s.y + 0.3 + Math.sin(lift) * length;
    const k = towed.k, mix = (a, b) => a + (b - a) * k;
    object.position.set(mix(towed.x, tx), mix(towed.y, ty) + (k < 1 ? Math.sin(k * Math.PI) * 6 : 0), mix(towed.z, tz));
    object.rotation.order = 'YXZ';
    object.rotation.set(-lift * k, Math.atan2(dx, dz), 0);
  }
  return { hitch, unhitch, update, get object() { return towed?.object || null; } };
}
