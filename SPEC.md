# LEGO City: Blocky Crash & Stunt, Specification

## Product
- Free, ad-free, 3D LEGO-style driving game for a 4-year-old.
- Offline-ready PWA. Installable on tablet and desktop.
- Input: touch (GO, LEFT, RIGHT, HORN) and keyboard (WASD, arrows).

## Phases
- Phase 1 (this phase): blueprint, scaffold, PWA shell, ABS plastic materials, tilt-shift camera, input layer, PREVIEW.html.
- Phase 2: build execution (world, vehicle physics, collisions). Starts only after the user types PROCEED.

## Phase 1 deliverables
| Path | Purpose |
|---|---|
| `index.html` | Responsive PWA entry, meta tags, touch-safe viewport |
| `manifest.json` | PWA manifest, standalone display, icons |
| `src/gfx/LegoMaterials.js` | MeshPhysicalMaterial factory, palette, stud/seam normal maps |
| `src/gfx/SceneSetup.js` | Scene, renderer, shadows, hemisphere + key light, tilt-shift camera |
| `src/controls/InputHandler.js` | Touch buttons (44px+) and keyboard listener |
| `PREVIEW.html` | Standalone Three.js preview with rotating LEGO vehicle |
| `.claude/rules/lego-engine.md` | Path-scoped rules for engine files |
| `.claude/settings.json` | permissions.deny shield for secrets, node_modules, dist, build |

## Visual spec
- Palette: Red #C91A09, Yellow #F2CD37, Blue #0055BF, Green #287F46, Road #1B1D22.
- Material: MeshPhysicalMaterial, roughness 0.15, metalness 0.0, clearcoat 0.30, clearcoatRoughness 0.10, reflectivity 0.5.
- Studs: raised cylinders on top faces, 2x4 brick grid with pitch 8 units, height 9.6 units.
- Seams: thin dark recess on brick side edges via normal map.
- Camera: 45 degree isometric-style tilt-shift, shallow depth of field faked by framing only in Phase 1.
- Lights: key directional 1.8 with soft shadow map; hemisphere 0xffffff / 0x444444 at 0.8.

## Non-goals in Phase 1
- No physics, no collisions, no audio synthesis, no levels, no save data.

## Acceptance (Phase 1)
- PREVIEW.html opens offline from disk and shows a rotating brick vehicle with shadows.
- index.html loads the scene module with no console errors.
- Touch buttons and keys emit the same input events.
- Install prompt works from manifest.json on a supporting browser.
