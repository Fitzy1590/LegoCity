// Game controllers (Xbox, DualShock, DualSense, MFi), keyboard menus, mouse/finger driving,
// and the clean screen (no on-screen buttons, just the menu button).
// Controllers press the same keys a keyboard would, so every mode gets them for free.

const KEY = 'legocity.clean';
const DEAD = 0.45;
// Standard mapping button number -> keys held while driving or walking.
const HOLD = {
  0: ['Space', 'KeyE'],          // A / cross: vehicle action, feed
  1: ['KeyH'], 4: ['KeyH'],      // B / circle, L1: horn
  2: ['KeyF'],                   // X / square: missile, sword, pat
  3: ['KeyX'],                   // Y / triangle: eject from a plane, then parachute
  5: ['ShiftLeft'],              // R1: boost
  6: ['KeyS'], 7: ['KeyW'],      // L2 reverse, R2 go
  12: ['KeyW'], 13: ['KeyS'], 14: ['KeyA'], 15: ['KeyD'],
};
const NAV = {
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right', Enter: 'ok', Space: 'ok', Escape: 'back',
};
const CSS = `
#menu { width: 50px; height: 50px; border-radius: 14px; font-size: 22px; }
#clean::after { content: "NO BUTTONS"; font-size: 12px; } #clean.lit { background: #00B8C4; }
body.nohud :is(#controls, #left, #gold, #mission, #dog-hud, #kart-hud) { display: none !important; }
body.padded #zoo { display: none !important; }
body.padnav :is(button, a, input, canvas):focus { outline: 3px solid #00F2FE !important; outline-offset: 3px; }
body.padnav :is(button, a):focus { transform: scale(1.05); }
`;

export function createPad(input) {
  document.head.append(Object.assign(document.createElement('style'), { textContent: CSS }));
  const $ = (s) => document.querySelector(s);
  const canvas = $('#scene'), garage = $('#garage');
  const toggle = $('#clean');
  let manual = localStorage.getItem(KEY) === '1', auto = false;
  const held = new Set();      // keys this file is holding down
  const fingers = new Map();   // pointerId -> { x, y }
  let before = [], locked = new Set(), polling = false, repeat = 0;

  function paint() {
    const clean = manual || auto;
    document.body.classList.toggle('nohud', clean);
    document.body.classList.toggle('padded', auto);
    toggle.classList.toggle('lit', clean);
    toggle.setAttribute('aria-pressed', clean);
  }
  toggle.addEventListener('click', () => {
    manual = !(manual || auto);
    auto = false;
    localStorage.setItem(KEY, manual ? '1' : '0');
    paint();
  });

  // The open menu or full-screen picker, or null while playing.
  function overlay() {
    let el = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
    while (el && el.parentElement !== document.body) el = el.parentElement;
    if (el && el !== canvas && el.id !== 'rain-tint' && el.querySelector('button')) return el;
    return garage.hidden ? null : garage;
  }

  const items = (root) => [...root.querySelectorAll('button, a[href], input, canvas[tabindex]'), ...(root === garage ? [$('#menu')] : [])]
    .filter((el) => el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden');
  const centre = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  function focus(el) {
    document.body.classList.add('padnav');
    el?.focus({ preventScroll: true });
    el?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  function menu(root, move) {
    const list = items(root);
    const at = list.includes(document.activeElement) ? document.activeElement : null;
    const start = list.find((el) => el.matches('[data-drive]')) || list[0];
    if (move === 'back') {
      const close = list.find((el) => el.matches('[data-close]')) || (root === garage && $('[data-drive]'));
      return close?.click();
    }
    if (!at) return focus(start);
    // A map takes the arrows and the button for itself, to walk between its places.
    if (at.padMove) {
      if (move === 'ok') return at.padPick();
      if (at.padMove(move)) return;
    }
    if (move === 'ok') {
      at.click();
      // Opening the garage's MAP tab goes straight onto the map.
      if (at.dataset.tab === 'map') focus(document.querySelector('#travel canvas'));
      return;
    }
    if (at.type === 'range' && (move === 'left' || move === 'right')) {
      at[move === 'left' ? 'stepDown' : 'stepUp'](5);
      return at.dispatchEvent(new Event('input', { bubbles: true }));
    }
    const [x, y] = centre(at), flat = move === 'left' || move === 'right';
    const sign = move === 'left' || move === 'up' ? -1 : 1;
    let best = null, score = Infinity;
    for (const el of list) {
      const [ex, ey] = centre(el);
      const along = ((flat ? ex - x : ey - y)) * sign, across = Math.abs(flat ? ey - y : ex - x);
      if (el !== at && along > 4 && along + across * 2.5 < score) { best = el; score = along + across * 2.5; }
    }
    if (best) focus(best);
  }

  // Buttons that fire once per press while playing.
  const openMenu = () => $('#menu').click();
  const view = () => $('#to-view').click();
  const walk = () => $(document.body.classList.contains('walking') ? '#walk' : '#to-walk').click();

  const send = (type, code) => document.body.dispatchEvent(new KeyboardEvent(type, { code, bubbles: true }));
  function hold(want) {
    for (const code of held) if (!want.has(code)) { held.delete(code); send('keyup', code); }
    for (const code of want) if (!held.has(code)) { held.add(code); send('keydown', code); }
  }

  function frame(now) {
    const pads = [...(navigator.getGamepads?.() || [])].filter(Boolean);
    const down = [], want = new Set();
    let x = 0, y = 0;
    for (const p of pads) {
      p.buttons.forEach((b, i) => { if (b.pressed || b.value > 0.3) down[i] = true; });
      if (Math.abs(p.axes[0] || 0) > Math.abs(x)) x = p.axes[0];
      if (Math.abs(p.axes[1] || 0) > Math.abs(y)) y = p.axes[1];
    }
    const hit = (i) => down[i] && !before[i];
    const root = pads.length || fingers.size ? overlay() : null;
    // The stick steers by how far it is pushed.
    const push = root ? 0 : Math.max(0, Math.abs(x) - 0.15) / 0.85;
    input.stick(push && -Math.sign(x) * Math.min(1, push) ** 1.5);
    const turn = pads.map((p) => p.axes[2] || 0).find((v) => Math.abs(v) > 0.25);
    if (root === garage && turn) dispatchEvent(new CustomEvent('garage-stick', { detail: turn }));
    if (root) {
      down.forEach((v, i) => { if (v) locked.add(i); });   // must be let go before it drives
      const move = down[12] || y < -DEAD ? 'up' : down[13] || y > DEAD ? 'down' : down[14] || x < -DEAD ? 'left' : down[15] || x > DEAD ? 'right' : null;
      if (!move) repeat = 0;
      else if (now > repeat) { menu(root, move); repeat = now + (repeat ? 160 : 400); }
      if (hit(0)) menu(root, 'ok');
      if (hit(1)) menu(root, 'back');
      if (hit(9) && root.id === 'settings') menu(root, 'back');
    } else {
      for (const i of locked) if (!down[i]) locked.delete(i);
      down.forEach((v, i) => { if (v && !locked.has(i)) HOLD[i]?.forEach((c) => want.add(c)); });
      if (y < -0.7) want.add('KeyW');
      if (y > 0.7) want.add('KeyS');
      for (const f of fingers.values()) {
        want.add(f.y > innerHeight * 0.8 ? 'KeyS' : 'KeyW');
        if (f.x < innerWidth / 3) want.add('KeyA');
        if (f.x > innerWidth * 2 / 3) want.add('KeyD');
      }
      if (hit(9)) openMenu();
      // Building bricks: the view button looks round, and Y only takes a brick off.
      const bricking = document.body.classList.contains('bricking');
      if (hit(8)) bricking ? send('keydown', 'KeyV') : view();
      // In a flying plane, or on the way down, triangle is EJECT / PARACHUTE only.
      if (hit(3) && !bricking && $('#eject')?.hidden !== false && !document.body.classList.contains('ejecting')) walk();
    }
    hold(want);
    before = down;
    polling = pads.length > 0 || fingers.size > 0 || held.size > 0;
    if (polling) requestAnimationFrame(frame);
  }
  function poll() { if (!polling) { polling = true; requestAnimationFrame(frame); } }

  // Browsers only report a controller after a button on it is pressed.
  addEventListener('gamepadconnected', () => { auto = true; paint(); poll(); });
  addEventListener('gamepaddisconnected', () => {
    if ([...navigator.getGamepads()].some(Boolean)) return;
    auto = false;
    input.stick(0);
    paint();
  });

  // Keyboard: arrows and Enter walk the menus; Esc menu, V view, G get out or in.
  addEventListener('keydown', (e) => {
    if (!e.isTrusted || e.ctrlKey || e.metaKey || e.altKey) return;
    const root = overlay(), move = NAV[e.code];
    if (root && move) {
      e.preventDefault();
      e.stopImmediatePropagation();
      menu(root, move);
    } else if (!root && !e.repeat) {
      if (e.code === 'Escape') openMenu();
      if (document.body.classList.contains('bricking')) return;   // building has its own keys
      if (e.code === 'KeyV') view();
      if (e.code === 'KeyG') walk();
    }
  }, true);
  addEventListener('pointerdown', () => document.body.classList.remove('padnav'), true);

  // Clean screen: hold the picture to drive (sides steer, bottom reverses). The right mouse
  // button is left for looking around (controls/Pan.js).
  canvas.addEventListener('pointerdown', (e) => {
    if (!(manual || auto) || e.button === 2 || overlay() || document.body.classList.contains('bricking')) return;
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    poll();
  });
  addEventListener('pointermove', (e) => { const f = fingers.get(e.pointerId); if (f) Object.assign(f, { x: e.clientX, y: e.clientY }); });
  for (const type of ['pointerup', 'pointercancel']) addEventListener(type, (e) => fingers.delete(e.pointerId));
  addEventListener('blur', () => { fingers.clear(); held.clear(); });

  paint();
}
