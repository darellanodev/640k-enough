## Why

All capped shop upgrades are exhausted within the first 10-15 minutes (about 140K Cycles in total), while a full run earns roughly 48M Cycles over about 8 hours. For most of the run there is nothing left to buy except Extra Pulse and the endless Damage upgrades, and Extra Pulse itself is unreachable in practice because its last price is around 3.1e11. The shop needs price curves that stretch from the first minute to the late sectors (3000-7000+) without slowing the agile start.

## What Changes

- Rebalance `basePrice`, `growth`, and `maxLevel` in `src/config.ts` for the capped upgrades so buying every capped upgrade costs about 10-14M Cycles in total, staggered General -> Normal -> Blast -> Piercing.
- Keep the opening agile: early prices for Extra Pulse, Normal Speed, Normal Damage, Click Size, and Click Bonus stay low so the first achievements fund a dynamic first 3 minutes.
- Extra Pulse: keep `basePrice` 50 and `maxLevel` 49 (so Overclocked at 50 pulses stays reachable) but lower `growth` to about 1.22, for a total cost around 4M Cycles instead of 8.4e11.
- Speed upgrades (Normal, Blast, Piercing): raise `maxLevel` from 10 to 15 and raise `growth` so each one becomes a mid-to-late goal. Click Bonus: raise `maxLevel` from 10 to 20.
- Size upgrades keep `maxLevel` 6 (radius is capped at `PULSE.maxRadius` 12) and stretch through higher `basePrice` and `growth`, staggered Normal < Blast < Piercing. Blast Pulse purchase and Click Size are stretched the same way.
- Piercing Pulse Damage: keep `maxLevel` 5 (maximum bit health is 6) with `basePrice` 1200 and growth about 2.4, a mid-to-late goal. Normal and Blast Damage stay unlimited as required by `pulse-power`.
- Temporary Piercing Pulse: raise `basePrice` from 400 to the 800-1200 range so it remains a real decision in mid sectors (50-200) and late sectors (1000+).
- Save compatibility: loading formats 1..10 must not fail when `maxLevel` changes; saved levels above a new maximum are clamped safely (existing `Shop.load()` and `Save.clampLevel()` behavior), and no save format bump is needed because only balance constants change.
- Add economic simulation tests (Vitest) that assert the agile opening, the 10-14M capped total, and that Extra Pulse and every finite upgrade are reachable within total run income.
- Bump version to 0.21.0 (MINOR) and update README roadmap/changelog (Offline progress -> 0.22.0, Prestige -> 0.23.0).

Out of scope: new upgrades or pulse types, Prestige, Offline progress, shop UI changes, and pulse/shield/grid mechanics. Only balance constants in `src/config.ts` (plus tests and docs) change.

## Capabilities

### New Capabilities
- `shop-economy`: price curves, level caps, total costs, and reachability targets for permanent and temporary shop upgrades, including safe loading when caps change.

### Modified Capabilities
- None. `pulse-power` keeps unlimited Normal/Blast Damage, `shop-unlocks` keeps the same visibility rules, and Full Spec in `achievements` still requires level >= 1 in every permanent upgrade.

## Impact

- `src/config.ts`: `UPGRADES` and `TEMPORARY_UPGRADES.piercingPulse` values (`basePrice`, `growth`, `maxLevel`).
- `tests/`: new economic simulationassertions (Shop/Save balance tests) covering opening agility, capped totals, reachability, and clamp-on-load.
- `README.md`: how-to-play balance note, roadmap (0.21.0 this feature; Offline progress -> 0.22.0; Prestige -> 0.23.0), and changelog entry.
- `package.json` / `package-lock.json`: version 0.21.0 via `npm version 0.21.0 --no-git-tag-version`. No new dependencies, so `pnpm-lock.yaml` is untouched.
- No save format change: formats 1..10 keep loading, with levels clamped to the new caps where needed.
