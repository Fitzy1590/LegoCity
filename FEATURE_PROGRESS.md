# Feature Progress

## Phase 1: Blueprint, scaffold, preview
- [x] Repository audit (folder was empty)
- [x] SPEC.md
- [x] ARCHITECTURE.md
- [x] .claude/rules/lego-engine.md (path-scoped)
- [x] .claude/settings.json (permissions.deny shield)
- [x] index.html (PWA entry, touch targets)
- [x] manifest.json
- [x] src/gfx/LegoMaterials.js (MeshPhysicalMaterial factory, stud normal map)
- [x] src/gfx/SceneSetup.js (tilt-shift camera, key + hemisphere lights, shadows)
- [x] src/controls/InputHandler.js (touch + keyboard)
- [x] PREVIEW.html (rotating brick vehicle)
- [x] PWA icon (icons/icon.svg placeholder; PNG 192/512 still to export)
- [ ] Visual review of PREVIEW.html by Luke

## Slice 3: mock-inspired game (in progress)
- [x] Ramp in src/world/World.js (yellow wedge, ground height and slope)
- [x] Airtime and landing in src/vehicle/Vehicle.js (gravity, launch off the ramp edge)
- [x] Brick-burst crashes, InstancedMesh, src/fx/BrickBurst.js (impact speed above 15)
- [x] Comic popups CRASH!/KABOOM!/POW!/AIR!, src/fx/ComicText.js
- [x] Toddler HUD in index.html (round 96px arrows, large GO/HORN, menu and settings corners)
- [x] sw.js cache v2 lists new files
- [ ] Verified on screen: page loads and drives. Ramp jump, burst, and comic text not yet seen in a run
- [ ] Menu and settings buttons are placeholders (no action)
- [ ] Not started: instanced buildings, garage, race mode, vehicle roster, tilt-shift post-processing, monster truck

## Mock-look milestones (in progress)
- [x] M1 partial: stud baseplate textures on grass (src/gfx/Textures.js), sky gradient, stronger tilt-shift (band 0.12, blur 5)
- [ ] M1: stud texture on road surface, sky gradient not visible from the chase camera
- [x] M2: procedural brick kit src/gfx/BrickBuilder.js (bricks, plates, wedge slopes, glass panes, wheels with hubs, instanced). Red car rebuilt from it
- [ ] M2: tubes, round brick details, mudguards, chrome trim
- [x] M3: buildings rebuilt from the kit (instanced, layered bricks, roof plates, windows on all faces)
- [ ] M3: cornices and sill detail, varied rooflines
- [x] Road stud texture (dark asphalt with faint studs)
- [x] M4 partial: garage overlay from the menu button, car picker (RED / MONSTER / POLICE), DRIVE. No turntable or BOOST yet
- [x] M5 partial: monster truck and police car built from the kit, same physics
- [x] M5 partial: stunt set in src/world/StuntSet.js. Flaming ring (x 40, z -60, flame points) and pond with brick bridge (x 150, z -60). Visual only, no collisions or boost yet
- [ ] M5: loop-de-loop needs pitch and track-following physics. Not started
- [ ] M5: stunt set not seen on screen yet (it sits off the start camera view)
- [x] Mandate: 50 bricks per burst, bullet time 0.2x for 2.5 s after crashes and mega jumps (air over 0.8 s)
- [ ] Mandate: self-righting assist. Not needed yet: the car can't tip over in this model

## Visual pass toward the mocks (done, superseded by milestones above)
- [x] Tilt-shift post-processing in src/gfx/SceneSetup.js (custom 9-tap blur shader, EffectComposer, OutputPass)
- [x] Road centre dashes in src/world/World.js
- [x] Windows on all faces of each building
- [x] sw.js cache v4 lists addon files
- [ ] Tilt-shift strength is subtle on screen; tune band and blur
- [ ] Not done: baseplate stud texture on roads and grass, cornices and roof detail, sky gradient

## Phase 2: Build execution
- [x] src/world/World.js (grass, road ring, 7 brick buildings, AABB colliders)
- [x] src/vehicle/Vehicle.js (kinematic drive, steer, circle-vs-box push-out)
- [x] src/main.js (wiring, chase camera, Web Audio horn)
- [x] sw.js (offline cache of app shell and Three.js)
- [x] index.html loads src/main.js
- [x] Smoke check in built-in browser: loads, renders, GO drives, collides with buildings
- [ ] Not verified: service worker offline mode, touch on a real device, PNG icons
- [ ] Not verified: Node or Playwright test run (no local Playwright browser installed)

## Audit and vote, 2026-12-26
- [x] `CLAUDE.md`, path rules in `.claude/rules/`, model routing in `.claude/settings.json`
- [x] `SPEC.md` and `ARCHITECTURE.md` (the earlier phase notes above are history)
- [x] `VOTING_CARD.html`
- [ ] Waiting for the vote before any game code
