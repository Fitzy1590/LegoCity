// Offline cache: app shell plus the pinned Three.js build.
const CACHE = 'legocity-v87';
const SHELL = [
  './assets/thumbs/crane.webp',
  './assets/thumbs/steamroller.webp',
  './assets/thumbs/combine.webp',
  './assets/thumbs/sweeper.webp',
  './assets/thumbs/groomer.webp',
  './assets/thumbs/forklift.webp',
  './assets/thumbs/miningtruck.webp',
  './assets/thumbs/transporter.webp',
  './src/vehicle/Machines.js',
  './src/fx/MachineActions.js',
  './assets/thumbs/a380.webp',
  './assets/thumbs/airliner.webp',
  './assets/thumbs/ambulance.webp',
  './assets/thumbs/b737.webp',
  './assets/thumbs/b747.webp',
  './assets/thumbs/bananacar.webp',
  './assets/thumbs/bathcar.webp',
  './assets/thumbs/batmobile.webp',
  './assets/thumbs/bendybus.webp',
  './assets/thumbs/bouncy.webp',
  './assets/thumbs/bus.webp',
  './assets/thumbs/cargoship.webp',
  './assets/thumbs/cruise.webp',
  './assets/thumbs/cupcakecar.webp',
  './assets/thumbs/custom.webp',
  './assets/thumbs/dalmatian.webp',
  './assets/thumbs/digger.webp',
  './assets/thumbs/dino.webp',
  './assets/thumbs/dozer.webp',
  './assets/thumbs/dragon.webp',
  './assets/thumbs/duckcar.webp',
  './assets/thumbs/eltoro.webp',
  './assets/thumbs/falcon.webp',
  './assets/thumbs/fire.webp',
  './assets/thumbs/fireboat.webp',
  './assets/thumbs/firemonster.webp',
  './assets/thumbs/fishing.webp',
  './assets/thumbs/flatbed.webp',
  './assets/thumbs/garbage.webp',
  './assets/thumbs/gravedigger.webp',
  './assets/thumbs/heli.webp',
  './assets/thumbs/hotdogcar.webp',
  './assets/thumbs/icecream.webp',
  './assets/thumbs/jet.webp',
  './assets/thumbs/jetski.webp',
  './assets/thumbs/logger.webp',
  './assets/thumbs/lunar.webp',
  './assets/thumbs/megalodon.webp',
  './assets/thumbs/mixer.webp',
  './assets/thumbs/monster.webp',
  './assets/thumbs/motorbike.webp',
  './assets/thumbs/orion.webp',
  './assets/thumbs/pirate.webp',
  './assets/thumbs/plane.webp',
  './assets/thumbs/police.webp',
  './assets/thumbs/prop.webp',
  './assets/thumbs/red.webp',
  './assets/thumbs/rescue.webp',
  './assets/thumbs/rocketcar.webp',
  './assets/thumbs/sailboat.webp',
  './assets/thumbs/seaplane.webp',
  './assets/thumbs/sharkcar.webp',
  './assets/thumbs/sheriff.webp',
  './assets/thumbs/snailcar.webp',
  './assets/thumbs/snowplough.webp',
  './assets/thumbs/speedboat.webp',
  './assets/thumbs/stealth.webp',
  './assets/thumbs/tanker.webp',
  './assets/thumbs/tie.webp',
  './assets/thumbs/tipper.webp',
  './assets/thumbs/tow.webp',
  './assets/thumbs/tractor.webp',
  './assets/thumbs/tug.webp',
  './assets/thumbs/unicorn.webp',
  './assets/thumbs/woolies.webp',
  './assets/thumbs/xwing.webp',
  './assets/thumbs/yacht.webp',
  './src/vehicle/Heroes.js',
  './src/vehicle/Walker.js', './src/controls/Views.js',
  './sounds.html',
  ...['race0', 'race1', 'race2', 'race3', 'race4', 'race5', 'v8', 'diesel', 'mech', 'chug', 'sedan', 'van', 'moto', 'growl', 'deep', 'prop', 'float', 'turbo', 'buzz', 'rotor', 'rocket', 'hover', 'beep', 'signal', 'ship', 'blare', 'bell', 'siren']
    .map((n) => `./assets/sounds/${n}.ogg`),
  './src/gfx/Adaptive.js', './src/gfx/Diag.js', './src/world/FarCity.js',
  './src/gfx/LDraw.js',
  './src/world/District.js', './src/world/Targets.js', './src/world/Toys.js', './src/fx/Pals.js', './src/fx/EndScreen.js', './src/world/Dogfight.js', './assets/missions/dogfight.jpg',
  './src/world/Smash.js',
  './src/world/Garage.js',
  './src/world/Party.js',
<<<<<<< HEAD
  './src/world/Traffic.js',
  './src/world/Missions.js', './src/world/modes/FireEngineMode.js', './src/world/modes/GarbageTruckMode.js', './src/world/modes/PoliceChaseMode.js',
  ...['fire', 'police', 'delivery', 'taxi', 'pigs', 'build', 'boards', 'race', 'garbage'].map((n) => `./assets/missions/${n}.jpg`),
  './src/vehicle/Accessories.js', './src/vehicle/Boat.js', './src/vehicle/Boats.js', './src/world/Ocean.js', './src/world/CarWash.js', './src/fx/Foam.js', './src/fx/Weapons.js', './src/fx/Boosters.js', './src/vehicle/Custom.js', './src/vehicle/MonsterJam.js',
=======
  './src/world/Traffic.js', './src/world/KartRace.js',
  './src/world/Missions.js', './src/world/modes/FireEngineMode.js',
  ...['fire', 'police', 'delivery', 'taxi', 'pigs', 'build', 'boards', 'race', 'zoo', 'kart'].map((n) => `./assets/missions/${n}.jpg`),
  './src/vehicle/Accessories.js', './src/vehicle/Boat.js', './src/vehicle/Boats.js', './src/world/Ocean.js', './src/fx/Wake.js', './src/world/CarWash.js', './src/fx/Foam.js', './src/fx/Weapons.js', './src/fx/Boosters.js', './src/vehicle/Custom.js', './src/vehicle/MonsterJam.js',
>>>>>>> origin/main
  './src/vehicle/Ships.js', './src/world/SkyPlanes.js',
  './src/fx/SlowMo.js', './src/fx/Replay.js',
  './src/vehicle/Plane.js', './src/vehicle/Planes.js',
  './src/fx/Actions.js', './src/fx/Sound.js', './src/fx/Engine.js', './src/fx/Extras.js',
  './src/vehicle/Trucks.js',
  './src/world/City.js',
  './src/world/Jumps.js',
  './src/world/Pickups.js',
  './src/world/Trex.js',
  './src/world/Layout.js',
  './src/world/Town.js',
  './src/world/Pads.js',
  './src/world/Sky.js', './src/world/Rail.js', './src/world/Map.js', './src/world/Sites.js', './src/world/Places.js', './src/world/Zoo.js',
  './src/world/Train.js',
  './src/world/Weather.js',
  './src/fx/Effects.js',
  'https://unpkg.com/three@0.160.0/examples/jsm/environments/RoomEnvironment.js',
  './assets/models/index.json',
  ...['detective', 'bank', 'station', 'sports', 'police', 'fire', 'garbage', 'digger',
    'dozer', 'flatbed', 'snowplough', 'logger'].map((n) => `./assets/models/${n}.bin.gz`),
  './',
  './index.html',
  './manifest.json',
  './icons/icon.svg',
  './src/main.js',
  './src/gfx/SceneSetup.js',
  './src/gfx/LegoMaterials.js',
  './src/controls/InputHandler.js',
  './src/controls/Tilt.js',
  './src/vehicle/Fun.js',
  './src/vehicle/Rescue.js',
  './src/fx/Abilities.js',
  './src/vehicle/Jets.js',
  './src/vehicle/Bus.js',
  './src/vehicle/Bouncy.js',
  './src/fx/Rigs.js',
  './src/world/Hitch.js',
  './src/world/World.js',
  './src/vehicle/Vehicle.js',
  './src/gfx/Textures.js',
  './src/gfx/Kit.js', './src/vehicle/Models.js',
  'https://unpkg.com/three@0.160.0/examples/jsm/utils/BufferGeometryUtils.js',
  './src/world/StuntSet.js',
  './src/fx/BrickBurst.js',
  './src/fx/ComicText.js',
  'https://unpkg.com/three@0.160.0/build/three.module.js',
  'https://unpkg.com/three@0.160.0/examples/jsm/postprocessing/Pass.js',
  'https://unpkg.com/three@0.160.0/examples/jsm/shaders/CopyShader.js',
  'https://unpkg.com/three@0.160.0/examples/jsm/postprocessing/UnrealBloomPass.js',
  'https://unpkg.com/three@0.160.0/examples/jsm/shaders/LuminosityHighPassShader.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// Network first, cache as offline fallback: edits show on reload, offline still works.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request).then((res) => {
      if (res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy));
      }
      return res;
    }).catch(() => caches.match(e.request))
  );
});
