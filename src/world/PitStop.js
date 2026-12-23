import { note } from '../fx/Sound.js';
import { MOMENTS } from '../fx/Voices.js';
import { showEnd } from '../fx/EndScreen.js';

// Pit Stop: in the garage, on the player's own vehicle. Change two wheels, hold the pump to fill up,
// then rub the mud off with a finger. No words on screen, nothing can be failed; quicker earns more stars.

const SPEAK = ['Change the wheels.', 'Fill it with fuel.', 'Now wash off the mud.'];
const FAST = 40, OK = 70, FILL = 2.5, TAP = 0.1;   // seconds for three and two stars; seconds of holding to fill; one tap's share

const svg = (body) => `<svg viewBox="0 0 48 48" aria-hidden="true">${body}</svg>`;
const tyre = (hub) => `<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="23" fill="#17181c"/><circle cx="24" cy="24" r="19" fill="none" stroke="#4a4f57" stroke-width="5" stroke-dasharray="5 5"/><circle cx="24" cy="24" r="12" fill="${hub}"/>${[[24, 17], [31, 24], [24, 31], [17, 24]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="#fff"/>`).join('')}</svg>`;
const PUMP = svg('<path d="M8 42V8a3 3 0 0 1 3-3h16a3 3 0 0 1 3 3v34M5 42h28M13 11h12v10H13zM30 20h6v16a4 4 0 0 0 8 0V16l-7-8" fill="none" stroke="#fff" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"/>');
const HOSE = svg('<path d="M4 40c12 8 22-6 12-12s0-18 14-12" fill="none" stroke="#10B981" stroke-width="6" stroke-linecap="round"/><path d="M28 12l10-6 6 10-10 6z" fill="#F59E0B"/><circle cx="44" cy="24" r="2.5" fill="#00F2FE"/><circle cx="40" cy="31" r="2.5" fill="#00F2FE"/>');
const CSS = `
#garage.pit > :not(#pit) { display: none !important; }
#pit { display: flex; flex-direction: column; align-items: center; gap: 12px; width: 100%; max-width: 420px; min-height: 200px; justify-content: flex-end; }
#garage:not(.pit) #pit, #garage[hidden] ~ #pit-layer { display: none; }
#pit .steps { display: flex; gap: 14px; }
#pit .steps i { width: 56px; height: 56px; padding: 8px; box-sizing: border-box; border-radius: 16px; background: #0F172A; border: 4px solid #334155; }
#pit .steps i.now { border-color: #00F2FE; }
#pit .steps i.ok { border-color: #10B981; background: #064e3b; }
#pit svg { width: 100%; height: 100%; display: block; }
#pit .pump { width: 112px; height: 96px; padding: 12px; border-radius: 24px; border: 0; border-bottom: 8px solid #92400e; background: #B45309; touch-action: none; user-select: none; -webkit-touch-callout: none; }
#pit .pump:active { transform: translateY(5px); border-bottom-width: 3px; }
#pit .gauge { width: 80%; height: 22px; border-radius: 11px; border: 3px solid #fff; background: #0F172A; overflow: hidden; }
#pit .gauge i { display: block; height: 100%; width: 0; background: #F59E0B; }
#pit .quit { position: fixed; top: max(12px, env(safe-area-inset-top)); right: 12px; width: 48px; height: 48px; border: 0; border-radius: 14px; background: #fff; color: #0F172A; font: 900 22px system-ui, sans-serif; }
#pit [hidden] { display: none; }
#pit-layer { position: fixed; inset: 0; z-index: 3; touch-action: none; user-select: none; }
#pit-layer button { position: absolute; padding: 0; border: 0; background: none; border-radius: 50%; touch-action: none; }
#pit-layer svg { width: 100%; height: 100%; display: block; pointer-events: none; }
#pit-layer .wheel.ask { animation: pit-ask .5s ease-in-out infinite alternate; filter: drop-shadow(0 0 8px #00F2FE); }
#pit-layer .wheel.bare { background: radial-gradient(circle, #cbd5e1 0 18%, #475569 20% 32%, transparent 34%); }
#pit-layer .off { position: absolute; pointer-events: none; animation: pit-off .7s ease-in forwards; }
#pit-layer .on svg { animation: pit-on .45s ease-out; }
#pit-layer .mud { background: radial-gradient(circle at 40% 35%, #a0703c, #6b4423 60%, #4a2e18); border-radius: 46% 54% 50% 50%; }
#pit-layer .drop { position: absolute; width: 12px; height: 12px; border-radius: 50%; background: #7fd0ff; pointer-events: none; animation: pit-drop .5s ease-in forwards; }
@keyframes pit-ask { to { transform: scale(1.14); } }
@keyframes pit-off { to { transform: translate(-60px, 140px) rotate(-400deg); opacity: 0; } }
@keyframes pit-on { from { transform: translateY(-90px) rotate(-200deg); opacity: 0; } }
@keyframes pit-drop { to { transform: translateY(46px); opacity: 0; } }
`;

export function createPitStop({ garage, garageUI, speak, onDone, onQuit, onChoose }) {
  document.head.append(Object.assign(document.createElement('style'), { textContent: CSS }));
  const panel = Object.assign(document.createElement('div'), { id: 'pit' });
  panel.innerHTML = `<button class="quit" aria-label="Leave pit stop">&#10005;</button><div class="gauge" hidden><i></i></div><button class="pump" aria-label="Pump fuel" hidden>${PUMP}</button><div class="steps"><i>${tyre('#9aa0a6')}</i><i>${PUMP}</i><i>${HOSE}</i></div>`;
  garageUI.append(panel);
  const [quit, gauge, pump, steps] = panel.children;
  let layer = null, step = -1, clock = 0, fuel = 0, holding = false, wheels = [], glug = 0, laid = '';

  function stop() {
    step = -1;
    holding = false;
    layer?.remove();
    layer = null;
    garageUI.classList.remove('pit');
    garage.pit(false);
  }
  function go(n) {
    step = n;
    [...steps.children].forEach((el, i) => { el.className = i < n ? 'ok' : i === n ? 'now' : ''; });
    gauge.hidden = pump.hidden = n !== 1;
    speak(SPEAK[n]);
    if (n === 2) muddy();
  }
  function start() {
    stop();
    garageUI.classList.add('pit');
    garage.pit(true);
    layer = Object.assign(document.createElement('div'), { id: 'pit-layer' });
    document.body.append(layer);
    layer.addEventListener('pointerdown', rub);
    layer.addEventListener('pointermove', (e) => { if (e.buttons) rub(e); });
    clock = fuel = 0;
    laid = '';
    gauge.firstChild.style.width = '0';
    wheels = [0, 1].map(() => {
      const b = Object.assign(document.createElement('button'), { className: 'wheel ask' });
      b.setAttribute('aria-label', 'Wheel');
      b.innerHTML = tyre('#9aa0a6');
      b.state = 'old';
      b.addEventListener('click', () => swap(b));
      layer.append(b);
      return b;
    });
    go(0);
  }
  function swap(b) {
    if (step !== 0 || b.state === 'new') return;
    if (b.state === 'old') {
      const off = Object.assign(document.createElement('div'), { className: 'off', innerHTML: b.innerHTML });
      Object.assign(off.style, { left: b.style.left, top: b.style.top, width: b.style.width, height: b.style.height });
      layer.append(off);
      setTimeout(() => off.remove(), 800);
      b.innerHTML = '';
      b.state = 'bare';
      b.classList.add('bare');
      note(180, 0, 0.2, 'sawtooth', 0.1, 600);
    } else {
      b.innerHTML = tyre('#f2cd37');
      b.state = 'new';
      b.className = 'wheel on';
      [0, 0.07, 0.14].forEach((at) => note(520, at, 0.05, 'square', 0.1));
      if (wheels.every((w) => w.state === 'new')) setTimeout(() => step === 0 && go(1), 600);
    }
  }
  function muddy() {
    const { x0, x1, y0, y1 } = garage.spots().body;
    const w = x1 - x0, h = y1 - y0, size = Math.max(44, Math.min(68, w / 6));
    [[0.12, 0.6], [0.3, 0.35], [0.48, 0.66], [0.66, 0.38], [0.86, 0.6], [0.4, 0.12], [0.62, 0.14], [0.24, 0.82], [0.76, 0.82]].forEach(([u, v]) => {
      const b = Object.assign(document.createElement('button'), { className: 'mud' });
      b.setAttribute('aria-label', 'Mud');
      Object.assign(b.style, { left: `${x0 + u * w - size / 2}px`, top: `${y0 + v * h - size / 2}px`, width: `${size}px`, height: `${size}px` });
      b.addEventListener('click', () => scrub(b));
      layer.append(b);
    });
  }
  function drop(x, y) {
    const d = Object.assign(document.createElement('div'), { className: 'drop' });
    Object.assign(d.style, { left: `${x - 6 + Math.random() * 30 - 15}px`, top: `${y - 6 + Math.random() * 20 - 10}px` });
    layer.append(d);
    setTimeout(() => d.remove(), 500);
  }
  function scrub(b) {
    if (step !== 2 || !b.isConnected) return;
    const r = b.getBoundingClientRect();
    for (let i = 0; i < 6; i++) drop(r.x + r.width / 2, r.y + r.height / 2);
    b.remove();
    note(700 + Math.random() * 500, 0, 0.1, 'sine', 0.09, 300);
    if (!layer.querySelector('.mud')) finish();
  }
  function rub(e) {
    if (step !== 2) return;
    drop(e.clientX, e.clientY);
    layer.querySelectorAll('.mud').forEach((b) => {
      const r = b.getBoundingClientRect();
      if (Math.hypot(e.clientX - r.x - r.width / 2, e.clientY - r.y - r.height / 2) < r.width / 2 + 14) scrub(b);
    });
  }
  function fill(by) {
    if (step !== 1) return;
    fuel = Math.min(1, fuel + by);
    gauge.firstChild.style.width = `${fuel * 100}%`;
    if (fuel === 1) { holding = false; go(2); }
  }
  function finish() {
    const stars = clock < FAST ? 3 : clock < OK ? 2 : 1;
    step = 3;
    [...steps.children].forEach((el) => { el.className = 'ok'; });
    MOMENTS.fanfare();
    speak('Ready to go.');
    onDone?.();
    setTimeout(() => {
      if (step !== 3) return;
      showEnd({ title: 'READY TO GO!', count: '★'.repeat(stars) + '☆'.repeat(3 - stars), onAgain: start, onChoose, onRoam: onQuit });
    }, 900);
  }
  // A tap gives a squirt; holding fills the tank.
  pump.addEventListener('pointerdown', (e) => { e.preventDefault(); holding = true; note(260, 0, 0.1, 'sine', 0.1, 400); fill(TAP); });
  pump.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') fill(TAP); });
  for (const type of ['pointerup', 'pointercancel']) window.addEventListener(type, () => { holding = false; });
  pump.addEventListener('contextmenu', (e) => e.preventDefault());
  quit.addEventListener('click', () => onQuit());

  // Called each frame the garage is showing.
  function update(dt) {
    if (step < 0 || step > 2) return;
    clock += dt;
    if (holding) {
      fill(dt / FILL);
      if ((glug += dt) > 0.18) { glug = 0; note(200 + fuel * 500, 0, 0.08, 'sine', 0.08); }
    }
    // The wheel buttons follow the vehicle's own wheels, whatever the screen does.
    const key = `${innerWidth}x${innerHeight}`;
    if (laid === key || clock < 0.15) return;
    laid = key;
    garage.spots().wheels.forEach(({ x, y, r }, i) => {
      const size = Math.max(64, r * 2.15);
      Object.assign(wheels[i].style, { left: `${x - size / 2}px`, top: `${y - size / 2}px`, width: `${size}px`, height: `${size}px` });
    });
  }
  return { start, stop, update };
}
