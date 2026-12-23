// Sky battle: two minutes above the city against a squadron of brick aircraft.
// Its own aircraft, flight, weapons and HUD, so the driving game is untouched. main.js hands the
// frame to update() while `on` is true. Built for a small child: shots lean towards enemies, enemy
// fire is slow and weak, and running out of shield still ends on a cheerful screen.
import * as THREE from 'three';
import { createKit } from '../gfx/Kit.js';
import { createFoam } from '../fx/Foam.js';
import { engine, zap, missile, hit, boom } from '../fx/Engine.js';
import { note } from '../fx/Sound.js';
import { showEnd } from '../fx/EndScreen.js';

const TIME = 120, ENEMIES = 8;
const FLOOR = 96, ROOF = 128;                  // above the rooftops
const LOCK_TIME = 1.2, COOLDOWN = 3, HIT = 10; // HIT: how near a shot must pass, generously
const SHIPS = {
  jet: { speed: 62, boost: 96, sound: 'jet', beam: 0x4fe3ff, guns: [[-3.4, -0.6, 7], [3.4, -0.6, 7]] },
  comet: { speed: 55, boost: 82, sound: 'falcon', beam: 0xff3b30, guns: [[-9, 0.6, 5], [9, 0.6, 5], [-6.4, -0.6, 7], [6.4, -0.6, 7]] },
};

// ---- models: our own designs, all facing +z ----
const MODELS = {
  jet(kit) {
    kit.box('white', 0, -1.2, 0, 3.6, 2.6, 15);
    kit.box('white', 0, -0.8, 8.8, 2.4, 1.8, 3);
    kit.box('red', 0, -0.4, 11, 1, 1, 1.6);
    kit.box('glass', 0, 1.4, 3.6, 2.4, 1.6, 4.4);
    [-1, 1].forEach((s) => {
      kit.brick('blue', s * 4.4, -0.4, -1, 5.4, 0.8, 6);
      kit.brick('blue', s * 8.6, -0.4, -2.6, 3.2, 0.8, 3.4);
      kit.box('red', s * 10.6, -0.6, -2.6, 0.9, 1.2, 5);
      kit.box('blue', s * 2, 1.2, -6.4, 0.6, 4, 3);
      kit.cyl('dark', s * 1.1, 0, -8.2, 1, 1.4, 'z');
      kit.cyl('orange', s * 1.1, 0, -9, 0.7, 0.3, 'z');
    });
  },
  // A round-nosed starship with a tail ring.
  comet(kit) {
    kit.box('white', 0, -1.4, 0, 5, 2.8, 12);
    kit.cyl('white', 0, 0, 6.6, 2.5, 2.4, 'z');
    kit.cyl('teal', 0, 0, 8.4, 1.5, 1.4, 'z');
    kit.box('glass', 0, 1.4, 2.4, 3, 1.6, 4);
    [-1, 1].forEach((s) => {
      kit.brick('teal', s * 5, -0.5, -1.5, 5, 1, 5);
      kit.cyl('yellow', s * 9, 0.6, -0.5, 1, 9, 'z');
      kit.cyl('grey', s * 6.4, -0.6, 2, 0.7, 8, 'z');
      kit.box('white', s * 8, -0.2, -2, 1.6, 0.6, 2.4);
      kit.box('teal', s * 3.4, -0.6, -7, 1, 1.4, 4);
    });
    kit.box('teal', 0, 2.6, -7.6, 6.8, 1, 1.6);
    kit.box('teal', 0, -3.4, -7.6, 6.8, 1, 1.6);
    kit.cyl('orange', 0, 0, -6.4, 1.8, 0.8, 'z');
  },
  // Enemy 1: a three-pronged "hornet".
  hornet(kit) {
    kit.box('purple', 0, -1.6, -1, 5, 3.2, 8);
    kit.box('lime', 0, 1.6, -1, 2.6, 1.2, 4);
    kit.cyl('lime', 0, 0, 3.6, 1.6, 1.2, 'z');
    [-1, 1].forEach((s) => {
      kit.brick('purple', s * 5, -0.4, -2, 5, 1, 3.6);
      kit.box('purple', s * 8, -0.6, 1.5, 1.6, 1.4, 8);
      kit.box('lime', s * 8, -0.4, 6.4, 1, 1, 2);
    });
    kit.box('dark', 0, -0.8, -5.8, 3, 1.6, 1.6);
  },
  // Enemy 2: a stubby black and orange raider jet.
  raider(kit) {
    kit.box('black', 0, -1.2, 0, 3.6, 2.4, 13);
    kit.box('orange', 0, -0.8, 7.4, 2.4, 1.6, 2.4);
    kit.box('yellow', 0, 1.2, 2.4, 2, 1.4, 3.4);
    [-1, 1].forEach((s) => {
      kit.brick('orange', s * 5.4, -0.4, -1.4, 7.4, 0.8, 4);
      kit.box('black', s * 3, 1.2, -5.2, 0.8, 3.6, 2.6);
    });
  },
};
export const build = (name) => {
  const kit = createKit(), group = new THREE.Group();
  MODELS[name](kit);
  kit.build(group);
  group.traverse((o) => { o.castShadow = false; o.userData.debris = true; });
  return group;
};

const icon = {
  jet: '<path d="M24 3l4 14 15 10v5l-15-4-1 9 6 5v4l-9-3-9 3v-4l6-5-1-9-15 4v-5l15-10z" fill="#fff"/>',
  comet: '<path d="M24 4c5 4 7 9 7 15l10 4v-9h4v24h-4v-7H31l-2 9H19l-2-9H7v7H3V14h4v9l10-4c0-6 2-11 7-15z" fill="#fff"/>',
};
const svg = (body) => `<svg viewBox="0 0 48 48" aria-hidden="true">${body}</svg>`;
const CSS = `
#dog-pick { position: fixed; inset: 0; z-index: 40; display: flex; flex-wrap: wrap; align-content: center; justify-content: center; gap: 18px; background: rgba(15,23,42,.82); }
#dog-pick button { width: 144px; height: 144px; border: 0; border-radius: 22px; background: #0055BF; color: #fff; font: 800 18px system-ui, sans-serif; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; box-shadow: 0 8px 0 rgba(0,0,0,.45); }
#dog-pick button[data-ship="comet"] { background: #0F766E; }
#dog-pick button.back { width: 306px; height: 56px; background: #4A4F57; }
#dog-pick svg { width: 76px; height: 76px; }
#dog { position: fixed; inset: 0; pointer-events: none; z-index: 4; font-family: system-ui, sans-serif; color: #fff; }
#dog-hud { position: absolute; top: max(8px, env(safe-area-inset-top)); right: max(8px, env(safe-area-inset-right)); width: 168px; padding: 8px 10px; border-radius: 14px; background: rgba(15,23,42,.72); font-weight: 800; font-size: 13px; display: flex; flex-direction: column; gap: 5px; }
#dog-time { font-size: 26px; font-variant-numeric: tabular-nums; line-height: 1; }
#dog .bar { height: 10px; border-radius: 5px; background: #334155; overflow: hidden; }
#dog .bar i { display: block; height: 100%; width: 100%; background: #10B981; }
#dog .bar.low i { background: #EF4444; }
#dog-reload i { background: #F59E0B !important; }
#dog-aim { position: absolute; left: 0; top: 0; width: 96px; height: 96px; margin: -48px; fill: none; stroke: #22C55E; stroke-width: 4; stroke-linecap: round; }
#dog-aim.aiming { stroke: #FACC15; }
#dog-aim.locked { stroke: #EF4444; stroke-width: 7; }
#dog-way { position: absolute; left: 0; top: 0; width: 44px; height: 44px; margin: -22px; fill: #FACC15; stroke: #0F172A; stroke-width: 2; }
body.dogfight #gold, body.dogfight #left, body.dogfight #mission { display: none !important; }
body.dogfight #controls button[data-action="missile"] { visibility: visible; }
body.dogfight.jet #controls button[data-action="horn"] { visibility: hidden; }
`;

export function createDogfight(scene, { camera, world, effects, burst, views, follow, onStart, onStop, onChoose }) {
  document.head.append(Object.assign(document.createElement('style'), { textContent: CSS }));

  const me = { x: 0, y: 110, z: 0, heading: 0, speed: 60, bank: 0, pitch: 0 };
  let on = false, kind = 'jet', model = null, time = TIME, score = 0, shield = 100;
  let gun = 0, launcher = 0, roll = 0, siren = 0, shake = 0, lock = 0, target = null, hud = null, picker = null;
  let enemies = [], smoke = null, hornText = '';
  const keys = { Space: false, ShiftLeft: false, ShiftRight: false };
  for (const type of ['keydown', 'keyup']) {
    window.addEventListener(type, (e) => { if (e.code in keys) keys[e.code] = type === 'keydown'; }, true);
  }

  // Shots are pooled, so firing never allocates.
  const beam = new THREE.BoxGeometry(1.1, 1.1, 9);
  const rocketShape = new THREE.CylinderGeometry(1, 1, 5, 8).rotateX(Math.PI / 2);
  const pool = (count, geometry) => Array.from({ length: count }, () => {
    const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial());
    mesh.visible = false;
    mesh.userData.debris = true;
    scene.add(mesh);
    return { mesh, v: new THREE.Vector3(), age: 0, homing: null };
  });
  const bolts = pool(40, beam), rockets = pool(4, rocketShape), flak = pool(16, beam);
  const shots = [bolts, rockets, flak];
  const v = new THREE.Vector3(), w = new THREE.Vector3(), seen = new THREE.Vector3();

  function fire(list, from, to, speed, color) {
    const shot = list.find((s) => !s.mesh.visible);
    if (!shot) return null;
    shot.mesh.position.copy(from);
    shot.v.subVectors(to, from).setLength(speed);
    shot.mesh.lookAt(to);
    shot.mesh.material.color.setHex(color);
    shot.mesh.visible = true;
    shot.age = 0;
    shot.homing = null;
    return shot;
  }

  const forward = (out, d = 1) => out.set(Math.sin(me.heading) * d, 0, Math.cos(me.heading) * d);
  // A point in the player's own space.
  const local = (x, y, z) => new THREE.Vector3(me.x + Math.cos(me.heading) * x + Math.sin(me.heading) * z,
    me.y + y, me.z - Math.sin(me.heading) * x + Math.cos(me.heading) * z);

  // The enemy nearest to dead ahead, inside a cone.
  function ahead(cone, range) {
    let best = null, off = cone;
    forward(w);
    for (const e of enemies) {
      if (e.down > 0) continue;
      v.copy(e.mesh.position).sub(model.position);
      if (v.length() > range) continue;
      const a = v.angleTo(w);
      if (a < off) { off = a; best = e; }
    }
    return best;
  }

  // ---- enemies: wings of up to three, a leader and two following ----
  const templates = {};
  function place(e) {
    const a = me.heading + (Math.random() - 0.5) * 1.4, d = 190 + Math.random() * 70;
    e.mesh.position.set(me.x + Math.sin(a) * d, FLOOR + Math.random() * (ROOF - FLOOR), me.z + Math.cos(a) * d);
    e.heading = a + Math.PI / 2;
    e.health = 50;
    e.down = 0;
    e.dodge = 0;
    e.reload = 3 + Math.random() * 4;
    e.goal = null;
    e.solo = 0;
    e.mesh.visible = true;
  }
  function spawn() {
    enemies = Array.from({ length: ENEMIES }, (_, i) => {
      const name = i % 3 === 0 || Math.floor(i / 3) === 1 ? 'hornet' : 'raider';
      templates[name] ||= build(name);
      const e = { mesh: templates[name].clone(), wing: Math.floor(i / 3), slot: i % 3, phase: i * 1.7 };
      e.mesh.rotation.order = 'YXZ';
      e.mesh.scale.setScalar(1.15);
      scene.add(e.mesh);
      place(e);
      return e;
    });
  }

  function fly(e, dt) {
    if (e.down > 0) { if ((e.down -= dt) <= 0) place(e); return; }
    const p = e.mesh.position;
    e.phase += dt;
    // Now and then one breaks away, or ducks about, on its own.
    if ((e.solo -= dt) <= -6 && Math.random() < dt * 0.2) { e.solo = 4 + Math.random() * 5; e.goal = null; }
    if (Math.random() < dt * 0.08) e.dodge = 0.8;
    const lead = e.slot && e.solo <= 0 && enemies[e.wing * 3].down <= 0 ? enemies[e.wing * 3] : null;
    let tx, ty, tz;
    if (lead) {
      // Hold station behind and beside the leader.
      const side = e.slot === 1 ? -22 : 22, c = Math.cos(lead.heading), s = Math.sin(lead.heading);
      tx = lead.mesh.position.x + c * side - s * 4;
      tz = lead.mesh.position.z - s * side - c * 4;
      ty = lead.mesh.position.y;
    } else {
      // Its own patch of sky and speed, changed every few seconds. Mostly somewhere the player is
      // heading, so there is always one to chase, but it does not copy the player's turns.
      if (!e.goal || (e.think -= dt) <= 0 || Math.hypot(e.goal.x - p.x, e.goal.z - p.z) < 25 || Math.hypot(p.x - me.x, p.z - me.z) > 320 && e.think > 1) {
        const a = me.heading + (Math.random() - 0.5) * (Math.random() < 0.6 ? 1.8 : 6), d = 70 + Math.random() * 140;
        e.goal = { x: me.x + Math.sin(a) * d, y: FLOOR + Math.random() * (ROOF - FLOOR), z: me.z + Math.cos(a) * d, speed: 30 + Math.random() * 24 };
        e.think = Math.hypot(p.x - me.x, p.z - me.z) > 320 ? 1 : 2.5 + Math.random() * 4;
      }
      tx = e.goal.x;
      tz = e.goal.z;
      ty = e.goal.y;
    }
    let want = Math.atan2(tx - p.x, tz - p.z);
    if (e.dodge > 0) { e.dodge -= dt; want += Math.sin(e.phase * 5) * 1.4; }
    const turn = Math.atan2(Math.sin(want - e.heading), Math.cos(want - e.heading));
    const step = Math.max(-1, Math.min(1, turn)) * (lead ? 1.3 : 0.8) * dt;
    e.heading += step;
    const speed = lead ? (Math.hypot(tx - p.x, tz - p.z) > 30 ? 48 : 38) : e.goal.speed;
    p.x += Math.sin(e.heading) * speed * dt;
    p.z += Math.cos(e.heading) * speed * dt;
    p.y += Math.max(-9, Math.min(9, ty - p.y)) * dt;
    e.mesh.rotation.set(0, e.heading, e.mesh.rotation.z + (-step / Math.max(dt, 1e-3) * 0.6 - e.mesh.rotation.z) * Math.min(1, dt * 4));
    if (e.health < 50) smoke.puff(p.x, p.y, p.z, 2);
    // Gentle return fire: only from close by, and it flies slowly enough to dodge.
    if ((e.reload -= dt) <= 0) {
      e.reload = 4 + Math.random() * 4;
      v.set(me.x + (Math.random() - 0.5) * 14, me.y + (Math.random() - 0.5) * 8, me.z + (Math.random() - 0.5) * 14);
      if (p.distanceTo(model.position) < 170) fire(flak, p, v, 85, 0xb6ff2e);
    }
  }

  function damage(e, amount) {
    e.health -= amount;
    e.dodge = 1.2;
    const p = e.mesh.position;
    if (e.health > 0) { hit(); effects.explode(p.x, p.y, p.z, 8); return; }
    score += 1;
    e.down = 2;
    e.mesh.visible = false;
    if (target === e) { target = null; lock = 0; }
    effects.explode(p.x, p.y, p.z, 45);
    boom();
    const colours = [0xf2cd37, 0x8a3fc0, 0x9bbf2a, 0xfe8a18, 0x4fe3ff];
    burst.shatter(Array.from({ length: 26 }, (_, i) => ({
      x: p.x + Math.random() * 10 - 5, y: p.y + Math.random() * 4 - 2, z: p.z + Math.random() * 10 - 5,
      w: 1.6, h: 1, d: 1.6, color: colours[i % colours.length],
    })), Math.sin(e.heading) * 30, Math.cos(e.heading) * 30);
    navigator.vibrate?.(60);
  }

  function moveShots(dt) {
    for (const list of shots) {
      for (const shot of list) {
        if (!shot.mesh.visible) continue;
        const p = shot.mesh.position;
        if (shot.homing && shot.homing.down <= 0) {
          v.subVectors(shot.homing.mesh.position, p).setLength(shot.v.length());
          shot.v.lerp(v, Math.min(1, dt * 7));
          shot.mesh.lookAt(w.addVectors(p, shot.v));
        }
        const steps = Math.ceil((shot.v.length() * dt) / 5);
        for (let k = 0; k < steps && shot.mesh.visible; k++) {
          p.addScaledVector(shot.v, dt / steps);
          if (list === flak) {
            if (p.distanceTo(model.position) < 6 && roll <= 0) {
              shot.mesh.visible = false;
              shield = Math.max(0, shield - 6);
              shake = 0.35;
              hit();
              navigator.vibrate?.(80);
            }
          } else {
            const e = enemies.find((o) => o.down <= 0 && o.mesh.position.distanceTo(p) < (list === rockets ? HIT + 4 : HIT));
            if (e) { shot.mesh.visible = false; damage(e, list === rockets ? 50 : 25); }
          }
        }
        if (list === rockets && shot.mesh.visible) smoke.puff(p.x, p.y, p.z, 2.2);
        if ((shot.age += dt) > 3.2) shot.mesh.visible = false;
      }
    }
  }

  function makeHud() {
    hud = document.createElement('div');
    hud.id = 'dog';
    hud.innerHTML = `<div id="dog-hud"><div id="dog-time"></div><div id="dog-kills"></div>
      <div class="bar" id="dog-shield" aria-label="Shield"><i></i></div><div class="bar" id="dog-reload" aria-label="Missile"><i></i></div></div>
      <svg id="dog-aim" viewBox="0 0 96 96"><circle cx="48" cy="48" r="34"/><path d="M48 4v16M48 76v16M4 48h16M76 48h16"/></svg>
      <svg id="dog-way" viewBox="0 0 44 44"><path d="M40 22L10 40l6-18-6-18z"/></svg>`;
    document.body.append(hud);
  }

  // Reticle, lock and the arrow to the nearest enemy off screen.
  function aim(dt) {
    const W = window.innerWidth, H = window.innerHeight;
    const screen = (point) => {
      seen.copy(point).project(camera);
      return { x: (seen.x + 1) * W / 2, y: (1 - seen.y) * H / 2, front: seen.z < 1 };
    };
    camera.updateMatrixWorld();
    const mark = screen(local(0, 0, 130));
    const reach = Math.max(60, Math.min(W, H) * 0.2);
    let best = null, near = reach;
    for (const e of enemies) {
      if (e.down > 0 || e.mesh.position.distanceTo(model.position) > 330) continue;
      const s = screen(e.mesh.position);
      const d = Math.hypot(s.x - mark.x, s.y - mark.y);
      // The one already being tracked gets extra slack.
      if (s.front && d < (e === target ? reach * 1.6 : near)) { best = e; near = e === target ? 0 : d; }
    }
    if (best !== target) { lock = 0; target = best; }
    const before = lock;
    if (target) lock += dt;
    if (before < LOCK_TIME && lock >= LOCK_TIME) note([880, 1320], 0, 0.1, 'square', 0.08);

    const ring = hud.querySelector('#dog-aim');
    const locked = lock >= LOCK_TIME;
    ring.setAttribute('class', locked ? 'locked' : target ? 'aiming' : '');
    const at = locked ? screen(target.mesh.position) : mark;
    ring.style.transform = `translate(${at.x}px, ${at.y}px) scale(${locked ? 0.8 : 1})`;

    const way = hud.querySelector('#dog-way');
    let closest = null, d = Infinity;
    for (const e of enemies) {
      if (e.down > 0) continue;
      const dist = e.mesh.position.distanceTo(model.position);
      if (dist < d) { d = dist; closest = e; }
    }
    const s = closest && screen(closest.mesh.position);
    const off = closest && (!s.front || s.x < 0 || s.x > W || s.y < 0 || s.y > H);
    way.style.display = off ? '' : 'none';
    if (off) {
      // Turn the way the enemy is from here: left or right of the nose.
      const rel = Math.atan2(closest.mesh.position.x - me.x, closest.mesh.position.z - me.z) - me.heading;
      const right = Math.sin(rel) < 0;
      way.style.transform = `translate(${right ? W - 34 : 34}px, ${H * 0.45}px) rotate(${right ? 0 : 180}deg)`;
    }
  }

  function start(ship) {
    stop();
    on = true;
    kind = ship;
    const at = onStart();   // the car's spot; it is put away for the battle
    Object.assign(me, { x: at.x, y: 110, z: at.z, heading: at.heading, speed: SHIPS[ship].speed, bank: 0 });
    time = TIME;
    score = 0;
    shield = 100;
    gun = launcher = roll = lock = siren = shake = 0;
    target = null;
    templates[ship] ||= build(ship);
    model = templates[ship];
    model.rotation.order = 'YXZ';
    model.position.set(me.x, me.y, me.z);
    scene.add(model);
    smoke ||= createFoam(scene);
    spawn();
    makeHud();
    document.body.classList.add('dogfight');
    document.body.classList.toggle('jet', ship === 'jet');
    const horn = document.querySelector('#controls [data-action="horn"]');
    hornText = horn.textContent;
    horn.textContent = 'ROLL';
    document.querySelector('#controls [data-action="action"]').textContent = 'FIRE';
    snap();
  }

  function stop() {
    picker?.remove();
    picker = null;
    if (!on) return;
    on = false;
    scene.remove(model);
    enemies.forEach((e) => scene.remove(e.mesh));
    enemies = [];
    shots.flat().forEach((s) => { s.mesh.visible = false; });
    hud.remove();
    document.body.classList.remove('dogfight', 'jet');
    document.querySelector('#controls [data-action="horn"]').textContent = hornText;
    onStop(me);
  }

  function end(title) {
    engine(null);
    showEnd({
      title,
      count: score,
      onAgain: () => start(kind),
      onChoose: () => { stop(); onChoose(); },
      onRoam: stop,
    });
  }

  function choose() {
    picker?.remove();
    picker = document.createElement('div');
    picker.id = 'dog-pick';
    picker.innerHTML = `<button data-ship="jet">${svg(icon.jet)}Jet</button><button data-ship="comet">${svg(icon.comet)}Starship</button><button class="back">BACK</button>`;
    picker.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      picker.remove();
      picker = null;
      if (b.dataset.ship) start(b.dataset.ship);
    });
    document.body.append(picker);
  }

  const back = new THREE.Vector3();
  function seat(out) {
    const far = camera.aspect < 1 ? 62 : 48;
    return out.set(me.x - Math.sin(me.heading) * far, me.y + 17, me.z - Math.cos(me.heading) * far);
  }
  function snap() {
    seat(camera.position);
    camera.lookAt(local(0, 3, 40));
  }

  function update(dt, state) {
    const ship = SHIPS[kind];
    const fast = state.boost && !keys.ShiftLeft && !keys.ShiftRight;
    const turn = state.turn || 0;
    me.speed += ((fast ? ship.boost : ship.speed) - me.speed) * Math.min(1, dt * 2);
    me.heading += turn * 1.25 * dt;
    const edge = (world.edge || 1090) - 80;
    if (Math.abs(me.x) > edge || Math.abs(me.z) > edge) {
      const home = Math.atan2(-me.x, -me.z) - me.heading;
      me.heading += Math.atan2(Math.sin(home), Math.cos(home)) * Math.min(1, dt * 2);
    }
    const climb = (state.go ? 24 : 0) - (state.back ? 24 : 0);
    me.x += Math.sin(me.heading) * me.speed * dt;
    me.z += Math.cos(me.heading) * me.speed * dt;
    me.y = Math.max(FLOOR, Math.min(ROOF, me.y + climb * dt));
    const ease = Math.min(1, dt * 4);
    me.bank += (-turn * 0.55 - me.bank) * ease;
    me.pitch += (-climb / 80 - me.pitch) * ease;
    if (roll > 0) roll = Math.max(0, roll - dt);
    model.position.set(me.x, me.y, me.z);
    model.rotation.set(me.pitch, me.heading, me.bank + (roll > 0 ? (1 - roll / 0.8) * Math.PI * 2 : 0));
    engine({ type: ship.sound, speed: me.speed, x: me.x, y: me.y, z: me.z, airborne: true }, state);

    gun -= dt;
    launcher -= dt;
    if ((state.action || keys.Space) && gun <= 0) {
      gun = kind === 'jet' ? 0.16 : 0.22;
      const e = ahead(0.3, 320);
      for (const [x, y, z] of ship.guns) {
        const from = local(x, y, z);
        // Aim a little ahead of a moving enemy, or straight out from the gun.
        let to;
        if (e) {
          const t = e.mesh.position.distanceTo(from) / 320;
          to = v.copy(e.mesh.position);
          to.x += Math.sin(e.heading) * 38 * t;
          to.z += Math.cos(e.heading) * 38 * t;
        } else to = local(x, y, z + 100);
        fire(bolts, from, to, 320, ship.beam);
      }
      zap();
    }
    if ((state.missile || keys.ShiftLeft || keys.ShiftRight) && launcher <= 0) {
      const locked = lock >= LOCK_TIME ? target : ahead(0.35, 260);
      const rocket = fire(rockets, local(0, -2, 8), local(0, -2, 100), 170, 0xfe8a18);
      if (rocket) { rocket.homing = locked; launcher = COOLDOWN; missile(); }
    }

    enemies.forEach((e) => fly(e, dt));
    moveShots(dt);
    smoke.update(dt);
    burst.update(dt, me);

    seat(back);
    camera.position.lerp(back, Math.min(1, dt * 6));
    if (shake > 0) {
      shake -= dt;
      camera.position.x += (Math.random() - 0.5) * 3;
      camera.position.y += (Math.random() - 0.5) * 3;
    }
    views.lens();
    camera.lookAt(local(0, 3, 40));
    effects.update(dt, camera);
    follow(model.position);
    aim(dt);

    time -= dt;
    const left = Math.max(0, Math.ceil(time));
    hud.querySelector('#dog-time').textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
    hud.querySelector('#dog-kills').textContent = `Planes Shot Down: ${score}`;
    const bar = hud.querySelector('#dog-shield');
    bar.classList.toggle('low', shield < 25);
    bar.firstChild.style.width = `${shield}%`;
    hud.querySelector('#dog-reload').firstChild.style.width = `${100 * (1 - Math.max(0, launcher) / COOLDOWN)}%`;
    if (shield < 25 && (siren -= dt) <= 0) { siren = 1; note([760, 520], 0, 0.22, 'sawtooth', 0.06); }
    if (shield <= 0) end('GREAT FLYING!');
    else if (time <= 0) end('MISSION COMPLETE!');
  }

  return {
    update, stop, choose,
    roll() { if (on && kind === 'comet' && roll <= 0) { roll = 0.8; note([300, 900], 0, 0.2, 'triangle', 0.08); } },
    get on() { return on; },
    get plane() { return on ? me : null; },
    get picking() { return !!picker; },
  };
}
