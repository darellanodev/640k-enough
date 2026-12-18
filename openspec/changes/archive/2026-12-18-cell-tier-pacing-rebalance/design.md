## Context

In `v0.28.3`, `scripts/simulate-balance.ts` reports the following `0`-Reboot timings for the **Realistic Human** profile:
- `Bit` → `Cell`: `7.95 min`
- `Cell` → `Chip`: `43.08 min` (`63.3 %` of total run time)
- `Chip` → `Bank`: `9.41 min`
- `Bank` → `640 KB`: `7.60 min`
- Total: `68.04 min`

The **Greedy Tier-Up** bot finishes in `37.26 min` (`3.15` / `10.33` / `13.92` / `9.86 min`).

The `Cell` bottleneck happens because a realistic human buys varied upgrades (`cellPulseSize`, `cellPulseSpeed`) alongside damage/count every ~22s, delaying `extraCellPulse` and `cellPulseDamage` scaling while clearing 1,008 Cells of `Bank 00` and saving `900,000` Cycles.

## Goals / Non-Goals

**Goals:**
- Keep `Bit` tier upgrades and `CELL_ARCHITECTURE.unlockCost` (`15,000`) untouched so `Bit` → `Cell` stays around `6–9 min` and `tests/Economy.test.ts` remains unaffected.
- Reduce realistic human `Cell` → `Chip` duration from `43.08 min` to `20–26 min`.
- Extend realistic human `Chip` → `Bank` and `Bank` → `640 KB` durations to `14–20 min` each.
- Keep realistic human total run time within `65–80 min` (`<= 90 min` strict) and greedy bot total within `35–48 min` (no tier `< 2 min` or `> 28 min`).
- Keep all balance tuning strictly inside `src/config.ts`.

**Non-Goals:**
- Modifying `scripts/simulate-balance.ts` simulation logic, human comfort caps, or bot heuristics.
- Changing `Bit`-tier upgrades (`general`, `normal`, `blast`, `piercing`) or `Prestige` formulas.
- Changing gameplay mechanics in `Game.ts`, `Shop.ts`, or `TierGrid.ts`.

## Decisions

1. **Tune `CELL_ARCHITECTURE` and `cellPulse*` costs to accelerate `Cell` for varied buyers**
   - *Choice*: Increase `CELL_ARCHITECTURE.pulse.damage` and/or `damagePerLevel` and/or lower `extraCellPulse` / `cellPulseDamage` base prices so human varied-buying clears `Bank 00` faster without collapsing greedy bot `Cell` duration below `2 min`.
   - *Alternative rejected*: Lowering `CHIP_ARCHITECTURE.minBanksCleared` below `1` would break the natural progression of clearing one full Bank before entering Chip view.

2. **Redistribute freed time into `Chip` and `Bank`**
   - *Choice*: Adjust `CHIP_ARCHITECTURE` / `BANK_ARCHITECTURE` pulse damage, `damagePerLevel`, upgrade base prices (`chipPulse*`, `bankPulse*`), and `BANK_ARCHITECTURE.unlockCost` (plus `unlockCycles` proportionally) so `Chip` and `Bank` each take `14–20 min` for humans while keeping greedy bot within `35–48 min`.
   - *Alternative rejected*: Only increasing `BANK_ARCHITECTURE.unlockCost` without tuning `bankPulse*` / `BANK_ARCHITECTURE.pulse.damage` would shift time into `Chip` without extending `Bank` → `640 KB`.

3. **Update hardcoded config assertions in `tests/Shop.test.ts`**
   - *Choice*: Update the `Shop architecture rebalance` test block to assert the new validated `src/config.ts` values once simulation targets are met.

## Risks / Trade-offs

- [Greedy bot `Cell` duration drops too low or `Chip`/`Bank` exceeds `28 min`] → Validate every candidate parameter set with `node scripts/simulate-balance.ts` across both profiles before finalizing.
- [Save compatibility] → Balance constants in `src/config.ts` do not change the save schema, so `SAVE.format` does not need a bump.
