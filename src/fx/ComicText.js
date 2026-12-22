// Comic popups (CRASH!, POW!, AIR!) as DOM elements over the canvas. Auto-removed.
const STYLE = `
.comic { position: fixed; left: 50%; top: 32%; transform: translate(-50%, -50%) scale(0.4); pointer-events: none;
  font: 900 64px/1 system-ui, sans-serif; color: #F2CD37; -webkit-text-stroke: 4px #1B1D22; paint-order: stroke fill;
  text-shadow: 0 6px 0 #1B1D22; animation: comic-pop 0.9s ease-out forwards; z-index: 5; }
@keyframes comic-pop {
  0% { transform: translate(-50%, -50%) scale(0.4) rotate(-6deg); opacity: 0; }
  20% { transform: translate(-50%, -50%) scale(1.15) rotate(-6deg); opacity: 1; }
  80% { transform: translate(-50%, -50%) scale(1) rotate(-6deg); opacity: 1; }
  100% { transform: translate(-50%, -50%) scale(1) rotate(-6deg); opacity: 0; }
}`;

let styled = false;
const WORDS = { crash: ['CRASH!', 'KABOOM!', 'POW!'], air: ['AIR!'] };

export function showComic(kind) {
  if (!styled) {
    const s = document.createElement('style');
    s.textContent = STYLE;
    document.head.appendChild(s);
    styled = true;
  }
  const list = WORDS[kind] || WORDS.crash;
  const el = document.createElement('div');
  el.className = 'comic';
  el.textContent = list[Math.floor(Math.random() * list.length)];
  el.style.color = kind === 'air' ? '#10B981' : '#F2CD37';
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 950);
}
