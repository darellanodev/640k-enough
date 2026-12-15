## 1. Core victory trigger, fanfare and debug method

- [x] 1.1 Add the `victory` fanfare effect to `SOUND.effects` in `src/config.ts` with prioritized notes and any shared victory constants needed by `Game`/`UI`.
- [x] 1.2 Add `VictorySummary` (and any needed outcome type) to `src/types.ts`.
- [x] 1.3 Add the `onVictory` callback and `victoryNotified` guard to `Game`, emitting after achievements in normal final-Cell completion and in `finishOffline`, but not in `applyOffline` or load; clear it in `resetRun`.
- [x] 1.4 Add `Game.completeDebugRun()` that jumps to Cell 10,240, completes it through the normal path, is gated by `DEBUG_MODE` and is a no-op when finished.

## 2. Victory modal UI and debug button

- [x] 2.1 Add native `<dialog id="victory">` markup in `index.html` with header, portrait canvas, dialogue text, summary rows and `REBOOT SYSTEM` / `TITLE SCREEN` buttons.
- [x] 2.2 Add `.victory` CSS in `style.css` following `DESIGN.md` modal and pixel-art rules (dark backdrop, hard shadows, accent title, portrait grid, summary rows, primary/secondary actions).
- [x] 2.3 Add the second `Intro` instance and victory open/close/bind methods in `UI.ts`, including typewriter click-to-complete, Escape prevention, focus on Reboot, summary formatting and pending-chip note.
- [x] 2.4 Refresh victory and debug text in `UI.applyLanguage()` so an open victory modal updates without closing.
- [x] 2.5 Add the sixth `#debug-complete` button to `createDebugTools()` only under `DEBUG_MODE` and wire it in `bindDebug`.

## 3. Main flow, title screen and Reboot action

- [x] 3.1 Add `onVictory` handling in `main.ts`: refresh, save/best record, pause and open the victory modal with the summary from Prestige, pending chips and lifetime cycles.
- [x] 3.2 Extract the shared `performReboot()` helper and use it from both the System-tab confirmation and the victory modal's direct Reboot; keep the reboot modal closed for the victory path.
- [x] 3.3 Wire the victory Title Screen action to save, close the modal, pause and open the title screen; make CONTINUE on a finished save reopen victory without offline calculation, intro or fanfare replay.
- [x] 3.4 Ensure `newGame()` also resets in-memory Game, Shop and Achievements state so NEW GAME works after returning from a victory, while only the best record survives.
- [x] 3.5 Wire `bindVictory` voice/actions and the debug complete callback in `main.ts`, and adjust offline collect so a finished run opens victory instead of resuming.

## 4. Localization and documentation

- [x] 4.1 Add all victory and debug complete strings to `src/i18n.ts` in `en` and `es` (header, dialogue, summary labels, pending note, actions, debug button) with UTF-8 without BOM.
- [x] 4.2 Update `README.md` How to play, Roadmap and Changelog for `0.26.0`.
- [x] 4.3 Add the victory modal section to `DESIGN.md` covering dialog, portrait dialogue, summary rows, actions, Escape, focus and localization.

## 5. Tests

- [x] 5.1 Add `Game.test.ts` tests for normal final-Cell victory callback, once-only behavior, deferred victory on `applyOffline`, victory after `finishOffline`, and `completeDebugRun` gating/no-op when finished.
- [x] 5.2 Add Prestige/flow tests for direct Reboot from the victory state awarding 25 chips, incrementing Reboots and resetting to Cell 1 while preserving achievements and record.
- [x] 5.3 Extend `UI.test.ts` for victory modal markup/state, summary and pending note, Escape blocked, focus, language refresh, action callbacks, direct Reboot skipping `#reboot-dialog`, finished-save CONTINUE behavior and debug complete button only when `DEBUG_MODE` is true.
- [x] 5.4 Extend `i18n.test.ts` for victory and debug complete labels and key parity.

## 6. Version and verification

- [x] 6.1 Bump `package.json` and `package-lock.json` to `0.26.0` with the version command.
- [x] 6.2 Run `pnpm typecheck`, `pnpm test:run` and `pnpm build`; fix all failures.
- [x] 6.3 Validate the OpenSpec change and report the delivery with version, contents and next roadmap suggestions.
