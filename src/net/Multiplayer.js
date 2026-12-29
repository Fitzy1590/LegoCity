// Two devices in one city. A direct WebRTC link carries each player's vehicle or walker, actions,
// smashed things, weather and day or night. The free PeerJS server only introduces the two devices.
// No names, no chat, no lobby: joining takes the five-picture code (or the QR code holding it).
// Nothing is loaded and nothing runs until a player opens the FRIEND sheet.
import { flap } from '../vehicle/Dragons.js';
import * as THREE from 'three';
import { SEED } from '../world/Layout.js';
import { createVehicle } from '../vehicle/Vehicle.js';
import { createWalker } from '../vehicle/Walker.js';
import { createAccessories } from '../vehicle/Accessories.js';
import { HEROES } from '../vehicle/Heroes.js';
import { GIANTS } from '../vehicle/Giants.js';
import { build } from '../vehicle/Custom.js';
import { createActions } from '../fx/Actions.js';
import { horn } from '../fx/Sound.js';
import { createGhosts } from './Ghosts.js';
import { createClock } from './Glide.js';
import { canopy } from '../world/Eject.js';
import { scrub } from './Validate.js';

const PREFIX = 'legocity-v1-';   // keeps our ids apart from other users of the shared server
const LENGTH = 5;
const PICTURES = [
  ['star', '#ef4444', '<path d="M24 3l6 14h15L33 27l5 16-14-10-14 10 5-16L3 17h15z"/>'],
  ['circle', '#3b82f6', '<circle cx="24" cy="24" r="20"/>'],
  ['square', '#10b981', '<rect x="6" y="6" width="36" height="36" rx="3"/>'],
  ['triangle', '#f2cd37', '<path d="M24 4l21 39H3z"/>'],
  ['heart', '#ec4899', '<path d="M24 43C8 31 3 24 3 16a11 11 0 0 1 21-5 11 11 0 0 1 21 5c0 8-5 15-21 27z"/>'],
  ['moon', '#a855f7', '<path d="M30 4a21 21 0 1 0 14 33A18 18 0 0 1 30 4z"/>'],
  ['diamond', '#00f2fe', '<path d="M24 2l18 22-18 22L6 24z"/>'],
  ['cross', '#f97316', '<path d="M17 4h14v13h13v14H31v13H17V31H4V17h13z"/>'],
];
const picture = (i) => `<svg viewBox="0 0 48 48" aria-hidden="true" fill="${PICTURES[i][1]}">${PICTURES[i][2]}</svg>`;
const turned = new THREE.Quaternion();
const valid = (code) => new RegExp(`^[0-${PICTURES.length - 1}]{${LENGTH}}$`).test(code || '');

// `local()` describes this player now; `goTo(at)` puts this player beside a spot.
export function createMultiplayer({ scene, camera, world, traffic, local, goTo, toggleNight, ready, enemies, wreckFx, effects }) {
  const $ = (id) => document.getElementById(id);
  const sheet = $('friend'), status = $('friend-status');
  let peer = null, conn = null, code = '', hosting = false, friend = null;
  let heard = 0, retries = 0, timer = 0, applying = false, met = false, askedAt = -1e9, away = true;
  // Devices on different releases can build different cities. Read as the game
  // loads, so it is the version actually running here (0 when it cannot be read).
  let release = 0;
  // Traffic and baddies are shared while the two players are near enough to see each other's road.
  let together = false, shareWait = 0;
  // Buttons pressed since the last state message, so a quick tap is not lost; and theirs.
  let pressed = 0, held = 0;
  const NEAR = 170, APART = 220;   // the gap stops the roads swapping back and forth at the edge
  traffic.onWreck = (i) => { if (together) send({ t: 'wreck', i }); };
  fetch('sw.js', { cache: 'no-cache' }).then((r) => r.text())
    .then((text) => { release = Number(/legocity-v(\d+)/.exec(text)?.[1]) || 0; }).catch(() => {});

  const say = (text) => { status.textContent = text; };
  const show = (part) => ['friend-choose', 'friend-host', 'friend-join', 'friend-linked']
    .forEach((id) => { $(id).hidden = id !== part; });
  const send = (message) => { if (conn?.open) conn.send(message); };
  enemies.tell = send;

  function script(src) {
    return new Promise((done, fail) => {
      const tag = Object.assign(document.createElement('script'), { src, onload: done, onerror: fail });
      document.head.append(tag);
    });
  }
  async function open(id) {
    if (!window.Peer) await script('src/vendor/peerjs.min.js');
    // A local test server can stand in for the public one, on localhost only.
    const test = location.hostname === 'localhost' && new URLSearchParams(location.search).get('broker');
    const options = test ? { host: 'localhost', port: Number(test), path: '/', secure: false, config: { iceServers: [] } } : {};
    const p = id ? new window.Peer(id, options) : new window.Peer(options);
    p.on('disconnected', () => { if (!p.destroyed) setTimeout(() => { if (!p.destroyed && p.disconnected) p.reconnect(); }, 2000); });
    return p;
  }

  function stop() {
    clearInterval(timer);
    drop();
    peer?.destroy();
    peer = conn = null;
    met = false;
    askedAt = -1e9;
    code = '';
    show('friend-choose');
    say('');
  }

  // The server could not be reached. Try twice more, then say what to check, with the reason so
  // that a screenshot of it says what went wrong.
  function trouble(type, again, retry) {
    const p = peer;
    if (again < 2 && ['network', 'server-error', 'socket-error', 'socket-closed', 'load'].includes(type)) {
      setTimeout(() => { if (peer === p) retry(again + 1); }, 2000);
      return;
    }
    say(!navigator.onLine ? 'This device is offline. Connect to the internet and try again.'
      : `Cannot reach the other device. Turn off any VPN or ad blocker, then try again. (${type})`);
  }

  async function host(again = 0) {
    stop();
    hosting = true;
    code = [...crypto.getRandomValues(new Uint8Array(LENGTH))].map((n) => n % PICTURES.length).join('');
    say('Getting ready…');
    try {
      const p = (peer = await open(PREFIX + code));
      p.on('open', async () => {
        const { qrcode } = await import('../vendor/qrcode.mjs');
        const qr = qrcode(0, 'M');
        const link = new URL(location.href);
        link.searchParams.set('seed', SEED);
        link.searchParams.set('join', code);
        shared = link.href;
        qr.addData(shared);
        qr.make();
        $('friend-qr').innerHTML = qr.createSvgTag({ cellSize: 4, margin: 8, scalable: true });
        $('friend-code').innerHTML = [...code].map((i) => picture(i)).join('');
        show('friend-host');
        say('');
      });
      p.on('connection', (c) => {
        if (conn?.open) { c.on('open', () => c.close()); return; }   // two players only
        wire(c);
      });
      p.on('error', (e) => { if (e.type === 'unavailable-id') host(); else trouble(e.type, again, host); });
    } catch { trouble('load', again, host); }
  }

  async function join(wanted, again = 0) {
    stop();
    hosting = false;
    code = wanted;
    retries = 0;
    say('Joining…');
    try {
      const p = (peer = await open());
      p.on('open', dial);
      p.on('error', (e) => {
        if (e.type === 'peer-unavailable') { show('friend-choose'); say('No game has those pictures.'); }
        else trouble(e.type, again, (n) => join(wanted, n));
      });
    } catch { trouble('load', again, (n) => join(wanted, n)); }
  }
  function dial() {
    if (conn?.open) return;   // the server came back while the two were still linked
    // Cut off from the server (the phone slept, or the app was left): connect() would give nothing.
    // Reconnecting fires 'open' again, which dials.
    if (peer.disconnected) { peer.reconnect(); return; }
    const c = peer.connect(PREFIX + code, { reliable: true, serialization: 'json' });
    wire(c);
    setTimeout(() => { if (conn === c && !c.open) say('Could not connect. Turn off any VPN and use the same Wi-Fi on both.'); }, 15000);
  }

  function wire(c) {
    conn = c;
    c.on('open', () => {
      heard = performance.now();
      retries = 0;
      clearInterval(timer);
      timer = setInterval(() => {
        send({ t: 'ping' });
        if (performance.now() - heard > 20000) lost(c);
      }, 2000);
      if (hosting) send({ t: 'hello', seed: SEED, night: !!scene.userData.night, release });
      else send({ t: 'release', release });
      linked();
    });
    c.on('data', (m) => {
      if (conn !== c) return;
      heard = performance.now();
      try { receive(m); } catch (e) { console.warn('friend message', e); }
    });
    c.on('close', () => lost(c));
    c.on('error', () => lost(c));
  }
  function linked() {
    $('menu').classList.add('linked');
    show('friend-linked');
    say('');
    sheet.hidden = true;
  }
  // The other player went away: carry on alone. The host keeps the code open; the guest tries again.
  function lost(c) {
    if (conn !== c) return;
    conn = null;
    c.close();
    clearInterval(timer);
    drop();
    if (hosting) { show('friend-host'); return; }
    if (++retries <= 5 && peer && !peer.destroyed) setTimeout(() => { if (!conn && peer && !peer.destroyed) dial(); }, 3000);
    else { show('friend-choose'); say('Your friend has gone.'); }
  }
  function drop() {
    $('menu').classList.remove('linked');
    $('friend-arrow').hidden = true;
    if (!friend) return;
    friend.car.group.visible = friend.walker.group.visible = friend.chute.visible = false;
    friend.riders.set('none', 'none', 'none');
    friend.riders.follow(friend.car.group, friend.car.state.type);
    friend.at = null;
    friend.shown = false;
    held = 0;
  }

  function theirs() {
    if (friend) return friend;
    friend = {
      car: createVehicle(scene), walker: createWalker(scene), riders: createAccessories(scene),
      actions: createActions(scene, traffic, false), at: null, look: '', shown: false, clock: createClock(), seen: null,
    };
    friend.car.group.visible = false;
    friend.chute = canopy();
    friend.chute.visible = false;
    friend.chute.userData.debris = true;
    scene.add(friend.chute);
    friend.ghosts = createGhosts(scene, { world, effects, traffic, enemies, friend });
    return friend;
  }

  // Messages come from outside: a position is used only if every number in it is a real one.
  const nums = (a, n) => Array.isArray(a) && a.length === n && a.every(Number.isFinite);
  const sound = (m) => nums([m.x, m.y, m.z, m.h, m.v], 5) && nums(m.q, 4) && nums(m.k, 3) && (m.parked === undefined || nums(m.parked, 4));

  // Different releases still play together: nobody is ever turned away. The sheet only says so.
  function compare(theirs) {
    if (!release || theirs === release || theirs === 0) return;
    sheet.hidden = false;
    say('The two games are different versions. If things look different, tap UPDATE GAME on both.');
  }
  // Drop every saved copy of the game and load it fresh from the server.
  async function update_game() {
    if (!navigator.onLine) { say('Connect to the internet first.'); return; }
    say('Updating…');
    try {
      const workers = await navigator.serviceWorker?.getRegistrations?.() || [];
      await Promise.all(workers.map((w) => w.unregister()));
      await Promise.all((await caches.keys()).map((k) => caches.delete(k)));
    } catch { /* storage blocked: a plain reload still helps */ }
    location.reload();
  }

  function receive(m) {
    if (m.t === 'release') { if (hosting) compare(m.release); }
    else if (m.t === 'hello') {
      compare(m.release);
      // Every game makes its own map, so the guest reloads into the host's.
      if (m.seed !== SEED && Number.isSafeInteger(m.seed)) {
        const link = new URL(location.href);
        link.searchParams.set('seed', m.seed);
        link.searchParams.set('join', code);
        location.replace(link.href);
        return;
      }
      if (!!m.night !== !!scene.userData.night) toggleNight();
    } else if (m.t === 's' && sound(m)) {
      theirs().at = scrub(m);
      held = m.f | 0;
      // Once: a reconnect leaves the guest where they are. Not before the game has warmed up in the
      // garage, or driving out freezes while everything is prepared at once.
      if (!met && (hosting || ready())) {
        if (!hosting) goTo(m);
        met = true;
      }
      if (!hosting && m.sky) world.setWeather?.(m.sky);
    } else if (m.t === 'mode') {
      window.dispatchEvent(new CustomEvent('friend-invite', { detail: { name: String(m.name), track: Number(m.track) || 0 } }));
    } else if (m.t === 'hit' && nums([m.x, m.z, m.h, m.v], 4)) {
      const i = world.colliders.findIndex((c) => Math.abs(c.minX - m.x) < 0.01 && Math.abs(c.minZ - m.z) < 0.01);
      if (i < 0) return;   // that part of the city is not built here
      applying = true;
      world.smash(world.colliders[i], { heading: m.h, speed: m.v, nobody: true }, !!m.keep);
      world.colliders.splice(i, 1);
      applying = false;
    } else if (m.t === 'act' && friend?.shown) friend.actions.trigger(friend.car);
    else if (m.t === 'second' && friend?.shown) friend.actions.second(friend.car);
    else if (m.t === 'horn' && friend?.shown) horn(friend.car.state.type);
    else if (m.t === 'power') friend?.ghosts.power();
    else if (m.t === 'cloak') friend?.ghosts.cloak();
    else if (m.t === 'roads' && Array.isArray(m.cars)) {
      if (!together) return;
      if (!hosting) traffic.mirror(m.cars);   // the host's traffic is the one both see
      enemies.mirror(m.foes, !hosting);
    } else if (m.t === 'wreck') { if (together) traffic.burstCar(m.i, wreckFx); }
    else if (m.t === 'foe-hit') enemies.remoteHit(m.id, m.damage);
    else if (m.t === 'foe-gone') enemies.remoteGone(m.id);
    else if (m.t === 'night' && !!m.on !== !!scene.userData.night) toggleNight();
    else if (m.t === 'sky' && hosting) $('rain').click();
  }

  // Tell the other device about anything this one breaks.
  const smash = world.smash;
  world.smash = Object.assign((c, by, keep) => {
    if (!applying) send({ t: 'hit', x: c.minX, z: c.minZ, h: by.heading, v: by.speed, keep });
    smash(c, by, keep);   // `keep`: rebuilt later, as after a giant
  }, smash);

  let wait = 0;
  function sendState() {
    const me = local();
    away = me.away;
    const o = me.walking ? me.walker : me.car;
    const s = o.state, g = o.group;
    const r = (n) => Math.round(n * 1000) / 1000;
    // In the sky battle their aircraft is shown where it flies.
    const air = me.air;
    const f = pressed;
    pressed = 0;
    send({
      f, p: r(s.pitch || 0), chute: me.walking && me.chute ? 1 : undefined, web: me.walking ? me.web?.map(r) : undefined,
      race: me.race || undefined,
      ...(air ? { air: [air.x, air.y, air.z, air.heading, air.pitch, air.bank].map(r) } : {}),
      t: 's', m: me.away ? 'away' : me.walking ? 'walk' : 'car',
      x: r(g.position.x), y: r(g.position.y), z: r(g.position.z), h: r(s.heading), v: r(s.speed),
      q: g.quaternion.toArray().map(r), k: g.scale.toArray().map(r),
      car: me.car.state.type, paint: me.paint, build: me.build, driver: me.driver, sticker: me.sticker, pet: me.pet,
      wear: me.walker.wearing, parked: me.walking ? [...me.car.group.position.toArray().map(r), r(me.car.state.heading)] : undefined, sky: hosting ? me.sky : undefined,
    });
  }

  // Ease their figure towards where they last said they were.
  function follow(dt) {
    const f = friend;
    let m = f.at;
    if (m.air) {
      const [x, y, z, h, pitch, bank] = m.air;
      turned.setFromEuler(new THREE.Euler(pitch, h, bank, 'YXZ'));
      m = { ...m, p: pitch, m: 'car', car: 'jet', paint: null, driver: 'none', sticker: 'none', pet: 'none', parked: undefined, x, y, z, h, q: turned.toArray(), k: null };
    }
    const walking = m.m === 'walk';
    f.shown = m.m !== 'away';
    const look = [m.car, m.paint, m.driver, m.sticker, m.pet, JSON.stringify(m.build)].join();
    if (look !== f.look) {
      f.look = look;
      const mine = { ...build };   // BUILD MY OWN reads the shared parts list: borrow it for theirs
      Object.assign(build, m.build);
      f.car.setType(m.car, m.paint || undefined);
      Object.assign(build, mine);
      f.riders.set(m.driver, m.sticker, m.pet);
    }
    f.car.group.visible = f.shown;
    f.walker.group.visible = f.shown && walking;
    const g = walking ? f.walker.group : f.car.group;
    const far = Math.hypot(m.x - g.position.x, m.z - g.position.z) > 30;
    if (f.seen !== f.at) { f.seen = f.at; f.clock.beat(); }
    const step = f.clock.step(dt), k = far ? 1 : step;
    const s = f.car.state;
    if (walking) {
      if (m.wear && !(m.wear in Object.prototype)) f.walker.dress(m.wear, HEROES[m.wear]?.draw, GIANTS[m.wear]);
      const w = f.walker.state;
      const turn = Math.atan2(Math.sin(m.h - w.heading), Math.cos(m.h - w.heading));
      f.walker.pose({ x: w.x + (m.x - w.x) * k, y: w.y + (m.y - w.y) * k, z: w.z + (m.z - w.z) * k, heading: w.heading + turn * k, speed: m.v }, dt);
      f.walker.group.quaternion.slerp(turned.fromArray(m.q), k);   // the lean of a glide or swing
      // Their vehicle waits where they left it.
      if (m.parked) {
        const [x, y, z, h] = m.parked;
        f.car.group.position.set(x, y, z);
        f.car.group.rotation.set(0, h, 0);
        Object.assign(s, { x, y, z, heading: h, speed: 0, airborne: false });
      }
    } else {
      g.position.x += (m.x - g.position.x) * k;
      g.position.y += (m.y - g.position.y) * k;
      g.position.z += (m.z - g.position.z) * k;
      g.quaternion.slerp(turned.fromArray(m.q), k);
      if (m.k) g.scale.fromArray(m.k);
      Object.assign(s, { x: g.position.x, y: g.position.y, z: g.position.z, heading: m.h, speed: m.v, pitch: Number(m.p) || 0, airborne: m.y > world.groundAt(m.x, m.z) + 0.6 });
      flap(g, dt, g.position.y > 2);
      g.children.forEach((c) => { if (c.userData.spin) c.rotation[c.userData.spin] += dt * 22; });
    }
    f.chute.visible = f.walker.group.visible && !!m.chute;
    f.chute.position.copy(f.walker.group.position);
    f.chute.rotation.y = m.h;
    f.actions.update(dt, f.car);
    f.riders.follow(f.car.group, s.type);
  }

  // The small arrow to the other player: over their head when they are in view, else at the edge
  // of the screen on the side to head for.
  const spot = new THREE.Vector3(), seen = new THREE.Vector3();
  function point() {
    const arrow = $('friend-arrow');
    arrow.hidden = away || !friend.shown;
    if (arrow.hidden) return;
    spot.copy((friend.walker.group.visible ? friend.walker : friend.car).group.position).y += 9;
    seen.copy(spot).applyMatrix4(camera.matrixWorldInverse);
    const w = innerWidth / 2, h = innerHeight / 2, behind = seen.z > 0;
    spot.project(camera);
    let x = spot.x * w, y = -spot.y * h, turn = Math.PI;
    if (behind || Math.abs(spot.x) > 0.85 || spot.y > 0.75 || spot.y < -0.3) {
      const dx = seen.x, dy = behind ? Math.max(-seen.y, Math.abs(seen.x) * 0.2 + 1) : -seen.y;
      // Kept above the driving buttons.
      const reach = Math.min((w - 30) / Math.abs(dx), (dy < 0 ? h - 60 : h * 0.3) / Math.abs(dy));
      x = dx * reach;
      y = dy * reach;
      turn = Math.atan2(dx, -dy);
    }
    arrow.style.transform = `translate(${w + x}px, ${h + y}px) translate(-50%, -50%) rotate(${turn}rad)`;
  }

  function update(dt) {
    // Run even when cut off, so shots already in the air finish their flight.
    if (friend) {
      const me = local();
      friend.ghosts.update(dt, conn && friend.at, held, (me.walking ? me.walker : me.car).state);
    }
    if (!conn) return;
    pressed |= local().fire;
    // A slow link queues what it cannot send, and the other player falls ever further behind.
    const behind = conn.dataChannel?.bufferedAmount > 8000;
    wait -= dt;
    if (wait <= 0 && !behind) { wait = 1 / 15; sendState(); }
    const at = friend?.at;
    if (at) {
      const me = local(), o = (me.walking ? me.walker : me.car).state;
      together = !me.away && at.m !== 'away' && Math.hypot(at.x - o.x, at.z - o.z) < (together ? APART : NEAR);
    } else together = false;
    shareWait -= dt;
    if (together && shareWait <= 0 && !behind) {
      shareWait = 0.1;
      send({ t: 'roads', cars: hosting ? traffic.share() : [], foes: enemies.share() });
    }
    // A message that makes no sense is dropped, never allowed to stop this player's game.
    if (friend?.at) try { follow(dt); } catch (e) { console.warn('friend message', e); friend.at = null; }
    if (friend?.at) point(); else $('friend-arrow').hidden = true;
  }

  let shared = '';   // the join link behind the QR code
  async function share() {
    try {
      if (navigator.share) await navigator.share({ title: 'Brick City', url: shared });
      else { await navigator.clipboard.writeText(shared); say('Link copied.'); }
    } catch { /* closed without sharing */ }
  }
  // Ask the other player into a game mode.
  function invite(name, track) {
    if (!conn?.open) return;
    askedAt = performance.now();
    send({ t: 'mode', name, track });
  }

  // The sheet: start a game, or tap the five pictures shown on the other device.
  let tapped = '';
  const dots = () => { $('friend-typed').innerHTML = [...Array(LENGTH)].map((_, i) => `<i>${i < tapped.length ? picture(tapped[i]) : ''}</i>`).join(''); };
  $('friend-keys').innerHTML = PICTURES.map(([name], i) => `<button class="btn" data-key="${i}" aria-label="${name}">${picture(i)}</button>`).join('');
  sheet.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.id === 'friend-start') host();
    else if (b.id === 'friend-enter') { tapped = ''; dots(); say(''); show('friend-join'); }
    else if (b.dataset.key !== undefined) {
      tapped += b.dataset.key;
      dots();
      if (tapped.length === LENGTH) { join(tapped); tapped = ''; }
    } else if (b.id === 'friend-find' && friend?.at) { sheet.hidden = true; goTo(friend.at); }
    else if (b.id === 'friend-leave') stop();
    else if (b.id === 'friend-share') share();
    else if (b.id === 'friend-update') update_game();
    else if (b.hasAttribute('data-close')) sheet.hidden = true;
  });
  $('to-friend').addEventListener('click', () => { sheet.hidden = false; });
  show('friend-choose');
  addEventListener('pagehide', () => conn?.close());   // closing the game says goodbye at once

  // Arrived from the QR code, or reloaded into the host's map.
  const asked = new URLSearchParams(location.search).get('join');
  if (valid(asked)) {
    const clean = new URL(location.href);
    clean.searchParams.delete('join');   // a later reload starts alone
    history.replaceState(null, '', clean);
    sheet.hidden = false;
    join(asked);
  }

  return {
    update, send, invite,
    get linked() { return !!conn?.open; },
    get friend() { return friend; },
    get invited() { return performance.now() - askedAt < 25000; },
  };
}
