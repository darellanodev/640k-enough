# Tasks: Prestige System Reboot

## 1. Foundation and constants

- [x] 1.1 Add the `PRESTIGE` block to `src/config.ts` with the Bank 00 unlock threshold, BIOS Chips preview constants and the `+4%` CPU Cycles bonus per chip.
- [x] 1.2 Raise `SAVE.format` to 12 in `src/config.ts`.
- [x] 1.3 Add shared prestige types for the run preview, HUD state and offline cycle multiplier.

## 2. Prestige module

- [x] 2.1 Create `src/Prestige.ts` with owned chips, reboot count, pending-chip preview, unlock check, cycle multiplier and a `reboot()` that delegates the run reset.
- [x] 2.2 Keep `Prestige.ts` free of DOM, canvas and direct `Game` imports by using a small reset target interface.
- [x] 2.3 Add `tests/Prestige.test.ts` for threshold locking, chip calculation, multiplier growth and reboot delegation.

## 3. Game run reset and cycle multiplier

- [x] 3.1 Add the cycle multiplier and integer carry accumulator to `Game.ts`; apply the multiplier to bit and click-bonus rewards only.
- [x] 3.2 Add `Game.resetRun(multiplier)` to restore sector 1, full memory, base pulse, base pulse stats, zero shop effects and locked piercing/auto-buy while preserving achievements.
- [x] 3.3 Expose the multiplier through `Game.getOfflineInput()`.
- [x] 3.4 Add `tests/Game.test.ts` cases for clean reset, preserved achievements, active-cycle multiplier and integer carry.

## 4. Shop reset

- [x] 4.1 Add `Shop.reset()` to zero every upgrade level and sync the Game upgrade levels.
- [x] 4.2 Add a `tests/Shop.test.ts` case for the clean reset.

## 5. Offline multiplier

- [x] 5.1 Add an optional `cycleMultiplier` to `OfflineInput` and apply it only to earned offline CPU Cycles, defaulting to 1.
- [x] 5.2 Add `tests/Offline.test.ts` cases for the multiplier and unchanged bits/sector progress.

## 6. Save format 12

- [x] 6.1 Persist `prestigePoints` and `rebootCount` in the save data and stored save shape.
- [x] 6.2 Extend `isValid` for format 12 and validate both prestige fields as non-negative integers.
- [x] 6.3 Load formats 1-11 with zero prestige values and reject invalid format 12 prestige data.
- [x] 6.4 Add `tests/Save.test.ts` cases for format 11 to 12 migration, format 12 round trip and invalid prestige values.

## 7. Localization

- [x] 7.1 Add English and Spanish keys for the System tab, locked progress, prestige stats, reset/preserve lists, confirmation modal and result messages in `src/i18n.ts`.
- [x] 7.2 Keep the file UTF-8 without BOM and keep both catalogs key-for-key complete.
- [x] 7.3 Extend `tests/i18n.test.ts` with the new prestige keys.

## 8. Sidebar, System panel and dialog

- [x] 8.1 Add the third System tab, its panel and the pixel-art confirmation dialog to `index.html`.
- [x] 8.2 Update `src/style.css` for three equal tabs, locked and unlocked System states and the modal.
- [x] 8.3 Update `src/UI.ts` to render the System tab, refresh prestige values, localize the dialog and bind confirm/cancel actions.
- [x] 8.4 Add `tests/UI.test.ts` cases for the System tab lock, progress, unlocked state and confirmation content.

## 9. Main integration

- [x] 9.1 Create and load the `Prestige` instance in `src/main.ts`; include prestige data in every save and refresh the UI with it.
- [x] 9.2 Wire the System tab and confirmation dialog to reboot the run once, reset the Shop and restore play with the new multiplier.
- [x] 9.3 Restore the prestige multiplier before offline progress is calculated.
- [x] 9.4 Start a new save with zero prestige points and ensure Reboot preserves achievements, record, tips, intro and settings.

## 10. Documentation and version

- [x] 10.1 Update `README.md` how-to-play, folder list, roadmap and changelog for 0.23.0; move statistics and settings to 0.24.0.
- [x] 10.2 Update `DESIGN.md` with the three-tab row and the Reboot confirmation dialog.
- [x] 10.3 Update `AGENTS.md` with `src/Prestige.ts`, save format 12 and the prestige rules.
- [x] 10.4 Run `npm version 0.23.0 --no-git-tag-version` and verify package files.

## 11. Validation

- [x] 11.1 Run `pnpm typecheck`.
- [x] 11.2 Run `pnpm test:run`.
- [x] 11.3 Run `pnpm build`.
- [x] 11.4 Validate the OpenSpec change and summarize the delivery.
