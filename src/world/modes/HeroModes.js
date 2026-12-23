// GAME MODES for the sky heroes: WEB SWING (through the rings) and CAPE GLIDE (through the rings,
// then land on the green spot, at night). No timer and no way to fail: a missed ring moves ahead.
import * as THREE from 'three';
import { note } from '../../fx/Sound.js';
import { showEnd } from '../../fx/EndScreen.js';
import { CITY, districtAt } from '../Layout.js';

const MODES = { web: { hero: 'zip', rings: 8 }, glide: { hero: 'kite', rings: 6 } };

export function createHeroModes(scene, { world, walker, aerial, heroes, missions, enter, leave }) {
  const ring = new THREE.Mesh(new THREE.TorusGeometry(9, 1, 10, 32), new THREE.MeshBasicMaterial({ color: 0xf2cd37 }));
  const pad = new THREE.Mesh(new THREE.TorusGeometry(11, 1.2, 8, 40).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x10b981 }));
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(10, 10, 60, 24, 1, true).translate(0, 30, 0),
    new THREE.MeshBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide }));
  pad.add(beam);
  [ring, pad].forEach((m) => { m.visible = false; m.userData.debris = true; scene.add(m); });
  const aim = { x: 0, y: 0, z: 0 };
  let kind = '', got = 0, before = '', madeNight = false;
  const night = () => document.querySelector('[aria-label="Night"]').click();
  // Every ring is a new colour, later ones drift about, and the last is a giant gold one.
  const COLOURS = [0xf2cd37, 0x00f2fe, 0xff5ab4, 0x39ff88, 0xfe8a18];
  const base = { x: 0, y: 0, z: 0, ax: 0, az: 0, sway: 0 };

  // The next ring, or the landing spot, a short flight ahead in clear air.
  function place(s) {
    const last = got >= MODES[kind].rings;
    // Out past the towers, the course bends back towards town.
    const home = Math.hypot(CITY.x - s.x, CITY.z - s.z) < 380 ? 0
      : Math.max(-0.9, Math.min(0.9, Math.atan2(Math.sin(Math.atan2(CITY.x - s.x, CITY.z - s.z) - s.heading), Math.cos(Math.atan2(CITY.x - s.x, CITY.z - s.z) - s.heading))));
    let x = 0, z = 0, y = 0;
    for (const turn of [0, 0.4, -0.4, 0.8, -0.8, 1.4, -1.4, Math.PI]) {
      const h = s.heading + home + turn, far = last ? 130 : 90;
      x = s.x + Math.sin(h) * far;
      z = s.z + Math.cos(h) * far;
      if (last) ({ x, z } = world.roadPoint(x, z));
      y = last ? world.groundAt(x, z) : kind === 'web' ? 28 + (got % 3) * 6 : Math.max(16, Math.min(70, s.y - 8));
      if (!world.colliders.some((c) => c.top > y - 8 && x > c.minX - 8 && x < c.maxX + 8 && z > c.minZ - 8 && z < c.maxZ + 8)) break;
    }
    Object.assign(aim, { x, z, y: last ? y : y - 3, land: last });
    const mark = last ? pad : ring;
    mark.position.set(x, y + (last ? 0.6 : 0), z);
    mark.rotation.y = last ? 0 : Math.atan2(x - s.x, z - s.z);
    ring.visible = !last;
    pad.visible = last;
    const giant = got === MODES[kind].rings - 1;
    ring.scale.setScalar(giant ? 1.7 : 1);
    ring.material.color.setHex(giant ? 0xf2cd37 : COLOURS[got % COLOURS.length]);
    Object.assign(base, { x, y, z, ax: Math.cos(ring.rotation.y), az: -Math.sin(ring.rotation.y), sway: got >= 2 && !giant && !last ? 7 : 0 });
    missions.aim(aim);
  }

  function stop(keep) {   // keep: the player has just picked a hero of their own
    if (!kind) return;
    kind = '';
    ring.visible = pad.visible = false;
    missions.aim(null);
    if (madeNight) night();
    madeNight = false;
    if (before && !keep) heroes.use(before);
    before = '';
  }

  // Start among the towers: a voted place or plaza can sit in the very middle of town.
  function downtown() {
    const score = (x, z) => [-150, 0, 150].flatMap((a) => [-150, 0, 150].map((b) => districtAt(x + a, z + b))).filter((d) => d === 'downtown').length;
    const spots = [-200, 0, 200].flatMap((a) => [-200, 0, 200].map((b) => [CITY.x + a, CITY.z + b]));
    const [x, z] = spots.reduce((best, p) => (score(...p) > score(...best) ? p : best), [CITY.x, CITY.z]);
    return world.roadPoint(x, z);
  }

  function start(which) {
    stop();
    const spot = downtown();
    const was = heroes.use(MODES[which].hero);
    enter(spot);
    kind = which;
    before = was;
    got = 0;
    const s = walker.state;
    if (which === 'glide') {
      madeNight = !scene.userData.night;
      if (madeNight) night();
      aerial.perch(world, spot.x, spot.z);
    }
    place(s);
  }

  function finish() {
    const which = kind, count = got;
    ring.visible = pad.visible = false;
    missions.aim(null);
    [523, 659, 784, 1047].forEach((f, i) => note(f, i * 0.12, 0.16, 'triangle', 0.13));
    showEnd({ title: 'WELL DONE!', count, onAgain: () => start(which), onRoam: () => { stop(); leave(); } });
    got = -1;   // over: nothing more to collect
  }

  function update(s) {
    if (!kind || got < 0) return;
    if (base.sway && ring.visible) {
      const k = Math.sin(performance.now() / 700) * base.sway;
      ring.position.set(base.x + base.ax * k, base.y, base.z + base.az * k);
      aim.x = ring.position.x;
      aim.z = ring.position.z;
    }
    const d = Math.hypot(aim.x - s.x, aim.z - s.z);
    if (got >= MODES[kind].rings) {
      if (d < 16 && !aerial.active) finish();
      else if (d > 190) place(s);
      return;
    }
    if (d < 13 && Math.abs(ring.position.y - s.y - 3) < 16) {
      got++;
      note(660 + got * 60, 0, 0.18, 'triangle', 0.13);
      if (kind === 'web' && got === MODES.web.rings) finish();
      else place(s);
    } else {
      const behind = (aim.x - s.x) * Math.sin(s.heading) + (aim.z - s.z) * Math.cos(s.heading) < -15;
      if (d > 170 || (behind && aerial.active)) place(s);
    }
  }

  missions.addMode('WEB SWING', 'assets/missions/swing.jpg', () => start('web'));
  missions.addMode('CAPE GLIDE', 'assets/missions/glide.jpg', () => start('glide'));

  return {
    update, stop,
    get aim() { return kind && got >= 0 ? aim : null; },
  };
}
