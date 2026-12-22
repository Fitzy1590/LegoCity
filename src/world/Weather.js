import * as THREE from 'three';
import { note } from '../fx/Sound.js';
import { districtAt } from './Layout.js';

// Weather that comes and goes by itself (the umbrella button skips to the next): rain, thunderstorms,
// and sandstorms in the desert. No fog or falling snow, and the tints stay light so it is easy to see. One set of streaks round the car does all of them.
// Each change sends a 'weather' event on window ({ kind }), and each lightning strike a 'thunder' event.
const DROPS = 450, PUDDLES = 24, AREA = 140;
// fall and drift in units a second; dx, dy the streak drawn; tint covers the screen.
const LOOKS = {
  sun: {},
  rain: { colour: 0xcfe4ff, fall: 90, drift: 0, dx: 0.4, dy: 3, tint: 'rgba(30,50,90,.08)', wet: true, count: 300 },
  storm: { colour: 0xbfd6ff, fall: 120, drift: 30, dx: 1.4, dy: 4, tint: 'transparent', wet: true, count: DROPS },
  sandstorm: { colour: 0xffd58a, fall: 4, drift: 70, dx: 4, dy: 0.2, tint: 'rgba(210,150,60,.10)', count: 180 },
};
const CYCLE = ['sun', 'rain', 'storm'];

export function createWeather(scene, world, burst, button, tint) {
  const at = new Float32Array(DROPS * 3), lines = new Float32Array(DROPS * 6);
  for (let i = 0; i < DROPS; i++) at.set([(Math.random() - 0.5) * AREA, Math.random() * 60, (Math.random() - 0.5) * AREA], i * 3);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(lines, 3));
  const streaks = new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({ color: 0xcfe4ff, transparent: true, opacity: 0.6 }));
  streaks.frustumCulled = false;
  const puddles = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0x5b86b8, metalness: 0.85, roughness: 0.05, transparent: true, opacity: 0.75 }), PUDDLES);
  puddles.userData.debris = true;
  puddles.frustumCulled = false;
  streaks.visible = puddles.visible = false;
  scene.add(streaks, puddles);

  const spots = [], dummy = new THREE.Object3D();
  let from = null, wait = 0;
  // Puddles sit at fixed points on the roads around wherever the car is now.
  function lay(x, z) {
    from = { x, z };
    spots.length = 0;
    for (let i = 0; i < PUDDLES; i++) {
      const gx = (Math.round(x / 60) + (i % 5) - 2) * 60 + ((i * 37) % 41) - 20;
      const gz = (Math.round(z / 60) + Math.floor(i / 5) - 2) * 60 + ((i * 23) % 43) - 20;
      const p = world.roadPoint(gx, gz), r = 2.5 + (i % 3);
      spots.push({ x: p.x, z: p.z, r });
      dummy.position.set(p.x, 0.42, p.z);
      dummy.scale.set(r, 1, r * 0.7);
      dummy.rotation.y = i;
      dummy.updateMatrix();
      puddles.setMatrixAt(i, dummy.matrix);
    }
    puddles.instanceMatrix.needsUpdate = true;
  }

  // The storm lives in the sky, so the city stays clear: layered dark clouds along the top of the
  // screen, and forked lightning down one side with a soft glow. No white flashing.
  const sky = document.createElement('div');
  const cloud = (x, y, w, h, colour) => `radial-gradient(${w}% ${h}% at ${x}% ${y}%, ${colour} 55%, transparent 100%)`;
  sky.style.cssText = 'position:absolute;left:0;right:0;top:0;height:20%;background:'
    + [cloud(8, 0, 24, 62, '#1e293b'), cloud(36, 4, 22, 50, '#334155'), cloud(62, 0, 28, 70, '#1e293b'), cloud(92, 6, 22, 56, '#334155'),
      cloud(22, 0, 34, 88, 'rgba(71,85,105,.85)'), cloud(78, 0, 36, 92, 'rgba(71,85,105,.85)'), 'linear-gradient(rgba(15,23,42,.75), transparent 85%)'].join();
  sky.innerHTML = '<svg viewBox="0 0 100 100" preserveAspectRatio="none" style="position:absolute;left:0;top:25%;width:100%;height:150%;opacity:0;fill:none;stroke-linejoin:round;filter:drop-shadow(0 0 6px #7dd3fc)"><path stroke="#e0f2fe" stroke-width="3.5" vector-effect="non-scaling-stroke"/></svg>';
  sky.hidden = true;
  tint.append(sky);
  const bolt = sky.firstChild;
  function fork() {
    let x = Math.random() < 0.5 ? 10 + Math.random() * 22 : 68 + Math.random() * 22, y = 0, d = `M${x} 0`;
    for (let i = 0; i < 6; i++) {
      x += Math.random() * 12 - 6;
      y += 12 + Math.random() * 6;
      d += `L${x} ${y}`;
      if (i === 2) d += `l${Math.random() < 0.5 ? -9 : 9} 14l3 11M${x} ${y}`;
    }
    bolt.firstChild.setAttribute('d', d);
  }

  // The weather last chosen with the button comes back next time.
  const KEY = 'legocity.weather';
  let saved = null;
  try { saved = localStorage.getItem(KEY); } catch { /* private mode */ }
  const remember = () => { try { localStorage.setItem(KEY, pick); } catch { /* private mode */ } };
  let pick = CYCLE.includes(saved) ? saved : 'sun', kind = 'sun', left = 40, strike = 4, flash = 0;
  const next = () => {
    pick = CYCLE[(CYCLE.indexOf(pick) + 1) % CYCLE.length];
    left = pick === 'sun' ? 60 : 35;
  };
  button.addEventListener('click', () => { next(); remember(); });
  const reset = () => { pick = 'sun'; left = 40; remember(); };

  // The desert turns every storm into sand.
  function here(car) {
    if (pick !== 'sun' && districtAt(car.x, car.z) === 'desert') return 'sandstorm';
    return pick;
  }
  function change(to) {
    kind = to;
    const look = LOOKS[kind];
    from = null;
    streaks.visible = !!look.count;
    puddles.visible = !!look.wet;
    if (look.count) {
      geometry.setDrawRange(0, look.count * 2);
      streaks.material.color.setHex(look.colour);
    }
    tint.hidden = kind === 'sun';
    tint.style.background = look.tint || '';
    sky.hidden = kind !== 'storm';
    streaks.material.opacity = kind === 'storm' ? 0.85 : 0.6;
    button.classList.toggle('off', kind === 'sun');
    window.dispatchEvent(new CustomEvent('weather', { detail: { kind } }));
  }

  function update(dt, car) {
    left -= dt;
    if (left <= 0) next();
    const now = here(car);
    if (now !== kind) change(now);
    const look = LOOKS[kind];
    if (kind === 'storm') {
      strike -= dt;
      if (strike <= 0) {
        strike = 5 + Math.random() * 6;
        flash = 0.8;
        fork();
        setTimeout(() => window.dispatchEvent(new CustomEvent('thunder')), 450);
      }
      // One bolt that fades away, with a gentle glow over the city.
      flash = Math.max(0, flash - dt);
      bolt.style.opacity = Math.min(1, flash * 2.5);
      tint.style.background = flash ? `rgba(186,215,255,${(flash * 0.17).toFixed(3)})` : 'transparent';
    }
    for (let i = 0; i < (look.count || 0); i++) {
      const k = i * 3;
      at[k + 1] -= look.fall * dt;
      if (at[k + 1] < 0) at[k + 1] += 60;
      at[k] += look.drift * dt;
      if (at[k] > AREA / 2) at[k] -= AREA;
      const x = car.x + at[k], y = at[k + 1], z = car.z + at[k + 2];
      lines.set([x, y, z, x + look.dx, y + look.dy, z], i * 6);
    }
    geometry.attributes.position.needsUpdate = true;
    if (!look.wet) return;
    if (!from || Math.hypot(car.x - from.x, car.z - from.z) > 90) lay(car.x, car.z);
    wait -= dt;
    if (wait > 0 || car.airborne || Math.abs(car.speed) < 10) return;
    if (!spots.some((p) => Math.hypot(car.x - p.x, car.z - p.z) < p.r + 2)) return;
    wait = 0.35;
    burst.shatter(Array.from({ length: 10 }, () => ({ x: car.x + Math.random() * 8 - 4, y: 1, z: car.z + Math.random() * 8 - 4, w: 0.7, h: 0.7, d: 0.7, color: 0x9fd4ff })),
      Math.sin(car.heading) * car.speed * 0.5, Math.cos(car.heading) * car.speed * 0.5);
    note(180, 0, 0.12, 'triangle', 0.08, 70);
  }

  // Two-player games: the guest follows the host's weather.
  const set = (to) => { if (to !== pick && CYCLE.includes(to)) { pick = to; left = 60; } };
  return { update, reset, set, get pick() { return pick; } };
}
