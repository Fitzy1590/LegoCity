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
| `src/fx/` | Actions, weapons, sound, engines, effects, end screen |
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

## Data loading
- Set models (`assets/models`) load on demand; a failed load is retried the next time it is asked for.
- Sound samples load on the first touch.

## Proposed, not built (2026-12-30)
Outside frameworks stay outside the game: no new dependency, build step or runtime download. The three
changes in `SPEC.md` would touch:

| Change | Files | Contract |
|---|---|---|
| Batched blasts | `src/fx/Effects.js` | `explode`, `drive` and `update` unchanged |
| Jump test | new `src/world/JumpMath.js`, `src/world/Jumps.js`, new `tests/jumps.test.mjs` | `Jumps.js` exports unchanged |
| Arm swing | `src/vehicle/Accessories.js`, `src/vehicle/Walker.js` | Walker state unchanged; seated drivers unchanged |
