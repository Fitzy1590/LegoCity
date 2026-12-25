---
name: three-web-performance
description: Make a Three.js or React Three Fiber website run smoothly on phones. Use when building or reviewing a 3D marketing site, a WebGL gallery or any page where a 3D scene stutters, overheats a phone, loads slowly or looks worse on mobile. Covers baked lighting, render tiers per device, reflections, post-processing, asset compression, shader warm-up and how to measure.
---

# 3D web on phones

This skill helps you ship a Three.js scene that looks the same on a laptop and runs smoothly on a mid-range phone. It comes from building 3D marketing sites end to end, where the design and the performance decisions are made by the same person.

The main idea: decide what the phone can drop without the site looking different, and drop it on purpose. Don't wait for the frame rate to tell you.

## When to use this skill

- A Three.js or React Three Fiber scene stutters or drops frames on phones.
- A phone gets hot or the page reloads after a few minutes in the 3D scene.
- The site takes too long before the first 3D frame shows up.
- You're planning a 3D marketing site and want the mobile budget decided up front.
- You're reviewing a WebGL page before launch.

## 1. Start from a budget

Before writing code, write down the budget for a mid-range phone. These are starting points to tune on a real device, not hard limits.

- Frame time: 16.7 ms for 60 fps. Leave headroom, because phones throttle after a couple of minutes.
- Draw calls: aim for under about 100 per frame. Merge static meshes and use `InstancedMesh` for repeats.
- Pixel ratio: `renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))`. On weak devices go down to 1.5 or 1.
- Textures: count GPU memory, not file size. A 4096×4096 RGBA texture with mipmaps takes about 90 MB uncompressed. Use 2048 or smaller on phones unless the texture fills the screen.
- Post-processing: every full-screen pass costs a full screen of fragments. On phones every pass has to justify itself.

Check the numbers with `renderer.info.render.calls`, `renderer.info.render.triangles` and `renderer.info.memory`.

## 2. Bake the light

Real-time shadows and many dynamic lights are the most expensive things to keep on a phone. If the scene's light doesn't move, bake it.

- Bake lightmaps (or full lighting) in Blender with Cycles onto a second UV set without overlaps.
- In Three.js r151 and later, set `lightMap.channel = 1` (or `aoMap.channel = 1`) when the map uses the second UV set.
- If the light changes over time (day and night), bake several lightmaps and blend between them in a shader instead of lighting in real time.
- Turn off `castShadow` and `receiveShadow` when the shadows are already baked in.
- Script the bake. A Blender Python script that rebuilds and rebakes the scene makes the visual loop take minutes, so you can afford to iterate on the look.

## 3. Pick a render tier per device

Decide once at startup which tier the device gets, then stick to it so the look doesn't jump.

- Detect: use a GPU benchmark list such as `detect-gpu`, or measure the frame time of the first second of a light scene. Treat `navigator.hardwareConcurrency` and screen size as hints only.
- High tier: full post-processing, real-time reflections, higher pixel ratio.
- Phone tier: no SSAO, no depth of field, no bloom (or one cheap bloom pass at half resolution), static reflections, pixel ratio 1.5 or lower.
- Design both tiers. Look at the phone tier as a designer: if it looks broken without an effect, replace the effect with something baked or painted into textures.

## 4. Reflections and water

A planar reflector renders the scene a second time, so it can double the cost.

- If the camera and scene are mostly static, render the reflection once into a texture and reuse it, or update it only when something changes.
- Render reflections at half or quarter resolution and hide it with ripples or a normal map.
- Fake ripples in the water shader by distorting the reflection texture with a scrolling normal map. That's far cheaper than a simulation.

## 5. Compress assets

- Geometry: run the glTF through `gltf-transform` with Meshopt compression. Meshopt decodes fast on phones.
- Textures: convert to KTX2 (Basis). ETC1S for color maps keeps them small. UASTC for normal maps and lightmaps keeps quality. Load them with `KTX2Loader`.
- Remove what the camera never sees: back faces of walls, hidden geometry, unused materials.
- Ship one main glTF for the first view and load the rest after the first frame.

## 6. Avoid the first-frame stall

- Compile shaders before showing the scene: `await renderer.compileAsync(scene, camera)` (or `renderer.compile`) behind the loader.
- Upload big textures before the reveal with `renderer.initTexture(texture)`.
- Don't create new materials during interaction. Every new material variant can trigger a shader compile and a visible hitch.

## 7. Render only when needed

- Pause the loop when the canvas is off screen (IntersectionObserver) or the tab is hidden (`visibilitychange`).
- If nothing moves, render on demand. In React Three Fiber use `frameloop="demand"` and call `invalidate()`.
- Cap the animation work per frame. Scroll-driven scenes don't need physics at 120 Hz.

## 8. Measure on a real phone

- Test on a mid-range Android phone and an older iPhone, not only on a laptop with DevTools device mode.
- Let the scene run for 2–3 minutes. Phones throttle when they heat up, so the first 10 seconds lie.
- Use Spector.js to see every draw call and the Chrome Performance panel for long tasks on the main thread.
- Run Lighthouse or PageSpeed on the page. A heavy scene shouldn't block the text, the title and the first paint.

## Example

**User:** "My three.js gallery runs at 60 fps on my MacBook but stutters on an iPhone 13. It has an SSAO pass, bloom, a planar reflector on the floor and real-time shadows from three spot lights."

**What the skill leads to:**
1. Check `renderer.info` and the pixel ratio. A DPR of 3 on the iPhone means more than twice the pixels of a capped DPR of 2.
2. Bake the three spot lights into lightmaps in Blender and turn off real-time shadows.
3. Add a phone tier: no SSAO, half-resolution bloom or none, reflector rendered once at half resolution.
4. Compress the glTF with Meshopt and the textures to KTX2.
5. Compile shaders behind the loader, then test on the iPhone for 3 minutes.

## Checklist before launch

- [ ] Pixel ratio capped, lower on the phone tier
- [ ] Static light baked, real-time shadows off
- [ ] Phone tier designed and reviewed on a real device
- [ ] Reflections static or low resolution
- [ ] glTF Meshopt-compressed, textures in KTX2
- [ ] Shaders compiled and textures uploaded before the reveal
- [ ] Loop pauses off screen and in hidden tabs
- [ ] Tested for 3 minutes on a mid-range phone

---

Written by [Egor Galiy](https://egor.digital), a design engineer who designs and builds 3D websites.

## Lego City rules (override the above)

Plain JavaScript, vendored three.js, no build step, no npm runtime packages. Kits and scripts mentioned above were not installed.

Source: https://github.com/Egaliy/design-engineering-skills (MIT, commit 4123d1e).
