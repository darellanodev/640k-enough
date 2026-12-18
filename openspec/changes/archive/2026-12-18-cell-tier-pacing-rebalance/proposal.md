## Why

In `v0.28.3`, the realistic human run finishes in `68.04 min`, which fits the global `60–90 min` target, but the `Cell` tier alone takes `43.08 min` (`63.3 %` of total run time) when a player buys varied upgrades. Meanwhile, `Chip` (`9.41 min`) and `Bank` (`7.60 min`) feel disproportionately short.

Rebalancing the tier pacing in `src/config.ts` will redistribute time out of `Cell` and into `Chip` and `Bank` so every architecture tier feels meaningful and well-paced.

## What Changes

- Tune `CELL_ARCHITECTURE`, `CHIP_ARCHITECTURE`, `BANK_ARCHITECTURE`, and tier upgrade prices (`cellPulse*`, `chipPulse*`, `bankPulse*`) in `src/config.ts` while keeping `Bit` tier upgrades and `CELL_ARCHITECTURE.unlockCost` (`15,000`) unchanged:
  - `Bit` → `Cell`: keep around `~6–9 min` for realistic human.
  - `Cell` → `Chip`: reduce from `43.08 min` to `~20–26 min`.
  - `Chip` → `Bank` and `Bank` → `640 KB`: extend to `~14–20 min` each.
  - Keep realistic human total within `65–80 min` (`<= 90 min` strict) and greedy bot total within `35–48 min` (no tier `< 2 min` or `> 28 min`).
- Update hardcoded architecture and `bankPulse*` assertions in `tests/Shop.test.ts` to match the validated `src/config.ts` constants.
- Re-run `node scripts/simulate-balance.ts` and update `docs/balance-analysis.md` with the `v0.28.4` simulation results and prestige comparison.
- Bump the patch version from `0.28.3` to `0.28.4` across `package.json`, `package-lock.json`, and `README.md`.

## Capabilities

### New Capabilities

### Modified Capabilities
- `balance-simulator`: Update the balance analysis documentation requirement to reflect `v0.28.4` simulation results and the redistributed tier pacing targets across `Cell`, `Chip`, and `Bank`.

## Impact

- `src/config.ts`: `CELL_ARCHITECTURE`, `CHIP_ARCHITECTURE`, `BANK_ARCHITECTURE`, and `UPGRADES` (`cellPulse*`, `chipPulse*`, `bankPulse*`).
- `tests/Shop.test.ts`: `Shop architecture rebalance` test assertions.
- `docs/balance-analysis.md`: Updated `v0.28.4` simulation tables and diagnosis.
- `package.json`, `package-lock.json`, `README.md`: Version bump to `0.28.4` and changelog entry.
