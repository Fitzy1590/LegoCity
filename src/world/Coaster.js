import * as THREE from 'three';
import { createKit } from '../gfx/Kit.js';
import { note } from '../fx/Sound.js';
import { wind, MOMENTS } from '../fx/Voices.js';
import { picture } from '../ui/Pictures.js';

// Rollercoasters ridden in first person: drops, loops and banked turns. One stands in the theme
// park (buildCoaster); the rest are built the first time they are ridden (createRide).

const V = (list) => list.map(([x, y, z]) => new THREE.Vector3(x, y, z));
// A vertical loop entered running along x (way 1 or -1), stepping sideways by dz so it clears itself.
const loop = (cx, y, z, r, way, dz) => Array.from({ length: 9 }, (_, i) => {
  const a = (i / 8) * Math.PI * 2;
  return [cx + way * r * Math.sin(a), y + r * (1 - Math.cos(a)), z + (dz * i) / 8];
});

// Where a track is, and which way up, every 2 units. Up is carried along the curve, so it rolls
// right over in a loop, and settles back towards the sky (leaning into bends) everywhere else.
function makeTrack(points) {
  const curve = new THREE.CatmullRomCurve3(V(points), true, 'centripetal');
  const length = curve.getLength(), n = Math.round(length / 2), samples = [];
  let up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < n; i++) {
    const at = curve.getPointAt(i / n), forward = curve.getTangentAt(i / n), ahead = curve.getTangentAt((i / n + 8 / length) % 1);
    up.addScaledVector(forward, -up.dot(forward)).normalize();
    const side = new THREE.Vector3().crossVectors(forward, THREE.Object3D.DEFAULT_UP).normalize();
    if (up.y > 0.4 && Math.abs(forward.y) < 0.85) {
      up.lerp(new THREE.Vector3().crossVectors(side, forward), 0.12).normalize();
    }
    const bend = forward.x * ahead.z - forward.z * ahead.x;
    const lean = up.y > 0.7 ? up.clone().addScaledVector(side, THREE.MathUtils.clamp(bend * 2.2, -0.7, 0.7)).normalize() : up.clone();
    samples.push({ at, forward, up: lean });
  }
  // The chain lift is the first climb: it ends at the first crest.
  let crest = Math.floor(n * 0.03);
  while (crest < n - 1 && samples[crest].at.y < 30) crest++;
  while (crest < n - 1 && samples[crest].forward.y > 0.02) crest++;
  return { length, samples, lift: (crest / n) * length, top: Math.max(...samples.map((q) => q.at.y)) };
}

// The first is the one standing in the theme park; the others each have a world of their own.
const RIDES = {
  dragon: { name: 'DRAGON', points: [
    [-30, 6, -78], [20, 6, -78], [68, 14, -74], [92, 34, -40], [92, 58, 0], [86, 72, 40], [62, 74, 76],   // station and lift
    [30, 40, 90], [2, 8, 84], [-24, 30, 66], [-48, 50, 42], [-66, 20, 14], [-40, 8, -12], [-4, 36, -20],    // drop, hills
    [34, 18, -8], [52, 30, 26], [22, 42, 46], [-20, 22, 30], [-62, 10, 60], [-92, 28, 34], [-94, 20, -16],   // the twists
    [-78, 8, -62],
  ] },
  space: { name: 'SPACE', sky: 0x0b1030, floor: 0x1e2350, rails: 0x00f2fe, ties: 0x6d5cff, rings: [0x00f2fe, 0xffd21e], points: [
    [-120, 6, -100], [-40, 6, -100], [10, 22, -100], [70, 80, -100], [112, 92, -80], [142, 60, -40], [142, 14, 10], [120, 8, 40],
    ...loop(70, 8, 40, 28, -1, 16), ...loop(-10, 8, 58, 24, -1, -14),
    [-70, 34, 48], [-115, 12, 62], [-152, 40, 24], [-154, 56, -40], [-150, 14, -88],
  ] },
  jungle: { name: 'JUNGLE', sky: 0x9fe0ff, floor: 0x2f7d32, rails: 0x8a5a2b, ties: 0xf59e0b, rings: [0x2f9e44, 0x7ac943], points: [
    [-120, 6, -100], [-40, 6, -100], [10, 26, -100], [70, 100, -100], [105, 112, -90], [135, 40, -70], [150, 6, -40], [140, 44, 0],
    [100, 8, 24], [60, 46, 44], [20, 8, 60], [-20, 40, 40], [10, 14, 0], [60, 24, -30], [20, 40, -50], [-40, 10, -20],
    [-70, 36, 30], [-40, 20, 90], [-100, 8, 100], [-150, 34, 50], [-120, 8, 0], [-160, 30, -50], [-155, 10, -90],
  ] },
  candy: { name: 'CANDY', sky: 0xffd6ec, floor: 0xa7e8a0, rails: 0xff4fa3, ties: 0xffffff, rings: [0xff4fa3, 0x8a5fc0], points: [
    [-120, 6, -100], [-40, 6, -100], [10, 24, -100], [70, 86, -100], [110, 96, -86], [130, 30, -50], [120, 8, -20],
    ...loop(70, 8, -20, 36, -1, 18),
    [20, 32, 6], [-10, 8, 14], [-40, 30, 20], [-70, 8, 28], [-105, 30, 40],
    [-125, 52, 75], [-90, 46, 105], [-60, 38, 75], [-90, 30, 48], [-125, 24, 75], [-100, 16, 108],   // the helter skelter
    [-150, 10, 80], [-165, 30, 0], [-158, 8, -70],
  ] },
};
export const STATION = { dx: 0, dz: -78 };
const GRAVITY = 80, LIFT = 42, SLOWEST = 44, FASTEST = 135;
let parkTrack;
const park = () => (parkTrack ??= makeTrack(RIDES.dragon.points));

const forward = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3();
function frame(track, d, at) {
  const { samples, length } = track, u = ((((d / length) % 1) + 1) % 1) * samples.length;
  const i = Math.floor(u) % samples.length, a = samples[i], b = samples[(i + 1) % samples.length], t = u - Math.floor(u);
  at.lerpVectors(a.at, b.at, t);
  forward.lerpVectors(a.forward, b.forward, t).normalize();
  up.lerpVectors(a.up, b.up, t).normalize();
  right.crossVectors(forward, up).normalize();
  up.crossVectors(right, forward);
}

// Rails, sleepers and posts for one track, at (x, z).
function lay(scene, track, x, z, colors, solid) {
  const steps = Math.round(track.length / 3), at = new THREE.Vector3(), basis = new THREE.Matrix4(), dummy = new THREE.Object3D();
  const strip = (w, h, d, color, n) => {
    const m = new THREE.InstancedMesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color, roughness: 0.5 }), n);
    m.userData.debris = true;
    m.position.set(x, 0, z);
    scene.add(m);
    return m;
  };
  const rails = strip(0.7, 0.7, track.length / steps + 0.3, colors.rails, steps * 2), ties = strip(5, 0.4, 0.9, colors.ties, steps);
  const legs = [];
  for (let i = 0; i < steps; i++) {
    frame(track, (i / steps) * track.length, at);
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
    if (i % 5 === 0 && at.y > 5 && up.y > 0.8) legs.push(at.clone());
  }
  const posts = strip(1.2, 1, 1.2, colors.posts ?? 0x0f66c4, legs.length);
  dummy.quaternion.identity();
  legs.forEach((p, i) => {
    dummy.position.set(p.x, (p.y - 1) / 2, p.z);
    dummy.scale.set(1, p.y - 1, 1);
    dummy.updateMatrix();
    posts.setMatrixAt(i, dummy.matrix);
    solid?.(x + p.x, z + p.z, 1.6, 1.6, p.y - 1);
  });
  [rails, ties, posts].forEach((m) => { m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere(); });
}

// A ride's own little world: sky, ground, hoops to rush through and things to whizz past.
function world(id, like) {
  const ride = RIDES[id], scene = new THREE.Scene(), track = makeTrack(ride.points);
  scene.background = new THREE.Color(ride.sky);
  scene.fog = new THREE.Fog(ride.sky, 260, 900);
  scene.environment = like.environment;
  scene.add(new THREE.HemisphereLight(0xffffff, ride.floor, 1.4));
  const sun = new THREE.DirectionalLight(0xffffff, 1.2);
  sun.position.set(60, 120, 40);
  scene.add(sun);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(2000, 2000).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: ride.floor }));
  scene.add(ground);
  lay(scene, track, 0, 0, { rails: ride.rails, ties: ride.ties, posts: ride.ties });

  const dummy = new THREE.Object3D(), at = new THREE.Vector3();
  const many = (geometry, count, place, glow) => {
    const m = new THREE.InstancedMesh(geometry, glow ? new THREE.MeshBasicMaterial() : new THREE.MeshLambertMaterial(), count);
    for (let i = 0; i < count; i++) {
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      m.setColorAt(i, new THREE.Color(place(i, dummy)));
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    }
    m.computeBoundingSphere();
    scene.add(m);
  };
  // Two tunnels of hoops.
  many(new THREE.TorusGeometry(9, 0.8, 6, 20), 16, (i, o) => {
    frame(track, track.length * (i < 8 ? 0.46 : 0.84) + (i % 8) * 9, at);
    o.position.copy(at).addScaledVector(up, 3);
    o.lookAt(at.addScaledVector(up, 3).add(forward));
    return ride.rings[i % 2];
  }, true);
  // Scattered about, but never on the track.
  const clear = (i, o, wide) => {
    for (let n = 0; n < 20; n++) {
      const x = Math.sin(i * 91.7 + n * 13.1) * 260, z = Math.sin(i * 47.3 + n * 7.7) * 200;
      o.position.set(x, 0, z);
      if (track.samples.every((q) => Math.hypot(q.at.x - x, q.at.z - z) > wide)) return;
    }
    o.position.z = 320;
  };
  const bright = [0xff4fa3, 0xffd21e, 0x00c2ff, 0x8a5fc0, 0xff7a1a];
  if (id === 'space') {
    many(new THREE.OctahedronGeometry(1.4), 420, (i, o) => {   // stars
      const a = i * 2.4, r = 250 + (i % 7) * 45;
      o.position.set(Math.cos(a) * r, 15 + ((i * 37) % 300), Math.sin(a) * r);
      return i % 5 ? 0xffffff : 0xffd21e;
    }, true);
    many(new THREE.IcosahedronGeometry(1, 2), 22, (i, o) => {   // planets
      clear(i, o, 40);
      o.position.y = 40 + ((i * 53) % 120);
      o.scale.setScalar(7 + (i % 5) * 4);
      return bright[i % 5];
    });
  } else if (id === 'jungle') {
    const trunk = (i, o) => { clear(i, o, 12); o.scale.setScalar(1 + (i % 4) * 0.35); };
    many(new THREE.CylinderGeometry(1.6, 2.2, 18, 7).translate(0, 9, 0), 170, (i, o) => { trunk(i, o); return 0x7a4a22; });
    many(new THREE.ConeGeometry(10, 20, 8).translate(0, 26, 0), 170, (i, o) => { trunk(i, o); return i % 3 ? 0x1f8a3b : 0x58b947; });
  } else {
    const stick = (i, o) => { clear(i, o, 14); o.scale.setScalar(1 + (i % 4) * 0.4); };
    many(new THREE.CylinderGeometry(0.8, 0.8, 22, 6).translate(0, 11, 0), 130, (i, o) => { stick(i, o); return 0xffffff; });
    many(new THREE.IcosahedronGeometry(7, 2).translate(0, 26, 0), 130, (i, o) => { stick(i, o); return bright[i % 5]; });
  }
  return { scene, track };
}

export function buildCoaster(scene, x, z, solid) {
  lay(scene, park(), x, z, { rails: 0xd9261c, ties: 0xf4f4f4 }, solid);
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

// Pick a ride by its picture.
let sheet = null;
export function chooseRide(pick) {
  if (!sheet) {
    sheet = Object.assign(document.createElement('div'), { id: 'rides', className: 'sheet', hidden: true });
    const list = Object.assign(document.createElement('div'), { className: 'ride-list' });
    for (const [id, { name }] of Object.entries(RIDES)) {
      const b = Object.assign(document.createElement('button'), { className: 'btn tile' });
      b.append(picture(Object.assign(new Image(), { alt: '' }), `assets/missions/ride-${id}.jpg`), name);
      b.setAttribute('aria-label', name);
      b.addEventListener('click', () => { sheet.hidden = true; sheet.pick(id); });
      list.append(b);
    }
    const back = Object.assign(document.createElement('button'), { className: 'btn wide-btn close', textContent: 'BACK' });
    back.addEventListener('click', () => { sheet.hidden = true; });
    const style = document.createElement('style');
    style.textContent = `.ride-list { display: grid; grid-template-columns: repeat(2, 140px); gap: 14px; flex-shrink: 0; }
      @media (orientation: landscape) and (max-height: 520px) { .ride-list { grid-template-columns: repeat(4, 140px); } }`;
    sheet.append(style, list, back);
    document.body.append(sheet);
  }
  sheet.pick = pick;
  sheet.hidden = false;
}

export function createRide(parkScene, x, z) {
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
  const built = {};
  let d = 0, speed = 0, clicks = 0, laps = 0, here = null;
  function start(id = 'dragon') {
    here = id === 'dragon' ? { scene: parkScene, track: park(), x, z } : { ...(built[id] ??= world(id, parkScene)), x: 0, z: 0 };
    d = here.track.length * 0.01;
    speed = 8;
    laps = 0;
    here.scene.add(cart);
    update(0, 0, {}, 1);
  }
  function end() { cart.removeFromParent(); }
  // Returns how many laps are done.
  function update(dt, raw, input, aspect) {
    const { track } = here;
    frame(track, d, at);
    // The chain hauls you up to the first crest; after that it is all gravity.
    const u = d % track.length, lifting = d < track.length && u > track.length * 0.03 && u < track.lift && forward.y > 0.05;
    const free = Math.sqrt(Math.max(0, 2 * GRAVITY * (track.top + 8 - at.y)));
    const want = lifting ? (input.go || input.boost ? LIFT * 1.5 : LIFT) : Math.max(SLOWEST, Math.min(FASTEST, free)) * (input.boost ? 1.25 : 1);
    speed += (want - speed) * Math.min(1, dt * (want > speed ? 2.2 : 3));
    d += speed * dt;
    laps = Math.floor(d / track.length);
    frame(track, d, at);
    cart.position.set(here.x + at.x, at.y + 0.4, here.z + at.z);
    basis.makeBasis(right.clone().negate(), up, forward);
    cart.quaternion.setFromRotationMatrix(basis);
    camera.position.copy(cart.position).addScaledVector(up, 6.5).addScaledVector(forward, -3.5);
    camera.up.copy(up);
    look.copy(camera.position).addScaledVector(forward, 20).addScaledVector(up, -3);
    camera.lookAt(look);
    // The view widens as you go faster, which makes it feel faster still.
    const fov = 72 + Math.min(28, speed * 0.22);
    if (camera.aspect !== aspect || Math.abs(camera.fov - fov) > 0.3) { camera.aspect = aspect; camera.fov = fov; camera.updateProjectionMatrix(); }
    clicks += speed * dt;
    if (dt > 0 && clicks > (lifting ? 5 : 18)) {
      clicks = 0;
      if (lifting) note(520, 0, 0.04, 'square', 0.07, 300);
      else MOMENTS.clack(0.12 + speed / 700);
    }
    if (!lifting && speed > 50) wind(Math.min(0.4, (speed - 50) / 180), 500 + speed * 9);
    return laps;
  }
  return { camera, start, update, end, get scene() { return here.scene; }, get inPark() { return here.scene === parkScene; } };
}
