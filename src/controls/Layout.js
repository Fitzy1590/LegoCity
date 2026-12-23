// Where the on-screen controls sit: their size, which side GO is on, and whether they come to
// your thumb. Picked under CONTROLS in the menu and kept on the device.

const KEY = 'legocity.layout';
const SIZES = [['NORMAL', 1], ['BIG', 1.2], ['HUGE', 1.4]];
const REACH = 0.35;   // thumbs only call the controls below this fraction of the screen height

const CSS = `
body.swap #zoo { left: auto !important; right: 16px; }
.pad.steer { transform-origin: left bottom; }
.pad.drivepad { transform-origin: right bottom; }
body.swap .pad.steer { left: auto; right: max(12px, env(safe-area-inset-right)); transform-origin: right bottom; }
body.swap .pad.drivepad { right: auto; left: max(12px, env(safe-area-inset-left)); transform-origin: left bottom; direction: rtl; }
@media (min-width: 700px) and (min-height: 600px) {
  body.swap .pad.steer { left: auto; right: calc(env(safe-area-inset-right) + 32px); }
  body.swap .pad.drivepad { right: auto; left: calc(env(safe-area-inset-left) + 32px); }
}
#steering #layout { display: grid; grid-template-columns: repeat(3, 108px); gap: 10px; }
#layout button { height: 96px; border-radius: 20px; background: #334155; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; font-size: 13px; }
#layout button.lit { background: #00B8C4; color: #0F172A; }
#layout svg { width: 56px; height: 44px; }
@media (orientation: landscape) and (max-height: 520px) { #steering { gap: 8px; padding: 8px; } #steering div button { height: 92px; } #steering #layout { grid-template-columns: repeat(3, 132px); } #layout button { height: 84px; } }
`;

const svg = (body) => `<svg viewBox="0 0 56 44" aria-hidden="true">${body}</svg>`;
const ART = {
  size: svg('<circle cx="14" cy="28" r="9" fill="#F2CD37"/><circle cx="39" cy="22" r="15" fill="#10B981"/>'),
  swap: svg('<path d="M8 15h36m-9-9 9 9-9 9M48 31H12m9-9-9 9 9 9" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>'),
  follow: svg('<circle cx="24" cy="20" r="15" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="7 5"/><circle cx="33" cy="28" r="10" fill="#F59E0B"/>'),
};

export function createLayout(steering) {
  document.head.append(Object.assign(document.createElement('style'), { textContent: CSS }));
  const $ = (s) => document.querySelector(s);
  const controls = $('#controls'), steer = $('.pad.steer'), drive = $('.pad.drivepad'), slider = $('#steer');
  let set = { size: 0, swap: false, follow: false };
  try { Object.assign(set, JSON.parse(localStorage.getItem(KEY))); } catch { /* private mode */ }

  // Bigger, as far as the screen allows: GO's side first, then steering takes what is left.
  function fit() {
    steer.style.scale = drive.style.scale = '';
    steer.style.translate = drive.style.translate = '';
    const want = SIZES[set.size]?.[1] || 1;
    if (want === 1 || !drive.offsetWidth) return;
    const edge = matchMedia('(min-width: 700px) and (min-height: 600px)').matches ? 80 : 36;
    const room = innerWidth - edge, tall = innerHeight - 100;
    const big = Math.max(1, Math.min(want, (room - steer.offsetWidth) / drive.offsetWidth, tall / drive.offsetHeight));
    drive.style.scale = big;
    steer.style.scale = Math.max(1, Math.min(want, (room - drive.offsetWidth * big) / steer.offsetWidth, tall / steer.offsetHeight));
  }

  // Slide a pad so that `anchor` is under the thumb, without leaving the screen.
  function bring(pad, anchor, x, y) {
    pad.style.translate = '';
    const a = anchor.getBoundingClientRect(), p = pad.getBoundingClientRect();
    if (!a.width) return false;
    const inside = (v, low, high) => Math.max(low, Math.min(high, v));
    const dx = inside(x - a.left - a.width / 2, 4 - p.left, innerWidth - 4 - p.right);
    const dy = inside(y - a.top - a.height / 2, 4 - p.top, innerHeight - 4 - p.bottom);
    pad.style.translate = `${dx}px ${dy}px`;
    return true;
  }
  // Ahead of the input handler (capture), so the button it moves here is pressed by this same touch.
  addEventListener('pointerdown', (e) => {
    if (!set.follow || document.body.classList.contains('custom') || e.pointerType === 'mouse' || (e.target.id !== 'scene' && !e.target.classList?.contains('pad')) || e.clientY < innerHeight * REACH) return;
    if (getComputedStyle(controls).display === 'none') return;   // garage or clean screen
    const left = e.clientX < innerWidth / 2;
    if (left !== set.swap) {
      if (bring(steer, slider.getClientRects().length ? slider : steer, e.clientX, e.clientY) && slider.getClientRects().length) steering.grab(e);
    } else bring(drive, drive.querySelector('[data-action="go"]'), e.clientX, e.clientY);
  }, true);

  const list = Object.assign(document.createElement('div'), { id: 'layout' });
  const tiles = {};
  for (const name of Object.keys(ART)) {
    const b = Object.assign(document.createElement('button'), { className: 'btn', innerHTML: ART[name] });
    b.dataset.layout = name;
    b.append('');
    b.addEventListener('click', () => {
      if (name === 'size') set.size = (set.size + 1) % SIZES.length;
      else set[name] = !set[name];
      apply();
    });
    tiles[name] = b;
    list.append(b);
  }
  steering.sheet.insertBefore(list, steering.sheet.querySelector('[data-close]'));

  function apply() {
    try { localStorage.setItem(KEY, JSON.stringify(set)); } catch { /* private mode */ }
    document.body.classList.toggle('swap', set.swap);
    tiles.size.lastChild.textContent = SIZES[set.size]?.[0] || SIZES[0][0];
    tiles.swap.lastChild.textContent = set.swap ? 'GO ON LEFT' : 'GO ON RIGHT';
    tiles.follow.lastChild.textContent = 'FOLLOW THUMB';
    for (const name of Object.keys(tiles)) tiles[name].classList.toggle('lit', !!set[name]);
    fit();
    dispatchEvent(new Event('controls-moved'));
  }
  // The pads change shape with the screen and with what is being driven.
  addEventListener('resize', fit);
  new ResizeObserver(() => { if (!controls.querySelector('.on')) fit(); }).observe(drive);
  new ResizeObserver(() => { if (!controls.querySelector('.on')) fit(); }).observe(slider);
  apply();

  return { reset() { set = { size: 0, swap: false, follow: false }; apply(); } };
}
