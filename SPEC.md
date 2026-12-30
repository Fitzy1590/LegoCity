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
- Driving buttons show pictures (`src/ui/Icons.js`).
- Own designs for characters and art. Nothing that looks like another game's characters.

## Play
- Garage: pick, paint and dress a vehicle, then drive out.
- Free roam in a seeded, streamed city (`?seed=N` replays a map), with water, air, rail and mountains.
- Walking with heroes, horses and giants.
- Dragons (garage DRAGONS tab): ten rideable, wings flap, FIRE breathes flames, BOOM throws a flame ball that explodes.
- Free roam: rainbow paint behind land vehicles (menu PAINT turns it off) and balloons to drive into.
- The garage SAVED tab keeps three builds. The car starts next time where it was last driven.
- Game modes from the GAME MODES chooser; each ends on a shared end screen.
- Two players on two devices (`src/net/`).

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

## Proposed, not built: outside framework review (2026-12-30)

Nothing in this section is a requirement until Luke picks it. Checked from shallow clones on 2026-12-30.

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

### Change 1: draw a blast in 2 calls instead of about 80
- `src/fx/Effects.js`: replace `chunks()` (one `Mesh` per piece) with a fixed `InstancedMesh` pool. One for
  fire cubes with a colour per instance, one for smoke, one for road grit. Same call signature.
- Draw only live pieces (`mesh.count`), hide an empty pool, set `frustumCulled = false` and
  `userData.debris = true` (so `Smash.js` does not index it), and warm the shader at start.
- `sw.js`: cache name goes up.
- Benefit, counted from the code and not measured: a full-power blast is 65 fire pieces and 18 smoke
  pieces, so about 83 draw calls become 2. Triangles are unchanged. The phone frame time gain is unknown.
- Not included: the boost trail and police sprites.

### Change 2: a test that every big jump lands on clear ground
- New `src/world/JumpMath.js` with no imports: the jump table (name, speed up, theme), ramp constants,
  `flight()` and `apex()`. `Jumps.js` imports and re-exports them.
- New `tests/jumps.test.mjs`: fly each jump with the same steps as `Vehicle.update` at 30 and 60 frames a
  second; it must pass the hoop height and land within the 260 units kept clear.
- `sw.js` list and cache name, and the `modulepreload` list in `index.html`.
- Benefit: no speed change. Today the longest jump (BIG TOWER, ROCKET) lands about 249 units past the lip,
  11 units inside the clear zone, and nothing checks it.

### Change 3: walking drivers swing their arms
- `src/vehicle/Accessories.js`: `fig()` can leave the arms out and report their colours, as it does for legs.
- `src/vehicle/Walker.js`: two arm groups pivoted at the shoulder, swinging opposite to the legs.
- Cost: up to 4 more draw calls while walking (8 with the see-through copy), none while driving.
- Covers drivers built with `fig()` only, not sword heroes or giants. Held items (sabres) stay still unless
  moved into the arm group.

### Each change is done when
`npm test` and `npm run playtest` pass, draw calls and triangles are recorded before and after, and
screenshots are checked. Real phone frame rate stays unverified until tried on the phone.
