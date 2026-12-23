import * as THREE from 'three';
import { createKit } from '../../gfx/Kit.js';
import { speak } from '../../fx/Extras.js';
import { slowMo } from '../../fx/SlowMo.js';
import { showEnd } from '../../fx/EndScreen.js';
import { createBuggy } from './MoonDrive.js';
import { createRide } from '../Coaster.js';

// Moon rocket: a picture countdown, up through the clouds, round a brick moon past gold and stars,
// then home for one enormous slow motion crash. The astronaut parachutes down, the city builds
// itself again. Arrows steer; with hands off, the rocket finds its own way. Each moment raises a
// 'rocket' event for the sounds: countdown, launch, space, collect, dive, boom, chute.

const UP = new THREE.Vector3(0, 1, 0);
const MOON = new THREE.Vector3(0, 0, 1800);
const ROUTE = [[0, 30, 700], [90, 40, 1250], [290, 0, 1800], [0, 90, 2090], [-290, 0, 1800], [0, -70, 1500], [0, 20, 800], [0, 0, 60]]
  .map((p) => new THREE.Vector3(...p));
const SPEED = 52, BLAST = 105;

export function createMoon({ scene, world, effects, follow, showScene, addGold }) {
  const camera = new THREE.PerspectiveCamera(60, 1, 2, 3000);
  const sound = (what) => window.dispatchEvent(new CustomEvent('rocket', { detail: { what } }));   // heard in fx/Voices.js
  const solid = (draw) => {
    const kit = createKit(), g = new THREE.Group();
    draw(kit);
    kit.build(g);
    g.traverse((m) => { m.userData.debris = true; });
    return g;
  };

  // Our own rocket, the Comet: built nose up, then laid along +z so it flies the way it points.
  function rocket() {
    const tilt = new THREE.Group(), body = solid((kit) => {
      kit.cyl('white', 0, 0, 0, 3.2, 11);
      [-3.4, 3.4].forEach((y) => kit.cyl('orange', 0, y, 0, 3.4, 1.4));
      for (let i = 0; i < 4; i++) kit.cyl('orange', 0, 6.2 + i * 1.3, 0, 2.9 - i * 0.75, 1.3);
      kit.cyl('glass', 0, 1, 2.8, 1.7, 1, 'z');
      kit.cyl('dark', 0, -6.4, 0, 2.2, 1.8);
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 + Math.PI;
        [[4, -3.6, 4.4], [5.4, -6, 4]].forEach(([r, y, h]) => kit.box('green', Math.sin(a) * r, y, Math.cos(a) * r, 1.8, h, 1.8, 0, a));
      }
    });
    const flame = solid((kit) => [['yellow', 2, -8.6], ['orange', 1.4, -10.6], ['red', 0.8, -12.4]].forEach(([c, r, y]) => kit.cyl(c, 0, y, 0, r, 2.2)));
    tilt.add(body, flame);
    const g = new THREE.Group();
    g.add(tilt);
    return { g, tilt, flame };
  }

  // Space: its own scene, so the city is not drawn while you are out there.
  const space = new THREE.Scene();
  space.background = new THREE.Color(0x070b22);
  const sun = new THREE.DirectionalLight(0xffffff, 1.8);
  sun.position.set(1, 0.7, -0.6);
  space.add(sun, new THREE.HemisphereLight(0xbcd4ff, 0x302848, 1.3));
  let built = false, coins = [], ship = null, arrow = null, trail = null;
  function buildSpace() {
    built = true;
    const dots = new Float32Array(3600);
    for (let i = 0; i < 1200; i++) {
      const v = new THREE.Vector3().randomDirection().multiplyScalar(1400 + Math.random() * 500).add(MOON);
      dots.set([v.x, v.y, v.z], i * 3);
    }
    const stars = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(dots, 3)),
      new THREE.PointsMaterial({ color: 0xffffff, size: 3, sizeAttenuation: false }));
    stars.frustumCulled = false;
    space.add(stars);
    // Balls of bricks: the moon with craters, and the Earth behind you.
    const ball = (centre, R, step, colour) => solid((kit) => {
      const n = Math.round((4 * Math.PI * R * R) / (step * step));
      for (let i = 0; i < n; i++) {
        const y = 1 - (2 * (i + 0.5)) / n, r = Math.sqrt(1 - y * y), a = i * 2.39996;
        const [c, dip] = colour(Math.cos(a) * r, y, Math.sin(a) * r);
        const s = R - dip;
        const x = centre.x + Math.cos(a) * r * s, low = centre.y + y * s - step / 2, z = centre.z + Math.sin(a) * r * s, w = step * 1.15;
        kit.box(c, x, low, z, w, step, w);
        // Four big studs: a brick this size had hundreds of tiny ones, millions of triangles in all.
        for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) kit.cyl(c, x + sx * w / 4, low + step + step * 0.06, z + sz * w / 4, w * 0.16, step * 0.12);
      }
    });
    const craters = Array.from({ length: 14 }, () => new THREE.Vector3().randomDirection());
    space.add(ball(MOON, 150, 24, (x, y, z) => {
      const d = Math.min(...craters.map((c) => Math.hypot(c.x - x, c.y - y, c.z - z)));
      return d < 0.28 ? ['dark', 12] : d < 0.4 ? ['white', -4] : ['grey', 0];
    }));
    space.add(ball(new THREE.Vector3(0, -40, -330), 210, 34, (x, y, z) => [Math.sin(x * 5) + Math.sin(y * 4 + z * 3) > 0.6 ? 'green' : Math.abs(y) > 0.85 ? 'white' : 'blue', 0]));
    // Gold and stars strung along the way.
    const gold = new THREE.MeshStandardMaterial({ color: 0xffc400, emissive: 0x6a4a00, roughness: 0.3 });
    const coin = new THREE.CylinderGeometry(6, 6, 1.6, 14).rotateX(Math.PI / 2);
    const star = new THREE.OctahedronGeometry(9);
    const path = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 250), ...ROUTE]);
    for (let i = 1; i < 56; i++) {
      const big = i % 7 === 0;
      const m = new THREE.Mesh(big ? star : coin, gold);
      path.getPoint(i / 56, m.position);
      m.position.x += Math.sin(i * 2.3) * 12;
      m.position.y += Math.cos(i * 1.7) * 9;
      m.userData = { worth: big ? 5 : 1, debris: true };
      space.add(m);
      coins.push(m);
    }
    arrow = new THREE.Mesh(new THREE.ConeGeometry(2.4, 7, 4).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x00f2fe }));
    space.add(arrow);
  }

  // Three lamps for the countdown.
  const lamps = document.createElement('div');
  lamps.id = 'moon-count';
  lamps.style.cssText = 'position:fixed;left:50%;top:18px;transform:translateX(-50%);display:none;gap:14px;z-index:6;pointer-events:none';
  lamps.innerHTML = ['#ef4444', '#f59e0b', '#10b981'].map((c) => `<i data-on="${c}" style="width:44px;height:44px;border-radius:50%;border:4px solid #fff;background:#334155"></i>`).join('');
  document.body.append(lamps);
  document.head.insertAdjacentHTML('beforeend', '<style>body.moon #side,body.moon [data-action="action"],body.moon [data-action="horn"],body.buggy [data-action="action"],body.buggy [data-action="horn"]{display:none!important}</style>');

  // Clouds to climb through, the shockwave, and the astronaut under a parachute.
  // Puffs that light themselves: white bricks showed brown from below.
  const clouds = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1),
    new THREE.MeshLambertMaterial({ color: 0xdfe8f2, emissive: 0x8d9db3 }), 26 * 5);
  const puff = new THREE.Object3D();
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4, r = 22 + (i % 5) * 14, y = 150 + (i % 9) * 18;
    [[0, 0, 0, 9], [-9, -1, 2, 6], [9, -1, -1, 7], [3, 3, 3, 6], [-3, 2, -4, 5.5]].forEach(([dx, dy, dz, k], n) => {
      puff.position.set(Math.cos(a) * r + dx, y + dy, Math.sin(a) * r + dz);
      puff.scale.set(k, k * 0.62, k);
      puff.updateMatrix();
      clouds.setMatrixAt(i * 5 + n, puff.matrix);
    });
  }
  clouds.userData.debris = true;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 6, 48).rotateX(Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true }));
  const flash = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshBasicMaterial({ color: 0xff8a1e, transparent: true, depthWrite: false }));
  [ring, flash].forEach((m) => { m.userData.debris = true; });
  const chute = solid((kit) => {
    for (let i = 0; i < 7; i++) kit.box(i % 2 ? 'white' : 'orange', (i - 3) * 2.6, 16 - Math.abs(i - 3) * 0.9, 0, 2.6, 1.2, 7);
    [-7, 7].forEach((x) => kit.box('dark', x / 2, 6.4, 0, 0.3, 10, 0.3, 0, 0, x > 0 ? -0.36 : 0.36));
    [-0.6, 0.6].forEach((x) => kit.box('blue', x, 0, 0, 1, 2, 1.1));
    kit.box('white', 0, 2, 0, 2.6, 2.4, 1.6);
    kit.cyl('yellow', 0, 5.3, 0, 0.9, 1.4);
    kit.cyl('glass', 0, 5.5, 0, 1.3, 1.6);
  });

  let phase = null, t = 0, mine = 0, stop = null, speed = 0, blast = null, target = null, boomed = 0;
  const pos = new THREE.Vector3(), dir = new THREE.Vector3(), aim = new THREE.Vector3(), eye = new THREE.Vector3(), look = new THREE.Vector3();

  function point(v) {
    ship.g.position.copy(pos);
    ship.g.lookAt(aim.copy(pos).add(v));
  }
  function go(next) { phase = next; t = 0; }

  // The big models (not built brick by brick) topple over as the shockwave reaches them.
  let falling = [];
  function collect() {
    const seen = new Set();
    falling = world.colliders.filter((c) => c.obj && !seen.has(c.obj) && seen.add(c.obj)).map((c) => ({
      obj: c.obj, dist: Math.hypot((c.minX + c.maxX) / 2 - target.x, (c.minZ + c.maxZ) / 2 - target.z),
      pivot: new THREE.Vector3((c.minX + c.maxX) / 2, 0, (c.minZ + c.maxZ) / 2),
      position: c.obj.position.clone(), quaternion: c.obj.quaternion.clone(), tip: 0,
    })).filter((f) => f.dist < BLAST);
  }
  const lean = new THREE.Quaternion(), axis = new THREE.Vector3();
  // amount: 0 standing to 1 flat on the ground.
  function pose(f, amount) {
    axis.set(f.pivot.z - target.z, 0, target.x - f.pivot.x).normalize();   // away from the middle
    lean.setFromAxisAngle(axis, amount * 1.35);
    f.obj.position.copy(f.position).sub(f.pivot).applyQuaternion(lean).add(f.pivot);
    f.obj.quaternion.copy(lean).multiply(f.quaternion);
  }
  function topple(dt, front) {
    for (const f of falling) if (f.dist <= front && f.tip < 1) { f.tip = Math.min(1, f.tip + dt * (0.6 + f.tip * 2)); pose(f, f.tip); }
  }

  // Away we go. `at` is where the rocket stands, facing `at.heading`; `home` is where it comes down.
  function start(at, home) {
    end();
    if (!ship) { ship = rocket(); ship.tilt.rotation.x = Math.PI / 2; }
    if (!built) buildSpace();
    scene.add(ship.g, clouds);
    stop = new THREE.Vector3(at.x, 0, at.z);
    target = new THREE.Vector3(home.x, 0, home.z);
    clouds.position.set(at.x, 0, at.z);
    pos.set(at.x, 14, at.z);
    point(UP);
    ship.g.visible = true;
    ship.flame.visible = false;
    camera.position.set(at.x - Math.sin(at.heading) * 46, 30, at.z - Math.cos(at.heading) * 46);
    showScene(scene, camera);
    mine = 0;
    boomed = 0;
    speed = 0;
    coins.forEach((c) => { c.visible = true; });
    lamps.style.display = 'flex';
    [...lamps.children].forEach((l) => { l.style.background = '#334155'; });
    document.body.classList.add('moon');
    go('count');
  }

  // Leave the mode at any moment: everything goes back as it was.
  function end() {
    if (!phase) return;
    if (phase === 'buggy' || phase === 'coaster') {
      coaster?.end();
      phase = null;
      document.body.classList.remove('buggy');
      showScene(scene, null);
      return;
    }
    phase = null;
    blast?.restore();
    blast = null;
    falling.forEach((f) => pose(f, 0));
    falling = [];
    slowMo.stop();
    lamps.style.display = 'none';
    document.body.classList.remove('moon');
    scene.remove(ship.g, clouds, ring, flash, chute);
    space.remove(ship.g);
    showScene(scene, null);
  }

  // Drive the rover about on the moon (MoonDrive.js) until another mode or place is picked.
  const buggy = createBuggy({ addGold });
  function drive() {
    end();
    buggy.start();
    showScene(buggy.scene, buggy.camera);
    document.body.classList.add('buggy');   // the menu stays, so you can leave
    go('buggy');
  }

  // The rollercoaster (world/Coaster.js): two laps from the seat, then the end screen.
  let coaster = null;
  function ride(x, z, id) {
    end();
    coaster = coaster || createRide(scene, x, z);
    coaster.start(id);
    showScene(coaster.scene, coaster.camera);
    document.body.classList.add('buggy');
    go('coaster');
  }

  // Turn towards the arrows; hands off, towards `goal`.
  function steer(dt, input, goal, turn) {
    const yaw = input.turn || 0, pitch = (input.go ? 1 : 0) - (input.back ? 1 : 0);
    const want = aim.copy(goal).sub(pos).normalize();
    dir.lerp(want, Math.min(1, dt * (yaw || pitch ? 0.35 : turn))).normalize();
    if (yaw) dir.applyAxisAngle(UP, yaw * 1.3 * dt);
    dir.y = Math.max(-0.75, Math.min(0.75, dir.y + pitch * 1.1 * dt));
    dir.normalize();
  }
  function chase(raw, back, high) {
    eye.copy(pos).addScaledVector(dir, -back);
    eye.y += high;
    camera.position.lerp(eye, Math.min(1, raw * 4));
    camera.lookAt(look.copy(pos).addScaledVector(dir, 40));
  }

  // dt runs slow in slow motion, raw is real time. Returns false once the mode is over.
  function update(dt, raw, input, aspect) {
    if (!phase) return false;
    t += raw;
    if (phase === 'buggy') { buggy.update(dt, raw, input, aspect); return true; }
    if (phase === 'coaster') {
      const laps = coaster.update(dt, raw, input, aspect);
      if (coaster.inPark) follow(look.copy(coaster.camera.position).setY(0));
      if (laps >= 2) {
        end();
        api.off();
        showEnd({ title: 'WHEEE!', count: 2, labels: { again: 'Ride again', choose: 'Other rides' }, onAgain: () => api.rideAgain(), onRoam: () => {},
          onChoose: () => api.rideOther() });
        return false;
      }
      if (coaster.inPark) effects.update(dt, coaster.camera);
      return true;
    }
    if (camera.aspect !== aspect) { camera.aspect = aspect; camera.updateProjectionMatrix(); }
    ship.flame.scale.y = 0.8 + Math.random() * 0.45;

    if (phase === 'count') {
      const lit = Math.min(3, Math.floor(t));
      [...lamps.children].forEach((l, i) => {
        if (i >= lit || l.style.background === l.dataset.on) return;
        l.style.background = l.dataset.on;
        speak(['Three', 'Two', 'One'][i]);
        sound('countdown');
      });
      camera.lookAt(look.set(pos.x, 16, pos.z));
      if (t > 4) {
        lamps.style.display = 'none';
        ship.flame.visible = true;
        speak('Blast off!');
        sound('launch');
        effects.explode(pos.x, 1, pos.z, 40);
        go('climb');
      }
    } else if (phase === 'climb') {
      speed = Math.min(95, speed + 22 * dt);
      pos.y += speed * dt;
      pos.x += (input.turn || 0) * 14 * dt;
      point(UP);
      eye.copy(camera.position).sub(pos).setY(0).setLength(56).add(pos);
      eye.y = Math.max(34, pos.y - 18);
      camera.position.lerp(eye, Math.min(1, raw * 3));
      camera.lookAt(look.set(pos.x, pos.y + 8, pos.z));
      if (pos.y > 420) {
        scene.remove(ship.g);
        space.add(ship.g);
        pos.set(0, 0, 150);
        dir.set(0, 0, 1);
        camera.position.set(0, 18, 90);
        showScene(space, camera);
        stop = 0;
        sound('space');
        go('space');
      }
    } else if (phase === 'space') {
      const goal = ROUTE[stop];
      steer(dt, input, goal, 1.5);
      pos.addScaledVector(dir, (input.boost ? SPEED * 1.6 : SPEED) * dt);
      // The moon is solid, gently: slide round it.
      if (pos.distanceTo(MOON) < 205) pos.sub(MOON).setLength(205).add(MOON);
      point(dir);
      chase(raw, 52, 17);
      for (const c of coins) {
        if (!c.visible) continue;
        c.rotation.y += dt * 2;
        if (c.position.distanceTo(pos) < 24) {
          c.visible = false;
          mine += c.userData.worth;
          addGold(c.userData.worth);
          sound('collect');
        }
      }
      arrow.position.copy(pos).addScaledVector(dir, 16);
      arrow.position.y += 13;
      arrow.lookAt(goal);
      // Reached, or gone by: on to the next. A minute without either and it moves on by itself.
      if (pos.distanceTo(goal) < 100 || t > 60) {
        stop++;
        t = 0;
        if (stop === ROUTE.length) {
          space.remove(ship.g);
          scene.add(ship.g);
          pos.set(target.x, 330, target.z - 420);
          dir.set(0, -0.6, 0.8);
          camera.position.copy(pos).add(aim.set(0, 30, -60));
          showScene(scene, camera);
          speak('Here we come!');
          sound('dive');
          go('dive');
        }
      }
    } else if (phase === 'dive') {
      // Aim can be nudged left and right, but home is always home.
      target.x += (input.turn || 0) * 26 * dt;
      dir.copy(target).sub(pos);
      const left = dir.length();
      dir.normalize();
      pos.addScaledVector(dir, Math.min(left, (input.boost ? 95 : 62) * dt));
      point(dir);
      follow(look.set(pos.x, 0, pos.z));
      chase(raw, 46, 20);
      if (left < 6) {
        ship.g.visible = false;
        blast = world.smash.blast(target.x, target.z, BLAST);
        collect();
        slowMo.wreck(5500);
        sound('boom');
        effects.explode(target.x, 4, target.z, 90);
        scene.add(ring, flash);
        ring.position.set(target.x, 3, target.z);
        flash.position.set(target.x, 6, target.z);
        go('crash');
      }
    } else if (phase === 'crash') {
      const front = Math.min(BLAST, 6 + t * 30);
      blast.step(dt, front);
      topple(dt, front);
      follow(target);
      ring.scale.setScalar(front * 1.15);
      ring.material.opacity = Math.max(0, 1 - t / 4);
      flash.scale.setScalar(8 + t * 26);
      flash.material.opacity = Math.max(0, 0.8 - t * 0.7);
      // Fireballs follow the shockwave outwards, a few at a time.
      if (boomed < 10 && t > boomed * 0.35) {
        const a = boomed * 2.4, r = 10 + boomed * 8;
        effects.explode(target.x + Math.cos(a) * r, 3, target.z + Math.sin(a) * r, 55);
        boomed++;
      }
      eye.set(target.x - 120 - t * 6, 105 + t * 4, target.z - 135 - t * 6);
      camera.position.lerp(eye, Math.min(1, raw * 2.5));
      camera.lookAt(look.set(target.x, 14, target.z));
      if (t > 6.5) {
        slowMo.stop();
        scene.remove(ring, flash);
        scene.add(chute);
        chute.position.set(target.x, 80, target.z);
        speak('Safe and sound!');
        sound('chute');
        go('chute');
      }
    } else if (phase === 'chute') {
      chute.position.y = Math.max(0, 80 - t * 13);
      chute.rotation.z = Math.sin(t * 2) * 0.16 * (chute.position.y / 80);
      chute.rotation.y += raw * 0.5;
      // While the astronaut floats down, the city builds itself again.
      blast.step(dt, BLAST);
      topple(dt, BLAST);
      if (t > 3) {
        const k = Math.min(1, (t - 3) / 3.5);
        blast.rebuild(k);
        falling.forEach((f) => pose(f, f.tip * (1 - k)));
      }
      eye.set(target.x - 78, 76 + chute.position.y * 0.35, target.z - 96);
      camera.position.lerp(eye, Math.min(1, raw * 2));
      camera.lookAt(look.set(target.x, 6 + chute.position.y * 0.7, target.z));
      if (t > 7.5) {
        blast.restore();
        falling.forEach((f) => pose(f, 0));
        go('done');
        const count = mine;
        showEnd({ title: 'WELL DONE!', count, labels: { again: 'Fly again' }, onAgain: () => api.again(), onRoam: () => api.home(),
          onChoose: () => { api.home(); document.getElementById('play')?.click(); } });
      }
    }
    effects.update(dt, camera);
    return true;
  }

  const api = { start, drive, ride, off: null, rideAgain: null, rover: buggy.car, update, end, camera, get phase() { return phase; }, again: null, home: null };
  return api;
}
