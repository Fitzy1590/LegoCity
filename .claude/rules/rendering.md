---
paths:
  - "src/gfx/**"
  - "src/world/**"
---
# Rendering and speed

- Aim for 60 fps on phones. Measure draws and triangles (`renderer.info`) before and after a change.
- Never add a light at runtime: it recompiles shaders. Scenery that can break sets `userData.debris = true`.
- Sample `vUv * crop` in any new full-screen pass. Use `highp sampler2D` for depth reads.
- `src/world/FarCity.js` copies the colour and height rules of `City.js`: change both together.
- Skills: optimize-three, three-web-performance, threejs-debug-profiler.
