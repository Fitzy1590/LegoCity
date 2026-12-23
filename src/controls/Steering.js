// The on-screen steering, picked by picture in the menu and kept on the device:
// slider, wheel (a yoke when flying, a ship's wheel on boats), tilt the device, or two arrow buttons.
// All but the arrows are analogue, through input.slide() and input.tilt(): 1 is full left, -1 full right.

const KEY = 'legocity.steering';
const LOCK = 90;                    // degrees of wheel for full lock
const DEAD = 6, FULL = 70;          // px of thumb travel on the slider and yoke
const LEAN_DEAD = 3, LEAN_FULL = 25;   // degrees of device lean
const clamp = (v) => Math.max(-1, Math.min(1, v));
const past = (v, dead, full) => Math.sign(v) * clamp(Math.max(0, Math.abs(v) - dead) / (full - dead));

// Sideways lean of the screen in degrees (positive is right), from deviceorientation angles.
export function lean(beta, gamma, angle) {
  const b = beta * Math.PI / 180, g = gamma * Math.PI / 180;
  const x = Math.cos(b) * Math.sin(g), y = -Math.sin(b);   // gravity along the device's own axes
  const across = angle === 90 ? -y : angle === 270 || angle === -90 ? y : angle === 180 ? -x : x;
  return Math.asin(Math.max(-1, Math.min(1, across))) * 180 / Math.PI;
}

const svg = (body) => `<svg viewBox="-50 -50 100 100" aria-hidden="true">${body}</svg>`;
const studs = (n, r, size, fill) => Array.from({ length: n }, (_, i) => {
  const a = i / n * Math.PI * 2;
  return `<circle cx="${(Math.sin(a) * r).toFixed(1)}" cy="${(-Math.cos(a) * r).toFixed(1)}" r="${size}" fill="${fill}"/>`;
}).join('');
const ART = {
  slider: '<i></i>',
  wheel: svg(`<circle r="40" fill="none" stroke="#1B1D22" stroke-width="15"/>${studs(12, 40, 4.5, '#4A4F57')}
    <path d="M-36 0h72M0 0v36" stroke="#C91A09" stroke-width="11"/><circle r="14" fill="#C91A09"/><circle r="7" fill="#F2CD37"/>
    <rect x="-4" y="-48" width="8" height="15" rx="2" fill="#00F2FE"/>`),
  yoke: svg(`<path d="M-34-26v30q0 12 14 12h40q14 0 14-12v-30" fill="none" stroke="#1B1D22" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>
    <path d="M0 14v30" stroke="#4A4F57" stroke-width="14"/><rect x="-16" y="4" width="32" height="24" rx="5" fill="#0055BF"/>
    <circle cx="-34" cy="-30" r="7" fill="#C91A09"/><circle cx="34" cy="-30" r="7" fill="#C91A09"/><circle cy="16" r="6" fill="#F2CD37"/>`),
  helm: svg(`${[0, 45, 90, 135].map((a) => `<rect x="-4" y="-49" width="8" height="98" rx="4" fill="#A0652F" transform="rotate(${a})"/>`).join('')}
    <circle r="33" fill="none" stroke="#7A4522" stroke-width="11"/>${studs(8, 33, 3.5, '#C98B4B')}<circle r="11" fill="#F2CD37"/>
    <circle cy="-47" r="5" fill="#00F2FE"/>`),
  tilt: svg('<rect x="-38" y="-21" width="76" height="42" rx="8" fill="#0055BF" stroke="#fff" stroke-width="5"/><circle r="7" fill="#F2CD37"/><path d="M0-40v11M0 29v11" stroke="#00F2FE" stroke-width="6" stroke-linecap="round"/>'),
  arrows: svg('<path d="M-8-24-40 0l32 24z" fill="#0055BF"/><path d="M8-24 40 0 8 24z" fill="#C91A09"/>'),
};
const NAMES = { slider: 'SLIDER', wheel: 'WHEEL', tilt: 'TILT', arrows: 'BUTTONS' };

const CSS = `
#steer { position: relative; touch-action: none; box-sizing: border-box; }
#steer svg { width: 100%; height: 100%; pointer-events: none; overflow: visible; transition: transform .12s; }
#steer.on svg { transition: none; }
#steer[data-kind="slider"] { width: min(250px, 44vw); height: min(96px, 20vw); min-height: 80px; border-radius: 999px; border: 4px solid rgba(255,255,255,.75); background: rgba(15,23,42,.72); }
#steer[data-kind="slider"]::before, #steer[data-kind="slider"]::after { content: ""; position: absolute; top: 50%; margin-top: -12px; border: 12px solid transparent; }
#steer[data-kind="slider"]::before { left: 8px; border-right-color: #00F2FE; } #steer[data-kind="slider"]::after { right: 8px; border-left-color: #00F2FE; }
#steer i { position: absolute; top: 50%; left: 50%; width: 64px; height: 64px; margin: -32px 0 0 -32px; border-radius: 50%; background: #0055BF; border: 4px solid #fff; box-sizing: border-box; pointer-events: none; transition: transform .1s; }
#steer.on i { background: #00F2FE; transition: none; }
#steer:is([data-kind="wheel"], [data-kind="yoke"], [data-kind="helm"]) { width: min(170px, 38vw); height: min(170px, 38vw); border-radius: 50%; background: rgba(255,255,255,.35); }
#steer[data-kind="tilt"] { width: 96px; height: 96px; border-radius: 50%; background: rgba(15,23,42,.72); border: 4px solid rgba(255,255,255,.75); padding: 8px; }
body.arrows #steer, body:not(.arrows) .pad.steer button.arrow { display: none; }
#steering { z-index: 21; }
#steering div { display: grid; grid-template-columns: repeat(2, 132px); gap: 14px; }
#steering div button { height: 120px; border-radius: 20px; background: #334155; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; font-size: 15px; }
#steering div button.lit { background: #00B8C4; color: #0F172A; }
#steering svg { width: 70px; height: 70px; }
#steering-open::after { content: "CONTROLS"; }
#steering-open svg { width: 1.3em; height: 1.3em; }
@media (orientation: landscape) and (max-height: 520px) { #steering div { grid-template-columns: repeat(4, 132px); } #steering h2 { display: none; } }
/* Very short screens: a smaller wheel, clear of the mission card above it. */
@media (max-height: 380px) { #steer:is([data-kind="wheel"], [data-kind="yoke"], [data-kind="helm"]) { width: min(120px, 33vh); height: min(120px, 33vh); } }
@media (min-width: 700px) and (min-height: 600px) {
  #steer[data-kind="slider"] { width: 320px; height: 132px; }
  #steer i { width: 92px; height: 92px; margin: -46px 0 0 -46px; }
  #steer:is([data-kind="wheel"], [data-kind="yoke"], [data-kind="helm"]) { width: 230px; height: 230px; }
  #steer[data-kind="tilt"] { width: 132px; height: 132px; }
}
`;

export function createSteering(input) {
  document.head.append(Object.assign(document.createElement('style'), { textContent: CSS }));
  const $ = (s) => document.querySelector(s);
  const pad = $('#steer'), sheet = $('#steering'), list = sheet.querySelector('div'), open = $('#steering-open');
  let choice = 'slider', craft = 'wheel', shown = '';
  let finger = null, from = 0, turned = 0;                // the thumb on the control
  let zero = null, smooth = 0, live = false, angle = 0;   // tilt

  const read = () => { try { return localStorage.getItem(KEY) || (localStorage.getItem('legocity.tilt') === '1' ? 'tilt' : 'slider'); } catch { return 'slider'; } };
  const keep = (v) => { try { localStorage.setItem(KEY, v); localStorage.removeItem('legocity.tilt'); } catch { /* private mode */ } };

  function turnTo(degrees) { const art = pad.firstElementChild; if (art) art.style.transform = `rotate(${degrees}deg)`; }
  function render() {
    // Until the device sends motion, tilt shows the slider, so there is always something to steer with.
    const kind = craft === 'foot' || (choice === 'tilt' && !live) || choice === 'arrows' ? 'slider' : choice === 'wheel' ? craft : choice;
    if (kind === shown) return;
    release();
    shown = kind;
    pad.dataset.kind = kind;
    pad.innerHTML = ART[kind];
    pad.setAttribute('aria-label', kind === 'tilt' ? 'Tilt steering: tap to set straight' : `Steering ${kind}`);
  }

  // Slider and yoke: wherever the thumb lands is straight ahead. Wheels turn with the thumb round the middle.
  function release() {
    finger = null;
    turned = 0;
    input.slide(0);
    pad.classList.remove('on');
    if (shown === 'slider') { const knob = pad.firstElementChild; if (knob) knob.style.transform = ''; } else if (shown !== 'tilt') turnTo(0);
  }
  function round(e) {
    const r = pad.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
    return Math.hypot(x, y) < 16 ? null : Math.atan2(y, x) * 180 / Math.PI;
  }
  function grab(e) {
    if (shown === 'tilt') { zero = null; return; }
    finger = e.pointerId;
    pad.setPointerCapture?.(finger);
    pad.classList.add('on');
    from = shown === 'wheel' || shown === 'helm' ? round(e) : e.clientX;
  }
  pad.addEventListener('pointerdown', (e) => { e.preventDefault(); grab(e); });
  pad.addEventListener('pointermove', (e) => {
    if (e.pointerId !== finger) return;
    if (shown === 'wheel' || shown === 'helm') {
      const now = round(e);
      if (now !== null && from !== null) turned = Math.max(-LOCK, Math.min(LOCK, turned + ((now - from + 540) % 360 - 180)));
      from = now;
      turnTo(turned);
      return input.slide(-turned / LOCK);
    }
    const dx = e.clientX - from, amount = past(dx, DEAD, FULL);
    if (shown === 'slider') pad.firstElementChild.style.transform = `translateX(${Math.max(-FULL, Math.min(FULL, dx))}px)`;
    else turnTo(amount * 60);
    input.slide(-Math.sign(amount) * Math.abs(amount) ** 1.5);
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(type, (e) => { if (e.pointerId === finger) release(); });
  addEventListener('blur', release);

  // Tilt: straight is however the device is held when it starts, or when the tilt button is tapped.
  function motion(e) {
    if (e.beta === null || e.gamma === null) return;
    const held = screen.orientation?.angle ?? window.orientation ?? 0;
    const degrees = lean(e.beta, e.gamma, held);
    if (zero === null || held !== angle) { zero = degrees; smooth = 0; angle = held; }
    smooth += (past(degrees - zero, LEAN_DEAD, LEAN_FULL) - smooth) * 0.35;
    if (!live) { live = true; render(); }
    if (shown === 'tilt') turnTo(degrees - zero);
    input.tilt(Math.abs(smooth) < 0.02 ? 0 : -smooth);
  }
  // iPads and iPhones only hand over motion data when asked from a tap.
  async function listen() {
    try {
      const ask = window.DeviceOrientationEvent?.requestPermission;
      if (ask && await ask.call(window.DeviceOrientationEvent) !== 'granted') return false;
    } catch { return false; }
    zero = null;
    window.addEventListener('deviceorientation', motion);
    return true;
  }
  function stop() {
    window.removeEventListener('deviceorientation', motion);
    live = false;
    input.tilt(0);
  }

  function pick(next) {
    choice = next;
    keep(next);
    release();
    if (next !== 'tilt') stop();
    document.body.classList.toggle('arrows', next === 'arrows');
    list.querySelectorAll('button').forEach((b) => b.classList.toggle('lit', b.dataset.steer === next));
    render();
  }
  for (const name of Object.keys(NAMES)) {
    const b = Object.assign(document.createElement('button'), { className: 'btn', innerHTML: ART[name === 'slider' ? 'tilt' : name] });
    if (name === 'slider') b.innerHTML = svg('<rect x="-46" y="-17" width="92" height="34" rx="17" fill="#0F172A" stroke="#fff" stroke-width="4"/><circle r="13" fill="#00F2FE"/>');
    b.dataset.steer = name;
    b.append(NAMES[name]);
    b.addEventListener('click', async () => {
      if (name === 'tilt' && !await listen()) { b.lastChild.textContent = 'NOT ALLOWED'; return; }
      pick(name);
      sheet.hidden = true;
    });
    list.append(b);
  }
  open.innerHTML = ART.wheel;
  open.addEventListener('click', () => { sheet.hidden = false; });
  sheet.querySelector('[data-close]').addEventListener('click', () => { sheet.hidden = true; });

  const saved = read();
  pick(NAMES[saved] ? saved : 'slider');
  if (choice === 'tilt') {   // left on last time
    if (window.DeviceOrientationEvent?.requestPermission) window.addEventListener('click', listen, { once: true });
    else listen();
  }

  return {
    sheet,
    grab,   // a thumb that called the control to it (controls/Layout.js)
    // Which vehicle is being steered: 'wheel' (land), 'yoke' (flying), 'helm' (boat) or 'foot'.
    craft(next) { if (next !== craft) { craft = next; render(); } },
    reset() { pick('slider'); },
  };
}
