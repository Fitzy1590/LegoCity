---
paths:
  - "src/vehicle/**"
  - "src/fx/**"
---
# Vehicles and effects

- A new vehicle needs: model, garage button, thumbnail, size (`Scale.js`), engine and horn rows, `sw.js` entry.
- No per-frame allocation in update loops: reuse vectors, compare squared distances.
- Set models load over the network: handle failure and keep the simple model.
