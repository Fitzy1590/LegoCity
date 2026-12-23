// The ADJUST panel: sliders for speed, steering, camera and volume. Kept on the device.
import { level } from '../fx/Sound.js';

const KEY = 'legocity.tuning';
// [id, label, min, max, default], in per cent except the camera angle (degrees from normal).
const ROWS = [
  ['speed', 'Speed', 50, 300, 100],
  ['steer', 'Steering', 50, 150, 100],
  ['tilt', 'Camera height', -25, 30, 0],
  ['zoom', 'Camera zoom', 60, 160, 100],
  ['sound', 'Sounds', 0, 100, 100],
  ['music', 'Music', 0, 100, 100],
];

export function createSliders() {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* private mode */ }
  const panel = document.getElementById('tuning'), rows = document.getElementById('tuning-rows');
  const values = {};
  const apply = () => { level('sound', values.sound / 100); level('music', values.music / 100); };
  const inputs = ROWS.map(([id, label, min, max, normal]) => {
    const row = document.createElement('label');
    const input = Object.assign(document.createElement('input'), { type: 'range', min, max, step: 1 });
    const value = Number(saved[id] ?? normal);
    input.value = values[id] = Math.min(max, Math.max(min, Number.isFinite(value) ? value : normal));
    input.addEventListener('input', () => {
      values[id] = Number(input.value);
      try { localStorage.setItem(KEY, JSON.stringify(values)); } catch { /* private mode */ }
      apply();
    });
    row.append(label, input);
    rows.append(row);
    return [input, normal];
  });
  apply();
  document.getElementById('adjust').addEventListener('click', () => { panel.hidden = false; });
  document.getElementById('tuning-reset').addEventListener('click', () => {
    inputs.forEach(([input, normal]) => { input.value = normal; input.dispatchEvent(new Event('input')); });
  });
  return { values, panel };
}
