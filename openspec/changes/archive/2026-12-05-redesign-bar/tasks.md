## 1. HUD markup and styles

- [x] 1.1 Update `index.html` header stats to four cards in order: CURRENT CELL, LOCATION, RAM CLEARED, CPU CYCLES; keep CPU Cycles value element wired.
- [x] 1.2 Replace global progress markup with a current-cell progress bar inside the CURRENT CELL card (bright green `#10b981` fill on dark track) and add LOCATION secondary/global-index element.
- [x] 1.3 Update `src/style.css` for the new card content, local progress bar, compact secondary text, and clickable-ready LOCATION affordance while preserving 4-column dark retro layout and responsive behavior.

## 2. Game and UI state

- [x] 2.1 Extend game/UI state to provide current-cell destroyed bits (`X/512`), local progress percent, RAM cleared KB (`X.X / 640 KB`), and hierarchy/global index (`B00 > C00 > CELL 00`, `Cell X / 10,240`).
- [x] 2.2 Update `src/UI.js` to render the new labels/values and drive the local cell progress bar; keep CPU Cycles display behavior intact.
- [x] 2.3 Adjust `src/Game.js` cell-complete flow so 512/512 is emitted and Cell Cleared achievement is recorded/checked before advancing to the next Cell, then advance safely without duplicate triggers.

## 3. Verification

- [x] 3.1 Manually verify first/mid cell display, local bar reset, RAM KB formatting, location hierarchy/index boundaries, clickable-ready LOCATION element, and CPU Cycles unchanged.
- [x] 3.2 Run `pnpm test:run` and `pnpm build`, then fix any regressions.
- [x] 3.3 Run `openspec validate redesign-bar` and confirm the change is apply-ready.
