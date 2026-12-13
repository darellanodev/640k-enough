## 1. Config and strings

- [x] 1.1 Add `DEBUG_MODE` (with "set to false before release" comment) and `DEBUG` values (`cycles`, `sectors`, `offlineSeconds`, `prestigePoints`) to `src/config.ts` near `PRESTIGE`/`OFFLINE`
- [x] 1.2 Add `debug` strings (title, cycles, clearCell, bank, offline, chips) in EN and ES in `src/i18n.ts`
- [x] 1.3 Add `.debug-tools`/`.debug-title`/`.debug-button` styles in `src/style.css` (separated block after reboot button, existing pixel-art tokens)

## 2. Prestige helper

- [x] 2.1 Add `addPoints(n)` to `src/Prestige.ts` (floor, clamp ≥ 0, same rules as `load`)

## 3. Game debug actions

- [x] 3.1 Add guarded `addDebugCycles()` (direct balance + `DEBUG.cycles`, no multiplier/carry/achievements)
- [x] 3.2 Add guarded `clearCellNow()` (`forceClear` remaining bits, then normal advance; no-op when finished)
- [x] 3.3 Add guarded `advanceDebugBank()` (silent +1,024 sectors clamped to finished, fresh Cell, temporary pulses removed, no rewards/achievements/sound)

## 4. UI section and wiring

- [x] 4.1 Create the Debug Tools section dynamically in `src/UI.ts` only when `DEBUG_MODE` is on (ids `debug-tools`/`debug-title`/`debug-cycles`/`debug-clear-cell`/`debug-bank`/`debug-offline`/`debug-chips`, appended to `#system-panel`, nullable refs, never `byId`)
- [x] 4.2 Add `bindDebug({ onCycles, onClearCell, onAdvanceBank, onOffline, onPrestigePoints })` mirroring `bindPrestige`, and re-render debug texts in `applyLanguage()`
- [x] 4.3 Wire the 5 actions in `src/main.ts` (only when `DEBUG_MODE` on): cycles/clear/bank → `Game` methods + `refresh()` + `save()`; chips → `prestige.addPoints` + `game.setPrestige` + `refresh()` + `save()`; offline → real flow (`calculateOffline(DEBUG.offlineSeconds, getOfflineInput())` → `applyOffline` → pause → `openOffline`, null result does nothing)

## 5. Tests

- [x] 5.1 Game tests: +100K exact sum without multiplier/achievements, clear cell advances sector, +64 KB from sector 1 lands on 1025 unlocking Prestige with no rewards, clamp to finished near the end, finished game ignores actions
- [x] 5.2 Prestige tests: `addPoints` sums, floors and clamps negative/NaN input
- [x] 5.3 UI tests: section created when flag on and the 5 buttons fire their callbacks; section absent when flag off (mock `src/config.js` with `importOriginal` + dynamic re-import); debug strings exist in EN and ES

## 6. Docs, version and verification

- [x] 6.1 Add changelog entry (0.23.1) and `DEBUG_MODE` note to `README.md`; add a short architecture note to `AGENTS.md`
- [x] 6.2 Bump version to 0.23.1 with `npm version 0.23.1 --no-git-tag-version` (updates `package.json` + lock file); confirm `SAVE.format` stays 12
- [x] 6.3 Run `pnpm typecheck`, `pnpm test:run` and `pnpm build` — all must pass
