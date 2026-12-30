// Three comforts: the screen stays on while playing, bumps are felt on the phone and the
// controller, and an installed game asks the browser not to throw its saves away.
const IDLE = 10 * 60 * 1000;   // put down and forgotten: let the screen sleep again

export function createComfort() {
  let lock = null, asking = false, idle = 0;
  async function wake() {
    clearTimeout(idle);
    idle = setTimeout(() => lock?.release().catch(() => {}), IDLE);
    if (asking || document.hidden || (lock && !lock.released)) return;
    asking = true;
    try { lock = await navigator.wakeLock?.request('screen'); } catch { /* low battery, or not allowed */ }
    asking = false;
  }
  ['pointerdown', 'keydown', 'gamepadconnected'].forEach((e) => addEventListener(e, wake));
  document.addEventListener('visibilitychange', wake);
  // Installed only: some browsers ask a question first, which would cover the game.
  if (matchMedia('(display-mode: standalone)').matches) navigator.storage?.persist?.().catch(() => {});
}

// A buzz: milliseconds, or [on, off, on].
export function feel(pattern) {
  navigator.vibrate?.(pattern);
  const duration = [pattern].flat().reduce((a, b) => a + b, 0);
  for (const pad of navigator.getGamepads?.() || []) {
    pad?.vibrationActuator?.playEffect('dual-rumble', { duration, strongMagnitude: 0.8, weakMagnitude: 0.5 })?.catch(() => {});
  }
}
