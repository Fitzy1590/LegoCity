# Brick City: Blocky Crash & Stunt, specification

What the game must keep doing. A change that breaks a line here is a regression.

## Product
- Free, ad-free 3D brick driving game (PWA) for a 4-year-old, with a grown-up nearby.
- Runs from GitHub Pages, installs to a phone or tablet, and plays offline once loaded.
- Phones (portrait and landscape), tablets and desktop browsers. Touch, keyboard and gamepad.

## Rules for every screen
- No words or pop-ups over the play area. Guidance is arrows, pictures and spoken mission goals.
- No fail states. Missions have no countdown; progress shows as dots and stars.
- The three-lines menu button is never hidden.
- There is no steering helper.
- Menu, game modes and garage open on six favourites; MORE (one press) shows the rest.
- Driving buttons show pictures (`src/ui/Icons.js`). Menu buttons use one line-icon set.
- Keyboard and controller focus shows a cyan ring and grows the button.
- The screen stays on while playing (sleeps again after ten idle minutes). Crashes and balloon pops buzz the phone and the controller.
- An installed game asks the browser to keep its saves.
- The game still starts when the browser blocks storage.
- Own designs for characters and art. Nothing that looks like another game's characters.

## Play
- Garage: pick, paint and dress a vehicle, then drive out.
- Free roam in a seeded, streamed city (`?seed=N` replays a map), with water, air, rail and mountains.
- Walking with heroes, horses and giants.
- Pirate islands: three big ones at sea (PIRATES in the places list). The anchor button moors at a jetty and steps
  ashore, to follow coins, open chests and swing at pirates, who never hurt. PIRATE RAID is the mini game on the first.
- Dragons (garage DRAGONS tab): ten rideable, wings flap, FIRE breathes flames, BOOM throws a flame ball that explodes.
- Free roam: rainbow paint behind land vehicles (menu PAINT turns it off) and balloons to drive into.
- The garage SAVED tab keeps three builds. GO, and a new game, start in a random area.
- Game modes from the GAME MODES chooser; each ends on a shared end screen.
- Two players on two devices (`src/net/`).
- On foot: footsteps (stone on roads, grass elsewhere), jump and landing sounds. Car door and engine start on getting in or out. Puppy and kitten bark and meow with the horn.
- Finishes: fireworks behind the end screen, and a second kind over the town finish line.
- A shield bubble while rainbow power lasts and after an enemy bump. Two portals that swap places, road steam, a smoke puff on big landings.

## Race Car City
- A toy-racer town off the map (GAME MODES, or RACE CITY in the menu map): ramps, speed strips, stars and four track gates.
- Four tracks (loops, spiral, twisting road, big jumps) with high walls: no way to fall off. Two laps, three rival toy cars, stars to collect, and a bronze, silver or gold cup kept over each gate. No countdown.
- Our own names and designs. Nothing uses a toy brand's name, logo or models.

## Performance
- Aim: 60 frames a second on a phone. Resolution, shadows and view distance adapt to frame time.

## Safety
- Messages from the other device are untrusted and checked before use.
- No accounts, no ads, no analytics, no secrets in the repository.

## Before shipping
- `npm test` (logic tests and offline-file check) and `npm run playtest` (needs Playwright) pass.
- The cache name in `sw.js` goes up and new game files are listed there.

## Art
- Models are built from bricks in code or baked from LDraw sets. No AI asset service (Luke chose this on 2026-12-26 after a
  Higgsfield review: its models carry colour in a texture, so smashing and garage paint would need conversion, and a
  published 9,170-triangle example was 3.6 MB against 90 KB for the game's fire engine).

## Outside framework review (2026-12-30)

Luke picked all three changes; they are built on a branch and not live until he says. Checked from shallow clones on 2026-12-30.

### Verdicts
| Repository (commit, licence) | What it really is | Verdict |
|---|---|---|
| `OpenDCAI/GameFactory-3A` (b185ac5, Apache-2.0) | Python pipelines a coding agent drives to generate assets and game code | Borrow ideas only |
| `ling-kong-ran/AssetStudio` (1558241, Apache-2.0) | Local asset studio app. Its MCP server submits jobs to workshops; no mesh, UV or collider tool is listed for the outside agent | Skip |
| `openaigames/OpenAIGamesDesigner` (bf30148, MIT) | 16 game development skills and project tooling. No road grid, traffic AI or building placement found | Skip |
| `aigengame/meta-game` (9c42af7, MIT) | A 2D game workflow, mostly description; empty MCP list, two general skills | Skip |

### GameFactory-3A, part by part
| Part | Finding | Verdict |
|---|---|---|
| `engine_adapters/three_js` | Python client for Vite projects on three 0.170. This game has no build step and is on r160 | Skip |
| `engine_adapters/unity3d` | Unity only | Does not apply |
| `gen_mechanic` | Prepares and checks a code task for an agent; its mechanic prompts do not mention bricks, ramps or vehicles | Skip: smashing, driving and ramps already exist |
| Motion (`gen_motion`) | Rigs a mesh and exports animation files. Our figures are boxes built in code | Skip the tool; add arm swing by hand (change 3) |
| VFX (effect trees) | Compiles for Unreal, Unity and Godot, not three.js | Skip |
| `three_js/vfx/vfx-kit.js` | Particle system: a fixed pool and one draw call per system | Borrow the idea (change 1) |
| `gen_3d_object` | Paid cloud APIs or a local GPU; textured meshes | Skip: against the Art section |

### Built
| Change | Measured (headless browser, 412x860) |
|---|---|
| Blasts drawn in batches (`src/fx/Effects.js`) | A full blast added 84 draw calls before, 3 now (the third is the shock ring). Triangles unchanged |
| Jump test (`src/world/JumpMath.js`, `tests/jumps.test.mjs`) | All 12 jumps pass their hoop and land within 260 units at 30 and 60 frames a second |
| Arm swing for drivers and heroes (`src/vehicle/Walker.js`) | 4 more draw calls while walking, none while driving. A hero's sword moves with the hand |

Phone frame rate is not measured.

### Animation, sound and effects repositories (researched 2026-12-30)
Read from their pages and GitHub listings only; none was run or added. Licences can change: check again before copying.

| Repository | Licence | What it could improve | Verdict |
|---|---|---|---|
| `KilledByAPixel/ZzFX` | MIT | New pops, boings and coin sounds from a few numbers, no files to download | Worth trying |
| `maximilianfeix/plinkfx` | Sounds CC0, code MIT | 300 ready sounds: vehicle, cartoon jump, farm, pickups. Copy only the files used | Worth trying |
| `grumdrig/jsfxr` | Unlicense | Design one-off effects and export them | Optional tool |
| `00vchannel/00GameDevs-VFX-Library` | MIT | About 100 effects made in code, one file each: shields, portals, explosions | Try one; its three.js version is not stated |
| `facebookincubator/Meta-open-sound` | CC0, but the effects pack is CC BY 4.0 (credit needed) | Footsteps on six surfaces, doors, ambience | Only if footsteps matter |
| `Alchemist0823/three.quarks` | MIT | Particle engine | Skip: needs three 0.182, the game is on r160 |
| `maxliebscher/animaJS` | MIT | 151 animated animals for the zoo | Skip: a cat is 42,000 triangles at standard detail, on three r185, not brick style |
| `PabloMesquida/three-procedural-locomotion` | MIT | Natural walking | Skip: needs a skinned skeleton, figures are boxes |
| `tweenjs/tween.js` | MIT | Easing for menus and pickups | Not needed |

### `Bndrwe/bob` (59e8bde, MIT), asked for by Luke
A small program that an AI agent drives with scripts to model, animate and render 3D, exporting GLB and other
formats. Created 2026-12-18; its speed figures are its own. Read only, not installed or run.

- It does nothing at run time in the game: no sound, no live effects.
- It could make offline pictures, or rounded models such as zoo animals or street props. The game has no GLB
  loader, so models would need a new bake step like `tools/bake_ldraw.py`, and smashing and paint would need
  testing. That also goes against the Art section above unless Luke changes it.
- Verdict: nothing to add now. Worth a one-model trial if Luke wants smoother, non-brick props.
- Its installer downloads a program and writes a skill into `~/.claude`; run it only on purpose.
