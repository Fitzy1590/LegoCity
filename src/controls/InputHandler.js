// Touch buttons and keyboard map to one shared input state.
// createInput(target) returns { state, on(event, fn), dispose() }.
// state: { left, right, go, back, horn, boost } booleans.

const KEY_MAP = {
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
  KeyW: 'go', ArrowUp: 'go',
  KeyS: 'back', ArrowDown: 'back',
  KeyH: 'horn', Space: 'horn',
  KeyE: 'action', Enter: 'action',
  KeyF: 'missile',
  ShiftLeft: 'boost', ShiftRight: 'boost',
};

const BUTTONS = ['go', 'back', 'left', 'right', 'horn', 'boost', 'action', 'missile'];

export function createInput(target = document) {
  const state = { left: false, right: false, go: false, back: false, horn: false, boost: false, action: false, missile: false };
  const listeners = new Map();

  function emit(name, value) {
    const fns = listeners.get(name);
    if (fns) fns.forEach((fn) => fn(value, state));
  }

  function set(action, value) {
    if (state[action] === value) return;
    state[action] = value;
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

  // Touch and mouse buttons: elements with data-action="go|left|right|horn".
  const pressHandlers = [];
  BUTTONS.forEach((action) => {
    const el = target.querySelector?.(`[data-action="${action}"]`);
    if (!el) return;
    const down = (e) => { e.preventDefault(); set(action, true); };
    const up = () => set(action, false);
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointerleave', up);
    el.addEventListener('pointercancel', up);
    pressHandlers.push([el, down, up]);
  });

  return {
    state,
    on(name, fn) {
      if (!listeners.has(name)) listeners.set(name, new Set());
      listeners.get(name).add(fn);
      return () => listeners.get(name).delete(fn);
    },
    dispose() {
      window.removeEventListener('keydown', keyDown);
      window.removeEventListener('keyup', keyUp);
      pressHandlers.forEach(([el, down, up]) => {
        el.removeEventListener('pointerdown', down);
        el.removeEventListener('pointerup', up);
        el.removeEventListener('pointerleave', up);
        el.removeEventListener('pointercancel', up);
      });
      listeners.clear();
    },
  };
}
