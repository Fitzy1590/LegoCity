// Points for breaking things: the bigger the target, the more. The total sits beside the coins and
// is remembered between visits. No pop-ups over the game.
const KEY = 'legocity-points';
let total = 0;
try { total = Number(localStorage.getItem(KEY)) || 0; } catch { /* storage blocked: start from nothing */ }

let label = null;
function show() {
  label ||= document.getElementById('points');
  if (label) label.textContent = `★ ${total.toLocaleString('en-AU')}`;
}
show();

export function score(points) {
  total += points;
  try { localStorage.setItem(KEY, total); } catch { /* not remembered, still counted */ }
  show();
}

// A building or prop, from the box it stands on: 10 for something small, up to 500 for a tower.
export const worth = (c) => Math.max(10, Math.min(500, Math.round((c.maxX - c.minX) * (c.maxZ - c.minZ) * Math.max(4, c.top || 0) / 100) * 10));
