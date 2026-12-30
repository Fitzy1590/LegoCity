# Architecture

Plain ES modules and vendored three.js (`src/vendor/three`). No build step.

## Layout
| Path | Holds |
|---|---|
| `index.html` | All screens and styles, import map, start-up watchdog |
| `src/main.js` | Wires everything together and runs the frame loop and chase camera |
| `src/gfx/` | Renderer, materials, textures, brick kit, set models, adaptive quality, post-processing |
| `src/controls/` | Touch, keyboard, gamepad, tilt, button layout and sliders |
| `src/vehicle/` | Vehicle physics, models, walker, heroes, horses |
| `src/world/` | City streaming, landmarks, traffic, rail, weather, events |
| `src/world/modes/` | One file per mini game |
| `src/fx/` | Actions, weapons, sound, engines, effects, end screen, comforts (`Comfort.js`: wake lock, buzz, keeping saves) |
| `src/net/` | Two-device play; `Validate.js` checks incoming data |
| `src/ui/` | Child-friendly menus and button pictures |
| `sw.js` | Offline cache: network first, saved copy when the network fails or stalls |
| `tools/` | `check.mjs`, `playtest.mjs`, asset bakers |
| `tests/` | Logic tests (`node --test`) |

## Contracts
- **Loop:** input state, then vehicle or walker physics, then world updates, then camera, then render.
- **World:** `groundAt`, `colliders` (boxes `{minX,maxX,minZ,maxZ,top}`), `isWater`, `roadPoint`, `smash`.
- **Modes:** `missions.addMode(name, picture, start)`; clean up through `ctx.onStop(fn)`.
- **New vehicle:** model, garage button, thumbnail (`tools/thumbs.js`), `Scale.js`, engine and horn rows, `sw.js`.
- **Two devices:** JSON messages with a type `t`. Positions must be finite numbers; names and looks
  must pass `scrub()`.
- **Saved on the device:** `localStorage` keys starting `legocity` (garage, settings, layout, points).
  Every read survives a damaged or blocked store.

## Race Car City
- `src/world/RaceTracks.js` builds tracks from straights, turns, loops, rolls and jumps (no imports, tested).
- `src/world/RaceCity.js` is the town and the ride. Cars on a track follow the track, not road physics.

## Data loading
- Set models (`assets/models`) load on demand; a failed load is retried the next time it is asked for.
- Sound samples load on the first touch.

## Small contracts added 2026-12-30
- Blast, smoke and dust pieces are instanced pools in `src/fx/Effects.js`, marked `userData.debris`.
- Big jump numbers live in `src/world/JumpMath.js` (no imports, so tests can fly them).
- `fig()` leaves arms out when `kit.noArms` is set; `walker.hand` is the right arm, where the hero sword sits.
- Outside frameworks stay outside the game: no new dependency, build step or runtime download.
- Recorded one-off sounds play through `clip(name)` in `src/fx/Clips.js`; add the name to `SAMPLES` and `sw.js`.
- Copied 00GameDevs effects live in `src/vendor/vfx` and are loaded on first use by `src/fx/Borrowed.js` (gate and steam places are listed there).
