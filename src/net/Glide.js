// Messages arrive 10 to 15 times a second. Easing a fixed fraction towards the newest one surges and
// then slows between them, which reads as stutter. Instead each figure covers what is left at a steady
// pace, over about as long as messages have been taking to arrive.
export function createClock() {
  let at = 0, gap = 0.1, left = 0.1;
  return {
    // A new message: how long the next stretch should take, with a little spare for a late one.
    beat() {
      const now = performance.now(), since = (now - at) / 1000;
      if (since < 0.5) gap += (Math.min(0.25, Math.max(0.05, since)) - gap) * 0.1;
      at = now;
      left = gap * 1.3;
    },
    // The share of the remaining distance to cover in this frame.
    step(dt) {
      const k = Math.min(1, dt / Math.max(dt, left));
      left -= dt;
      return k;
    },
  };
}
