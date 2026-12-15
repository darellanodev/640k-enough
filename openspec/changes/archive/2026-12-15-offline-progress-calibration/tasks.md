## 1. Calibrate offline rate

- [x] 1.1 In `src/config.ts`, set `OFFLINE.hitSpacing` from 24 to 525 and keep `OFFLINE.efficiency` at 0.65, `OFFLINE.sizeWeight` at 0.35 and `OFFLINE.blastFactor` at 1.35.
- [x] 1.2 Confirm the calibrated rate in `src/Offline.ts` needs no formula changes: one base pulse gives `420 / 525 = 0.80` raw hits per second and 60 s at 0.65 efficiency yields 31 bits in sector 1.

## 2. Guard `lastSeenAt` against double counting

- [x] 2.1 In `src/main.ts`, add one local helper that marks the game started, applies the offline result, pauses, saves with `save(true)`, refreshes the UI and opens the offline summary modal.
- [x] 2.2 Route `showOfflineIfDue`, the offline branch of `continueGame` and the debug offline action through that helper.
- [x] 2.3 In the COLLECT handler (`ui.bindOffline`), call `save(true)` so finishing offline persists a fresh `lastSeenAt`.
- [x] 2.4 Change the `pagehide` listener to call `save(game.offlinePending)`, refreshing the mark while a summary is pending and keeping the old mark during normal play.

## 3. Update tests

- [x] 3.1 In `tests/Offline.test.ts`, add a base-pulse calibration test: 60 s at default efficiency clears 30-35 bits and earns 60-65 Cycles; 600 s clears about 310 bits, stays below one complete Cell and clears no sectors.
- [x] 3.2 In `tests/Offline.test.ts`, extend the `weakPulse` remaining-health test from `OFFLINE.minSeconds` to 600 seconds so it still clears a nonzero number of bits with the calibrated rate.
- [x] 3.3 In `tests/Save.test.ts`, add coverage that loading an old timestamp, saving an applied/collected result with `writeSave(data, true)`, and reloading produces near-zero elapsed time and `calculateOffline` returns null.
- [x] 3.4 In `tests/Save.test.ts`, cover the pending-summary unload case: a forced refresh (`markSeen = true`) persists a fresh timestamp so reloading grants no additional offline progress.

## 4. Version and verification

- [x] 4.1 Bump the version to 0.25.3 with `npm version 0.25.3 --no-git-tag-version`, and update the `README.md` changelog and roadmap for the calibration and offline double-count fix.
- [x] 4.2 Run `pnpm typecheck`, `pnpm test:run` and `pnpm build`; all must pass.
- [x] 4.3 Run `openspec validate offline-progress-calibration` and review `git diff` for the intended changes only.
