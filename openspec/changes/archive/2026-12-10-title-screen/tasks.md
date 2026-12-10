## 1. Constants and persistence

- [x] 1.1 Add `TITLE` (logo path, GitHub URL, creator name) and `RECORD.key` to `src/config.ts`.
- [x] 1.2 Add `BestRecord` type and `readRecord`/`writeRecord`/`updateBestRecord` in `src/Save.ts` (own key, untouched by `deleteSave`).
- [x] 1.3 Expose numeric `ramKb` on the HUD state (`src/types.ts` + `src/Game.ts`).

## 2. Markup and styles

- [x] 2.1 Add `<dialog id="title-screen">` to `index.html` (badge, heading, subtitle, record rows, CONTINUE/NEW GAME, footer logo frame + monogram fallback, credit, GitHub link).
- [x] 2.2 Add `.title-screen` styles in `src/style.css` (overlay, panel, buttons, record rows, footer, `image-rendering: pixelated`, `--star` token, responsive).

## 3. UI logic

- [x] 3.1 Add `bindTitleScreen`/`openTitleScreen`/`closeTitleScreen`/`setTitleRecord` to `src/UI.ts` (CONTINUE hidden without save; NEW GAME in-button confirm reusing `RESET_CONFIRM_MS`; logo error fallback; prevent cancel).
- [x] 3.2 Keep DOM/HTML changes only in `UI.ts`.

## 4. Startup flow

- [x] 4.1 In `src/main.ts` read save/record at startup, then open the title screen instead of auto-starting; gameplay stopped while open.
- [x] 4.2 CONTINUE loads save + shop + achievements, closes the overlay, and calls `startGame()` (no intro).
- [x] 4.3 NEW GAME confirms if a save exists, erases it, opens the System Intro, and starts on START SYSTEM.
- [x] 4.4 Update the best record on each save tick and on `pagehide` when progress exceeds it.

## 5. Docs and version

- [x] 5.1 Document the title component and tokens in `DESIGN.md`.
- [x] 5.2 Update `README.md` roadmap + changelog; bump to `0.15.0` (`npm version 0.15.0 --no-git-tag-version`).
- [x] 5.3 Delete `title-screen-tmp.html`.

## 6. Verification

- [x] 6.1 Add record tests (missing/invalid -> null, round-trip, survives `deleteSave`, `updateBestRecord` only improves).
- [x] 6.2 Run `npm run typecheck` and `npm test`.
