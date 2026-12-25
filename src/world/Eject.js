// EJECT from a flying plane: a spring seat pops the pilot out, they drop, a parachute opens (by the
// button, or by itself low down) and they land on foot. The empty plane flies off by itself.
import * as THREE from 'three';
import { createKit } from '../gfx/Kit.js';
import { PLANES } from '../vehicle/Plane.js';
import { MOMENTS, wind } from '../fx/Voices.js';

const HIGH = 20;            // no ejecting lower than this above the ground
const AUTO = 55;            // the parachute opens by itself here
const POP = 70, FALL = -38, FLOAT = -11, GRAVITY = 90;   // GRAVITY matches vehicle/Walker.js

export function canopy() {
  const kit = createKit(), g = new THREE.Group();
  [[-8, 'red', 11], [-4, 'yellow', 12.6], [0, 'red', 13.2], [4, 'yellow', 12.6], [8, 'red', 11]].forEach(([x, c, y]) => kit.brick(c, x, y + 4, 0, 4, 1.2, 9));
  [-9, 9].forEach((x) => [-3, 3].forEach((z) => kit.box('white', x / 2, 5, z, 0.2, 10.5, 0.2)));
  kit.build(g);
  return g;
}
function seat() {
  const kit = createKit(), g = new THREE.Group();
  kit.box('dark', 0, 0, -1.2, 3, 5, 0.8);
  kit.box('dark', 0, 0, 0, 3, 0.8, 2.4);
  [0, 1, 2, 3].forEach((i) => kit.box(i % 2 ? 'grey' : 'yellow', 0, -1 - i, 0, 2.2 - (i % 2), 0.5, 2.2 - (i % 2)));
  kit.build(g);
  return g;
}

export function createEject(scene, { car, walker, world, allowed, bail, park }) {
  const button = Object.assign(document.createElement('button'), { className: 'btn action', id: 'eject', textContent: 'EJECT', hidden: true });
  document.head.append(Object.assign(document.createElement('style'), { textContent: `
#controls #eject { position: fixed; left: max(12px, env(safe-area-inset-left)); bottom: calc(max(12px, env(safe-area-inset-bottom)) + min(96px, 20vw) + 18px); background-color: #EF4444; color: #fff; font-size: 14px; }
#controls #eject.open { background-color: #10B981; color: #0F172A; font-size: 10px; }
body.swap #controls #eject { left: auto; right: max(12px, env(safe-area-inset-right)); }
body:has(#steer:is([data-kind="yoke"], [data-kind="wheel"])) #controls #eject { bottom: calc(max(12px, env(safe-area-inset-bottom)) + min(170px, 38vw) + 18px); }
@media (min-width: 700px) and (min-height: 600px) { body:has(#steer:is([data-kind="yoke"], [data-kind="wheel"])) #controls #eject { bottom: calc(max(12px, env(safe-area-inset-bottom)) + 290px); } }
#controls #eject[hidden] { display: none; }` }));
  document.getElementById('controls').append(button);
  const chute = canopy(), chair = seat();
  chute.visible = chair.visible = false;
  chute.userData.debris = chair.userData.debris = true;
  scene.add(chute, chair);
  let phase = null, t = 0, vy = 0, ghost = null;

  const flying = () => {
    const s = car.state;
    return allowed() && PLANES.includes(s.type) && s.airborne && s.y - world.groundAt(s.x, s.z) > HIGH;
  };
  function open() {
    if (phase !== 'fall') return;
    phase = 'chute';
    chute.visible = true;
    chute.scale.setScalar(0.1);
    MOMENTS.whoomph(0.45);
  }
  function eject() {
    if (phase || !flying()) return;
    const s = car.state;
    ghost = { mesh: car.group.clone(), heading: s.heading, speed: Math.max(30, s.speed), t: 0 };
    scene.add(ghost.mesh);
    car.group.visible = false;
    const at = { x: s.x, y: s.y + 6, z: s.z, heading: s.heading };
    park(at);   // the real plane waits on the road below, out of sight until you land
    bail(at);
    phase = 'fall';
    t = 0;
    vy = POP;
    MOMENTS.eject(0.4);
  }
  function end() {
    phase = null;
    chute.visible = chair.visible = false;
    car.group.visible = true;
  }
  const press = () => (phase === 'fall' ? open() : eject());
  button.addEventListener('pointerdown', (e) => { e.preventDefault(); press(); });
  addEventListener('keydown', (e) => { if (e.code === 'KeyX' && !e.repeat) press(); });

  // Call every frame, before the walker moves. onFoot: the figure is out of the vehicle.
  function update(dt, onFoot) {
    if (ghost) {
      const g = ghost;
      g.t += dt;
      g.mesh.position.x += Math.sin(g.heading) * g.speed * dt;
      g.mesh.position.z += Math.cos(g.heading) * g.speed * dt;
      g.mesh.position.y += 14 * dt;   // climbs away, never into the city
      if (g.t > 7) { scene.remove(g.mesh); ghost = null; }
    }
    if (phase && !onFoot) end();   // the garage, a game mode or WALK took over mid-air
    if (phase) {
      const w = walker.state, height = w.y - world.groundAt(w.x, w.z);
      t += dt;
      vy = phase === 'chute' ? vy + (FLOAT - vy) * Math.min(1, dt * 5) : Math.max(FALL, vy - 60 * dt);
      w.airborne = true;
      w.vy = vy + GRAVITY * dt;
      if (phase === 'fall' && vy < 0 && height < AUTO) open();
      chair.visible = t < 2.2;
      chair.position.set(w.x, w.y - (t > 0.9 ? (t - 0.9) * (t - 0.9) * 40 : 0), w.z);
      chair.rotation.set(t > 0.9 ? t * 3 : 0, w.heading, 0);
      if (phase === 'fall') wind(0.12 + Math.min(0.25, Math.max(0, -vy) / 300), 500 + Math.max(0, -vy) * 8);
      else wind(0.07, 320 + Math.sin(t * 1.7) * 90);
      if (phase === 'chute') {
        chute.position.set(w.x, w.y, w.z);
        chute.rotation.set(0, w.heading, Math.sin(t * 2) * 0.08);
        chute.scale.setScalar(Math.min(0.75, chute.scale.x + dt * 3));
      }
      if (t > 0.5 && height <= 1.2 && vy < 0) {
        end();
        MOMENTS.touchdown(0.4);
      }
    }
    button.hidden = !(phase === 'fall' || (!phase && !onFoot && flying()));
    button.textContent = phase === 'fall' ? 'PARACHUTE' : 'EJECT';
    button.classList.toggle('open', phase === 'fall');
    document.body.classList.toggle('ejecting', !!phase);
  }

  return { update, eject, open, get on() { return !!phase; }, get chute() { return phase === 'chute'; } };
}
