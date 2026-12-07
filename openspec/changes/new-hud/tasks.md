## 1. HUD state and calculations

- [x] 1.1 Update `src/types.ts` `HudState` to replace cell-progress fields with Chip/Bank progress text and percent fields.
- [x] 1.2 Update `src/Game.ts` `getState()` to compute continuous Chip and Bank destroyed-bit progress (including finished-state 100% / 64.0 / 64 KB) while keeping location, RAM cleared, and cycles behavior.

## 2. HUD markup and UI wiring

- [x] 2.1 Update `index.html` HUD markup to 5 scale-ordered cards (`CURRENT CHIP`, `CURRENT BANK`, `LOCATION`, `RAM CLEARED`, `CPU CYCLES`) with Chip/Bank value and bar elements.
- [x] 2.2 Update `src/UI.ts` element refs and `update()` to render Chip/Bank text and progress bar widths.

## 3. Styling and design reference

- [x] 3.1 Update `src/style.css` for a 5-column HUD, shared green progress-bar styling, location one-line fit, and 2-column responsive layout at `max-width: 700px`.
- [x] 3.2 Update `DESIGN.md` to document the 5-column HUD, Chip/Bank progress bars, and finished-state values.

## 4. Verification

- [x] 4.1 Run `pnpm typecheck` and `pnpm test:run` and confirm both pass.
- [ ] 4.2 Manually verify real-time Chip/Bank updates, boundary resets, location map click, responsive 2-column layout, and finished-state display.
