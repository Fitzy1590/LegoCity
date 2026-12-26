---
paths:
  - "src/world/modes/**"
  - "src/world/Missions.js"
---
# Game modes

- Register with `missions.addMode(name, picture, start)`; undo everything in `ctx.onStop`.
- No countdowns or fail states. Guide with arrows, pictures and `speak()`.
- A new action word needs a picture in `src/ui/Icons.js`.
