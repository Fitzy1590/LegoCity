// Comic popups (CRASH!, POW!, AIR!) as DOM elements over the canvas. Auto-removed.
const STYLE = `
.comic { position: fixed; left: 50%; top: 32%; transform: translate(-50%, -50%) scale(0.4); pointer-events: none;
  padding: 72px 64px; white-space: nowrap; font: 900 72px/1 system-ui, sans-serif; color: #F2CD37; -webkit-text-stroke: 4px #1B1D22; paint-order: stroke fill;
  text-shadow: 0 6px 0 #1B1D22; animation: comic-pop 0.9s ease-out forwards; z-index: 5; }
@keyframes comic-pop {
  0% { transform: translate(-50%, -50%) scale(0.4) rotate(-6deg); opacity: 0; }
  20% { transform: translate(-50%, -50%) scale(1.15) rotate(-6deg); opacity: 1; }
  80% { transform: translate(-50%, -50%) scale(1) rotate(-6deg); opacity: 1; }
  100% { transform: translate(-50%, -50%) scale(1) rotate(-6deg); opacity: 0; }
}`;

// Spiky comic starburst behind the word, as in the mock screenshots.
function burstSvg(fill) {
  const pts = [];
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2, r = i % 2 ? 62 : 96;
    pts.push(`${(100 + Math.cos(a) * r).toFixed(1)},${(100 + Math.sin(a) * r).toFixed(1)}`);
  }
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" preserveAspectRatio="none"><polygon points="${pts.join(' ')}" fill="${fill}" stroke="#C91A09" stroke-width="7" stroke-linejoin="round"/></svg>`)}`;
}

let styled = false;
const WORDS = { crash: ['CRASH!', 'KABOOM!', 'POW!'], air: ['AIR!'], win: ['WINNER!'] };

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
  el.style.color = kind === 'air' ? '#ffffff' : '#C91A09';
  el.style.background = `url("${burstSvg(kind === 'air' ? '#0055BF' : '#F2CD37')}") center / 100% 100% no-repeat`;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 950);
}
