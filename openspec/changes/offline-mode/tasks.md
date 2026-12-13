## 1. Config and offline model

- [x] 1.1 Add the `OFFLINE` block to `src/config.ts` with `minSeconds: 60`, `maxHours: 8`, `efficiency: 0.65`, `hitSpacing: 24`, `sizeWeight: 0.35` and `blastFactor: 1.35`; raise `SAVE.format` to 11.
- [x] 1.2 Create `src/Offline.ts` with `OfflinePulse`, `OfflineInput`, `OfflineResult`, `calculateOffline` and `formatDuration`, with no DOM imports.
- [x] 1.3 Implement the sector health, shield cost, pulse hit-rate and damage-per-second helpers, plus the sector-by-sector budget loop with partial-sector bits and the total clamp.
- [x] 1.4 Return `null` for elapsed time below `OFFLINE.minSeconds`, non-positive time, no permanent pulses and a finished run.

## 2. Save timestamp

- [x] 2.1 Add `lastSeenAt: number | null` to the stored and loaded save types in `src/Save.ts`.
- [x] 2.2 Refresh `lastSeenAt` in `writeSave` only when the page is visible; keep the previous value on hidden saves.
- [x] 2.3 Accept format 11 in `isValid` and normalize a missing or invalid `lastSeenAt` to `null` in `readSave`.
- [x] 2.4 Keep formats 1-10 loading without offline time.

## 3. Game application

- [x] 3.1 Add `Grid.forceClear(count)` to clear shields and destroy the first living blocks in scan order while updating `remaining`.
- [x] 3.2 Add `Game.getOfflineInput()` using the current sector, grid remaining bits, bits left and permanent normal/explosive pulses.
- [x] 3.3 Add `Game.applyOffline(result)` to destroy bits, advance sectors directly, add cycles, record stats, update `bitsLeft` and `finished`, and reset pulse positions after a sector change.
- [x] 3.4 Add `Game.finishOffline()` and an `offlinePending` guard so achievements stay silent until COLLECT.
- [x] 3.5 Confirm applying offline never calls `advanceSector`, `collect`, sound callbacks, effects or temporary-pulse auto-buy.

## 4. Summary modal and text

- [x] 4.1 Add the `#offline` dialog markup to `index.html` with elapsed, bits, sectors, cycles and a COLLECT button.
- [x] 4.2 Add the pixel-art dialog styles to `src/style.css` following the intro and memory-map pattern: 3px border, 6px hard shadow, panel background, backdrop and no radius.
- [x] 4.3 Add the `offline` EN and ES keys to `src/i18n.ts`, saved as UTF-8 without BOM.
- [x] 4.4 Add `bindOffline`, `openOffline` and `closeOffline` to `src/UI.ts`, including the cap note and blocked Escape.

## 5. Continue flow

- [x] 5.1 In `src/main.ts`, calculate offline progress after `game.load`, `shop.load` and `reconcileAchievements` when `saved.lastSeenAt` exists.
- [x] 5.2 When a result exists, close the title screen, apply it, set `gameStarted`, pause the game, open the modal and refresh.
- [x] 5.3 On COLLECT, close the modal, call `finishOffline`, resume the game, refresh and save.
- [x] 5.4 Keep the current flow unchanged when there is no valid offline result.

## 6. Tests

- [x] 6.1 Add `tests/Offline.test.ts` for below-minimum, normal range and above-max-hours intervals, checking the cap flag and applied seconds.
- [x] 6.2 Test sector and bit advancement, partial-sector scan order and the 640 KB clamp.
- [x] 6.3 Add save tests for format 11 with a timestamp, old formats without a timestamp and hidden saves keeping the old value.
- [x] 6.4 Add a game test proving offline application records stats, clamps progress and reveals achievements only after `finishOffline`.

## 7. Docs, version and checks

- [x] 7.1 Update `README.md`: changelog 0.22.0, roadmap entry, save format note and remove the "Nothing happens while the page is closed" line.
- [x] 7.2 Document the offline modal pattern in `DESIGN.md` and add `src/Offline.ts` plus save format 11 to `AGENTS.md`.
- [x] 7.3 Run `npm version 0.22.0 --no-git-tag-version`.
- [x] 7.4 Run `pnpm typecheck`, `pnpm test:run` and `pnpm build` until all pass.
