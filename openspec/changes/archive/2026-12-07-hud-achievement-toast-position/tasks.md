## 1. Toast layout

- [x] 1.1 Move `#toast-container` into the `.screen` game area (or equivalent in-game anchor) so toasts are positioned inside the play screen, not the viewport.
- [x] 1.2 Update toast container/toast styles for top-right in-game placement (12-16 px margin), compact left-aligned content, and preserved dark-mode border/shadow/VT323 styling without covering the canvas frame or bottom hint.

## 2. Motion and stacking

- [x] 2.1 Adjust toast enter/exit styling to use a smooth right-side fade/slide animation while keeping existing queue behavior (max 3 visible, 4200 ms) and vertical non-overlapping stacking.
- [x] 2.2 Update `DESIGN.md` toast section to match the new placement, alignment, and animation rules.

## 3. Verification

- [x] 3.1 Run `pnpm typecheck` and `pnpm test:run` and confirm both pass.
- [x] 3.2 Manually verify sequential achievement unlocks stack in the top-right of the game screen, animate from the right, and do not overlap the canvas frame or hint text.
