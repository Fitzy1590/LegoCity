---
paths:
  - "src/fx/**"
  - "src/vehicle/**"
  - "src/world/Jumps.js"
  - "tools/**"
---
# Outside game frameworks (reviewed 2026-12-30)

Reviewed: GameFactory-3A, AssetStudio, OpenAIGamesDesigner, meta-game. Findings are in `SPEC.md`.
None is a dependency of this game.

- Ideas may be borrowed. No Python pipeline, Vite project, engine adapter or build step comes in.
- No generated meshes or textures (the Art section of `SPEC.md`). Nothing that costs money without asking.
- This is plain JavaScript on three.js r160. Unity, C#, Shader Graph and TypeScript do not apply.
- Copied code keeps its licence notice (GameFactory-3A and AssetStudio are Apache-2.0, the other two MIT).
  Those repositories change often: read the current version before copying.
- Before and after an effects or walker change, record draw calls and triangles from `renderer.info`.
