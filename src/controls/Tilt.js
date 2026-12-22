// Tilt to steer: lean the phone or tablet like a steering wheel. A menu choice, off to start.
// The arrow buttons keep working either way.
const ON = 10, OFF = 6;   // degrees of lean that start and stop a turn
const KEY = 'legocity.tilt';

// Sideways lean of the screen in degrees (positive is right), from deviceorientation angles.
export function lean(beta, gamma, angle) {
  const b = beta * Math.PI / 180, g = gamma * Math.PI / 180;
  const x = Math.cos(b) * Math.sin(g), y = -Math.sin(b);   // gravity along the device's own axes
  const across = angle === 90 ? -y : angle === 270 || angle === -90 ? y : angle === 180 ? -x : x;
  return Math.asin(Math.max(-1, Math.min(1, across))) * 180 / Math.PI;
}

export function createTilt(button, steer) {
  let on = localStorage.getItem(KEY) === '1', turn = 0;
  function read(e) {
    if (e.beta === null || e.gamma === null) return;
    const deg = lean(e.beta, e.gamma, screen.orientation?.angle ?? window.orientation ?? 0);
    const next = Math.abs(deg) > ON ? Math.sign(deg) : Math.abs(deg) < OFF || Math.sign(deg) !== turn ? 0 : turn;
    if (next !== turn) steer(turn = next);
  }
  // iPads and iPhones only hand over motion data when asked from a tap.
  async function listen() {
    try {
      const ask = window.DeviceOrientationEvent?.requestPermission;
      if (ask && await ask.call(window.DeviceOrientationEvent) !== 'granted') return show(false);
    } catch { return show(false); }
    window.addEventListener('deviceorientation', read);
  }
  function show(value) {
    on = value;
    button.classList.toggle('off', !on);
    button.setAttribute('aria-pressed', on);
    localStorage.setItem(KEY, on ? '1' : '0');
  }
  button.addEventListener('click', () => {
    show(!on);
    if (on) return listen();
    window.removeEventListener('deviceorientation', read);
    steer(turn = 0);
  });
  show(on);
  if (on) {   // left on last time: start at the first tap
    if (window.DeviceOrientationEvent?.requestPermission) window.addEventListener('click', listen, { once: true });
    else listen();
  }
}
