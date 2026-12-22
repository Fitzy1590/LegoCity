// Touch buttons and keyboard map to one shared input state.
// createInput(target) returns { state, on(event, fn), dispose() }.
// state: { left, right, go, back, horn, boost } booleans, and turn: -1 (full right) to 1 (full left).
// Steer by turn, not left/right: the slider and a controller stick give the values in between.
// turn eases in and is gentled at speed by ease(), which the game calls every frame.

const KEY_MAP = {
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
  KeyW: 'go', ArrowUp: 'go',
  KeyS: 'back', ArrowDown: 'back',
  KeyH: 'horn', Space: 'action',
  KeyE: 'action', Enter: 'action',
  KeyF: 'missile',
  ShiftLeft: 'boost', ShiftRight: 'boost',
};

const BUTTONS = ['go', 'back', 'left', 'right', 'horn', 'boost', 'action', 'missile'];

export function createInput(target = document) {
  const state = { left: false, right: false, go: false, back: false, horn: false, boost: false, action: false, missile: false, turn: 0 };
  const listeners = new Map();

  function emit(name, value) {
    const fns = listeners.get(name);
    if (fns) fns.forEach((fn) => fn(value, state));
  }

  let slide = 0, stick = 0;   // analogue steering from the touch slider and a controller stick
  let wanted = 0, eased = 0;
  function steering() { wanted = slide || stick || (state.left ? 1 : 0) - (state.right ? 1 : 0); }
  const GENTLE = 0.75;                 // full lock, against the old sharp turn
  const FAST = 0.2, FROM = 18, TO = 34;   // up to a fifth less again between these speeds
  function ease(dt, speed = 0) {
    const rate = Math.abs(wanted) > Math.abs(eased) && wanted * eased >= 0 ? 4 : 10;   // in gently, out quickly
    eased += Math.max(-rate * dt, Math.min(rate * dt, wanted - eased));
    const quick = Math.min(1, Math.max(0, (Math.abs(speed) - FROM) / (TO - FROM)));
    state.turn = eased * GENTLE * (1 - FAST * quick);
  }

  function set(action, value) {
    if (state[action] === value) return;
    state[action] = value;
    steering();
    emit(action, value);
    emit('change', state);
  }

  function onKey(e, down) {
    const action = KEY_MAP[e.code];
    if (!action) return;
    e.preventDefault();
    set(action, down);
  }
  const keyDown = (e) => onKey(e, true);
  const keyUp = (e) => onKey(e, false);
  window.addEventListener('keydown', keyDown);
  window.addEventListener('keyup', keyUp);

  // Android long-press menus cancel a held button, so there are none.
  window.addEventListener('contextmenu', (e) => e.preventDefault());

  // Touch and mouse buttons: elements with data-action. Every finger is tracked, so a thumb can
  // slide from one button to the next without lifting, and near misses still count.
  const SLACK = 14;   // px around the drawn button that still presses it
  const buttons = BUTTONS.map((action) => [action, target.querySelector?.(`[data-action="${action}"]`)]).filter(([, el]) => el);
  const fingers = new Map();   // pointerId -> action or null
  let tilted = null;
  function under(x, y) {
    let best = null, near = Infinity;
    for (const [action, el] of buttons) {
      const r = el.getBoundingClientRect();
      if (!r.width || getComputedStyle(el).visibility === 'hidden') continue;
      const d = Math.hypot(x - (r.left + r.right) / 2, y - (r.top + r.bottom) / 2) - r.width / 2;
      if (d < SLACK && d < near) { near = d; best = action; }
    }
    return best;
  }
  function refresh() {
    const held = new Set(fingers.values());
    if (tilted) held.add(tilted);
    buttons.forEach(([action, el]) => { set(action, held.has(action)); el.classList.toggle('on', held.has(action)); });
  }
  // The steering slider: wherever the thumb lands is straight ahead, and sliding from there turns,
  // gently for a small move and sharply for a big one. It springs back when the thumb lifts.
  const DEAD = 6, FULL = 70;   // px of thumb travel
  const slider = target.querySelector?.('#steer'), knob = slider?.firstElementChild;
  let thumb = null, from = 0;
  function slideTo(x) {
    const dx = x === null ? 0 : x - from;
    const amount = Math.min(1, Math.max(0, Math.abs(dx) - DEAD) / (FULL - DEAD));
    slide = amount && -Math.sign(dx) * amount ** 1.5;
    steering();
    if (knob) knob.style.transform = `translateX(${Math.max(-FULL, Math.min(FULL, dx))}px)`;
    slider?.classList.toggle('on', x !== null);
  }
  function release() { thumb = null; slideTo(null); }
  function down(e) {
    // Only the screen itself and the pads: menus and the garage keep their own taps.
    if (!e.target.closest?.('#controls, canvas')) return;
    if (slider && e.target.closest('#steer')) {
      e.preventDefault();
      e.target.releasePointerCapture?.(e.pointerId);
      thumb = e.pointerId;
      from = e.clientX;
      slideTo(from);
      return;
    }
    const action = under(e.clientX, e.clientY);
    if (!action) return;
    e.preventDefault();
    e.target.releasePointerCapture?.(e.pointerId);
    fingers.set(e.pointerId, action);
    refresh();
  }
  function move(e) {
    if (e.pointerId === thumb) return slideTo(e.clientX);
    if (!fingers.has(e.pointerId)) return;
    fingers.set(e.pointerId, under(e.clientX, e.clientY));
    refresh();
  }
  function lift(e) {
    if (e.pointerId === thumb) release();
    if (fingers.delete(e.pointerId)) refresh();
  }
  const touches = [['pointerdown', down], ['pointermove', move], ['pointerup', lift], ['pointercancel', lift]];
  touches.forEach(([name, fn]) => window.addEventListener(name, fn));
  window.addEventListener('blur', () => { fingers.clear(); release(); refresh(); });
  // Safari and Chrome: no pinch or double-tap zoom, no scrolling the page from the game.
  ['gesturestart', 'dblclick'].forEach((name) => window.addEventListener(name, (e) => e.preventDefault()));
  window.addEventListener('touchmove', (e) => { if (e.target.closest?.('#controls, canvas')) e.preventDefault(); }, { passive: false });

  // The menu's ARROWS button swaps the slider for the two arrow buttons, remembered on the device.
  const STYLE = 'legocity.steering';
  const swap = target.querySelector?.('#arrows');
  function arrows(on) {
    document.body.classList.toggle('arrows', on);
    swap?.classList.toggle('lit', on);
    swap?.setAttribute('aria-pressed', on);
  }
  let saved = null;
  try { saved = localStorage.getItem(STYLE); } catch { /* private mode */ }
  arrows(saved === 'arrows');
  swap?.addEventListener('click', () => {
    const on = !document.body.classList.contains('arrows');
    release();
    arrows(on);
    try { localStorage.setItem(STYLE, on ? 'arrows' : 'slider'); } catch { /* private mode */ }
  });

  return {
    state,
    ease,
    stick(turn) { if (stick !== turn) { stick = turn; steering(); } },
    steer(turn) { tilted = turn < 0 ? 'left' : turn > 0 ? 'right' : null; refresh(); },
    on(name, fn) {
      if (!listeners.has(name)) listeners.set(name, new Set());
      listeners.get(name).add(fn);
      return () => listeners.get(name).delete(fn);
    },
    dispose() {
      window.removeEventListener('keydown', keyDown);
      window.removeEventListener('keyup', keyUp);
      touches.forEach(([name, fn]) => window.removeEventListener(name, fn));
      listeners.clear();
    },
  };
}
