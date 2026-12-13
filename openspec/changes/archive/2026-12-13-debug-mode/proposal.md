## Why

Testing mid/late-game mechanics takes too long in normal play: clearing 64 KB to unlock Reboot, waiting for 10 minutes of offline progress, or reaching advanced sectors requires hours of play. A small, flag-gated battery of debug buttons in the System tab lets the developer test those paths in seconds.

## What Changes

- Add a single boolean flag `DEBUG_MODE` (plus a `DEBUG` values object) in `src/config.ts`, with a comment to set it to `false` before the final release. It starts as `true` in the repo.
- When `DEBUG_MODE` is `true`, the System tab shows a visually separated "Debug Tools" section with 5 buttons; when `false`, the section is not created in the DOM and the debug actions are unreachable from the UI. No static debug markup in `index.html`.
- Debug actions (dev only, no normal-play behavior changes):
  1. **+100K Cycles**: add 100,000 CPU Cycles directly to the balance.
  2. **Clear Cell**: complete the current Cell immediately and advance to the next sector.
  3. **+64 KB**: silently advance 1,024 sectors (one Bank) from the current sector, clamped at the end of the game — no cycle rewards, no achievements. This unlocks Prestige for testing.
  4. **Simulate 10m Offline**: run the real offline-progress calculation as if 600 seconds passed and open the existing offline modal with COLLECT. If there is no progress (null result), do nothing.
  5. **+10 BIOS Chips**: add 10 Prestige points directly, keeping `Prestige`, `Game` and the save file in sync, to test the permanent multiplier.
- Add EN/ES strings for the debug section in `src/i18n.ts` and styles for the separated block in `src/style.css` (pixel-art tokens, after the Reboot button).
- Add unit tests for the debug actions and for the flag gating.
- Document `DEBUG_MODE` in `README.md`/`AGENTS.md`, bump the version to **0.23.1** (PATCH, internal dev tooling; does not consume roadmap 0.24.0 "Statistics and settings").
- No save-format change (`SAVE.format` stays 12), no balance/combat/prestige formula changes.

## Capabilities

### New Capabilities
- `debug-mode`: Flag-gated Debug Tools section in the System tab, with 5 testing actions (cycles, clear cell, +64 KB silent jump, simulated offline, +Prestige chips) that exist only when `DEBUG_MODE` is `true` in `src/config.ts`.

### Modified Capabilities
<!-- None: normal-play requirements for prestige-system and offline-progress do not change; the debug buttons reuse their existing flows. -->

## Impact

- `src/config.ts`: `DEBUG_MODE` flag + `DEBUG` values.
- `src/Game.ts`: guarded debug methods (+cycles, clear cell, silent +64 KB).
- `src/Prestige.ts`: `addPoints` helper.
- `src/UI.ts`: dynamic debug section (created only when the flag is on), `bindDebug` wiring, texts re-rendered on language change.
- `src/main.ts`: wiring of the 5 actions (offline simulation reuses `calculateOffline`/`applyOffline`/`openOffline`; chips go through `Prestige` + `game.setPrestige`).
- `src/i18n.ts`, `src/style.css`: strings and styles. `index.html`: unchanged.
- `tests/`: Game, Prestige and UI tests for the actions and gating.
- `README.md`, `AGENTS.md`, `package.json`/`package-lock.json`: changelog, flag note, version 0.23.1.
- Save format unchanged (12). No new dependencies.
