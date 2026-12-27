// Balloons on the roads round the car, to drive into. Ten at a time, in two instanced meshes.
import * as THREE from 'three';
import { note } from '../fx/Sound.js';

const COUNT = 10, NEAR = 40, FAR = 220, GONE = 420, REACH = 7;
const COLOURS = [0xc91a09, 0xfe8a18, 0xf2cd37, 0x10b981, 0x0d8bff, 0x8a3fc0];

export function createBalloons(scene, { world, burst, onPop }) {
  const make = (geo, mat) => {
    const m = new THREE.InstancedMesh(geo, mat, COUNT);
    m.userData.debris = true;   // popped here, not smashed
    m.frustumCulled = false;
    scene.add(m);
    return m;
  };
  const balls = make(new THREE.SphereGeometry(2.4, 12, 10).scale(1, 1.2, 1), new THREE.MeshLambertMaterial());
  const strings = make(new THREE.CylinderGeometry(0.12, 0.12, 4, 4), new THREE.MeshBasicMaterial({ color: 0x334155 }));
  const d = new THREE.Object3D();
  const list = Array.from({ length: COUNT }, (_, i) => {
    balls.setColorAt(i, new THREE.Color(COLOURS[i % COLOURS.length]));
    return { x: 0, y: 0, z: 0, placed: false, colour: COLOURS[i % COLOURS.length] };
  });
  let time = 0;
  function place(b, s) {
    const a = Math.random() * Math.PI * 2, r = NEAR + Math.random() * (FAR - NEAR);
    const road = world.roadPoint(s.x + Math.sin(a) * r, s.z + Math.cos(a) * r);
    if (Math.hypot(road.x - s.x, road.z - s.z) < NEAR) return;   // try again next frame
    Object.assign(b, { x: road.x, z: road.z, y: world.groundAt(road.x, road.z, 0), placed: true });
  }
  function update(dt, s, on) {
    balls.visible = strings.visible = on;
    if (!on) return;
    time += dt;
    list.forEach((b, i) => {
      if (b.placed && Math.hypot(b.x - s.x, b.z - s.z) > GONE) b.placed = false;
      if (!b.placed) place(b, s);
      else if (Math.hypot(b.x - s.x, b.z - s.z) < REACH && Math.abs(s.y - b.y) < 8) {
        burst.shatter(Array.from({ length: 8 }, () => ({ x: b.x + Math.random() * 4 - 2, y: b.y + 4 + Math.random() * 3, z: b.z + Math.random() * 4 - 2, w: 1.4, h: 1, d: 1.4, color: b.colour })), 0, 0);
        note(1200, 0, 0.08, 'square', 0.06);
        onPop();
        b.placed = false;
      }
      const bob = Math.sin(time * 2 + i) * 0.4;
      d.scale.setScalar(b.placed ? 1 : 0);
      d.position.set(b.x, b.y + 6 + bob, b.z);
      d.updateMatrix();
      balls.setMatrixAt(i, d.matrix);
      d.position.y = b.y + 2 + bob / 2;
      d.updateMatrix();
      strings.setMatrixAt(i, d.matrix);
    });
    balls.instanceMatrix.needsUpdate = strings.instanceMatrix.needsUpdate = true;
  }
  return { update };
}
