## 1. Configuration and definitions

- [x] 1.1 Add all 19 achievement definitions to `src/config.js`, including category, name, description, condition type, threshold, and reward.
- [x] 1.2 Add category order and labels so the UI can group achievements without hard-coded lists.
- [x] 1.3 Add `ACHIEVEMENT_SETTINGS` with `toastMs` (about 4,200 ms) and `maxToasts` (3).
- [x] 1.4 Add the `achievement` sound effect to `SOUND.effects`.
- [x] 1.5 Set `SAVE.format` to 3.

## 2. Achievements domain

- [x] 2.1 Create `src/Achievements.js` with a completed set and the counters `bitsCleared`, `sectorsCleared`, `pinsKnocked`, `platesBroken`, and `cyclesEarned`.
- [x] 2.2 Add recording methods for bits, sectors, pins, plates, and earned cycles.
- [x] 2.3 Implement condition evaluation for bits, sectors, pins, plates, active pulses, upgrade levels, earned cycles, and game completion.
- [x] 2.4 Implement `check(context)` returning only newly unlocked achievement definitions and marking them completed.
- [x] 2.5 Implement `getItems()` returning definitions with completed status for grouped UI rendering.
- [x] 2.6 Implement `serialize()` and `load()` with unknown-id filtering, duplicate collapsing, and invalid-counter normalization.
- [x] 2.7 Implement legacy counter reconstruction and silent reconciliation support.

## 3. Game integration

- [x] 3.1 Instantiate one `Achievements` instance inside `Game.js`.
- [x] 3.2 Add an `onAchievement` callback to the Game wiring so unlocks can be reported to `main.js`.
- [x] 3.3 Increment bits cleared and cycles earned in `collect()` while keeping achievement bonuses out of `cyclesEarned`.
- [x] 3.4 Pass the hit block to the armor event from `Pulse.js` so pins can be distinguished from unarmored hits.
- [x] 3.5 Record pins and plates for both pulse hits and click hits on armored bits.
- [x] 3.6 Record one cleared sector in `advanceSector()`, including the final sector.
- [x] 3.7 Push Shop levels to Game whenever `Shop` buys or loads levels so `Full Spec` can be evaluated without importing Shop into Game.
- [x] 3.8 Run achievement checks after bit destruction, sector clearing, Shop purchases, and save loading.
- [x] 3.9 Pay each new achievement reward directly into `state.cycles` and report the unlock once.
- [x] 3.10 Include the achievement payload in `getSaveData()` and restore it in `load()`.

## 4. Save compatibility

- [x] 4.1 Update `Save.js` to accept formats 1, 2, and 3.
- [x] 4.2 Validate the format 3 achievement block and keep old formats loadable without achievement data.
- [x] 4.3 Ensure malformed achievement data is ignored or normalized without rejecting the whole save.
- [x] 4.4 Reconcile achievements silently after `game.load()` and `shop.load()` for old saves and missing achievement blocks.

## 5. Sidebar tabs and UI

- [x] 5.1 Refactor the `aside` in `index.html` into a two-tab list, a Shop panel, an Achievements panel, and a toast container.
- [x] 5.2 Add tab selection logic in `UI.js` with `role` attributes, `aria-selected`, `aria-controls`, and hidden inactive panels.
- [x] 5.3 Add keyboard handling for `ArrowLeft`, `ArrowRight`, `Home`, and `End`.
- [x] 5.4 Keep the existing Shop list, save note, and reset button inside the Shop panel unchanged.
- [x] 5.5 Render achievements grouped by category with name, description, reward, and `Completed` or `Locked` status.
- [x] 5.6 Implement the toast queue with at most three visible toasts, automatic dismissal, and the exact unlock text.
- [x] 5.7 Make the toast layer non-blocking and keep it outside the tab panels.
- [x] 5.8 Add CSS for tabs, grouped achievement lists, status styling, toasts, and the stacked small-screen layout using existing variables and pixel styling.
- [x] 5.9 Wire `main.js` so achievement unlocks play the new sound and show the toast.
- [x] 5.10 Run silent reconciliation after loading a save and refresh the UI afterwards.

## 6. Tests

- [x] 6.1 Add `tests/Achievements.test.js` covering the four categories and the 19 definitions.
- [x] 6.2 Cover each condition type at and below its threshold.
- [x] 6.3 Cover one-time rewards, repeated checks, and multiple unlocks in one pass.
- [x] 6.4 Cover serialization round-trip, unknown ids, duplicates, and invalid counters.
- [x] 6.5 Cover legacy reconstruction and silent reconciliation without unlock callbacks.
- [x] 6.6 Keep the existing Shop tests passing.

## 7. Documentation and version

- [x] 7.1 Bump the version to `0.9.0` with `npm version 0.9.0 --no-git-tag-version`.
- [x] 7.2 Update the `README.md` changelog, roadmap order, and file structure for achievements and sidebar tabs.
- [x] 7.3 Remove ZIP delivery instructions from `AGENTS.md`.
- [x] 7.4 Remove any ZIP delivery instructions found in `README.md`.
- [x] 7.5 Confirm the delivery is code and documentation changes only, with no ZIP artifact.

## 8. Verification

- [x] 8.1 Run `npm run test:run` and fix failures.
- [x] 8.2 Run `npm run build` and fix failures.
- [x] 8.3 Manually verify tab switching, keyboard navigation, shop purchases, achievement unlocks, toast auto-dismiss, and the small-screen layout.
- [x] 8.4 Run `openspec validate "add-achievements-tabs" --strict` and confirm the change remains valid.
