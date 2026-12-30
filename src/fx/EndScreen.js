// The end screen every game mode shares: Play again, Choose mode, Free roam.
//
//   import { showEnd } from '../fx/EndScreen.js';
//   showEnd({ title: 'WELL DONE!', count: 5, onAgain, onChoose, onRoam, labels: { again: 'Revisit' } });
//
// Every field is optional. count: a big number under the title. onChoose defaults to the mission
// menu; onRoam defaults to doing nothing more than closing. The game is frozen while it is up
// (main.js checks endOpen()).

const svg = (body) => `<svg viewBox="0 0 48 48" aria-hidden="true">${body}</svg>`;
const CHOICES = [
  ['again', 'Play again', '#287F46', svg('<path d="M38 24a14 14 0 1 1-5-10.7"/><path d="M34 5v10H24"/>')],
  ['choose', 'Choose mode', '#0055BF', svg('<path d="M7 7h14v14H7zM27 7h14v14H27zM7 27h14v14H7zM27 27h14v14H27z"/>')],
  ['roam', 'Free roam', '#B45309', svg('<path d="M6 42V16h13v26M19 42V6h13v36M32 42V22h10v20M3 42h42"/>')],
];
const CSS = `
#end { position: fixed; inset: 0; z-index: 50; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 20px; padding: 16px; background: rgba(15,23,42,.45); text-shadow: 0 3px 12px rgba(0,0,0,.85); color: #fff; font-family: system-ui, sans-serif; text-align: center; touch-action: manipulation; }
#end h1 { margin: 0; font-size: clamp(30px, 8vw, 54px); font-weight: 900; }
#end b { font: 900 clamp(48px, 14vw, 88px)/1 system-ui, sans-serif; color: #F2CD37; }
#end div { display: flex; flex-wrap: wrap; justify-content: center; gap: 16px; }
#end button { width: 132px; height: 128px; border: 0; border-top: 6px solid rgba(255,255,255,.35); border-radius: 20px; color: #fff; font: 800 18px/1.1 system-ui, sans-serif; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; box-shadow: 0 8px 0 rgba(0,0,0,.45); cursor: pointer; }
#end button:active { transform: translateY(5px); box-shadow: 0 3px 0 rgba(0,0,0,.45); }
#end svg { width: 56px; height: 56px; fill: none; stroke: #fff; stroke-width: 4; stroke-linecap: round; stroke-linejoin: round; }
@media (max-width: 460px) { #end div { flex-direction: column; } #end button { width: 240px; height: 88px; flex-direction: row; justify-content: flex-start; padding: 0 20px; gap: 16px; } #end svg { width: 44px; height: 44px; } }
`;
const WAIT = 700;   // ms before a tap counts, so a thumb still on FIRE does not choose

let box = null;
export const endOpen = () => !!box;
export function closeEnd() { box?.remove(); box = null; }

export function showEnd({ title = 'WELL DONE!', count, labels = {}, onAgain, onChoose, onRoam } = {}) {
  closeEnd();
  if (!document.getElementById('end-style')) {
    const style = Object.assign(document.createElement('style'), { id: 'end-style', textContent: CSS });
    document.head.append(style);
  }
  const act = { again: onAgain, choose: onChoose || (() => document.getElementById('play')?.click()), roam: onRoam };
  box = Object.assign(document.createElement('div'), { id: 'end' });
  box.setAttribute('role', 'dialog');
  box.append(Object.assign(document.createElement('h1'), { textContent: title }));
  if (count !== undefined) box.append(Object.assign(document.createElement('b'), { textContent: count }));
  const row = document.createElement('div');
  const born = performance.now();
  for (const [id, name, color, icon] of CHOICES) {
    const button = document.createElement('button');
    button.dataset.end = id;
    button.style.background = color;
    button.innerHTML = icon;
    button.append(labels[id] || name);
    button.addEventListener('click', () => {
      if (performance.now() - born < WAIT) return;
      closeEnd();
      act[id]?.();
    });
    row.append(button);
  }
  box.append(row);
  document.body.append(box);
  dispatchEvent(new Event('celebrate'));   // fireworks behind it (main.js)
}
