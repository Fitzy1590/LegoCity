# LEGO City: Blocky Crash & Stunt, specification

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

## Proposal: Higgsfield asset pipeline (not approved, nothing built)
Reviewed 2026-12-26. Tags: [ESTABLISHED] read in the source named, [PLAUSIBLE] inferred, [UNKNOWN] not found.
No account was made and nothing was generated, so output quality is untested.

### What exists
- [ESTABLISHED] No repository named `higgsfield-game-engine-asset-generator` was found. The official ones are
  `higgsfield-ai/skills` (read at 2700040) and `higgsfield-ai/cli` (read at fd21e7c).
- [ESTABLISHED] The hosted MCP server is `https://mcp.higgsfield.ai/mcp`, with browser sign-in. Its `generate_3d` tool returns
  a GLB and can quote credits first. [Source: docs.scalekit.com/agentkit/connectors/higgsfieldmcp]
- [ESTABLISHED] For Claude Code, Higgsfield's own page sets up the CLI and skills. [Source: higgsfield.ai/mcp]

### The five questions
| Question | Finding | Fit |
|---|---|---|
| GLB under 15,000 triangles | [ESTABLISHED] `image_to_3d` has `--target_polycount`, `tripo_3d` has `--face_limit` [Source: cli/MODELS.md]. One published run gave 9,170 triangles and 3.6 MB [Source: scriptable.com/posts/higgsfield/tripo-3d]. [PLAUSIBLE] The result is one surface coloured by a picture. Smashing and garage paint read colours stored in the model, so both need extra work. | Partly |
| Brick normal, gloss and stud maps | [ESTABLISHED] The skill makes seamless base colour, normal, roughness and height maps [Source: skills/higgsfield-websites/references/game-textures.md]. three.js accepts these. The game already draws exact brick edges in a shader and real studs, without textures. | No gain |
| Particles and comic sprites | [ESTABLISHED] The skill documents spritesheets [Source: skills/higgsfield-websites/references/game-2d-animation.md]. The game already throws the real 3D bricks. BOOM and CRASH words break the "no words over the play area" rule above. | No gain |
| MCP automation | [ESTABLISHED] Works after a person signs in. Both can price a job first; the CLI suits a repository better because it is scriptable. Each run spends credits. | Yes |
| Garage and promotional media | [ESTABLISHED] Image and video generation is its main product. The garage already has a live 3D turntable, so a video behind it adds download and decoding for little. [PLAUSIBLE] Useful for a trailer or menu pictures. | Outside the game |

### Cost and terms
- [ESTABLISHED] Free plan: 0 credits a month. Starter: $19 for 270 credits, which expire each cycle. [Source: higgsfield.ai/pricing.md]
- [UNCERTAIN] One article paid 5 credits per textured Tripo model, about $0.35 on Starter. Verify with `higgsfield generate cost`.
- [ESTABLISHED] Commercial use of outputs is allowed; the user must be 18 or over, plans renew automatically, and
  clearing rights in an output is the user's job. [Source: higgsfield.ai/terms-of-use-agreement, updated 2026-12-16]

### Options
- **A. Higgsfield integration:** the pipeline in `ARCHITECTURE.md`, run by a developer, never by the game.
- **B. Stay with code and LDraw models (recommended):** the game already has exact bricks that break, repaint and stay small.
- **Small test:** one month of Starter, three non-brick props, kept only if they pass the limits below.

### Limits for any generated model (A or the test)
- 15,000 triangles, one material, one 1024 px colour texture, 500 KB on disk.
- No added stall over 50 ms, and no measurable drop in the FPS readout on Luke's phone.
- Looks right in both CARTOON and realistic modes. Own designs only; no other company's characters, logos or sets.
- Works offline, with a simple stand-in when the file cannot load.
