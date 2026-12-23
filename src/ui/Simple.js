// The child's screens: the menu, the game modes and the garage each open with a few big favourites.
// Everything else waits behind a MORE button that a grown-up holds down. Each screen goes back to
// simple when it closes.
const MENU = ['to-friend', 'to-garage', 'play', 'to-map', 'to-walk', 'stunt'];
const MODES = ['FIRE', 'POLICE', 'RUBBISH', 'BUS', 'BIG AIR', 'KART RACE', 'TRAIN', 'ZOO'];
const CARS = ['red', 'fire', 'police', 'monster', 'digger', 'heli'];   // until the child has driven six
const KEY = 'legocity.recent', HOLD = 900;

const CSS = `
#settings:not(.all) #side > :not(${MENU.map((id) => `#${id}`).join()}, .more) { display: none; }
#settings:not(.all) #side { grid-template-columns: repeat(3, min(110px, 27vw)); }
#settings:not(.all) #side > button:not(.more) { width: 100%; height: min(110px, 27vw); }
#play-sheet:not(.all) #play-list > :not(${MODES.map((n) => `[aria-label="${n}"]`).join()}, #invite) { display: none; }
#garage:not(.all) .tabs, #garage:not(.all) [data-list]:not([data-list="fav"]), #garage:not(.all) .parts, #garage.all [data-list="fav"] { display: none !important; }
#garage [data-list="fav"] { grid-template-columns: repeat(3, 1fr); grid-auto-rows: 88px; max-width: 360px; }
button.more { min-height: 48px; padding: 0 20px; border: 3px solid #fff; border-radius: 16px; background: #334155; color: #fff; font: 800 14px/1 system-ui, sans-serif; touch-action: none; flex-shrink: 0; }
#side button.more { grid-column: 1 / -1; width: auto; height: 48px; justify-self: center; font-size: 14px; }
#settings.all .more, #play-sheet.all .more, #garage.all .more { display: none; }
button.more.holding { background: #00B8C4; color: #0F172A; transition: background ${HOLD}ms linear; }
/* The long lists scroll inside their own box, so BACK and MORE never lie over a button. */
#settings > #side, #play-sheet > #play-list { flex: 0 1 auto; min-height: 0; overflow-y: auto; overscroll-behavior: contain; touch-action: pan-y; align-content: start; }
@media (orientation: landscape) and (max-height: 520px) {
  #settings:not(.all) #side { grid-template-columns: repeat(6, min(96px, 13vw)); gap: 10px; }
  #settings:not(.all) #side > button:not(.more) { height: min(96px, 13vw); }
  #play-sheet:not(.all) #play-list { grid-template-columns: repeat(3, 130px); }
  #garage [data-list="fav"] { grid-auto-rows: 62px; gap: 6px; }
  #settings:not(.all) #side > button::after { font-size: 11px; }
}
@media (max-height: 360px) {
  #play-sheet:not(.all) { gap: 6px; padding: 8px; }
  #play-sheet:not(.all) button.tile { height: 80px; }
  #play-sheet:not(.all) button.tile img { height: 54px; }
}
`;

// MORE opens the rest of a screen only when held. A controller or keyboard press opens it at once.
function more(screen) {
  const b = Object.assign(document.createElement('button'), { className: 'more', textContent: 'MORE (hold)' });
  let timer = 0;
  const open = () => { screen.classList.add('all'); };
  const stop = () => { clearTimeout(timer); b.classList.remove('holding'); };
  b.addEventListener('pointerdown', () => { b.classList.add('holding'); timer = setTimeout(open, HOLD); });
  for (const type of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(type, stop);
  b.addEventListener('click', (e) => { e.stopPropagation(); if (!e.detail) open(); });   // stays on the screen
  new MutationObserver(() => { if (screen.hidden) { stop(); screen.classList.remove('all'); } })
    .observe(screen, { attributes: true, attributeFilter: ['hidden'] });
  return b;
}

export function createSimple(picture) {
  document.head.append(Object.assign(document.createElement('style'), { textContent: CSS }));
  const $ = (id) => document.getElementById(id);
  $('side').append(more($('settings')));
  $('play-list').after(more($('play-sheet')));

  const garage = $('garage');
  const list = Object.assign(document.createElement('div'), { className: 'cars' });
  list.dataset.list = 'fav';
  const blocks = garage.querySelector('.blocks');
  blocks.before(list, more(garage));
  let recent = [];
  try { recent = [JSON.parse(localStorage.getItem(KEY))].flat().filter((c) => typeof c === 'string'); } catch { /* none yet */ }
  const source = (car) => [...garage.querySelectorAll('[data-car]')].find((b) => b.dataset.car === car && !list.contains(b));
  function fill() {
    const cars = [...new Set([...recent, ...CARS])].filter(source).slice(0, 6);
    list.replaceChildren(...cars.map((car) => {
      const b = source(car).cloneNode(false);
      b.classList.add('pic');
      const img = new Image();
      img.alt = '';
      picture(img, `./assets/thumbs/${car}.webp`);
      b.append(img);
      return b;
    }));
  }
  fill();
  // Driving off remembers the vehicle; the list is redrawn for next time, never under a finger.
  garage.addEventListener('click', (e) => {
    if (!e.target.closest('[data-drive]')) return;
    const car = garage.querySelector('[data-car].picked')?.dataset.car;
    if (!car) return;
    recent = [car, ...recent.filter((c) => c !== car)].slice(0, 6);
    try { localStorage.setItem(KEY, JSON.stringify(recent)); } catch { /* private mode */ }
    fill();
  });
}
