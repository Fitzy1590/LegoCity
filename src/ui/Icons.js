// Pictures instead of words on the round driving buttons, for a child who cannot read yet. Other
// code still sets each button's word; this watches the word and lays a picture over it. A word with
// no picture here stays a word.
const P = (d) => `<path d="${d}"/>`;
const ART = {
  flame: P('M25 3c2 10 14 13 14 27a15 15 0 01-30 0c0-7 4-11 7-14 0 5 2 7 4 8 0-8 1-15 5-21z'),
  fireball: P('M30 18a14 14 0 11-14 14c0-4 2-7 4-9zM4 4c10 2 18 6 24 12l-8 4C14 16 8 12 4 4zM2 20c6 0 10 2 15 5l-5 5C9 27 6 24 2 20zM20 2c6 3 11 7 15 13l-7 1c-3-5-5-9-8-14z'),
  chevrons: P('M8 6l16 14L40 6v10L24 30 8 16zM8 24l16 14 16-14v10L24 48 8 34z'),
  horn: P('M5 18h9l20-12v36L14 30H5zM38 16q8 8 0 16l-3-3q5-5 0-10zM12 32h7l3 11h-7z'),
  jump: P('M24 2l14 16h-9v14H19V18h-9zM8 38h32v7H8z'),
  whistle: P('M4 14h34v10h-9a12 12 0 11-22 4L4 24zM40 8l5-5 2 3-5 5zM42 17h6v4h-6z'),
  drop: P('M24 3c9 13 15 20 15 28a15 15 0 01-30 0c0-8 6-15 15-28z'),
  light: P('M12 34v-9a12 12 0 0124 0v9zM6 37h36v7H6zM22 2h4v8h-4zM6 10l3-3 6 6-3 3zM42 10l-3-3-6 6 3 3z'),
  star: P('M24 2l6 15 16 1-12 11 4 16-14-9-14 9 4-16L2 18l16-1z'),
  box: P('M6 16l18-9 18 9-18 9zM6 20l16 8v17L6 37zM42 20l-16 8v17l16-8z'),
  hook: P('M21 2h7v22a9 9 0 11-18 6h7a3 3 0 106-1 6 6 0 01-2-4z'),
  down: P('M17 4h14v20h10L24 44 7 24h10z'),
  up: P('M17 44h14V24h10L24 4 7 24h10z'),
  fish: P('M3 24c9-15 25-15 32-3l10-9v24l-10-9c-7 12-23 12-32-3zm11-6a3 3 0 100 6 3 3 0 000-6z'),
  sword: P('M38 4h7v7L22 34l-8-8zM8 26l14 14-4 4-4-4-6 6-4-4 6-6-6-6z'),
  paw: '<circle cx="11" cy="20" r="6"/><circle cx="20" cy="10" r="6"/><circle cx="31" cy="10" r="6"/><circle cx="39" cy="21" r="6"/>' + P('M24 21c9 0 16 12 12 18-3 5-8 1-12 1s-9 4-12-1c-4-6 3-18 12-18z'),
  horse: P('M14 45c-1-14 3-22 10-28l-2-13 9 7c9 4 13 12 12 22l-8 4-7-7c-3 5-3 9-2 15z'),
  target: P('M24 4a20 20 0 110 40 20 20 0 010-40zm0 7a13 13 0 100 26 13 13 0 000-26zm0 7a6 6 0 110 12 6 6 0 010-12z'),
  web: '<g fill="none" stroke="#1b1d22" stroke-width="3">' + P('M24 2v44M2 24h44M8 8l32 32M40 8L8 40M24 12l12 12-12 12-12-12z') + '</g>',
  chute: P('M24 4c12 0 21 9 21 19H3C3 13 12 4 24 4zM7 26l15 16h-3L4 26zM41 26L29 42h-3l15-16zM22 26h4v14h-4zM19 40h10v6H19z'),
  bell: P('M24 3a4 4 0 014 4c7 2 9 9 9 17l5 10H6l5-10c0-8 2-15 9-17a4 4 0 014-4zM18 38h12a6 6 0 01-12 0z'),
  stop: P('M14 3h20l11 11v20L34 45H14L3 34V14z'),
  snow: '<g fill="none" stroke="#1b1d22" stroke-width="5" stroke-linecap="round">' + P('M24 4v40M7 14l34 20M7 34l34-20') + '</g>',
};
const WORDS = {
  flame: 'NITRO TURBO JET FLAME FIRE', chevrons: 'BOOST CHARGE PLOUGH', horn: 'HORN', jump: 'JUMP BOING WHEELIE FLOAT BOUNCE QUAKE',
  whistle: 'WHISTLE', drop: 'WATER SPRAY POUR BUBBLES SLIME STEAM SAUCE SPIT SOW', light: 'SIREN SEARCH RESCUE',
  star: 'PARTY RAINBOW FIREWORKS SPRINKLE BANNER HARVEST SWEEP SPOOK CLOAK PEEL', chute: 'PARACHUTE',
  box: 'DROP DELIVER TOSS PIZZA POST GIFTS CRATES LOGS HAY SCOOPS BINS PICK_UP DUMP UNLOAD THROW',
  hook: 'HOOK WINCH LOWER TIP DIG PUSH', down: 'DIVE SQUASH SLAM DOWN', up: 'UP LIFT EJECT RAISE', fish: 'FISH REEL', sword: 'SWING',
  paw: 'ROAR STOMP SNORT WOOF QUACK CHOMP TAIL', horse: 'RIDE GET_OFF', bell: 'DING DOORS ROLL', stop: 'STOP',
  target: 'MISSILE MISSILES BLAST BOMB BOMBS LASER LASERS BEAM CANNON POP_GUN BIG_GUNS BIG_BOOM ROCKETS FLAK STAR_SPRAY ZAP PAINT DARTS STUDS',
  fireball: 'BOOM', web: 'WEB GLIDE', snow: 'SNOW BIG_WIND WHOOSH BLIZZARD GROOM',
};
const url = (body) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" fill="#1b1d22">${body}</svg>`)}")`;

export function createIcons(pad) {
  const rules = Object.entries(ART).map(([name, body]) => `#controls button.action[data-pic="${name}"] { background-image: ${url(body)}; }`);
  rules.push('#controls button.action[data-pic] { font-size: 0 !important; background-size: 62%; background-repeat: no-repeat; background-position: center; }');
  rules.push('#controls button[data-action="boost"] { border-radius: 24%; }');   // its own shape, unlike HORN and NITRO
  document.head.append(Object.assign(document.createElement('style'), { textContent: rules.join('\n') }));
  const names = new Map(Object.entries(WORDS).flatMap(([name, words]) => words.split(' ').map((w) => [w.replace('_', ' '), name])));
  // Every round button in the pad, including ones added later (EJECT).
  const paint = () => {
    for (const b of pad.querySelectorAll('button.action')) {
      const word = b.textContent.trim(), pic = names.get(word);
      if (pic === b.dataset.pic && b.getAttribute('aria-label') === word) continue;
      if (pic) b.dataset.pic = pic; else delete b.dataset.pic;
      b.setAttribute('aria-label', word);
    }
  };
  new MutationObserver(paint).observe(pad, { childList: true, characterData: true, subtree: true });
  paint();
}
