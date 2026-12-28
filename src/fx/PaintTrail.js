// Rainbow paint: a land vehicle leaves a coloured stripe on the road. One instanced mesh, reused round and round.
import * as THREE from 'three';
import { FLIERS } from '../vehicle/Plane.js';
import { BOATS } from '../vehicle/Boats.js';

const MARKS = 240, STEP = 2.5;
const COLOURS = [0xc91a09, 0xfe8a18, 0xf2cd37, 0x10b981, 0x0d8bff, 0x8a3fc0].map((c) => new THREE.Color(c));

export function createTrail(scene, button) {
  const marks = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.8, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), MARKS);
  marks.userData.debris = true;   // never smashed
  marks.frustumCulled = false;
  COLOURS.forEach((c, i) => marks.setColorAt(i, c));   // made now, so its shader is ready from the start
  marks.count = 0;
  scene.add(marks);
  const d = new THREE.Object3D();
  let on = true, laid = 0, last = null;
  try { on = localStorage.getItem('legocity.trail') !== 'off'; } catch { /* private mode */ }
  button.classList.toggle('off', !on);
  button.addEventListener('click', () => {
    on = !on;
    button.classList.toggle('off', !on);
    marks.visible = on;
    try { localStorage.setItem('legocity.trail', on ? 'on' : 'off'); } catch { /* private mode */ }
  });
  marks.visible = on;

  // drive = false while something else moves the car (the train).
  function update(s, drive) {
    if (!on || !drive || FLIERS[s.type] || BOATS[s.type] || s.airborne || s.loop || s.noTrail) { last = null; return; }
    const dx = last ? s.x - last.x : 0, dz = last ? s.z - last.z : 0, len = Math.hypot(dx, dz);
    if (!last || len > 20) { last = { x: s.x, z: s.z }; return; }   // a jump across the map leaves no stripe
    if (len < STEP) return;
    d.position.set((s.x + last.x) / 2, s.y + 0.4, (s.z + last.z) / 2);
    d.rotation.y = Math.atan2(dx, dz);
    d.scale.set(2.4, 1, len + 0.4);
    d.updateMatrix();
    marks.setMatrixAt(laid % MARKS, d.matrix);
    marks.setColorAt(laid % MARKS, COLOURS[Math.floor(laid / 4) % COLOURS.length]);
    marks.count = Math.min(++laid, MARKS);
    marks.instanceMatrix.needsUpdate = true;
    marks.instanceColor.needsUpdate = true;
    last = { x: s.x, z: s.z };
  }
  return { update };
}
