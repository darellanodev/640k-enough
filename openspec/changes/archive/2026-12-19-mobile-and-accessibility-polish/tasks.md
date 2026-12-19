## 1. Canvas touch input

- [x] 1.1 In `src/Game.ts`, update canvas pointer handling so only the primary pointer (`event.isPrimary`) on the left button triggers `clickAt`; ignore secondary touches.
- [x] 1.2 In `src/Game.ts`, prevent touch or pen movement from updating hover, clear the stored pointer on `pointerup`, `pointercancel` and `pointerleave`, and prevent `contextmenu` on the canvas.
- [x] 1.3 In `src/style.css`, keep `touch-action: manipulation` on `#game-canvas` and add `user-select: none` plus a transparent tap highlight.

## 2. Responsive layout and modals

- [x] 2.1 In `src/style.css`, change the small-screen collapse from 700px to 900px: one column with areas `title`, `hud`, `screen`, `shop`, full-width game canvas and a static, unconstrained sidebar.
- [x] 2.2 In `src/style.css`, add a 600px compact layer: reduced outer padding, two-column HUD with the location control spanning the full row, tab and shop button touch targets of at least 40px, compact modal padding and wrapping for title record/action rows.
- [x] 2.3 In `src/style.css`, constrain all dialog panels and the RAM map to `max-height: 92dvh`, vertical scrolling and viewport-capped width so no modal overflows off-screen or causes horizontal page overflow.
- [x] 2.4 Verify layout at 900px, 700px, 600px and 360px in both English and Spanish, including the title screen, HUD, tabs, shop, all modals and toast placement.

## 3. Accessibility semantics, labels and focus

- [x] 3.1 In `index.html`, add `role="dialog"`, `aria-modal="true"` and `aria-labelledby` to every native dialog (intro, help, RAM map, title screen, offline, reboot, victory), and give the RAM map title an id referenced by `aria-labelledby`.
- [x] 3.2 In `src/i18n.ts`, add matching English and Spanish accessible labels for controls that need them, including help, language, sound state and dialog close/confirm controls, without changing visible text rules.
- [x] 3.3 In `src/UI.ts`, wire any new accessible labels to the controls and keep state attributes such as `aria-pressed` synchronized; preserve the existing Escape/cancel behavior for each dialog.
- [x] 3.4 In `src/style.css`, add a consistent `:focus-visible` treatment using `2px solid var(--star)` with offset, preserving component-specific accent/border highlights and not showing the ring for pointer clicks.
- [x] 3.5 Audit informative text contrast against `--bg` and `--panel`; adjust any failing informative text token or style while keeping the dark palette and pixel-art look; document the result in `DESIGN.md`.

## 4. Tests

- [x] 4.1 Add or extend `tests/Game.test.ts` with primary-pointer touch tap, ignored secondary pointer, hover cleanup on release/cancel and context-menu prevention coverage.
- [x] 4.2 Extend `tests/UI.test.ts` to verify dialog roles/labels, RAM map title labeling, bilingual accessible labels and preserved Escape behavior for all dialogs.
- [x] 4.3 Extend `tests/i18n.test.ts` so new English and Spanish keys stay present and typed.

## 5. Version, docs and verification

- [x] 5.1 Bump MINOR with `npm version 0.33.0 --no-git-tag-version` and update `README.md` changelog and roadmap notes.
- [x] 5.2 Update `DESIGN.md` with the responsive breakpoints, modal constraints, focus token, touch contract and contrast audit.
- [x] 5.3 Run `pnpm typecheck`, `pnpm test:run` and `pnpm build`; fix any failures before completing the change.
