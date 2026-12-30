---
paths:
  - "index.html"
  - "src/ui/**"
  - "src/controls/**"
---
# Screens and controls

- Players are young children: big picture buttons, few words, no text over the play area.
- Nothing may cover the vehicle preview or another button. Check 412x860, 860x380, 568x320, 1180x820, 1280x650 and 1920x950.
- Skills: threejs-game-ui-designer, gamedev-craft-controls.

## Look
- Panels are obsidian `#0B0E14`; emerald `#10B981` marks active, cyan `#00F2FE` focus and figures. LEGO primaries stay on driving buttons.
- Dark text on emerald and amber (white fails contrast).
- Font: Plus Jakarta Sans (`assets/fonts`, OFL). Icons: 24-grid line SVG, stroke 2. No emoji or text symbols as icons.
- Spacing on a 4/8 px grid. Targets at least 44px. Keyboard and controller focus: 3px cyan ring, 1.05 scale.
- Clean-up order (after unslop by @heydamir, CC BY 4.0): spacing, colour, icons, copy, type, layout, details, visuals, motion.
