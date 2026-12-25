// Venice's canals: every other street, both ways. The water is painted on, so cars drive over it
// and never get stuck; boats stay in it.
import { THEMES } from './Layout.js';

const AT = THEMES.find((t) => t.id === 'venice');
const HALF = 9, END = 270;   // room each side of a canal's middle, and where the canals stop
const line = (d) => Math.max(-2, Math.min(2, Math.round(d / 120))) * 120;
export const isCanalLine = (d) => d % 120 === 0 && Math.abs(d) <= 240;
const inTown = (x, z) => Math.abs(x - AT.x) < 360 && Math.abs(z - AT.z) < 360;
export const inCanal = (x, z) => {
  const dx = x - AT.x, dz = z - AT.z;
  return Math.abs(dx) <= END && Math.abs(dz) <= END && (Math.abs(dx - line(dx)) <= 14 || Math.abs(dz - line(dz)) <= 14);
};
// Where the menu button puts you: in a gondola on the middle canal.
export const VENICE_START = { x: AT.x, z: AT.z - 200, heading: 0, punt: true };

// Hold a sailing boat in the canals, turning it along the one it bumps. True while it is in Venice.
export function keepCanal(state, dt) {
  if (!inTown(state.x, state.z)) return false;
  let dx = state.x - AT.x, dz = state.z - AT.z, want = null;
  const u = dx - line(dx), v = dz - line(dz);
  if (Math.abs(u) > HALF && Math.abs(v) > HALF) {
    if (Math.abs(u) < Math.abs(v)) { dx = line(dx) + Math.sign(u) * HALF; want = Math.cos(state.heading) >= 0 ? 0 : Math.PI; }
    else { dz = line(dz) + Math.sign(v) * HALF; want = Math.sin(state.heading) >= 0 ? Math.PI / 2 : -Math.PI / 2; }
  }
  if (Math.abs(dx) > END || Math.abs(dz) > END) {
    want = Math.atan2(-dx, -dz);
    dx = Math.max(-END, Math.min(END, dx));
    dz = Math.max(-END, Math.min(END, dz));
  }
  state.x = AT.x + dx;
  state.z = AT.z + dz;
  if (want !== null) state.heading += Math.atan2(Math.sin(want - state.heading), Math.cos(want - state.heading)) * Math.min(1, dt * 4);
  return true;
}
