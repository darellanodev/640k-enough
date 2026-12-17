## Why

Version `0.28.3` applied architecture balance tweaks and the partial-unit HP fix in `TierGrid.ts`, but `docs/balance-analysis.md` still mixes pre-`0.28.3` measurements with projected estimates. We need a reproducible, physics-accurate simulation of `v0.28.3` to verify whether a full `640 KB` (`10,240` Cells) run completes within the `60–90` minute target for a realistic human player as well as an optimal bot, and to evaluate 1-Reboot prestige timing.

## What Changes

- Add a standalone, deterministic balance simulation script (`scripts/simulate-balance.ts`) that imports constants from `src/config.ts` and patterns from `src/data/patterns.json` without modifying `src/` or `package.json`.
- Simulate both an optimal **Greedy Tier-Up** bot (`0.05 s` purchase checks) and a **Realistic Human** profile (`20–25 s` purchase cadence, varied tier upgrades, initial clicking in `Bit` and short bursts when entering `Cell`, `Chip`, and `Bank`).
- Evaluate `0`-Reboot runs and `1`-Reboot runs at `64 KB`, `128 KB`, `192 KB`, and `256 KB` for both profiles.
- Update `docs/balance-analysis.md` with measured `v0.28.3` per-tier timings (`Bit` → `Cell` → `Chip` → `Bank`), Reboot comparisons, bottleneck diagnostics toward `v1.0.0`, and the command to re-run the simulator.

## Capabilities

### New Capabilities
- `balance-simulator`: Deterministic Node-runnable simulation script (`scripts/simulate-balance.ts`) modeling real pulse physics, shields, protected bits, shop purchases, achievements, and prestige multipliers to audit full-run pacing in `docs/balance-analysis.md`.

### Modified Capabilities
<!-- None: no game source files or runtime requirements are modified. -->

## Impact

- Added file: `scripts/simulate-balance.ts`
- Updated file: `docs/balance-analysis.md`
- Untouched: all files in `src/`, `tests/`, and `package.json`.
