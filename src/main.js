import { createLifts, ROOF_VIEW } from './world/Lifts.js';
import { isMobile } from './gfx/LegoGraphicsPipeline.js';
import { createTapWalk } from './controls/TapWalk.js';
import { createHorses, RIDE_VIEW } from './vehicle/Horses.js';
import * as THREE from 'three';
import { primeModels } from './vehicle/Models.js';
import { createScene } from './gfx/SceneSetup.js';
import { createInput } from './controls/InputHandler.js';
import { createWorld } from './world/World.js';
import { createMountains } from './world/Mountains.js';
import { STATION, chooseRide } from './world/Coaster.js';
import { CITY, DESERT, FREEWAY, LANDMARKS, MANSIONS, NEON, DANGER, inNeon, MOUNTAINS, RIVER, inMountains, THEMES, districtAt } from './world/Layout.js';
import { createEffects } from './fx/Effects.js';
import { createTyres } from './fx/Tyres.js';
import { createTrail } from './fx/PaintTrail.js';
import { createBalloons } from './world/Balloons.js';
import { createSaved } from './ui/Saved.js';
import { createCrash } from './fx/Crash.js';
import { createSmash } from './world/Smash.js';
import { createVehicle } from './vehicle/Vehicle.js';
import { createBrickBurst } from './fx/BrickBurst.js';
import { createStuntSet } from './world/StuntSet.js';
import { picture } from './ui/Pictures.js';
import { createSimple } from './ui/Simple.js';
import { createIcons } from './ui/Icons.js';
import { createGarage } from './world/Garage.js';
import { OVAL, toWorld } from './world/AdelaideMap.js';
import { createParty } from './world/Party.js';
import { createEvents } from './world/Events.js';
import { createRainbow } from './fx/Rainbow.js';
import { createDisasters } from './world/Disasters.js';
import { createLearning } from './world/FreeRoamLearningTriggers.js';
import { createTraffic } from './world/Traffic.js';
import { createSigns } from './world/Signs.js';
import { createTownSigns } from './world/TownSigns.js';
import { createTownsfolk } from './world/Townsfolk.js';
import { createChristmas } from './world/Christmas.js';
import { createBrickMode } from './world/modes/BrickMode.js';
import { createActions, ACTIONS } from './fx/Actions.js';
import { horn, note } from './fx/Sound.js';
import { createSliders } from './controls/Sliders.js';
import { engine, pop, ENGINES } from './fx/Engine.js';
import { clip, footfalls } from './fx/Clips.js';
import { createBorrowed } from './fx/Borrowed.js';
import { JUMPS } from './world/Jumps.js';
import { PLANES, FLIERS } from './vehicle/Plane.js';
import { PARAFIELD_START } from './world/Parafield.js';
import { createSkyPlanes } from './world/SkyPlanes.js';
import { createPickups } from './world/Pickups.js';
import { HAULERS } from './vehicle/HaulerList.js';
import { createTrailers } from './world/Trailers.js';
import { createDive } from './world/Dive.js';
import { gloss } from './gfx/LegoPerformanceEngine.js';
import { createBrickMaterial } from './gfx/LegoMaterials.js';
import { createInstall } from './fx/Install.js';
import { createPads } from './world/Pads.js';
import { createWeapons, ARMED } from './fx/Weapons.js';
import { createBoosters } from './fx/Boosters.js';
import { createSky } from './world/Sky.js';
import { createMap } from './world/Map.js';
import { createPlaces } from './world/Places.js';
import { createRailway, liveCrossings } from './world/Rail.js';
import { createTrain } from './world/Train.js';
import { createWeather } from './world/Weather.js';
import { MONSTERS } from './vehicle/MonsterJam.js';
import { createBoat } from './vehicle/Boat.js';
import { BOATS } from './vehicle/Boats.js';
import { VENICE_START, inCanal } from './world/Canals.js';
import { SF_START } from './world/SanFran.js';
import { createOcean, inOcean, OCEAN } from './world/Ocean.js';
import { createPirates } from './world/Pirates.js';
import { createKit } from './gfx/Kit.js';
import { createArsenal, GUNS } from './fx/Arsenal.js';
import { createEnemies } from './world/Enemies.js';
import { createDangerZone } from './world/DangerZone.js';
import { createSeaLife } from './world/SeaLife.js';
import { createCarWash } from './world/CarWash.js';
import { createPitStop } from './world/PitStop.js';
import { createAccessories } from './vehicle/Accessories.js';
import { build, PARTS } from './vehicle/Custom.js';
import { slowMo } from './fx/SlowMo.js';
import { createSteering } from './controls/Steering.js';
import { createLayout } from './controls/Layout.js';
import { createEditor } from './controls/Editor.js';
import { createPan } from './controls/Pan.js';
import { createReplay } from './fx/Replay.js';
import { createExtras, speak, award } from './fx/Extras.js';
import { createWalker } from './vehicle/Walker.js';
import { createUnstick } from './vehicle/Unstick.js';
import { createInteriors } from './world/Interiors.js';
import { createViews } from './controls/Views.js';
import { createHeroes } from './vehicle/Heroes.js';
import { createAerial } from './vehicle/Aerial.js';
import { createHeroModes } from './world/modes/HeroModes.js';
import { createMissions } from './world/Missions.js';
import { createTargets } from './world/Targets.js';
import { createToys } from './world/Toys.js';
import { createPals } from './fx/Pals.js';
import { createPad } from './controls/Gamepad.js';
import { endOpen, closeEnd, showEnd } from './fx/EndScreen.js';
import { createDogfight } from './world/Dogfight.js';
import { createEject } from './world/Eject.js';
import { createFlight } from './world/Flight.js';
import { createKart } from './world/KartRace.js';
import { createRaceCity } from './world/RaceCity.js';
import { createMoon } from './world/modes/MoonMode.js';
import { createMultiplayer } from './net/Multiplayer.js';
import { ACTION, MISSILE, BOOST } from './net/Ghosts.js';
import { MOMENTS } from './fx/Voices.js';
import { createComfort, feel as buzz } from './fx/Comfort.js';

const CRASH_SPEED = 15;   // impact speed that triggers a brick burst
const JUMP_AIR = 0.12;    // airtime in seconds before the balloons come out

const canvas = document.getElementById('scene');
const { renderer, scene, camera, follow, update, precompile, warm, toggleNight, setDusk, showScene, setBlur, environment } = createScene(canvas);
// The top-right button switches between day and night.
const nightButton = document.querySelector('[aria-label="Night"]');
let night = localStorage.getItem('legocity.night') === 'on';
if (night) toggleNight();
let neonDusk = false;   // Neon Tokyo and Spooky Hollow turn the lights down while you are there
function neonLight(s) {
  const there = inNeon(s.x, s.z) || districtAt(s.x, s.z) === 'spooky';
  if (there === neonDusk) return;
  neonDusk = there;
  setDusk(there);
  if (!night && !!scene.userData.night !== there) toggleNight();
}
nightButton.addEventListener('click', () => {
  toggleNight();
  night = !!scene.userData.night;
  localStorage.setItem('legocity.night', night ? 'on' : 'off');
});
const input = createInput(document);
const steering = createSteering(input);
const layout = createLayout(steering);
const editor = createEditor(steering.sheet);
const pan = createPan(camera, canvas);
const world = createWorld(scene);
const mountains = createMountains(scene);
const car = createVehicle(scene);
const burst = createBrickBurst(scene);
const effects = createEffects(scene);
const tyres = createTyres(scene);
const trail = createTrail(scene, document.getElementById('trail'));
const crash = createCrash(scene, { effects, burst });
world.smash = createSmash(scene, burst);
world.blow = (x, y, z, power) => effects.explode(x, y, z, power);
const stunts = createStuntSet(scene);
const party = createParty(scene, world.finish);
const borrowed = createBorrowed(scene, renderer, camera, world.roadPoint);
addEventListener('celebrate', () => effects.display());
// Traffic wanders the world's road grid.
const signs = createSigns(scene, world, burst);
const townSigns = createTownSigns(scene);
const townsfolk = createTownsfolk(scene, burst, effects);
const traffic = createTraffic(scene, world, signs);
const skyPlanes = createSkyPlanes(scene);
let cheered = false, dirt = 0, landed = -1e9;

// Chase camera: behind and above the car, eased, looking a little ahead so the city fills the view.
const CHASE_BACK = 62, CHASE_UP = 50, LOOK_AHEAD = 14;
const target = new THREE.Vector3();
const desired = new THREE.Vector3();
const lookAt = new THREE.Vector3();
let camHeading = 0;
let lastX = 0;
camera.position.set(0, CHASE_UP, -CHASE_BACK);   // start in place, no fly-in
const sliders = createSliders();
// The zoom slider widens or narrows the lens, so it shows in every view: chase, first person, on foot
// and the game modes, even where a building stops the camera moving.
function zoomLens() {
  const zoom = 100 / sliders.values.zoom;
  if (camera.zoom === zoom) return;
  camera.zoom = zoom;
  camera.updateProjectionMatrix();
}
// Opened from the garage, go out to the city so the camera sliders have something to show.
document.getElementById('adjust').addEventListener('click', () => {
  if (!document.getElementById('garage').hidden) document.querySelector('#garage [data-drive]').click();
});
// A camera distance with the player's height slider applied: [back, up].
function rig(back, up) {
  const reach = Math.hypot(back, up);   // the zoom slider works on the lens (see zoomLens)
  const angle = Math.min(1.4, Math.max(0.17, Math.atan2(up, back) + sliders.values.tilt * Math.PI / 180));
  return [reach * Math.cos(angle), reach * Math.sin(angle)];
}

// Horn and ACTION: each vehicle has its own.
const actions = createActions(scene, traffic);
const actionButton = document.querySelector('[data-action="action"]');
// The pet in the car joins in with the horn.
function bark() {
  const kind = document.querySelector('[data-pet].picked')?.dataset.pet;
  if (kind === 'puppy' || kind === 'kitten') return clip(kind === 'puppy' ? 'dog-bark' : 'cat-meow', 0.7);
  const calls = { bunny: [1300, 1500], dino: [220, 160] }[kind];
  calls?.forEach((f, i) => note(f, 0.25 + i * 0.16, 0.12, 'sawtooth', 0.09, f * 0.7));
}
// A game mode can borrow a round button (ACTION or MISSILE) with its own word on it.
const claimed = {};
function beep() { horn(car.state.type); bark(); friends?.send({ t: 'horn' }); }
let afloat = false, diving = false;   // floating: the trick button is DIVE; under water: UP
// Cars that float can dive, and so can the submarine. Other boats keep their own tricks.
const canDive = () => afloat && (car.state.type === 'submarine' || !BOATS[car.state.type]) && !(car.state.type in ARMED) && !(car.state.type in GUNS);
function label() {
  const mine = walking ? {} : claimed;
  let text = mine.action?.text || (walking ? (isle ? 'SWING' : lifts.busy ? 'DOWN' : heroes.giant ? 'STOMP' : horses.near ? 'RIDE' : horses.riding ? 'JUMP' : heroes.power === 'web' ? 'WEB' : heroes.power ? 'GLIDE' : 'JUMP') : actions.towing ? 'DROP' : (ACTIONS[car.state.type] || ACTIONS.red).label);
  if (!mine.action && !walking && canDive()) text = 'DIVE';
  if (diving) text = 'UP';
  actionButton.textContent = text;
  const hornButton = document.querySelector('[data-action="horn"]');   // on foot it whistles for your horse
  hornButton.textContent = walking && isle ? 'JUMP' : !walking || heroes.giant ? 'HORN' : horses.riding ? 'GET OFF' : 'WHISTLE';
  hornButton.style.fontSize = hornButton.textContent.length > 4 ? '11px' : '';
  document.body.classList.toggle('riding', walking && horses.riding);
  actionButton.style.fontSize = text.length > 7 ? '10px' : text.length > 5 ? '13px' : '';   // long words stay inside the circle
  document.getElementById('controls').classList.toggle('armed', !walking && (car.state.type in ARMED || !!ACTIONS[car.state.type]?.second || !!GUNS[car.state.type]?.side || !!GUNS[car.state.type]?.ball || !!mine.missile));
  const second = !walking && (ACTIONS[car.state.type]?.second || (GUNS[car.state.type]?.side && 'FIRE') || (GUNS[car.state.type]?.ball && 'BOOM'));
  document.querySelector('[data-action="missile"]').textContent = mine.missile?.text || (second ? (actions.abilities.winching ? 'LOWER' : second) : 'MISSILE');
}
input.on('horn', (down) => {
  if (dogfight.on) { if (down && !keySpace) dogfight.roll(); return; }
  if (down) { if (walking && isle) return walker.jump(); if (walking && heroes.giant) heroes.roar(); else if (walking) { if (inside.room || lifts.busy) beep(); else if (horses.riding) horses.dismount(world); else horses.whistle(world); label(); } else if (!railway.driving) beep(); places.horn(walking ? walker.state : car.state, beep); railway.horn(); }
});
input.on('missile', (down) => {
  if (claimed.missile && !walking) { if (down) claimed.missile.press(); return; }
  if (down && !walking && GUNS[car.state.type]?.cloak) { arsenal.cloak(car, actions.abilities); friends?.send({ t: 'cloak' }); }
  else if (down && !walking && ACTIONS[car.state.type]?.second) { actions.second(car); label(); }
});
// On the armed ships the button is the gun (fx/Weapons.js), held down to keep firing.
input.on('action', (down) => {
  if (!down || dogfight.on) return;
  if (kart.active) kart.ability();
  else if (raceCity.active) raceCity.ability();
  else if (walking) { if (isle) { pirates.swing(walker.state); swung = 0.35; } else if (lifts.busy) lifts.down(walker); else if (inside.room) walker.jump(); else if (horses.near && horses.mount()) label(); else if (heroes.power && !horses.riding && !eject.on) aerial.press(world); else walker.jump(); }
  else if (dive.on) setDive(false);
  else if (claimed.action) claimed.action.press();
  else if (canDive()) setDive(true);
  else if (!(car.state.type in ARMED) && (!(car.state.type in GUNS) || GUNS[car.state.type].side)) { actions.trigger(car); label(); }
});
let friends = null;   // made once the world and every mode exist
let raceCity = null;
let enemies = null;   // made once the sticker and gold counters exist
const weapons = createWeapons(scene, {
  baddies: () => enemies,
  world, effects, traffic,
  onWreck: (x, y, z, pieces) => { effects.explode(x, y, z, 30); burst.shatter(pieces, 0, 0); },
});

// On foot, and first or third person (vehicle/Walker.js, controls/Views.js).
const keep = (key, value) => { try { localStorage.setItem(key, value); } catch { /* private mode */ } };
const walker = createWalker(scene);
const views = createViews(camera, setBlur);
const heroes = createHeroes(scene, walker, burst);
const aerial = createAerial(scene, walker, heroes);
let heroModes = null;
const horses = createHorses(scene, walker);
const unstick = createUnstick(car, world);
// Doors on the landmarks and airports, and the rooms behind them (walk mode only).
const inside = createInteriors(scene, { addGold: (n) => pickups.addGold(n) });
walker.doors = inside.doors;
const lifts = createLifts(scene, inside.doors);   // glass lifts up the tall buildings
const tapWalk = createTapWalk({ canvas, camera, walker,
  ground: (x, z) => (isle?.world || inside.room?.world || lifts.roof || world).groundAt(x, z),
  allowed: () => walking && garageUI.hidden && !document.body.classList.contains('nohud'),
});
// Out of the room, the city comes back: by the door (walker given), or because you are off elsewhere.
function leaveRoom(walk) {
  if (!inside.room) return;
  inside.leave(walk ? walker : null);
  showScene(scene, camera);
  views.snap();
}
let walking = false;
// The pirate island being walked on (world/Pirates.js), and the sword carried there.
let isle = null, pirates = null, swung = 0;
const dockButton = document.getElementById('dock');
const sword = new THREE.Group();
{
  const kit = createKit();
  kit.box('grey', 0, -2.1, 2, 0.35, 0.5, 3.6);
  kit.box('brown', 0, -2.3, 0.4, 1.3, 0.9, 0.35);
  kit.build(sword);
}
// Moor the boat beside the jetty and step onto it.
function goAshore(port) {
  const s = car.state, keep = s.y, b = pirates.berth(port, BOATS[s.type].radius), at = pirates.step(port);
  car.place(b.x, b.z, b.heading);
  s.y = car.group.position.y = keep;
  car.group.visible = true;
  isle = pirates.ashore = port;
  walker.ashore = null;
  horses.hide();
  heroes.use('driver');
  heroes.dress(driver);
  walker.start(at.x, at.y, at.z, at.heading);
  walker.hand?.add(sword);
}
const viewButton = document.getElementById('view'), walkButton = document.getElementById('walk');
// The same switch sits in the three-lines menu and, on foot, on the play screen.
const menuView = document.getElementById('to-view');
function toggleView() {
  replay.cancel();
  if (!garageUI.hidden) setGarage(false);   // from the garage, go straight to the new view
  const first = views.toggle();
  viewButton.classList.toggle('lit', first);
  menuView.classList.toggle('lit', first);
  menuView.setAttribute('aria-pressed', first);
  keep('legocity.view', first ? 'first' : 'third');
}
viewButton.addEventListener('click', toggleView);
menuView.addEventListener('click', toggleView);
if (localStorage.getItem('legocity.view') === 'first') {   // as it was left; the garage stays open
  views.toggle();
  viewButton.classList.add('lit');
  menuView.classList.add('lit');
  menuView.setAttribute('aria-pressed', true);
}
function setWalking(on) {
  if (on) dogfight.stop();
  if (on) flight.stop();
  if (on === walking) return;
  if (on && raceCity?.active) raceCity.leave();   // no walking there: back to the city first
  lifts.leave();
  if (!on && inside.room) leaveRoom(true);   // the car never follows you into a room
  if (on) { kart.stop(); setDive(false); leaveMoon(); }   // nothing else may keep the screen
  replay.cancel();
  slowMo.stop();
  const s = car.state, w = walker.state;
  walking = on;
  views.snap();   // the camera cuts straight to the new view, no glide
  const port = on && BOATS[s.type] && inOcean(s.x, s.z) && pirates.portNear(s.x, s.z);
  if (port) goAshore(port);
  else if (on) {
    // In the air, on water, at sea or driving the train: get off at the nearest road. A boat stays afloat.
    const sea = inOcean(s.x, s.z);
    if (sea || s.loop || !car.group.visible || world.isWater?.(s.x, s.z) || s.y - world.groundAt(s.x, s.z) > 3) {
      const from = sea ? ashore || { x: 0, z: 60 } : s;
      const out = world.roadPoint(from.x, from.z) || { x: 0, z: 60, heading: 0 };
      if (BOATS[s.type]) walker.ashore = out;
      else car.place(out.x, out.z, out.heading);
      car.group.visible = true;
    }
    const at = BOATS[s.type] && walker.ashore ? walker.ashore : s;
    s.y = car.group.position.y = at === s ? world.groundAt(s.x, s.z) : s.y;
    // Step out into clear space by the vehicle. It waits on the ground; a pilot floats down.
    const { x, z } = walker.clearSpot(at, world);
    walker.ashore = null;
    heroes.dress(driver);
    walker.start(x, world.groundAt(x, z), z, at.heading);
    if (at === s) {
      car.place(s.x, s.z, s.heading);
      s.y = car.group.position.y = world.groundAt(s.x, s.z);
    }
    world.city.warp(x, z);
  } else {
    walker.group.visible = false;
    heroes.hide();
    aerial.stop();
    heroModes?.stop();
    horses.hide();
    // Too far to walk back: the vehicle comes to you. From an island the boat stays moored.
    const moored = !!isle;
    if (isle) { isle = pirates.ashore = null; sword.removeFromParent(); }
    if (!moored && Math.hypot(s.x - w.x, s.z - w.z) > 25 && (!BOATS[s.type] || inOcean(w.x, w.z))) car.place(w.x, w.z, w.heading);
    camHeading = s.heading;
  }
  walkButton.classList.toggle('lit', on);
  document.body.classList.toggle('walking', on);
  label();
}
walkButton.addEventListener('click', () => { setWalking(false); doorSounds(true); });
// The car door, and for vehicles with a motor, the engine catching.
function doorSounds(starting) {
  clip('door-close', 0.6);
  const voice = ENGINES[car.state.type]?.[0];
  if (starting && voice !== 'float' && voice !== 'hover') setTimeout(() => clip('engine-start', 0.5), 260);
}
const roadUnderfoot = () => { const s = walker.state, p = world.roadPoint(s.x, s.z); return Math.hypot(p.x - s.x, p.z - s.z) < 9; };
// Heroes: chosen from the menu; the swing button is only there on foot.
const heroSheet = document.getElementById('heroes');
document.getElementById('to-heroes').addEventListener('click', () => { heroSheet.hidden = false; });
document.getElementById('hero-go').addEventListener('click', () => {
  heroSheet.hidden = true;
  if (!garageUI.hidden) setGarage(false);
  if (isle) setWalking(false);
  heroModes.stop(true);
  if (walking) { heroes.dress(driver); label(); }
  else setWalking(true);
  if (heroes.power === 'glide') aerial.perch(world, walker.state.x, walker.state.z);   // start up high
});
heroSheet.querySelector('[data-close]').addEventListener('click', () => { if (walking) { heroes.dress(driver); label(); } });
document.getElementById('swing').addEventListener('pointerdown', (e) => { e.preventDefault(); heroes.swing(world); });
// Horses: picked by picture, then WHISTLE gets out and calls yours.
const horseSheet = document.getElementById('horses');
document.getElementById('to-horses').addEventListener('click', () => { horseSheet.hidden = false; });
document.getElementById('horse-go').addEventListener('click', () => {
  horseSheet.hidden = true;
  if (!garageUI.hidden) setGarage(false);
  if (isle) setWalking(false);
  heroes.person();
  if (walking) heroes.dress(driver);
  else setWalking(true);
  horses.whistle(world);
  label();
});
addEventListener('keydown', (e) => { if (walking && !horses.riding && e.code === 'KeyF') heroes.swing(world); });
document.getElementById('to-walk').addEventListener('click', () => {
  if (!garageUI.hidden) setGarage(false);
  if (!walking) doorSounds(false);
  walkAsDriver();
});
// WALK is always on foot as yourself: the driver picked in the garage, whatever you were before.
function walkAsDriver() {
  heroModes.stop(true);
  heroes.use('driver');
  if (!walking) return setWalking(true);
  if (isle) return;
  horses.dismount(world);
  aerial.stop();
  lifts.leave();
  heroes.dress(driver);
  label();
}

// Bullet time (fx/SlowMo.js) after a crash or a mega jump.
const BULLET_MS = 2500;
const MEGA_AIR = 0.8;
const HANG_SCALE = 0.6;
const replay = createReplay(document.getElementById('replay'), car, camera, effects);

// Garage: its own full screen. Pick a vehicle and a paint colour, spin it, then GO.
// The choice and each vehicle's colour are remembered on the device.
const garageUI = document.getElementById('garage');
// Vehicle buttons show a small picture (made by tools/thumbs.js). The name stays until it has arrived.
garageUI.querySelectorAll('[data-car]').forEach((b) => {
  if (!b.getAttribute('aria-label')) b.setAttribute('aria-label', b.textContent);
  const img = new Image();
  img.alt = '';
  img.onload = () => { b.classList.add('pic'); b.replaceChildren(img); };
  picture(img, `./assets/thumbs/${b.dataset.car}.webp`);
});
createSimple(picture);
createIcons(document.getElementById('controls'));
const garage = createGarage(environment);
let saved = {};
try { saved = JSON.parse(localStorage.getItem('legocity.garage')) || {}; } catch { /* damaged save: start fresh */ }
let picked = typeof saved.car === 'string' ? saved.car : 'red';
const paint = saved.paint && typeof saved.paint === 'object' ? saved.paint : {};
let driver = saved.driver || 'none', sticker = saved.sticker || 'none', pet = saved.pet || 'none';
for (const part of Object.keys(PARTS)) if (PARTS[part][saved.build?.[part]] !== undefined) build[part] = saved.build[part];
const riders = createAccessories(scene);
const boat = createBoat(scene);
const ocean = createOcean(scene);
let ashore = { x: 0, z: 0 };   // where the last land vehicle was: WALK at sea steps off there
const boosters = createBoosters(scene);
const wash = createCarWash(scene);
riders.set(driver, sticker, pet);
const mark = (attr, value) => garageUI.querySelectorAll(`[${attr}]`)
  .forEach((b) => b.classList.toggle('picked', b.getAttribute(attr) === value));
function choose() {
  car.setType(picked, paint[picked]);
  garage.show(picked, paint[picked], driver, sticker, pet);
  riders.set(driver, sticker, pet);
  mark('data-pet', pet);
  mark('data-driver', driver);
  mark('data-sticker', sticker);
  garageUI.querySelector('.parts').hidden = picked !== 'custom';
  for (const part of Object.keys(PARTS)) garageUI.querySelector(`[data-part="${part}"]`).textContent = PARTS[part][build[part]];
  mark('data-car', picked);
  mark('data-paint', paint[picked]);
  label();
  localStorage.setItem('legocity.garage', JSON.stringify({ car: picked, paint, driver, sticker, pet, build }));
}
let pit = null;   // made once the mode menu exists
let bricks = null;
function setGarage(open) {
  bricks?.stop();
  pit?.stop();
  setDive(false);
  replay.cancel();
  if (open) { railway.quit(); missions.stop(); flight.stop(); dogfight.stop(); kart.stop(); raceCity?.stop(); closeEnd(); setWalking(false); if (moon?.phase) leaveMoon(); }
  garageUI.hidden = !open;
  document.body.classList.toggle('in-garage', open);
  showScene(open ? garage.scene : scene, open ? garage.camera : camera);
  if (open) choose();
}
if (saved.car) car.setType(picked, paint[picked]);
// Three saved builds, on the garage's SAVED tab.
createSaved(garageUI, picture, {
  get: () => ({ car: picked, paint: paint[picked], driver, sticker, pet, build: { ...build } }),
  set: (s) => {
    picked = s.car; paint[picked] = s.paint; ({ driver, sticker, pet } = s);
    Object.assign(build, s.build);
    choose();
    beep();
  },
});
label();
// The three-lines menu holds every setting. The game waits while it is open.
const settings = document.getElementById('settings');
document.getElementById('menu').addEventListener('click', () => { settings.hidden = false; });
settings.addEventListener('click', (e) => { if (e.target.closest('button')) settings.hidden = true; });
// Full screen hides the browser bar and the phone's own bars. iPhone Safari has no such call, so no button there.
const full = document.getElementById('fullscreen');
full.hidden = !document.documentElement.requestFullscreen;
full.addEventListener('click', () => {
  (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen({ navigationUI: 'hide' })).catch(() => {});
});
document.addEventListener('fullscreenchange', () => full.setAttribute('aria-pressed', !!document.fullscreenElement));
document.getElementById('to-garage').addEventListener('click', () => setGarage(true));
// The Tesla section swaps the paint dots for Tesla's own colours.
function paints(tab) {
  if (!['car', 'race', 'tesla', 'fun', 'truck', 'jam', 'fly', 'dragons', 'boat', 'military'].includes(tab)) return;
  garageUI.querySelectorAll('[data-paint]').forEach((b) => { b.hidden = b.dataset.paint.startsWith('tesla') !== (tab === 'tesla'); });
}
garageUI.addEventListener('click', (e) => {
  const pick = e.target.closest('[data-car]'), swatch = e.target.closest('[data-paint]');
  if (pick) picked = pick.dataset.car;
  if (swatch) paint[picked] = swatch.dataset.paint;
  const who = e.target.closest('[data-driver]'), decal = e.target.closest('[data-sticker]');
  const part = e.target.closest('[data-part]'), tab = e.target.closest('[data-tab]');
  const friend = e.target.closest('[data-pet]');
  if (friend) pet = friend.dataset.pet;
  if (who) driver = who.dataset.driver;
  if (decal) sticker = decal.dataset.sticker;
  if (part) build[part.dataset.part] = (build[part.dataset.part] + 1) % PARTS[part.dataset.part].length;
  // MAP opens the big map over the garage: a picture on a small one was too easy to miss.
  if (tab?.dataset.tab === 'map') { travelSheet.hidden = false; travelMap.draw(); return; }
  if (tab) {
    mark('data-tab', tab.dataset.tab);
    garageUI.querySelectorAll('[data-list]').forEach((l) => { l.hidden = l.dataset.list !== tab.dataset.tab; });
    paints(tab.dataset.tab);
  }
  if (pick || swatch || who || decal || part || friend) choose();
  if (friend) bark();
  if (pick) beep();   // hear the new vehicle
  if (e.target.closest('[data-drive]')) {
    setGarage(false);
    document.body.classList.toggle('boating', !!BOATS[picked]);
    landCar = null;
    driveFromGarage();
    if (picked === 'submarine') setDive(true);   // straight down under the sea
  }
});
// Drag across the workshop to spin the vehicle. Only drags that start on the picture count.
let spinner = null, dragX = 0;
canvas.addEventListener('pointerdown', (e) => {
  if (garageUI.hidden || spinner !== null) return;
  spinner = e.pointerId;
  dragX = e.clientX;
  canvas.setPointerCapture(e.pointerId);
  garage.grab();
});
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerId !== spinner) return;
  garage.drag(e.clientX - dragX);
  dragX = e.clientX;
});
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(type, (e) => {
  if (e.pointerId !== spinner) return;
  spinner = null;
  garage.release();
});
addEventListener('garage-stick', (e) => garage.stick(e.detail));   // a controller's right stick

// A picture on the map does what its button does.
const goTo = (place) => document.querySelector(`#places [data-place="${place}"]`).click();
// Where a tap on the map lands. No roads in the mountains: arrive at the foot of them, facing the peaks.
function arrive(x, z) {
  return inMountains(x, z) ? { x: MOUNTAINS.x, z: MOUNTAINS.z + MOUNTAINS.r - 20, heading: Math.PI } : world.roadPoint(x, z);
}
// Quick travel from the menu: the same map, and a button for each favourite place.
const travelSheet = document.getElementById('travel');
// Venice's button lends a land driver a gondola, and gives their own vehicle back on leaving.
function canalCraft(at) {
  const lend = (type) => { car.setType(type, paint[type]); document.body.classList.toggle('boating', !!BOATS[type]); label(); };
  if ((at.punt || at.sail) && !BOATS[car.state.type]) { landCar = car.state.type; lend(at.punt ? 'gondola' : 'pirate'); }
  else if (landCar && !inCanal(at.x, at.z) && !inOcean(at.x, at.z)) { if (['gondola', 'pirate'].includes(car.state.type)) lend(landCar); landCar = null; }
}
function quickGo(at) {
  travelSheet.hidden = true;
  if (!garageUI.hidden) setGarage(false);
  missions.stop();
  closeEnd();
  // A boat cannot go ashore: picking a place on land swaps it for a car, so you get where you chose.
  if (BOATS[car.state.type] && !at.punt && !at.sail && !world.isWater(at.x, at.z) && !inCanal(at.x, at.z) && !inOcean(at.x, at.z)) {
    car.setType('red', paint.red);
    document.body.classList.remove('boating');
    label();
  }
  jumpTo(at, '');
}
const travelMap = createMap(document.getElementById('travel-map'), car, (x, z, place) => (place ? goTo(place) : quickGo(arrive(x, z))));
document.getElementById('to-map').addEventListener('click', () => { travelSheet.hidden = false; travelMap.draw(); });
travelSheet.querySelector('[data-close]').addEventListener('click', () => { travelSheet.hidden = true; });
// Where a named place puts the vehicle.
function placeAt(place) {
  const gate = places.zoo.entrance, boat = BOATS[car.state.type];
  const famous = LANDMARKS.find((l) => l.kind === place);
  const town = THEMES.find((t) => t.id === place);
  if (town) return town.id === 'venice' ? VENICE_START : town.id === 'sanfran' ? SF_START : { x: town.x, z: town.z - 60, heading: 0 };   // into the middle, its big sight just ahead
  // Just south of a famous place, on the road in front, looking at it.
  if (famous) return { x: famous.x, z: famous.z - 180, heading: 0 };
  return {
    home: () => ({ x: 0, z: 0, heading: 0 }),
    pirates: () => { const i = pirates.isles[0], p = i.at(0, i.r + 170); return { x: p.x, z: p.z, heading: Math.atan2(-i.ux, -i.uz), sail: true }; },
    city: () => world.roadPoint(CITY.x, CITY.z),
    river: () => (boat ? { x: (RIVER.x0 + RIVER.x1) / 2, z: -2400, heading: 0 } : { x: RIVER.x0 - 45, z: -2400, heading: Math.PI / 2 }),
    freeway: () => ({ x: FREEWAY.x, z: -2900, heading: Math.PI }),
    mountains: () => arrive(MOUNTAINS.x, MOUNTAINS.z),
    airport: () => world.runway,
    airport2: () => world.runway2,
    parafield: () => PARAFIELD_START,
    zoo: () => world.roadPoint(gate.x - 24, gate.z),
    // King William Street heading north, and the south gate of the Oval.
    adelaide: () => { const [x, z] = toWorld(0, -300); return { x, z, heading: 0 }; },
    oval: () => { const [x, z] = toWorld(OVAL.e, OVAL.n - OVAL.b - 45); return { x, z, heading: 0 }; },
    desert: () => world.roadPoint(DESERT.x, DESERT.z),
    // Heading north up the middle of the quarter.
    // At the foot of the highway, looking up it.
    neon: () => ({ x: (NEON.x0 + NEON.x1) / 2 - 60, z: -120, heading: 0 }),
    mansions: () => ({ x: MANSIONS.x + 30, z: MANSIONS.z - 60, heading: 0 }),
    danger: () => ({ x: DANGER.x + 30, z: DANGER.z - 90, heading: 0 }),
  }[place]();
}
document.getElementById('places').addEventListener('click', (e) => {
  const place = e.target.closest('[data-place]')?.dataset.place;
  if (place === 'raceway') { quickGo(placeAt('home')); raceCity.enter(); }
  else if (place) quickGo(placeAt(place));
});
// GO drops the driver somewhere new each time: any place on the menu, except the canals (which swap the
// vehicle for a gondola) and the runways (kept for planes).
const STARTS = [...document.querySelectorAll('#places [data-place]')].map((b) => b.dataset.place)
  .filter((p) => !['venice', 'airport', 'airport2', 'raceway', 'pirates'].includes(p));
let lastStart = null, fresh = true;   // fresh: a new game, not yet driven off
function randomStart() {
  const rest = STARTS.filter((p) => p !== lastStart);
  lastStart = rest[Math.floor(Math.random() * rest.length)];
  return placeAt(lastStart);
}
function seaStart() {
  const a = Math.random() * Math.PI * 2, r = Math.random() * 600;   // short of the big islands
  return { x: OCEAN.x + Math.cos(a) * r, z: OCEAN.z + Math.sin(a) * r, heading: Math.random() * Math.PI * 2 };
}
function driveFromGarage() {
  const first = fresh;
  fresh = false;
  if (!inOcean(car.state.x, car.state.z)) ashore = { x: car.state.x, z: car.state.z };
  if (BOATS[picked]) jumpTo(seaStart(), 'THE OCEAN');
  else if (picked === 'seaplane') {
    const far = () => (Math.random() - 0.5) * 6000;
    jumpTo({ ...(world.waterSpot(far(), far()) || seaStart()), heading: 0 }, 'THE SEA');
  } else if (PLANES.includes(picked)) jumpTo(Math.random() < 0.5 ? world.runway : world.runway2, 'AIRPORT');   // ready to take off
  else if (!first || !onMap(car.state)) jumpTo(randomStart(), '');   // a new game is already somewhere new
}
// STUNT button: hop to the next big jump or voted place, turn about.
let nextStop = 0;
document.getElementById('stunt').addEventListener('click', () => {
  const n = Math.floor(nextStop / 2), place = nextStop % 2 === 0;
  nextStop = (nextStop + 1) % (2 * JUMPS.length);
  if (place) return jumpTo(places.stops[n % places.stops.length], '');
  const j = JUMPS[n];
  jumpTo(world.jumps.startOf(j), j.name);
});
// Zoo mode: straight to the zoo gate on foot, everyone's happiness back to the start. The vehicle
// waits outside.
function enterZoo() {
  setGarage(false);
  const gate = places.zoo.entrance;
  jumpTo({ x: gate.x - 24, z: gate.z, heading: gate.heading }, '');
  setWalking(true);
  walker.start(gate.x, 0, gate.z, gate.heading);
  places.zoo.reset();
}
// Everyone happy: the shared end screen. Revisit, another mode, or back to the streets in the vehicle.
window.addEventListener('zoo-complete', () => showEnd({
  title: 'WELL DONE!', labels: { again: 'Revisit' }, onAgain: enterZoo,
  onRoam: () => { const gate = places.zoo.entrance; jumpTo(world.roadPoint(gate.x - 24, gate.z), ''); },
}));
var landCar;   // what a gondola was lent in place of (var: jumpTo may run early)
function jumpTo(at, name) {
  lifts.leave();
  leaveRoom();
  railway.quit();   // or the train carries you straight off again
  setDive(false);
  if (typeof leaveMoon === 'function') leaveMoon();
  flight.stop();
  dogfight.stop();
  kart.stop();
  raceCity?.stop();
  setWalking(false);
  canalCraft(at);
  dockButton.hidden = true;
  if (BOATS[car.state.type] && !world.isWater(at.x, at.z) && !inCanal(at.x, at.z) && !inOcean(at.x, at.z)) at = { x: OCEAN.x, z: OCEAN.z, heading: 0 };   // boats only go to sea and canals
  replay.cancel();
  car.place(at.x, at.z, at.heading);
  camHeading = at.heading;
  world.city.warp(at.x, at.z);
  const [back, up] = chaseRig(chaseView());
  camera.position.set(at.x - Math.sin(at.heading) * back, up, at.z - Math.cos(at.heading) * back);
  say(name);
}
// No pop-up words and no cheering: these events only earn stickers. The voice is for missions.
function say(text) {
  if (/^(GIANT|ROCKET|BOING|MAGNET)/.test(text)) award('power');
  if (/GOLD/.test(text)) award('gold');
}
const pickups = createPickups(scene, world.city.fixedLoops, say);
pirates = createPirates(scene, { burst, gold: (n) => pickups.addGold(n) });
dockButton.addEventListener('click', () => {
  dockButton.hidden = true;
  if (!walking) { doorSounds(false); setWalking(true); }
});
const events = createEvents(scene, world, { burst, party, gold: (n) => pickups.addGold(n) });
// Falling rainbow power packs (fx/Rainbow.js). Traffic it hits flies apart without slowing anyone.
const rainbow = createRainbow(scene, { world, traffic, enemies: () => enemies, effects, burst, group: car.group,
  wrecked: (x, y, z, pieces, size, heading) => crash.smash(x, y, z, pieces, size, heading, 40, Math.sin(heading) * 30, Math.cos(heading) * 30) });
// Learning challenges every ten minutes of free roam (world/FreeRoamLearningTriggers.js), with a menu switch.
const learning = createLearning(scene, { world, speak, award, burst, button: document.getElementById('learning'),
  repaint: (colour) => { paint[car.state.type] = colour; car.setType(car.state.type, colour); label(); } });
let shieldUntil = 0;
enemies = createEnemies(scene, { world, burst, effects, onBump: () => { shieldUntil = performance.now() + 4000; }, onBeaten: () => { pickups.addGold(5); pop(); } });
const danger = createDangerZone(scene, { burst, effects, onBeaten: () => { pickups.addGold(5); pop(); } });
const seaLife = createSeaLife(scene);
// Rare giant monsters and natural disasters in free roam (world/Disasters.js).
const disasters = createDisasters(scene, { world, burst, effects, speak, award, party, gold: (n) => pickups.addGold(n),
  aim: (at) => missions.aim(at), shots: () => arsenal.hits(), glowing: () => rainbow.on,
  claim: (name, text, press) => { claimed[name] = { text, press }; label(); },
  release: () => { delete claimed.missile; label(); } });
const arsenal = createArsenal(scene, {
  world, effects, traffic, foes: () => [...enemies.foes, ...danger.foes], hit: (...a) => enemies.hit(...a) || danger.hit(...a),
  onWreck: (x, y, z, pieces) => { effects.explode(x, y, z, 30); burst.shatter(pieces, 0, 0); },
});
// Giant Christmas trees and their exploding presents (world/Christmas.js).
const christmas = createChristmas(scene, { world, effects, burst, gold: (n) => pickups.addGold(n), shots: () => arsenal.hits(), glowing: () => rainbow.on });
// The menu switch for random enemies, remembered on the device. On unless turned off.
const foeButton = document.getElementById('foes');
let foesOn = localStorage.getItem('legocity.enemies') !== 'off';
foeButton.classList.toggle('off', !foesOn);
foeButton.addEventListener('click', () => {
  foesOn = !foesOn;
  foeButton.classList.toggle('off', !foesOn);
  localStorage.setItem('legocity.enemies', foesOn ? 'on' : 'off');
});
// The menu switch for slow motion on destruction, remembered on the device.
const slowButton = document.getElementById('slowmo');
slowButton.classList.toggle('off', !slowMo.wrecks);
slowButton.addEventListener('click', () => {
  slowMo.wrecks = !slowMo.wrecks;
  if (!slowMo.wrecks) slowMo.stop();
  slowButton.classList.toggle('off', !slowMo.wrecks);
  localStorage.setItem('legocity.slowmo', slowMo.wrecks ? 'on' : 'off');
});
// Far parts of the city join and leave the smashing and gold as they are built and taken down.
const pads = createPads(scene, world);
const sky = createSky(scene, burst, pickups.addGold, world.tallest);
const train = createTrain(scene, world.colliders);
const railway = createRailway(scene, effects, { car, world });
const balloons = createBalloons(scene, { world, burst, onPop: () => { pickups.addGold(1); pop(); buzz(25); } });
const places = createPlaces(scene, { car, world, burst, effects, camera, reward: pickups.addGold });
places.stops.splice(1, 0, railway.station);   // STUNT visits the train station too
const weather = createWeather(scene, world, burst, document.getElementById('rain'), document.getElementById('rain-tint'));
// RESET in the sliders panel also puts every menu switch back the way it started.
document.getElementById('tuning-reset').addEventListener('click', () => {
  const press = (id) => document.getElementById(id).click();
  if (views.first) {
    views.toggle();
    viewButton.classList.remove('lit');
    menuView.classList.remove('lit');
    menuView.setAttribute('aria-pressed', false);
    keep('legocity.view', 'third');
  }
  if (night) nightButton.click();
  if (!foesOn) press('foes');
  if (slowMo.wrecks) press('slowmo');
  steering.reset();
  layout.reset();
  editor.reset();
  if (localStorage.getItem('legocity.clean') === '1') press('clean');
  extras.reset();
  weather.reset();
});
world.city.onBuild = (chunk) => { world.smash.add(chunk.meshes); pickups.add(chunk); pads.add(chunk); };
world.city.onDrop = (chunk) => { world.smash.remove(chunk.meshes); pickups.drop(chunk); pads.drop(chunk); };
const extras = createExtras(canvas);
// Game modes borrow a vehicle; calling what this returns gives the player's own back.
function ride(type) {
  setWalking(false);
  const atSea = (t) => BOATS[t] || FLIERS[t];
  const use = type || (atSea(car.state.type) ? 'red' : car.state.type);
  const from = { x: car.state.x, z: car.state.z, heading: car.state.heading };
  landCar = null;   // the mode's vehicle is not a lent one: quick travel must not take it back
  car.setType(use, paint[use]);
  document.body.classList.toggle('boating', !!BOATS[use]);
  label();
  return () => {
    car.setType(picked, paint[picked]);
    document.body.classList.toggle('boating', !!BOATS[picked]);
    label();
    if (BOATS[picked]) jumpTo(car.state, 'THE SEA');   // back to the water
    else if (inOcean(car.state.x, car.state.z)) jumpTo(inOcean(from.x, from.z) ? world.roadPoint(ashore.x, ashore.z) : from, '');   // back ashore
  };
}
const missions = createMissions(scene, { pirates, world, camera, burst, speak, award, jumpTo, roadPads: pads, input: input.state, ride, leave: () => setGarage(false),
  claim: (name, text, press) => { claimed[name] = { text, press }; label(); },
  release: () => { delete claimed.action; delete claimed.missile; label(); },
});
// Pit stop (world/PitStop.js): wheels, fuel and a wash in the garage, on the player's own vehicle.
function openPit() {
  setGarage(true);
  // Only things with wheels come into the pits.
  if (BOATS[picked] || PLANES.includes(picked)) garage.show('red', paint.red, driver, sticker, pet);
  pit.start();
}
pit = createPitStop({ garage, garageUI, speak, onDone: () => award('pit'), onQuit: () => { closeEnd(); setGarage(false); }, onChoose: () => { setGarage(false); missions.open(); } });
missions.addMode('PIT STOP', 'assets/missions/pit.jpg', openPit);
missions.addMode('ZOO', 'assets/missions/zoo.jpg', enterZoo);
// Brick building (world/modes/BrickMode.js): its own little scene in place of the city.
bricks = createBrickMode({ speak, award, onOpen: (s, c) => { showScene(s, c); setBlur(false); engine(null); }, onClose: () => { showScene(scene, camera); setBlur(!views.first); },
  onRoam: () => {}, onChoose: () => missions.open() });
missions.addMode('BRICKS', bricks.icon(), bricks.start);
// Train mode: aboard the steam train at the station. HORN blows its whistle; the arrow button gets off.
missions.addMode('TRAIN', 'assets/missions/train.jpg', () => {
  setGarage(false);
  if (BOATS[car.state.type]) { car.setType('red', paint.red); label(); }
  jumpTo(railway.station, '');
  railway.drive();
});
// Web swinging and cape gliding (vehicle/Aerial.js), from the picker or as modes.
heroModes = createHeroModes(scene, {
  world, walker, aerial, heroes, missions,
  enter: (spot) => { setGarage(false); jumpTo(spot, ''); setWalking(true); walker.start(spot.x, world.groundAt(spot.x, spot.z), spot.z, spot.heading); },
  leave: () => {},
});
// Moon rocket (world/modes/MoonMode.js): it takes over the screen until it is done or left.
const moon = createMoon({ scene, world, effects, follow, showScene, addGold: (n) => pickups.addGold(n) });
function leaveMoon() {
  if (!moon.phase) return;
  moon.end();
  showScene(scene, camera);
  car.group.visible = true;
}
// Where the crash will look biggest: the spot in the start area with the most standing around it.
function busiest() {
  const tall = world.colliders.filter((c) => c.top > 6 && Math.abs(c.minX) < 230 && Math.abs(c.minZ) < 230);
  let best = { x: 0, z: 0 }, most = -1;
  for (const c of tall) {
    const x = (c.minX + c.maxX) / 2, z = (c.minZ + c.maxZ) / 2;
    const n = tall.reduce((sum, o) => sum + (Math.hypot(o.minX - x, o.minZ - z) < 60 ? Math.min(o.top, 40) : 0), 0);
    if (n > most) { most = n; best = { x, z }; }
  }
  return best;
}
// A stretch of road near the start with nothing between the camera and the rocket.
function launchSpot() {
  let best = null, fewest = Infinity;
  for (let i = 0; i < 40 && fewest; i++) {
    const at = world.roadPoint(((i % 5) - 2) * 45, 40 + Math.floor(i / 5) * 30);
    const fx = Math.sin(at.heading), fz = Math.cos(at.heading);
    const inWay = world.colliders.filter((c) => {
      if (c.top < 3) return false;
      const dx = (c.minX + c.maxX) / 2 - at.x, dz = (c.minZ + c.maxZ) / 2 - at.z;
      const along = dx * fx + dz * fz, side = Math.abs(dx * fz - dz * fx);
      return along > -34 && along < 22 && side < 9;
    }).length;
    if (inWay < fewest) { fewest = inWay; best = at; }
  }
  return best;
}
function enterMoon() {
  leaveMoon();
  setGarage(false);
  jumpTo(launchSpot(), '');
  car.group.visible = false;
  const { x, z, heading } = car.state;
  moon.start({ x: x + Math.sin(heading) * 14, z: z + Math.cos(heading) * 14, heading }, busiest());
}
moon.again = enterMoon;
moon.home = () => { leaveMoon(); jumpTo(world.roadPoint(0, 40), ''); };
missions.addMode('MOON', 'assets/missions/moon.jpg', enterMoon);
missions.addMode('MOON BUGGY', 'assets/missions/moonbuggy.jpg', () => {
  leaveMoon();
  setGarage(false);
  setWalking(false);
  replay.cancel();
  slowMo.stop();
  moon.drive();
});
// The rollercoaster: from GAME MODES, or drive onto the gold square at its station.
const funfair = LANDMARKS.find((l) => l.kind === 'coaster');
const boarding = { x: funfair.x, z: funfair.z + STATION.dz - 12 };
function rideCoaster() {
  leaveMoon();
  setGarage(false);
  setWalking(false);
  replay.cancel();
  slowMo.stop();
  if (BOATS[car.state.type]) { car.setType('red', paint.red); label(); }
  jumpTo({ x: boarding.x - 24, z: boarding.z, heading: -Math.PI / 2 }, '');   // parked beside the station for afterwards
  chooseRide(boardRide);
}
let lastRide = 'dragon';
function boardRide(id) {
  lastRide = id;
  leaveMoon();
  car.group.visible = false;
  moon.ride(funfair.x, funfair.z, id);
}
moon.off = () => { showScene(scene, camera); car.group.visible = true; };
moon.rideAgain = () => boardRide(lastRide);
moon.rideOther = () => chooseRide(boardRide);
missions.addMode('ROLLERCOASTER', 'assets/missions/coaster.jpg', rideCoaster);
document.getElementById('play-list').addEventListener('click', leaveMoon, true);
// Passenger plane trip (world/Flight.js): the home airport to the far one.
const flight = createFlight(scene, { world, missions, jumpTo, ride, speak });
missions.addMode('FLY', 'assets/missions/flight.jpg', flight.choose);
document.getElementById('play-list').addEventListener('click', () => flight.stop(), true);
const targets = createTargets(scene, world, burst);
const toys = createToys(scene, world, burst);
const pals = createPals(scene, world, burst);
document.getElementById('ramp-drop').addEventListener('click', () => pals.dropRamp(car.state));
// Sky battle (world/Dogfight.js): the car is put away while it runs.
let keySpace = false;   // Space fires in the battle, so it must not also roll
for (const type of ['keydown', 'keyup']) window.addEventListener(type, (e) => { if (e.code === 'Space') keySpace = type === 'keydown'; }, true);
const dogfight = createDogfight(scene, {
  camera, world, effects, burst, views, follow,
  onChoose: () => missions.open(),
  onStart() {
    setWalking(false);
    replay.cancel();
    slowMo.stop();
    car.group.visible = false;
    riders.set('none', 'none', 'none');
    return car.state;
  },
  onStop(plane) {
    car.group.visible = true;
    riders.set(driver, sticker, pet);
    // Back to the streets, under where the battle ended.
    const at = BOATS[car.state.type] ? car.state : world.roadPoint(plane.x, plane.z);   // a boat stays at sea
    car.place(at.x, at.z, at.heading);
    camHeading = at.heading;
    world.city.warp(at.x, at.z);
    label();
  },
});
missions.addMode('SKY BATTLE', 'assets/missions/dogfight.jpg', dogfight.choose);
// Picking anything from the mode menu ends a battle that is still running.
document.getElementById('play-list').addEventListener('click', () => dogfight.stop(), true);
// Kart race (world/KartRace.js), picked from the mode menu.
const kart = createKart(scene, {
  car, effects, camera, actions, views, follow, riders, boosters, input, environment, renderer,
  paintOf: (type) => paint[type],
  onChoose: () => missions.open(),
  onStart() {
    if (!garageUI.hidden) setGarage(false);
    setWalking(false);
    replay.cancel();
    slowMo.stop();
  },
  onExit: (at) => { car.group.visible = true; label(); jumpTo(at, ''); },
  rival: () => friends?.friend?.at?.race,
  waitFor: (track) => !!friends?.linked && friends.invited && friends.friend?.at?.race?.track !== track,
  onBegin: (track, joined) => { if (!joined) friends?.invite('KART RACE', track); },
});
missions.addMode('KART RACE', 'assets/missions/kart.jpg', () => kart.choose());
// Picking anything from the mode menu ends a race that is still running.
document.getElementById('play-list').addEventListener('click', () => kart.stop(), true);
// Race Car City (world/RaceCity.js): the toy stunt tracks, off the map.
raceCity = createRaceCity(scene, {
  car, effects, camera, actions, views, follow, riders, boosters, input, sliders,
  paintOf: (type) => paint[type],
  onStart() {
    if (!garageUI.hidden) setGarage(false);
    setWalking(false);
    setDive(false);
    leaveMoon();
    flight.stop();
    dogfight.stop();
    kart.stop();
    railway.quit();
    replay.cancel();
    slowMo.stop();
  },
  onExit: (at) => { car.group.visible = true; label(); jumpTo(at, ''); },
});
missions.addMode('RACE CITY', 'assets/missions/raceway.jpg', () => { raceCity.enter(); label(); });
document.getElementById('play-list').addEventListener('click', () => raceCity.stop(), true);
createComfort();
const trailers = createTrailers(scene, world);
const dive = createDive({ addGold: pickups.addGold });
createInstall(document.getElementById('side'));
// Under water the trick button is UP.
function setDive(on) {
  if (on === dive.on) return;
  diving = on;
  if (on) dive.start(); else dive.stop();
  document.body.classList.toggle('diving', on);
  showScene(on ? dive.scene : scene, on ? dive.camera : camera);
  label();
}

// The speed slider gives the vehicle more time per frame. It is taken in several short steps, so a
// fast setting does not skip through walls, ramps or the water's edge.
function drive(time) {
  const steps = Math.max(1, Math.ceil(sliders.values.speed / 100 - 0.01));
  let s, crashed = 0, hitAt = null, landedAir = 0, sprung = -1, loopEntered = false;
  for (let i = 0; i < steps; i++) {
    s = car.update(time / steps, input.state, world);
    if (s.crashed > crashed) ({ crashed, hitAt } = s);
    landedAir = Math.max(landedAir, s.landedAir);
    if (s.sprung >= 0) sprung = s.sprung;
    loopEntered ||= s.loopEntered;
  }
  return Object.assign(s, { crashed, hitAt, landedAir, sprung, loopEntered });   // what happened on any step
}
// Where the camera wants to be for the vehicle as it is now: fills desired and lookAt.
// The vehicle's true width, height and length, measured again only when the model changes.
const bounds = new THREE.Box3(), dims = new THREE.Vector3();
let measured = '';
function measure() {
  const g = car.group;
  const id = car.state.type + g.scale.x + g.children.map((m) => m.id).join();
  if (id === measured) return dims;
  measured = id;
  const at = g.position.clone(), turned = g.quaternion.clone();
  g.position.set(0, 0, 0);
  g.quaternion.identity();
  g.updateMatrixWorld(true);
  bounds.setFromObject(g).getSize(dims);
  g.position.copy(at);
  g.quaternion.copy(turned);
  g.updateMatrixWorld(true);
  return dims;
}
// How many times further than `base` the camera must be for the whole vehicle to fit, with room
// to see ahead. `angle` is how steeply it looks down. The sliders (rig) apply on top.
function framing(base, angle) {
  const { x: wide, y: high, z: long } = measure(), tall = camera.aspect < 1;
  const half = Math.tan((tall ? 26 : 18) * Math.PI / 180);   // the chase lens, see Views.lens
  const forHeight = (high * Math.cos(angle) + long * Math.sin(angle)) / (2 * half * (tall ? 0.36 : 0.48));
  const forWidth = wide / (2 * half * camera.aspect * (tall ? 0.62 : 0.45));
  return Math.min(5, (Math.max(forHeight, forWidth) + long / 2 * Math.cos(angle)) / base);
}
// Ground vehicles and boats. Ships keep the longer view they were given in Boats.js.
function chaseView() {
  const least = BOATS[car.state.type]?.view || 1;
  return Math.max(least, framing(Math.hypot(CHASE_BACK, CHASE_UP), 0.68));
}
function chaseRig(view) {
  const lift = BOATS[car.state.type] ? Math.min(view, Math.max(1.55, view * 0.8)) : view;   // boats: see the horizon
  return rig(CHASE_BACK * view, CHASE_UP * lift);
}
// Long trucks: fit the rig where its trailers really are, not where they would be if it were
// straight, and look along the whole train, not the way the cab points, so a turn swings the view
// only as fast as the trailers follow. Never past the haze, or the truck would fade out.
const RIG_ANGLE = 0.85;
const rigPoints = Array.from({ length: 32 }, () => new THREE.Vector3());
const rigMid = new THREE.Vector3(), rigWay = new THREE.Vector3(), rigSide = new THREE.Vector3(), rigUp = new THREE.Vector3(), rigAt = new THREE.Vector3();
let rigHeading = null;
function frameRig(s, raw, min) {
  const g = car.group;
  g.updateMatrixWorld(true);
  let n = 0;
  rigPoints[n++].set(s.x, s.y, s.z);
  rigPoints[n++].set(0, 0, 14).applyMatrix4(g.matrixWorld);   // the bull bar
  for (let part = g; (part = part.children.find((o) => o.userData.len)) && n < rigPoints.length - 1;) {
    rigPoints[n++].setFromMatrixPosition(part.matrixWorld);
    if (!part.children.some((o) => o.userData.len)) rigPoints[n++].set(0, 0, -part.userData.len - 3).applyMatrix4(part.matrixWorld);
  }
  rigMid.set(0, 0, 0);
  for (let i = 0; i < n; i++) rigMid.addScaledVector(rigPoints[i], 1 / n);
  const dx = s.x - rigMid.x, dz = s.z - rigMid.z;
  const want = Math.hypot(dx, dz) > 12 ? Math.atan2(dx, dz) : s.heading;
  if (rigHeading === null || raw >= 1) rigHeading = want;
  rigHeading += Math.atan2(Math.sin(want - rigHeading), Math.cos(want - rigHeading)) * Math.min(1, raw * 2);
  const [back, up] = rig(Math.cos(RIG_ANGLE), Math.sin(RIG_ANGLE));   // the tilt slider still works
  const fx = Math.sin(rigHeading), fz = Math.cos(rigHeading);
  rigWay.set(fx * back, -up, fz * back).normalize();
  rigSide.set(-fz, 0, fx);
  rigUp.crossVectors(rigSide, rigWay);
  const tall = camera.aspect < 1, lens = Math.tan((tall ? 26 : 18) * Math.PI / 180);
  const high = lens * (tall ? 0.6 : 0.75), wide = lens * camera.aspect * 0.7;   // clear of the buttons
  let need = min;
  for (let i = 0; i < n; i++) {
    rigAt.subVectors(rigPoints[i], rigMid);
    const near = rigAt.dot(rigWay);
    need = Math.max(need, Math.abs(rigAt.dot(rigSide)) / wide - near, Math.abs(rigAt.dot(rigUp)) / high - near);
  }
  // Too long for the haze limit: slide the view towards the cab, so the front always shows.
  const reach = Math.min(need, scene.fog.far * 0.8);
  lookAt.copy(rigMid).lerp(rigPoints[0], 1 - reach / need);
  desired.copy(lookAt).addScaledVector(rigWay, -reach);
}
function aim(s, raw) {
  target.set(s.x, s.y, s.z);
  if (s.loop) {
    // Side view while looping, so the whole circle is visible.
    desired.set(world.loop.cx + 18, world.loop.R + 14, world.loop.cz + 66);
    lookAt.set(world.loop.cx, world.loop.R, world.loop.cz);
  } else if (flight.on || (FLIERS[s.type] && s.y > 8)) {
    // Flying: follow from behind and a little above, looking well ahead over the city.
    const turn = Math.atan2(Math.sin(s.heading - camHeading), Math.cos(s.heading - camHeading));
    camHeading += turn * Math.min(1, raw * 3);
    const fx = Math.sin(camHeading), fz = Math.cos(camHeading);
    // Further back on the flight trip, and for big aircraft.
    const out = Math.max(flight.on ? 1.6 : 1, framing(Math.hypot(62, 34), 0.5));
    const tall = flight.on && camera.aspect < 1 ? 1.4 : 1;   // upright screens: fit the wings in
    const [back, up] = rig(62 * out * tall, 34 * out * tall);
    desired.set(s.x - fx * back, s.y + up, s.z - fz * back);
    lookAt.set(s.x + fx * 30, s.y - 10, s.z + fz * 30);
  } else if (s.jump && s.airborne) {
    // Big air: a low side view, so the height, the hoop and what is underneath all show.
    const fx = Math.sin(s.heading), fz = Math.cos(s.heading);
    camHeading = s.heading;
    const view = chaseView();
    desired.set(s.x + (fz * 40 - fx * 46) * view, s.y + 16 * view, s.z - (fz * 46 + fx * 40) * view);
    lookAt.set(s.x + fx * 12, s.y - 6, s.z + fz * 12);
  } else {
    const turn = Math.atan2(Math.sin(s.heading - camHeading), Math.cos(s.heading - camHeading));
    camHeading += turn * Math.min(1, raw * 3);
    const fx = Math.sin(camHeading), fz = Math.cos(camHeading);
    // Further back for anything big, so it never fills the screen.
    const view = s.seat ? 1 : chaseView();   // on a horse: the camera an ordinary car gets
    const [back, up] = s.seat ? rig(CHASE_BACK, CHASE_UP) : chaseRig(view);
    desired.set(s.x - fx * back, s.y + up, s.z - fz * back);
    const ahead = (camera.aspect < 1 ? 4 : LOOK_AHEAD) * view;
    lookAt.set(s.x + fx * ahead, s.y + 4 * view, s.z + fz * ahead);
    // Only what lies in the box between car and camera can be in the way: the rest is skipped.
    const x0 = Math.min(s.x, desired.x) - 2, x1 = Math.max(s.x, desired.x) + 2;
    const z0 = Math.min(s.z, desired.z) - 2, z1 = Math.max(s.z, desired.z) + 2;
    // A lowered camera moves in closer before it has to rise over a building.
    if (sliders.values.tilt < 0) {
      let near = 1;
      for (const c of world.colliders) {
        if (c.top < 15 || c.maxX < x0 || c.minX > x1 || c.maxZ < z0 || c.minZ > z1) continue;
        for (let t = 0.2; t < near; t += 0.05) {
          const x = s.x + (desired.x - s.x) * t, z = s.z + (desired.z - s.z) * t;
          if (x > c.minX - 2 && x < c.maxX + 2 && z > c.minZ - 2 && z < c.maxZ + 2) near = t;
        }
      }
      if (near < 1) desired.sub(target).multiplyScalar(Math.max(0.35, near - 0.05)).add(target);
    }
    // Rise until the line from the car to the camera clears every building.
    for (const c of world.colliders) {
      if (c.top < 15 || c.maxX < x0 || c.minX > x1 || c.maxZ < z0 || c.minZ > z1) continue;   // trees, lamps and parked cars stay in view
      for (let t = 0.2; t <= 1; t += 0.05) {
        const x = s.x + (desired.x - s.x) * t, z = s.z + (desired.z - s.z) * t;
        if (x > c.minX - 2 && x < c.maxX + 2 && z > c.minZ - 2 && z < c.maxZ + 2) {
          desired.y = Math.max(desired.y, s.y + (c.top + 8 - s.y) / t);
        }
      }
    }
    desired.y = Math.min(desired.y, s.y + Math.max(110, up + 60));
    // Last, so the rise over buildings and its height limit cannot push a long truck off screen.
    if (!s.seat && s.type in HAULERS) frameRig(s, raw, Math.hypot(CHASE_BACK, CHASE_UP) * 1.6);
  }
}

// Two devices in one city (net/Multiplayer.js).
world.setWeather = weather.set;
for (const [name, type] of [['trigger', 'act'], ['second', 'second']]) {
  const run = actions[name];
  actions[name] = (c) => { run(c); friends?.send({ t: type }); };
}
walker.onSpecial = () => friends?.send({ t: 'power' });
friends = createMultiplayer({
  scene, camera, world, traffic, toggleNight, enemies, effects,
  wreckFx: (x, y, z, pieces) => { effects.explode(x, y, z, 30); burst.shatter(pieces, 0, 0); },
  ready: () => waited >= WARM_END || garageUI.hidden,
  local: () => ({
    car, walker, walking, driver, sticker, pet, build, paint: paint[car.state.type], sky: weather.pick,
    race: kart.seat, air: dogfight.plane, web: aerial.web, chute: eject.chute,
    fire: walking ? 0 : (input.state.action ? ACTION : 0) | (input.state.missile && !claimed.missile ? MISSILE : 0) | (input.state.boost ? BOOST : 0),
    away: !garageUI.hidden || !!moon.phase || kart.active || raceCity.active || dive.on || (!walking && !dogfight.on && !car.group.visible) || !!dogfight.picking,
  }),
  goTo: (at) => {
    if (!garageUI.hidden) setGarage(false);
    if (kart.active || raceCity.active || dogfight.on) return;
    const spot = world.roadPoint(at.x + 14, at.z + 14);
    jumpTo(BOATS[car.state.type] ? { x: at.x + 20, z: at.z, heading: at.h } : spot, '');
  },
});
// Picking a game mode asks the other player along; they join by tapping its picture.
document.getElementById('play-list').addEventListener('click', (e) => {
  const name = e.target.closest('.tile')?.getAttribute('aria-label');
  if (name && name !== 'KART RACE' && !joining) friends.invite(name);   // the race asks once its track is set
}, true);
const inviteButton = document.getElementById('invite');
let asked = null, expiry = 0, joining = false;
window.addEventListener('friend-invite', ({ detail }) => {
  const tile = [...document.querySelectorAll('#play-list .tile')].find((b) => b.getAttribute('aria-label') === detail.name);
  if (!tile) return;
  asked = { tile, ...detail };
  inviteButton.replaceChildren(tile.querySelector('img')?.cloneNode() || detail.name);
  inviteButton.hidden = false;
  clearTimeout(expiry);
  expiry = setTimeout(() => { inviteButton.hidden = true; }, 30000);
});
inviteButton.addEventListener('click', () => {
  inviteButton.hidden = true;
  if (asked.name === 'KART RACE') {
    if (!garageUI.hidden) setGarage(false);
    kart.join(asked.track);
    return;
  }
  dogfight.stop();
  kart.stop();
  setGarage(false);
  const at = friends.friend?.at;
  if (at && at.m !== 'away') jumpTo(world.roadPoint(at.x + 14, at.z + 14), '');
  joining = true;   // joining is not asking
  asked.tile.click();
  joining = false;
});
// Day or night and weather changes made here reach the other device.
document.querySelector('[aria-label="Night"]').addEventListener('click', () => friends.send({ t: 'night', on: !!scene.userData.night }));
document.getElementById('rain').addEventListener('click', () => friends.send({ t: 'sky' }));

let waited = 0;   // frames spent in the garage
// Getting the city ready behind the garage: ask for the shaders, then hand over the city a slice a frame.
const WARM_ASK = 40, WARM_FROM = 90, WARM_STEPS = 16, WARM_END = WARM_FROM + WARM_STEPS;
let last = performance.now();
// A yellow ring on the road under your own vehicle, to pick it out from the traffic.
const halo = new THREE.Mesh(new THREE.RingGeometry(6.2, 7.4, 32).rotateX(-Math.PI / 2),
  new THREE.MeshBasicMaterial({ color: 0xffd21f, transparent: true, opacity: 0.75, depthWrite: false }));
halo.visible = false;
halo.userData.debris = true;
scene.add(halo);
function loop(now) {
  pan.restore();
  halo.visible = false;
  const raw = Math.min((now - last) / 1000, 0.05);
  last = now;
  friends.update(raw);
  // Boost ramps hang in slow motion up in the air, back to full speed before the wheels touch down.
  const c = car.state, jump = c.airborne && c.jump?.boost ? c.jump : null;
  let hang = 1;
  if (jump) {
    const toGround = (c.vy + Math.sqrt(Math.max(0, c.vy * c.vy + 2 * jump.gravity * c.y))) / jump.gravity;   // seconds
    hang = HANG_SCALE + (1 - HANG_SCALE) * Math.min(1, Math.max(0, (0.7 - toGround) / 0.5));
  }
  const dt = raw * (jump ? hang : slowMo.scale(now));

  input.ease(raw, walking || dogfight.on || moon.phase ? 0 : car.state.speed);
  steering.craft(walking ? 'foot' : moon.phase === 'buggy' ? 'wheel' : dogfight.on || flight.on || moon.phase || FLIERS[car.state.type] ? 'yoke' : BOATS[car.state.type] ? 'helm' : 'wheel');
  zoomLens();
  const inGarage = !garageUI.hidden;
  if (inGarage) {
    engine(car.state);
    // Build the city round the car now, one piece a frame, then hand it to the graphics chip.
    world.city.update(car.state.x, car.state.z);
    if (++waited === 30) mountains.prebuild();   // built and its shaders compiled here, not on the first visit
    // Clearcoat on the driven vehicle is its own shader: ask for it now, not on the first Drive.
    if (waited === WARM_ASK) gloss(car.group, [createBrickMaterial('glass'), createBrickMaterial('lamp')]);
    if (waited >= WARM_ASK && waited < WARM_ASK + WARM_STEPS) precompile(waited - WARM_ASK, WARM_STEPS);
    if (waited >= WARM_FROM && waited < WARM_END) {
      ocean.group.visible = seaLife.group.visible = kart.group.visible = pirates.group.visible = true;   // so going to sea or racing doesn't stall either
      warm(waited - WARM_FROM, WARM_STEPS);
      ocean.group.visible = seaLife.group.visible = kart.group.visible = pirates.group.visible = false;
    }
    if (waited === WARM_END) primeModels(garage.scene);
    if (waited > WARM_END && waited % 6 === 0) traffic.prime();
    if (waited === WARM_END + 1) renderer.compileAsync(dive.scene, dive.camera);   // no freeze on the first dive
    const W = canvas.clientWidth, H = canvas.clientHeight, panel = garageUI.getBoundingClientRect();
    // The vehicle is framed in whatever the buttons leave free: above them, or beside them sideways.
    const beside = panel.left > W * 0.2;
    pit.update(raw);
    garage.update(raw, W / H, beside ? panel.left / 2 / W : 0.5, beside ? 0.48 : (panel.top + 40) / 2 / H);
    update();
    return;
  }
  if (!settings.hidden || !sliders.panel.hidden || !heroSheet.hidden || !steering.sheet.hidden || editor.on || !travelSheet.hidden || !horseSheet.hidden || endOpen() || dogfight.picking || kart?.picking || document.getElementById('rides')?.hidden === false) {   // a menu is up: the game waits
    engine(null);
    if (!sliders.panel.hidden && (!walking || horses.riding) && !views.first) {   // show the camera sliders working
      aim(walking ? walker.state : car.state, 0);
      camera.position.copy(desired);
      camera.lookAt(lookAt);
    }
    if (endOpen()) effects.update(raw, camera);   // fireworks go on behind the end screen
    update();
    return;
  }
  if (bricks.on) {   // building: the city waits
    engine(null);
    bricks.update(raw, canvas.clientWidth / canvas.clientHeight);
    update();
    return;
  }
  if (moon.phase) {
    if (moon.phase !== 'buggy') engine(null);   // the rover has its own motor
    world.city.update(car.state.x, car.state.z);
    burst.update(dt);
    moon.update(dt, raw, input.state, canvas.clientWidth / canvas.clientHeight);
    update();
    extras.frame();
    return;
  }
  if (walking || dogfight.on || kart.active || raceCity.active) { enemies.clear(); danger.clear(); rainbow.stop(); learning.stop(); disasters.stop(); }
  if (dive.on) {
    engine(null);
    dive.update(raw, input.state, canvas.clientWidth / canvas.clientHeight);
    update();
    return;
  }
  if (raceCity.active) {
    raceCity.update(raw);
    update();
    extras.frame();
    return;
  }
  if (kart.active) {
    kart.update(raw);
    update();
    extras.frame();
    return;
  }
  if (dogfight.on) {
    dogfight.update(dt, input.state);
    // The city carries on underneath.
    const eye = camera.position;
    world.city.update(eye.x, eye.z);
    traffic.update(dt, { x: eye.x, y: 100, z: eye.z, heading: 0, speed: 0 }, () => {});
    weather.update(dt, { x: eye.x, y: eye.y, z: eye.z, heading: camHeading, speed: 0, type: 'jet' });
    update();
    extras.frame();
    return;
  }
  if (walking) {
    stroll(dt, raw, now);
    update();
    extras.frame();
    return;
  }
  if (replay.play(raw)) {
    setBlur(true);
    engine(null);
    riders.follow(car.group, car.state.type);
    follow(car.group.position);
    update();
    return;
  }
  eject.update(dt, false);
  input.state.steer = sliders.values.steer / 100;
  const s = railway.driving ? car.state : drive(dt * sliders.values.speed / 100);   // on the train the rails drive
  // A bounce can carry a car over the edge wall: turn it back in mid-air. (Far-off modes sit well beyond.)
  const rim = world.edge - 8, out = Math.max(Math.abs(s.x), Math.abs(s.z));
  if (out > rim && out < world.edge + 3000 && !BOATS[s.type] && !FLIERS[s.type]) {
    if (Math.abs(s.x) > rim) { s.x = Math.sign(s.x) * rim; s.heading = -s.heading; }
    if (Math.abs(s.z) > rim) { s.z = Math.sign(s.z) * rim; s.heading = Math.PI - s.heading; }
  }
  car.spin(dt * sliders.values.speed / 100, input.state.turn);
  // Stuck on something? Back onto the road by itself (land vehicles, driving only).
  if (!railway.driving && car.group.visible && !BOATS[s.type] && !FLIERS[s.type]) unstick(dt, input.state, s);
  let blast;
  engine(railway.driving ? null : s, input.state, dt / raw || 1);   // on the train the wheels and chuffs are the engine
  effects.drive(s, input.state.go && input.state.boost, dt);
  const towing = actions.towing;
  actions.update(dt, car);
  if (towing !== actions.towing) label();
  weapons.update(dt, car, input.state);
  boosters.update(car, input.state.boost);
  const floating = !railway.driving && boat.update(dt, car, world);   // the train crosses the river on its deck
  if (floating !== afloat) { afloat = floating; label(); }
  // The everyday planes fire with the second button; everything else with the first.
  arsenal.update(dt, car, !walking && (GUNS[s.type]?.side ? input.state.missile && !claimed.missile : input.state.action),
    !walking && input.state.missile && !claimed.missile);
  const hull = BOATS[s.type], shot = hull && actions.reach(s);
  for (const c of seaLife.update(dt, s)) {
    burst.shatter(Array.from({ length: 12 }, () => ({ x: c.x + Math.random() * 6 - 3, y: 4 + Math.random() * 4, z: c.z + Math.random() * 6 - 3, w: 2, h: 1.4, d: 2, color: 0xf2cd37 })), 0, 0);
    pickups.addGold(3);
    pop();
  }
  // Baddies only in free roam: never in a mode or a mission.
  const roaming = !dogfight.on && !dogfight.picking && !flight.on && document.getElementById('mission').hidden;
  const gate = places.zoo.entrance, byZoo = Math.hypot(s.x - gate.x, s.z - gate.z) < 320;   // the animals are left in peace
  enemies.update(dt, s, foesOn && roaming && !byZoo && !disasters.active);
  danger.update(dt, s, foesOn && roaming && !disasters.active);
  events.update(dt, s, roaming && !byZoo && !kart.active && !moon?.phase && !s.airborne && s.y < 3 && !inOcean(s.x, s.z) && !learning.active && !disasters.active,
    roaming && !!BOATS[s.type] && (world.isWater(s.x, s.z) || inOcean(s.x, s.z)) && !learning.active);
  const cruising = roaming && !byZoo && !moon?.phase && !inOcean(s.x, s.z) && !FLIERS[s.type] && !BOATS[s.type] && !railway.driving;
  disasters.update(dt, s, cruising && !learning.active, foesOn, car.group);
  if (!walking) christmas.update(dt, s);
  learning.update(dt, s, cruising && !rainbow.on && !disasters.active);
  rainbow.update(dt, s, cruising && !learning.active);
  borrowed.update(dt, s, car.group, rainbow.on || now < shieldUntil);
  const through = cruising && !s.airborne && s.y < 3 && !BOATS[s.type] && borrowed.portal(s);
  if (through) { const speed = s.speed; jumpTo(through, ''); s.speed = speed; }
  for (const d of ocean.update(dt, s.x, s.z, hull ? [{ x: s.x, z: s.z, r: hull.radius + 4 }, ...(shot ? [shot] : []), ...arsenal.hits()] : [])) {
    burst.shatter(Array.from({ length: 10 }, () => ({ x: d.x + Math.random() * 6 - 3, y: 2 + Math.random() * 4, z: d.z + Math.random() * 6 - 3, w: 2, h: 1.4, d: 2, color: 0xf2cd37 })), 0, 0);
    pickups.addGold(1);
    pop();
  }
  pirates.update(dt, s, null);
  if (hull) pirates.shell(arsenal.hits());
  dockButton.hidden = !(hull && !walking && !dive.on && inOcean(s.x, s.z) && pirates.portNear(s.x, s.z));
  const washing = wash.update(dt, s);
  gloss(car.group, [createBrickMaterial('glass'), createBrickMaterial('lamp')]);
  trailers.update(car);
  tyres.update(dt, car, input.state, !railway.driving);
  trail.update(car.state, !railway.driving);
  balloons.update(dt, car.state, roaming && !kart.active && !moon?.phase);
  if (washing === 'in') MOMENTS.wash(0.3);
  if (washing === 'out') party.celebrate(s.x, s.y, s.z, s.heading);
  riders.follow(car.group, car.state.type);
  burst.update(dt, car.state);
  halo.visible = !walking && car.group.visible && !s.airborne && !BOATS[s.type] && !FLIERS[s.type] && !dive.on && !kart.active;
  if (halo.visible) { halo.position.set(s.x, s.y + 0.35, s.z); halo.scale.setScalar(Math.max(0.6, Math.min(2.2, s.size || 1))); }
  stunts.update(now / 1000);
  world.city.update(s.x, s.z);
  pickups.update(dt, car);
  pads.update(dt, car);
  sky.update(dt, s);
  signs.update(dt, s);
  townSigns(dt, s);
  townsfolk(dt, s);
  neonLight(s);
  world.highways(s.x, s.z);
  train.update(dt, s);
  railway.update(dt, s, input.state);
  if (!s.airborne && s.y < 2 && car.group.visible && Math.hypot(s.x - boarding.x, s.z - boarding.z) < 8) rideCoaster();
  places.update(dt, s);
  weather.update(dt, s);
  world.jumps.update(now / 1000, s, effects, party);
  missions.update(dt, s);
  flight.update(dt, s, input.state);
  targets.update(dt, s);
  toys.update(dt, s);
  pals.update(dt, s);

  if (s.crashed > CRASH_SPEED && !rainbow.on) {
    // Just past the nose, where the hit is. First person puts it further off, so it does not fill the screen.
    const reach = Math.sign(s.speed || 1) * (views.first ? 34 : 12);
    blast = [s.x + Math.sin(s.heading) * reach, s.y, s.z + Math.cos(s.heading) * reach, s.crashed];
    if (s.hitAt) [blast[0], blast[2]] = s.hitAt;
    effects.explode(...blast);
    actions.tyres(blast[0], blast[1], blast[2]);
    buzz([60, 40, 90]);
    replay.offer();
    // Slow motion at most every 8 s, or ploughing through a street would crawl.
    if (!s.airborne && now - landed > 1500) slowMo.wreck(BULLET_MS, 8000);
  }
  if (s.sprung >= 0) party.bounce(s.sprung);
  if (!s.airborne || FLIERS[s.type]) cheered = false;
  else if (!cheered && s.airtime > JUMP_AIR) {
    cheered = true;
    party.celebrate(s.x, s.y, s.z, s.heading);
    award('jump');
    bark();
  }
  // Arena: the wheels throw up clumps of dirt.
  const A = world.arena;
  dirt += raw;
  if (dirt > 0.1 && !s.airborne && Math.abs(s.speed) > 12 && Math.abs(s.x - A.x) < 22 && Math.abs(s.z - A.z) < 22) {
    dirt = 0;
    burst.shatter(Array.from({ length: 6 }, () => ({ x: s.x + Math.random() * 8 - 4, y: 1, z: s.z + Math.random() * 8 - 4, w: 1, h: 0.8, d: 1, color: 0x7a4522 })),
      -Math.sin(s.heading) * s.speed, -Math.cos(s.heading) * s.speed);
  }
  party.update(dt);
  skyPlanes.update(dt, s);
  const wrecked = (x, y, z, pieces, size, heading, speed = Math.abs(s.speed)) => {
    const vx = Math.sin(s.heading) * s.speed, vz = Math.cos(s.heading) * s.speed;
    const smashed = crash.smash(x, y, z, pieces, size, heading, speed, vx, vz);
    buzz(smashed ? 80 : 30);
    if (!smashed) return;   // a tap: sparks only
    blast = smashed;
    actions.tyres(x, y, z);
    replay.offer();
  };
  traffic.update(dt, s, (...hit) => {
    wrecked(...hit);
    if (rainbow.on) return;   // nothing slows a glowing vehicle
    // Monster trucks ride up and over; everything else is slowed by the knock.
    if (MONSTERS.includes(s.type) && !s.airborne) Object.assign(s, { airborne: true, vy: 26, airtime: 0, y: s.y + 0.5 });
    else s.speed *= 0.8;
  }, [...liveCrossings, ...train.gates], kart.active);
  // Water, bins, digger and dozer knock away traffic and anything low in front or behind.
  const reach = actions.reach(s);
  if (reach) {
    // Vehicle tricks (water, bins, blades) always look like a proper hit, even standing still.
    traffic.strike(reach.x, reach.z, reach.r, (x, y, z, pieces, size, heading) => wrecked(x, y, z, pieces, size, heading, Math.max(30, Math.abs(s.speed))));
    for (let i = world.colliders.length - 1; i >= 0; i--) {
      const c = world.colliders[i];
      if (c.wall || c.top > 12 || Math.hypot((c.minX + c.maxX) / 2 - reach.x, (c.minZ + c.maxZ) / 2 - reach.z) > reach.r) continue;
      world.smash(c, s);
      world.colliders.splice(i, 1);
    }
  }
  // Crossing the finish line: confetti cannons.
  const F = world.finish;
  if (Math.abs(s.z - F.z) < 8 && (lastX - F.x) * (s.x - F.x) < 0) { party.confetti(); pop(); borrowed.bloom(F.x, 0, F.z); }
  lastX = s.x;
  // No slow motion on jumps or landings. A crash just after touching down doesn't start it either.
  if (s.landedAir) { landed = now; if (s.landedAir > 0.5 && !FLIERS[s.type]) borrowed.puff(s.x, s.y, s.z); }
  if (s.landedAir > MEGA_AIR && !FLIERS[s.type]) replay.offer();
  if (s.loopEntered) slowMo.start(BULLET_MS);
  replay.record(dt, blast);

  target.set(s.x, s.y, s.z);
  aim(s, raw);
  world.smash.update(dt, s.x, s.z, world.colliders);
  views.lens();
  riders.driver.visible = !views.first;   // the driver does not sit in front of their own eyes
  if (views.first) views.ride(car.group, s.type);
  else {
    camera.position.lerp(desired, views.ease(Math.min(1, raw * (PLANES.includes(s.type) || s.type in HAULERS ? 8 : 4))));   // the plane is fast, and a truck swings wide: stay with them
    camera.lookAt(lookAt);
  }
  crash.update(dt, camera);
  effects.update(dt, camera);
  follow(target);

  mountains.update(dt, s, camera);
  pan.apply(raw, target, s.speed, views.first);
  update();
  extras.frame();
}
createPad(input);
setGarage(true);   // the game opens in the garage: pick a vehicle, then GO
requestAnimationFrame(tick);

// The next frame is asked for first, so one failed frame cannot freeze the game.
function tick(now) {
  requestAnimationFrame(tick);
  if (!spare(now)) loop(now);
}

// On a 120 Hz phone or tablet every other screen refresh is left alone: an even 60 looks smoother than an
// uneven 70 to 100, and the chip stays cool, so it does not slow itself down after a few minutes.
const PHONE = isMobile();
let refreshed = 0, quick = 0, due = 0;
function spare(now) {
  quick = quick * 0.95 + (now - refreshed < 10 ? 0.05 : 0);   // the share of refreshes under 10 ms apart
  refreshed = now;
  if (!PHONE || quick < 0.3) return false;
  if (now < due - 3) return true;
  due = Math.max(due + 1000 / 60, now + 13);   // after a late frame, no quick one to catch up: that shows
  return false;
}

// One frame on foot: the city carries on around the walker, and the vehicle waits.
// Out of a flying plane (world/Eject.js): on foot in mid air, without moving to a road first.
const eject = createEject(scene, {
  car, walker, world,
  allowed: () => !dogfight.on && !flight.on && !kart.active && !raceCity?.active && document.getElementById('mission').hidden,
  park: (at) => {
    const road = world.roadPoint(at.x, at.z) || { x: at.x, z: at.z, heading: at.heading };
    car.place(road.x, road.z, road.heading);
  },
  bail: (at) => {
    replay.cancel();
    slowMo.stop();
    walking = true;
    views.snap();
    heroes.dress(driver);
    walker.start(at.x, at.y, at.z, at.heading);
    walkButton.classList.add('lit');
    document.body.classList.add('walking');
    label();
  },
});

const CHUTE_VIEW = { eye: 7, back: 52, up: 24 };   // further back, to fit the parachute in
// Indoors: only the room and the walker run, and only the room is drawn.
function indoors(dt, raw) {
  const s = walker.update(dt, input.state, inside.room.world);
  footfalls(s, () => true);
  tapWalk.update(dt);
  engine(null);
  views.lens();
  walker.group.visible = !views.first;
  views.walk(raw, s, [], walker.size);
  heroes.update(raw, camera, views.first);
  if (inside.update(dt, s)) leaveRoom(true);
}
// On a pirate island: the sea, the island and the walker.
const ISLE_VIEW = { eye: 6, back: 44, up: 26 };   // well back, to see where the treasure and pirates are
function island(dt, raw) {
  const s = walker.update(dt, input.state, isle.world);
  pirates.clamp(isle, s);
  walker.group.position.x = s.x;
  walker.group.position.z = s.z;
  if (swung > 0) {
    swung -= dt;
    if (walker.hand) walker.hand.rotation.x = -2.6 * Math.max(0, swung / 0.35);
  }
  footfalls(s, () => false);
  tapWalk.update(dt);
  engine(null);
  riders.driver.visible = false;
  ocean.update(dt, s.x, s.z);
  seaLife.update(dt, s);
  pirates.update(dt, s, isle);
  missions.update(dt, s);
  burst.update(dt, s);
  weather.update(dt, s);
  party.update(dt);
  views.lens();
  views.walk(raw, s, isle.world.colliders, ISLE_VIEW);
  walker.group.visible = !views.first;
  camera.position.y = Math.max(camera.position.y, isle.world.groundAt(camera.position.x, camera.position.z) + 4);
  effects.update(dt, camera);
  follow(walker.group.position);
}
function stroll(dt, raw, now) {
  if (inside.room) return indoors(dt, raw);
  if (isle) return island(dt, raw);
  const door = !lifts.busy && !horses.riding && !eject.on && walker.state.type === 'walker' && !walker.state.airborne && inside.at(walker.state);
  if (door) {
    aerial.stop();
    showScene(inside.enter(door, walker).scene, camera);
    views.snap();
    return indoors(dt, raw);
  }
  eject.update(dt, true);
  // Sky heroes fly themselves, except on horseback or under a parachute.
  const flying = heroes.power && !horses.riding && !eject.on;
  if (!flying) aerial.stop();
  // Floating down under the parachute drifts forward, so left and right steer it.
  // A glass lift or a rooftop takes over the walker while you are on it.
  const wasUp = lifts.busy;
  const onFoot = !flying && !horses.riding && !eject.on && walker.state.type === 'walker';
  if (!onFoot) lifts.leave();
  const lifted = onFoot && lifts.step(dt, walker, input.state, world);
  if (wasUp !== lifts.busy) { label(); views.snap(); }
  const s = lifted || (flying ? aerial.update(dt, input.state, world, heroModes.aim)
    : walker.update(dt, eject.on ? { turn: input.state.turn, go: true } : input.state, world));
  footfalls(s, roadUnderfoot);
  borrowed.update(dt, s, null);
  heroModes.update(s);
  tapWalk.update(dt);
  engine(null);
  riders.follow(car.group, car.state.type);
  riders.driver.visible = false;
  actions.update(dt, car);
  weapons.update(dt, car, {});   // shots already fired finish their flight
  burst.update(dt, s);
  stunts.update(now / 1000);
  world.city.update(s.x, s.z);
  pickups.update(dt, walker);
  sky.update(dt, s);
  signs.update(dt, s);
  townSigns(dt, s);
  townsfolk(dt, s);
  neonLight(s);
  world.highways(s.x, s.z);
  train.update(dt, s);
  railway.update(dt, s);
  weather.update(dt, s);
  world.jumps.update(now / 1000, s, effects, party);
  missions.update(dt, s);
  party.update(dt);
  places.update(dt, s);
  toys.update(dt, s);
  pals.update(dt, s);
  skyPlanes.update(dt, s);
  traffic.update(dt, { x: s.x, y: 100, z: s.z, heading: s.heading, speed: s.speed, foot: true }, () => {}, [...liveCrossings, ...train.gates]);   // nobody gets run over: they stop
  events.update(dt, s, false);
  views.lens();
  heroes.step(dt, world, effects);
  world.smash.update(dt, s.x, s.z, world.colliders);
  const near = horses.near;
  horses.update(dt, world);
  if (near !== horses.near) label();
  const saddle = horses.riding && !views.first && !eject.on;   // third person on horseback: the vehicle chase camera
  if (!saddle) camHeading = s.heading;
  if (flying) aerial.camera(raw, camera, world, rig, views.first);
  else if (saddle) {
    target.set(s.x, s.y, s.z);
    aim(s, raw);
    camera.position.lerp(desired, views.ease(Math.min(1, raw * 4)));
    camera.lookAt(lookAt);
  } else views.walk(raw, s, lifts.busy ? [] : world.colliders, lifts.busy ? ROOF_VIEW : eject.on ? CHUTE_VIEW : horses.riding ? RIDE_VIEW : walker.size);
  walker.group.visible = !views.first;
  heroes.update(raw, camera, views.first && !horses.riding);
  crash.update(dt, camera);
  effects.update(dt, camera);
  follow(walker.group.position);
  mountains.update(dt, walker.state, camera);
  pan.apply(raw, walker.group.position, walker.state.speed, views.first);
}

// A new game starts somewhere new, so the city behind the garage is built around it.
const onMap = (p) => Math.abs(p?.x) < world.edge && Math.abs(p?.z) < world.edge && !inOcean(p.x, p.z);
{ const at = randomStart(); car.place(at.x, at.z, at.heading); camHeading = at.heading; views.snap(); }

// The graphics chip dropped out (a black screen): start again where the player was, once a minute at most.
const LOST = 'legocity.lost';
canvas.addEventListener('webglcontextlost', () => {
  if (Date.now() - sessionStorage.getItem(LOST + 'At') < 60000) return;   // again so soon: leave it to three.js
  const { x, z, heading } = car.state;
  sessionStorage.setItem(LOST, JSON.stringify({ x, z, heading, driving: garageUI.hidden }));
  sessionStorage.setItem(LOST + 'At', Date.now());
  setTimeout(() => location.reload(), 1000);
});
const lost = JSON.parse(sessionStorage.getItem(LOST));
if (lost?.driving) {
  garageUI.querySelector('[data-drive]').click();
  if (Math.abs(lost.x) < world.edge && Math.abs(lost.z) < world.edge) quickGo(lost);   // off-map arenas start at home
}
sessionStorage.removeItem(LOST);

window.booted = true;
document.getElementById('stuck')?.remove();
document.getElementById('stuck-why')?.remove();
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
