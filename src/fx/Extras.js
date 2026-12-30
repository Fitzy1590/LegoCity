import { note, soundLevel } from './Sound.js';

// Friendly voice, city music, photo button and sticker book. Everything is offline: speech comes
// from the device, music is synthesised, photos and stickers stay on the device.

const store = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
const keep = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode */ } };

const settings = store('legocity.sound', { music: false, voice: true });
const stickers = new Set([store('legocity.stickers', [])].flat());

export function speak(text) {
  if (!settings.voice || !window.speechSynthesis) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.pitch = 1.3;
  u.rate = 0.95;
  u.volume = soundLevel();
  speechSynthesis.speak(u);
}

// A bouncy eight-bar loop, scheduled one bar at a time.
const BARS = [[523, 659, 784, 659], [587, 698, 880, 698], [659, 784, 988, 784], [587, 698, 784, 587],
  [523, 784, 659, 784], [440, 659, 523, 659], [587, 880, 698, 880], [784, 698, 659, 587]];
const BASS = [131, 147, 165, 147, 131, 110, 147, 196];
const BEAT = 0.3;
let timer = 0, bar = 0;
function playBar() {
  if (document.hidden) return;
  BARS[bar % 8].forEach((f, i) => note(f, i * BEAT, BEAT * 0.7, 'triangle', 0.035, 0, 'music'));
  [0, 2].forEach((i) => note(BASS[bar % 8], i * BEAT, BEAT * 1.2, 'sine', 0.06, 0, 'music'));
  bar++;
}
function music(on) {
  clearInterval(timer);
  if (on) { playBar(); timer = setInterval(playBar, BEAT * 4000); }
}

export const STICKERS = [
  ['jump', 'Big jump', '#f59e0b'], ['power', 'Power up', '#8a3fc0'], ['gold', '25 gold', '#d4a017'],
  ['photo', 'Photo', '#00808a'], ['fire', 'Fire hero', '#c91a09'], ['police', 'Police', '#0055bf'],
  ['delivery', 'Delivery', '#287f46'], ['taxi', 'Taxi', '#b98900'], ['pigs', 'Pig rescue', '#d13c8e'],
  ['build', 'Builder', '#8a5a30'], ['garbage', 'Recycler', '#4d7c0f'], ['boards', 'Smasher', '#6d28d9'], ['race', 'Racer', '#0f766e'], ['pirate', 'Pirate', '#1f2937'], ['fishing', 'Fisher', '#0369a1'], ['show', 'Monster show', '#7c2d12'], ['pit', 'Pit crew', '#334155'], ['learn', 'Clever', '#0e7490'], ['monster', 'Monster hero', '#7f1d1d'], ['bus', 'Bus driver', '#008aab'], ['air', 'Big air', '#6d28d9'], ['farm', 'Farmer', '#3f6212'], ['bricks', 'Brick builder', '#b45309'],
];

export function award(id) {
  if (stickers.has(id) || !STICKERS.some((s) => s[0] === id)) return;
  stickers.add(id);
  keep('legocity.stickers', [...stickers]);
  [784, 988, 1175, 1568].forEach((f, i) => note(f, 0.5 + i * 0.09, 0.14, 'triangle', 0.1));
  document.getElementById('book').classList.add('new');
}

export function createExtras(canvas) {
  const $ = (id) => document.getElementById(id);
  const musicButton = $('music');
  const paint = () => {
    musicButton.classList.toggle('off', !settings.music);
    $('voice').textContent = settings.voice ? 'Voice on' : 'Voice off';
  };
  musicButton.addEventListener('click', () => {
    settings.music = !settings.music;
    keep('legocity.sound', settings);
    music(settings.music);
    paint();
  });
  function reset() {
    Object.assign(settings, { music: false, voice: true });
    keep('legocity.sound', settings);
    music(false);
    paint();
  }
  // Browsers only allow sound after a touch.
  addEventListener('pointerdown', () => music(settings.music), { once: true });
  $('voice').addEventListener('click', () => {
    settings.voice = !settings.voice;
    keep('legocity.sound', settings);
    paint();
    speak('Hello!');
  });

  $('book').addEventListener('click', () => {
    $('book').classList.remove('new');
    $('sticker-list').replaceChildren(...STICKERS.map(([id, name, colour]) => {
      const el = document.createElement('div');
      el.textContent = stickers.has(id) ? `★ ${name}` : '?';
      if (stickers.has(id)) el.style.background = colour;
      return el;
    }));
    $('stickers').hidden = false;
  });

  let wanted = false;
  $('snap').addEventListener('click', () => { wanted = true; });
  document.querySelectorAll('[data-close]').forEach((b) =>
    b.addEventListener('click', () => { b.closest('.sheet').hidden = true; }));

  // Call straight after rendering, while the frame is still in the canvas.
  function frame() {
    if (!wanted) return;
    wanted = false;
    const url = canvas.toDataURL('image/jpeg', 0.9);
    $('photo-img').src = url;
    $('photo-save').href = url;
    $('photo').hidden = false;
    note(1800, 0, 0.05, 'square', 0.08);
    note(900, 0.07, 0.08, 'square', 0.08);
    award('photo');
  }

  paint();
  return { frame, reset };
}
