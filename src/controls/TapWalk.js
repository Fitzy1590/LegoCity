// Tap the ground and your character walks there by itself (vehicle/Walker.js steers).
import * as THREE from 'three';

const SLIP = 16, HOLD = 600, REACH = 500;   // a tap: little movement, soon lifted

export function createTapWalk({ canvas, camera, walker, ground, allowed }) {
  const ray = new THREE.Raycaster(), spot = new THREE.Vector3(), screen = new THREE.Vector2();
  const mark = new THREE.Mesh(new THREE.TorusGeometry(2, 0.4, 6, 24).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x00f2fe }));
  mark.visible = false;
  let down = null, clock = 0;

  canvas.addEventListener('pointerdown', (e) => { down = e.button ? null : { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() }; });
  canvas.addEventListener('pointerup', (e) => {
    const was = down;
    down = null;
    if (!was || was.id !== e.pointerId || !allowed()) return;
    if (Math.hypot(e.clientX - was.x, e.clientY - was.y) > SLIP || performance.now() - was.t > HOLD) return;
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera(screen.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), camera);
    // Follow the finger's line out until it meets the ground, hills and all.
    for (let t = 2; t < REACH; t += 1.5) {
      ray.ray.at(t, spot);
      const g = ground(spot.x, spot.z);
      if (spot.y > g) continue;
      walker.state.goto = { x: spot.x, z: spot.z, best: Infinity, waited: 0 };
      walker.group.parent.add(mark);   // the same scene as the figure, indoors or out
      mark.position.set(spot.x, g + 0.6, spot.z);
      return;
    }
  });

  return {
    update(dt) {
      clock += dt;
      mark.visible = !!walker.state.goto && walker.group.parent === mark.parent;
      mark.scale.setScalar(1 + Math.sin(clock * 6) * 0.15);
    },
  };
}
