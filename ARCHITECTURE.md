# Architecture

## Layout
```
index.html              PWA entry, loads src/main (Phase 2)
manifest.json           PWA manifest
PREVIEW.html            Standalone visual preview (CDN Three.js)
src/
  gfx/
    LegoMaterials.js    Material factory (single source of plastic look)
    SceneSetup.js       Renderer, scene, lights, tilt-shift camera
  controls/
    InputHandler.js     Touch + keyboard -> input events
icons/                  PWA icons (placeholder in Phase 1)
.claude/
  settings.json         permissions.deny shield
  rules/lego-engine.md  path-scoped rules
```

## Module contracts
- `LegoMaterials.js` exports `createBrickMaterial(colorKey)` and `PALETTE`. Returns a cached `MeshPhysicalMaterial`.
- `SceneSetup.js` exports `createScene(canvas)` returning `{ renderer, scene, camera, update(dt), resize() }`.
- `InputHandler.js` exports `createInput(target)` returning `{ state, on(event, fn), dispose() }`. State: `{ left, right, go, horn }` booleans.

## Data flow
Input events -> InputHandler state -> (Phase 2) vehicle controller -> scene update -> render loop.

## Runtime
- Plain ES modules, importmap for `three`. No build step in Phase 1.
- Service worker is Phase 2. Phase 1 manifest only.

## Performance budget
- 60 fps on mid-range tablet. Shadow map 1024. Pixel ratio capped at 2.
