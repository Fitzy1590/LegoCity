import { feel } from '../../fx/Comfort.js';
import * as THREE from 'three';
import { MOMENTS } from '../../fx/Voices.js';
import { OCEAN, ISLANDS, inOcean, waveAt } from '../Ocean.js';

// Fishing Trip: sail to the splashing water, wait for the bite picture, then tap and tap to reel the
// fish in. Stop tapping and the line snaps, and that fish is tried again. ctx comes from Missions.js.

const CATCH = 4, ARRIVE = 20;
const TAP = 0.09, DRAIN = 0.07, START = 0.3;   // reel bar: gain per tap, loss per second, first fill
const BITE_WAIT = 7, CARD_WAIT = 0.9;

const INK = 'stroke="#0b0e14" stroke-width="3" stroke-linejoin="round"';
const studs = (xs, y, color) => xs.map((x) => `<rect x="${x}" y="${y}" width="14" height="14" rx="2" fill="${color}" ${INK}/>`).join('');
const eye = (x, y) => `<circle cx="${x}" cy="${y}" r="9" fill="#fff" ${INK}/><circle cx="${x + 2}" cy="${y}" r="4" fill="#0b0e14"/>`;
const smile = (x, y) => `<path d="M${x - 10} ${y}q8 9 18 0" fill="none" ${INK} stroke-linecap="round"/>`;
// Every fish faces right: tail, studs on its back, body, markings, face.
const body = (color, tail, extra = '') => `<path d="M52 65L12 34v62z" fill="${tail}" ${INK}/>${studs([78, 100, 122], 22, color)}<ellipse cx="108" cy="67" rx="64" ry="36" fill="${color}" ${INK}/>${extra}${eye(142, 56)}${smile(153, 76)}`;
const FISH = [
  ['Clownfish', body('#f97316', '#f97316', `<path d="M82 35q-12 32 0 64h16q-12-32 0-66zM120 32q-10 34 0 70h11q-8-36 0-69z" fill="#fff" ${INK}/>`)],
  ['Goldfish', body('#fbbf24', '#f59e0b', `<path d="M92 80q14 26 30 14l-6-18z" fill="#f59e0b" ${INK}/>`)],
  ['Blue Tang', body('#2563eb', '#facc15', `<path d="M66 60q34-24 62 0q-30 4-38 26z" fill="#0b0e14"/>`)],
  ['Pufferfish', `<g fill="#a16207">${Array.from({ length: 16 }, (_, i) => `<path transform="rotate(${i * 22.5} 104 67)" d="M98 24l6-16 6 16z" ${INK}/>`).join('')}</g><path d="M62 67L20 46v42z" fill="#ca8a04" ${INK}/><circle cx="104" cy="67" r="46" fill="#fde047" ${INK}/><path d="M62 80q42 40 84 0q-42 14-84 0z" fill="#fff" ${INK}/>${eye(122, 52)}<circle cx="142" cy="74" r="7" fill="#f97316" ${INK}/>`],
  ['Swordfish', body('#38bdf8', '#0369a1', `<path d="M158 58l41 9-41 7zM84 33q18-32 44-2z" fill="#0369a1" ${INK}/>`)],
  ['Shark', body('#94a3b8', '#64748b', `<path d="M82 34l20-30 18 30z" fill="#64748b" ${INK}/><path d="M52 78q52 34 112 2q-56 12-112-2z" fill="#fff"/><path d="M128 78l6 9 5-8 6 8 4-9 6 7 4-9z" fill="#fff" ${INK}/>`)],
];
// One catch in every trip is a surprise.
const SURPRISES = [
  ['Treasure!', `<rect x="45" y="55" width="110" height="60" rx="8" fill="#a16207" ${INK}/><path d="M45 60q0-40 55-40t55 40z" fill="#ca8a04" ${INK}/><rect x="90" y="52" width="20" height="24" rx="3" fill="#fde047" ${INK}/><circle cx="70" cy="45" r="7" fill="#fde047"/><circle cx="132" cy="44" r="7" fill="#fde047"/>`],
  ['Octopus', `<g fill="none" stroke="#c026d3" stroke-width="11" stroke-linecap="round">${[52, 76, 100, 124, 148].map((x, i) => `<path d="M${100 + (i - 2) * 12} 70q${(i - 2) * 6} 30 ${x - 100 - (i - 2) * 12} 46"/>`).join('')}</g><ellipse cx="100" cy="52" rx="44" ry="36" fill="#d946ef" ${INK}/>${eye(84, 46)}${eye(116, 46)}${smile(101, 66)}`],
  ['Old boot', `<path d="M60 14h46v60l48 18q16 8 8 28H60z" fill="#92400e" ${INK}/><path d="M60 108h104" ${INK} fill="none"/><path d="M66 28h34M66 44h34M66 60h34" stroke="#fde047" stroke-width="5"/>`],
  ['Whale', body('#1d4ed8', '#1d4ed8', `<path d="M128 30q-6-20-22-20M128 30q6-20 22-20" fill="none" stroke="#7dd3fc" stroke-width="6" stroke-linecap="round"/>`)],
];
const fishSvg = (art) => `<svg viewBox="0 0 200 130" aria-hidden="true">${art}</svg>`;

const BITE = `<svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="56" fill="#F59E0B" stroke="#fff" stroke-width="6"/><path d="M52 16h16l-4 48h-8z" fill="#fff"/><circle cx="60" cy="78" r="9" fill="#fff"/><path d="M18 100q11-10 21 0t21 0t21 0t21 0" fill="none" stroke="#0b0e14" stroke-width="6" stroke-linecap="round"/></svg>`;
const SNAP = `<svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="56" fill="#334155" stroke="#fff" stroke-width="6"/><path d="M26 22l24 30-12 8 18 6M94 98L72 72l12-8-18-6" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const REEL = `<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="28" cy="34" r="20" fill="none" stroke="#fff" stroke-width="6"/><circle cx="28" cy="34" r="5" fill="#fff"/><path d="M28 34L52 16" stroke="#fff" stroke-width="6" stroke-linecap="round"/><circle cx="54" cy="14" r="7" fill="#fff"/></svg>`;
const CSS = `
#fishing { position: fixed; inset: 0; z-index: 5; touch-action: manipulation; user-select: none; }
#fishing[hidden], body.in-garage #fishing, body.walking #fishing { display: none; }
body.angling:not(.in-garage):not(.walking) #controls { visibility: hidden; }
#fishing .sign { position: absolute; left: 50%; top: 30%; width: 148px; height: 148px; margin-left: -74px; animation: fish-bob .45s ease-in-out infinite alternate; }
#fishing svg { width: 100%; height: 100%; display: block; }
#fishing .bar { position: absolute; left: 50%; bottom: 196px; width: 260px; margin-left: -130px; height: 28px; border-radius: 14px; background: #0B0E14; border: 3px solid #fff; }
#fishing .bar i { display: block; height: 100%; border-radius: 11px; background: #10B981; }
#fishing .bar.low i { background: #F59E0B; }
#fishing .bar span { position: absolute; top: -16px; width: 66px; height: 44px; margin-left: -40px; }
#fishing .tap { position: absolute; left: 50%; bottom: 56px; width: 112px; height: 112px; margin-left: -56px; padding: 18px; box-sizing: border-box; border-radius: 50%; background: #0B0E14; border: 6px solid #00F2FE; }
#fishing .tap.hit { transform: scale(.9); }
#fishing .card { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); width: min(320px, 86vw, 68vh); padding: 20px 20px 16px; box-sizing: border-box; border-radius: 24px; background: #0B0E14; border: 6px solid #00F2FE; color: #fff; text-align: center; font: 900 34px/1.2 system-ui, sans-serif; }
#fishing [hidden] { display: none; }
@media (orientation: landscape) { #fishing .sign { top: 12%; } #fishing .bar { bottom: 140px; } #fishing .tap { bottom: 16px; } }
@keyframes fish-bob { from { transform: translateY(0) scale(1); } to { transform: translateY(-14px) scale(1.12); } }
`;

export function startFishing(ctx, s) {
  const { group, box, target, show, done, speak, claim, hold, onStop, onEnd } = ctx;

  if (!document.getElementById('fishing-style')) document.head.append(Object.assign(document.createElement('style'), { id: 'fishing-style', textContent: CSS }));
  const ui = Object.assign(document.createElement('div'), { id: 'fishing', hidden: true });
  ui.innerHTML = '<div class="sign"></div><div class="bar"><i></i><span></span></div><div class="tap"></div><div class="card"></div>';
  document.body.append(ui);
  const [sign, bar, button, card] = ui.children;
  const [fill, hooked] = bar.children;
  button.innerHTML = REEL;

  // The fishing spot: a ring of bubbles with a fish leaping in the middle.
  const spot = group(0, 0);
  const bubbles = Array.from({ length: 10 }, () => box(spot, 0xf4f4f4, 0, 0, 0, 1.6, 1.6, 1.6));
  const leaper = new THREE.Group();
  spot.add(leaper);
  box(leaper, 0xfe8a18, 0, 0, 0, 1.6, 2.4, 5);
  box(leaper, 0xfe8a18, 0, 0, -3.4, 0.6, 3.6, 1.8);
  // The float and the line out to it.
  const bobber = group(0, 0);
  box(bobber, 0xf4f4f4, 0, -0.6, 0, 2, 1.4, 2);
  box(bobber, 0xc91a09, 0, 0.8, 0, 2, 1.4, 2);
  const lineGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
  const line = new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false }));   // no ink outline round it
  line.frustumCulled = false;
  group(0, 0).add(line);

  function newSpot(from) {
    for (let i = 0; ; i++) {
      const a = Math.random() * Math.PI * 2, d = 60 + Math.random() * 40;
      const x = from.x + Math.sin(a) * d, z = from.z + Math.cos(a) * d;
      const clear = Math.hypot(x - OCEAN.x, z - OCEAN.z) < OCEAN.radius - 80 && ISLANDS.every((o) => Math.hypot(x - o.x, z - o.z) > o.r + 30);
      if (clear || i > 40) return { x: clear ? x : OCEAN.x, z: clear ? z : OCEAN.z };
    }
  }

  const surprise = 1 + Math.floor(Math.random() * (CATCH - 1));   // never the first one
  let phase = 'sail', t = 0, clock = 0, caught = 0, part = 0, fish = null, bag = [], place = newSpot({ x: OCEAN.x, z: OCEAN.z }), car = s;
  function go(next) {
    phase = next;
    t = 0;
    ui.hidden = next === 'sail';
    document.body.classList.toggle('angling', next !== 'sail');
    sign.hidden = !(next === 'bite' || next === 'snap');
    sign.innerHTML = next === 'snap' ? SNAP : BITE;
    bar.hidden = next !== 'reel';
    button.hidden = !(next === 'bite' || next === 'reel');
    card.hidden = next !== 'card';
    bobber.visible = line.visible = next === 'wait' || next === 'bite' || next === 'reel';
    spot.visible = next !== 'card';
    target(next === 'sail' ? place : null);
  }
  function cast() {
    fish ||= caught === surprise ? SURPRISES[Math.floor(Math.random() * SURPRISES.length)]
      : (bag.length ? bag : (bag = [...FISH].sort(() => Math.random() - 0.5))).pop();   // a snapped fish comes back
    MOMENTS.cast(0.3);
    go('wait');
    t = -(1.2 + Math.random() * 2.2);   // bites when t reaches 0
  }

  function tap() {
    if (phase === 'card') {
      if (t < CARD_WAIT) return;
      hold(false);
      if (caught === CATCH) return done('fishing', 'You caught lots of fish.', 'GREAT CATCH!');
      place = newSpot(car);
      return go('sail');
    }
    if (phase === 'bite') { part = START; go('reel'); hooked.innerHTML = fishSvg(fish[1]); }
    if (phase !== 'reel') return;
    part = Math.min(1, part + TAP);
    MOMENTS.reel(0.35, 0.7 + part);
    button.classList.add('hit');
    setTimeout(() => button.classList.remove('hit'), 80);
  }
  ui.addEventListener('pointerdown', (e) => { e.preventDefault(); tap(); });
  claim('action', 'REEL', tap);
  const away = () => { ui.remove(); document.body.classList.remove('angling'); };
  onStop(away);
  onEnd(away);   // out of time: clear the screen for the end buttons
  show(0, CATCH);
  go('sail');

  return (dt, now) => {
    car = now;
    clock += dt;
    if (!inOcean(now.x, now.z)) { go('sail'); return; }
    const sea = (x, z) => waveAt(x, z);
    spot.position.set(place.x, sea(place.x, place.z), place.z);
    bubbles.forEach((b, i) => {
      const a = clock * 0.8 + i * Math.PI / 5;
      b.position.set(Math.sin(a) * 9, 0.6 + Math.sin(clock * 5 + i) * 0.7, Math.cos(a) * 9);
    });
    const jump = (clock % 1.8) / 1.8;
    leaper.position.set(0, Math.sin(jump * Math.PI) * 11 - 2, (jump - 0.5) * 8);
    leaper.rotation.x = (jump - 0.5) * 2.4;

    t += dt;
    if (phase === 'sail') {
      target(place);
      if (Math.hypot(place.x - now.x, place.z - now.z) < ARRIVE) cast();
      return;
    }
    now.speed = 0;   // anchored while fishing
    const fx = Math.sin(now.heading), fz = Math.cos(now.heading);
    const out = phase === 'reel' ? 16 + (1 - part) * 12 : 26, aim = now.heading - 0.6;   // off to one side, clear of the sail
    const x = now.x + Math.sin(aim) * out, z = now.z + Math.cos(aim) * out;
    const dip = phase === 'bite' ? Math.abs(Math.sin(clock * 14)) * -1.6 : phase === 'reel' ? Math.sin(clock * 20) * 0.5 : Math.sin(clock * 3) * 0.3;
    bobber.position.set(x, sea(x, z) + 0.4 + dip, z);
    lineGeo.setFromPoints([new THREE.Vector3(now.x + fx * 6, sea(now.x, now.z) + 9, now.z + fz * 6), bobber.position]);

    if (phase === 'wait' && t >= 0) {
      go('bite');
      MOMENTS.bite(0.4);
      feel([120, 60, 120]);
    } else if (phase === 'bite' && t > BITE_WAIT) cast();
    else if (phase === 'reel') {
      if (part >= 1) {
        hold(true);   // the clock waits while the fish is admired
        show(++caught, CATCH);
        card.innerHTML = fishSvg(fish[1]) + fish[0];
        MOMENTS.catch(0.35);
        speak(fish[0]);
        fish = null;
        return go('card');
      }
      part -= DRAIN * dt;
      if (part <= 0) {
        MOMENTS.snap(0.3);
        go('snap');
        return;
      }
      fill.style.width = `${part * 100}%`;
      hooked.style.left = `${part * 100}%`;
      bar.classList.toggle('low', part < 0.2);
    } else if (phase === 'snap' && t > 1.4) cast();
  };
}
