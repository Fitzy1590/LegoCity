import * as THREE from 'three';
import { createKit } from '../gfx/Kit.js';
import { note } from '../fx/Sound.js';
import { wind, MOMENTS } from '../fx/Voices.js';

// Theme park rollercoaster: a lap of big drops and banked turns, ridden in first person.
// The track is the same closed curve for the building (buildCoaster) and the ride (createRide).

const TRACK = new THREE.CatmullRomCurve3([
  [-30, 6, -78], [20, 6, -78], [68, 14, -74], [92, 34, -40], [92, 58, 0], [86, 72, 40], [62, 74, 76],   // station and lift
  [30, 40, 90], [2, 8, 84], [-24, 30, 66], [-48, 50, 42], [-66, 20, 14], [-40, 8, -12], [-4, 36, -20],    // drop, hills
  [34, 18, -8], [52, 30, 26], [22, 42, 46], [-20, 22, 30], [-62, 10, 60], [-92, 28, 34], [-94, 20, -16],   // the twists
  [-78, 8, -62],
].map(([x, y, z]) => new THREE.Vector3(x, y, z)), true, 'centripetal');
const LENGTH = TRACK.getLength();
export const STATION = { dx: 0, dz: -78 };
const TOP = 74, LIFT = 17;

// Where the track is at distance d along it, and which way it runs and leans.
const forward = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3(), ahead = new THREE.Vector3();
function frame(d, at) {
  const u = (((d / LENGTH) % 1) + 1) % 1;
  TRACK.getPointAt(u, at);
  TRACK.getTangentAt(u, forward);
  TRACK.getTangentAt((u + 8 / LENGTH) % 1, ahead);
  // Lean into the bends.
  const bend = forward.x * ahead.z - forward.z * ahead.x;
  right.crossVectors(forward, THREE.Object3D.DEFAULT_UP).normalize();
  up.crossVectors(right, forward).addScaledVector(right, THREE.MathUtils.clamp(bend * 2.2, -0.7, 0.7)).normalize();
  right.crossVectors(forward, up);
}

export function buildCoaster(scene, x, z, solid) {
  const steps = Math.round(LENGTH / 3), at = new THREE.Vector3(), basis = new THREE.Matrix4(), dummy = new THREE.Object3D();
  const strip = (w, h, d, color, n) => {
    const m = new THREE.InstancedMesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color, roughness: 0.5 }), n);
    m.userData.debris = true;
    m.position.set(x, 0, z);
    scene.add(m);
    return m;
  };
  const rails = strip(0.7, 0.7, LENGTH / steps + 0.3, 0xd9261c, steps * 2), ties = strip(5, 0.4, 0.9, 0xf4f4f4, steps);
  const legs = [];
  for (let i = 0; i < steps; i++) {
    frame((i / steps) * LENGTH, at);
    basis.makeBasis(right, up, forward.clone().negate());
    dummy.quaternion.setFromRotationMatrix(basis);
    [-2, 2].forEach((side, k) => {
      dummy.position.copy(at).addScaledVector(right, side);
      dummy.updateMatrix();
      rails.setMatrixAt(i * 2 + k, dummy.matrix);
    });
    dummy.position.copy(at).addScaledVector(up, -0.5);
    dummy.updateMatrix();
    ties.setMatrixAt(i, dummy.matrix);
    if (i % 5 === 0 && at.y > 5) legs.push(at.clone());
  }
  const posts = strip(1.2, 1, 1.2, 0x0f66c4, legs.length);
  dummy.quaternion.identity();
  legs.forEach((p, i) => {
    dummy.position.set(p.x, (p.y - 1) / 2, p.z);
    dummy.scale.set(1, p.y - 1, 1);
    dummy.updateMatrix();
    posts.setMatrixAt(i, dummy.matrix);
    solid(x + p.x, z + p.z, 1.6, 1.6, p.y - 1);
  });
  [rails, ties, posts].forEach((m) => { m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere(); });
}

// The station, a gold square to drive onto, and some fairground bits.
export function coasterPark(k, x, z) {
  const sz = z + STATION.dz;
  k.box('yellow', x, 0.2, sz - 12, 16, 0.3, 12);
  [-14, 14].forEach((u) => [-6, 6].forEach((v) => k.box('red', x + u, 0, sz + v, 1.4, 14, 1.4)));
  for (let i = -3; i <= 3; i++) k.box(i % 2 ? 'white' : 'red', x + i * 4.4, 14, sz, 4.4, 1.4, 15);
  [[-100, -100], [100, -100], [-100, 100], [100, 100]].forEach(([u, v]) => {
    k.box('white', x + u, 0, z + v, 0.8, 16, 0.8);
    ['red', 'yellow', 'blue'].forEach((c, i) => k.cyl(c, x + u + (i - 1) * 3, 19 + (i % 2) * 2.4, z + v, 2, 3));
  });
}

export function createRide(scene, x, z) {
  const camera = new THREE.PerspectiveCamera(75, 1, 0.5, 2500);
  const at = new THREE.Vector3(), basis = new THREE.Matrix4(), look = new THREE.Vector3();
  // The front of your cart, seen from the seat.
  const cart = new THREE.Group(), kit = createKit();
  kit.box('red', 0, 0.6, 1.5, 6, 1.6, 7);
  kit.box('yellow', 0, 2.2, 4.4, 6, 1.4, 1.2);
  [-2.6, 2.6].forEach((u) => kit.box('red', u, 2.2, 1, 0.8, 1, 5));
  kit.box('grey', 0, 3, 3, 4.4, 0.4, 0.4);
  kit.build(cart);
  cart.scale.setScalar(0.6);
  cart.traverse((m) => { m.userData.debris = true; });
  let d = 0, speed = 0, clicks = 0, laps = 0;
  function start() {
    d = TRACK.getLength() * 0.01;
    speed = 4;
    laps = 0;
    scene.add(cart);
    update(0, 0, {}, 1);
  }
  function end() { scene.remove(cart); }
  // Returns how many laps are done.
  function update(dt, raw, input, aspect) {
    if (camera.aspect !== aspect) { camera.aspect = aspect; camera.updateProjectionMatrix(); }
    frame(d, at);
    // The chain drags you up to the top; after that it is all gravity.
    const u = d / LENGTH, lifting = u % 1 > 0.03 && forward.y > 0.05 && u % 1 < 0.3;
    const free = Math.sqrt(Math.max(0, 2 * 26 * (TOP + 6 - at.y)));
    const want = lifting ? (input.go || input.boost ? LIFT * 1.6 : LIFT) : Math.max(16, Math.min(66, free)) * (input.boost ? 1.25 : 1);
    speed += (want - speed) * Math.min(1, dt * (want > speed ? 1.6 : 3));
    d += speed * dt;
    laps = Math.floor(d / LENGTH);
    frame(d, at);
    cart.position.set(x + at.x, at.y + 0.4, z + at.z);
    basis.makeBasis(right.clone().negate(), up, forward);
    cart.quaternion.setFromRotationMatrix(basis);
    camera.position.copy(cart.position).addScaledVector(up, 6.5).addScaledVector(forward, -3.5);
    camera.up.copy(up);
    look.copy(camera.position).addScaledVector(forward, 20).addScaledVector(up, -3);
    camera.lookAt(look);
    clicks += speed * dt;
    if (dt > 0 && clicks > (lifting ? 4 : 14)) {
      clicks = 0;
      if (lifting) note(520, 0, 0.04, 'square', 0.07, 300);
      else MOMENTS.clack(0.12 + speed / 500);
    }
    if (!lifting && speed > 28) wind(Math.min(0.35, (speed - 28) / 120), 500 + speed * 12);
    return laps;
  }
  return { camera, start, update, end };
}
