## Why

Achievement toasts currently appear fixed at the bottom-center of the viewport, which pulls attention away from the play area and can conflict with the lower game layout. Moving them to the top-right of the game screen keeps feedback close to gameplay while leaving the canvas frame and hint text unobstructed.

## What Changes

- Reposition the achievement toast container from viewport bottom-center to the top-right corner inside the game screen area (`.screen`), below the HUD/top game frame and left of the Shop/Achievements sidebar, with about 12ÔÇô16 px inner margin.
- Align toast content to the left (compact layout) while keeping the existing dark-mode palette, hard borders/shadow, and VT323 typography defined by `DESIGN.md`.
- Change toast motion to a smooth right-side entrance (fade/slide in from the right) and matching exit, while preserving the existing queue behavior so multiple unlocks stack vertically without overlapping (max 3 visible, 4200 ms).
- Keep toasts non-interactive and above the canvas content without covering the canvas frame or the bottom hint text.
- Update `DESIGN.md` to document the new toast position and animation.

## Capabilities

### New Capabilities
<!-- None. -->

### Modified Capabilities
- `design-system-doc`: Update toast presentation rules from bottom-center/centered to top-right in-game placement, left-aligned compact content, and right-side enter/exit motion while preserving dark-mode styling constraints.

## Impact

- Affected code: `index.html` (toast container placement), `src/style.css` (toast container/toast positioning and animation), `src/UI.ts` only if structure/class hooks need adjustment for stacking/animation (queue logic should remain unchanged), `DESIGN.md`.
- No gameplay, save, audio, achievement unlock logic, dependency, or canvas drawing behavior changes.
- No new runtime dependencies.
