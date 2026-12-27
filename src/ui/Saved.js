// Three saved builds. Tap an empty slot to keep the car as it is now; tap a full one to get it back;
// hold a full one to put today's car in it.
const KEY = 'legocity.slots', HOLD = 1200;

export function createSaved(garage, picture, { get, set }) {
  let slots = [];
  try { slots = [JSON.parse(localStorage.getItem(KEY))].flat(); } catch { /* damaged save: start empty */ }
  const buttons = [...garage.querySelectorAll('[data-slot]')];
  function draw(b) {
    const s = slots[b.dataset.slot];
    if (!s?.car) { b.textContent = '+'; return; }
    const img = new Image();
    img.alt = '';
    picture(img, `./assets/thumbs/${s.car}.webp`);
    b.replaceChildren(img);
    b.style.borderBottomColor = garage.querySelector(`[data-paint="${s.paint}"]`)?.style.backgroundColor || '';
  }
  function save(b) {
    slots[b.dataset.slot] = get();
    try { localStorage.setItem(KEY, JSON.stringify(slots)); } catch { /* private mode */ }
    draw(b);
  }
  buttons.forEach((b) => {
    let timer = 0, held = false;
    const stop = () => clearTimeout(timer);
    b.addEventListener('pointerdown', () => { held = false; timer = setTimeout(() => { held = true; save(b); }, HOLD); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((t) => b.addEventListener(t, stop));
    b.addEventListener('click', () => {
      stop();
      if (held) return;
      if (slots[b.dataset.slot]?.car) set(slots[b.dataset.slot]);
      else save(b);
    });
    draw(b);
  });
}
