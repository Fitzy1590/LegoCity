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

## Proposal: generated assets (only if option A or the small test in `SPEC.md` is chosen)
Generation is a developer step. The game never calls Higgsfield and holds no key; it only loads files from this repository.

1. **Price:** `higgsfield generate cost ...`, then the user approves the spend.
2. **Generate:** `image_to_3d` with `--should_remesh true --topology triangle --target_polycount 10000`, or `tripo_3d --face_limit 10000`.
3. **Clean:** a new `tools/` script drops the normal and roughness maps, moves the colour into the model's points where
   that looks right (otherwise a 1024 px WebP) and checks the limits.
4. **Load:** GLB needs `GLTFLoader`, which is not vendored today; add the copy matching three.js r160.
   A new `src/gfx/Props.js` would load on demand, retry after failure and share one material, as `LDraw.js` does.
5. **Ship:** list files in `sw.js`, credit them in `assets/models/CREDITS.md`, then `npm test` and `npm run playtest`.

| Today (measured in this repository) | Generated model (one published run) |
|---|---|
| Fire engine: 17,991 triangles, 90 KB, no textures | 9,170 triangles, 3.6 MB, three textures |
| All 14 set models: 4.8 MB | Two such models: 7.2 MB |
| Colour stored in the model, so garage paint and smashed bricks can read it | Colour in a picture; neither works until it is converted |

- Three 2048 px textures with mipmaps take about 67 MB of graphics memory uncompressed; one at 1024 px takes about 6 MB.
- Each generated model has its own texture, so it adds at least one draw call. City views are limited by draw calls.
- The existing `.claude/rules/rendering.md` and `vehicles.md` cover three.js and plastic. Option A would add one rule file,
  `higgsfield-pipeline.md`, holding steps 1 to 5.
