// MOVE BUTTONS: drag any on-screen button where you like and size it with - and +.
// Kept on this device, separately for upright and sideways.

const KEY = 'legocity.placed';
const ITEMS = '#menu, #steer, #swing, #view, #walk, #gold, #controls [data-action]';
const clamp = (v, low, high) => Math.max(low, Math.min(high, v));

const CSS = `
body.editing #controls { display: block !important; }
body.editing #left { display: flex !important; }
body.editing #gold { display: flex !important; }
body.editing #controls [data-action="missile"] { visibility: visible !important; display: block !important; }
body.editing #swing { display: block !important; }
body.editing:not(.arrows) .pad.steer button.arrow { display: none; }
body.editing :is(${ITEMS}) { outline: 3px dashed #00F2FE; outline-offset: 3px; touch-action: none; pointer-events: auto; animation: none !important; }
body.editing .picked-item { outline: 5px solid #F59E0B !important; }
#editor { position: fixed; top: max(10px, env(safe-area-inset-top)); left: 50%; transform: translateX(-50%); z-index: 30; display: flex; gap: 8px; padding: 8px; border-radius: 16px; background: rgba(15,23,42,.94); }
#editor[hidden] { display: none; }
#editor button { min-width: 56px; height: 48px; border-radius: 12px; background: #334155; font-size: 15px; padding: 0 10px; }
#editor button[data-edit="smaller"], #editor button[data-edit="bigger"] { font-size: 28px; }
#editor button[data-edit="done"] { background: #10B981; color: #0F172A; }
`;

export function createEditor(sheet) {
  document.head.append(Object.assign(document.createElement('style'), { textContent: CSS }));
  const $ = (s) => document.querySelector(s);
  let placed = { tall: {}, wide: {} };
  try { Object.assign(placed, JSON.parse(localStorage.getItem(KEY))); } catch { /* private mode */ }
  let on = false, picked = null, drag = null, queued = false;

  const way = () => placed[innerHeight > innerWidth ? 'tall' : 'wide'];
  const nameOf = (el) => el.id || el.dataset.action;
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(placed)); } catch { /* private mode */ } };

  // Each kept button: its middle as a share of the screen, and its size against the usual one.
  function place(el) {
    const at = way()[nameOf(el)];
    el.style.translate = el.style.scale = '';
    if (!at || !el.getClientRects().length) return;
    const outer = parseFloat(el.closest('.pad')?.style.scale) || 1;   // the CONTROLS size setting
    el.style.scale = at.s / outer;
    const r = el.getBoundingClientRect();
    const x = clamp(at.x * innerWidth, r.width / 2, innerWidth - r.width / 2);
    const y = clamp(at.y * innerHeight, r.height / 2, innerHeight - r.height / 2);
    el.style.translate = `${(x - r.left - r.width / 2) / outer}px ${(y - r.top - r.height / 2) / outer}px`;
  }
  function apply() {
    queued = false;
    document.body.classList.toggle('custom', Object.keys(way()).length > 0);
    document.querySelectorAll(ITEMS).forEach(place);
  }
  const later = () => { if (!queued) { queued = true; requestAnimationFrame(apply); } };

  function keepPlace(el, x, y, s) {
    way()[nameOf(el)] = { x: x / innerWidth, y: y / innerHeight, s };
    document.body.classList.add('custom');
    place(el);
  }
  const middle = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  const sizeOf = (el) => way()[nameOf(el)]?.s ?? (parseFloat(el.closest('.pad')?.style.scale) || 1);
  function pick(el) {
    picked?.classList.remove('picked-item');
    picked = el;
    picked?.classList.add('picked-item');
  }

  const bar = Object.assign(document.createElement('div'), { id: 'editor', hidden: true });
  for (const [id, label, name] of [['smaller', '−', 'Smaller'], ['bigger', '+', 'Bigger'], ['reset', 'RESET', 'Reset layout'], ['done', 'DONE', 'Done']]) {
    const b = Object.assign(document.createElement('button'), { className: 'btn', textContent: label });
    b.dataset.edit = id;
    b.setAttribute('aria-label', name);
    bar.append(b);
  }
  document.body.append(bar);

  function close() {
    on = false;
    drag = null;
    pick(null);
    bar.hidden = true;
    document.body.classList.remove('editing');
    save();
    later();
  }
  function reset() {
    placed = { tall: {}, wide: {} };
    save();
    apply();
  }
  bar.addEventListener('click', (e) => {
    const what = e.target.closest('button')?.dataset.edit;
    if (what === 'done') close();
    if (what === 'reset') { pick(null); reset(); }
    if (picked && (what === 'smaller' || what === 'bigger')) {
      const smallest = 44 / (picked.offsetWidth || 44);   // never below a fingertip
      const s = clamp(sizeOf(picked) * (what === 'bigger' ? 1.15 : 1 / 1.15), Math.min(1, smallest), 2.5);
      keepPlace(picked, ...middle(picked), s);
      save();
    }
  });

  // While editing, a touch on a button drags it, and does nothing else.
  const item = (e) => on && e.target.closest?.(ITEMS);
  const swallow = (e) => { e.preventDefault(); e.stopImmediatePropagation(); };
  addEventListener('pointerdown', (e) => {
    const el = item(e);
    if (!el) return;
    swallow(e);
    pick(el);
    const [x, y] = middle(el);
    drag = { el, id: e.pointerId, dx: x - e.clientX, dy: y - e.clientY, s: sizeOf(el) };
  }, true);
  addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    swallow(e);
    keepPlace(drag.el, e.clientX + drag.dx, e.clientY + drag.dy, drag.s);
  }, true);
  for (const type of ['pointerup', 'pointercancel']) addEventListener(type, (e) => {
    if (drag && e.pointerId === drag.id) { drag = null; save(); }
  }, true);
  addEventListener('click', (e) => { if (item(e)) swallow(e); }, true);

  const open = Object.assign(document.createElement('button'), { className: 'btn wide-btn', textContent: 'MOVE BUTTONS' });
  open.id = 'move-buttons';
  open.addEventListener('click', () => {
    sheet.hidden = true;
    if (!$('#garage').hidden) $('[data-drive]').click();
    on = true;
    bar.hidden = false;
    document.body.classList.add('editing');
    later();
  });
  sheet.insertBefore(open, sheet.querySelector('[data-close]'));

  // Buttons come and go with the vehicle and the screen; put them back each time.
  addEventListener('resize', later);
  addEventListener('controls-moved', later);
  const watch = new MutationObserver(later);
  for (const el of [document.body, $('#controls')]) watch.observe(el, { attributes: true, attributeFilter: ['class'] });
  const sized = new ResizeObserver(later);
  document.querySelectorAll(ITEMS).forEach((el) => sized.observe(el));
  apply();

  return { get on() { return on; }, reset, close };
}
