## Why

Offline progress grants far more bits than active play for the same time: the
current hit spacing assumes about 17.5 hits per second, while one base pulse
clears a 512-bit Cell in about 640 seconds (about 0.80 effective hits per
second). Also, applying offline progress does not immediately save a fresh
`lastSeenAt`, so reloading before COLLECT can grant the same offline period
again.

## What Changes

- Calibrate `OFFLINE.hitSpacing` from 24 to 525 in `src/config.ts` so one base
  pulse produces about 0.80 raw hits per second. Keep `OFFLINE.efficiency` at
  0.65, `OFFLINE.sizeWeight` at 0.35 and `OFFLINE.blastFactor` at 1.35.
- Save the game immediately with a refreshed `lastSeenAt` whenever offline
  progress is applied, when COLLECT is pressed, and when the page unloads while
  an offline summary is pending. This prevents the same offline interval from
  being counted twice.
- Keep the offline summary modal, active combat formulas, shop upgrades and
  save format unchanged.
- Update tests for the calibrated rate and the anti-double-count guard, and set
  the version to 0.25.3 in `package.json`, `package-lock.json` and `README.md`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `offline-progress`: offline gain is calibrated to active play, and applying
  or collecting offline progress immediately advances the saved
  `lastSeenAt` so the same absence is never granted twice.

## Impact

- `src/config.ts`: `OFFLINE.hitSpacing` balance value.
- `src/main.ts`: save timing around applying offline progress, COLLECT and
  pending-offline page unload.
- `tests/Offline.test.ts` and `tests/Save.test.ts`: calibrated output and
  anti-double-count coverage.
- `package.json`, `package-lock.json`, `README.md`: patch version 0.25.3 and
  changelog.
- No new dependencies, save format changes or UI changes.
