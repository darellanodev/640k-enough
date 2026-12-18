# Change: Achievement card layout, help architecture block and single-cost unlocks

## Why

1. Achievement cards render name, state, description and reward glued together because the markup does not match the existing card CSS, and the reward has no "Cycles" label.
2. The Help modal does not explain that climbing the architecture tiers in the Architecture tab is the key to faster progress.
3. Locked architecture cards show two Cycles figures: a separate unlock threshold (`unlockCycles`) and the purchase cost (`unlockCost`).

## What Changes

- Fix the achievement card DOM to use the existing `.achievement-head`, `.achievement-status`, `.achievement-description` and `.achievement-reward` layout, with a localized reward line such as `+5,000 Cycles` / `+5.000 Ciclos`.
- Add an Architecture block to the Help modal (EN and ES) explaining Bit -> Cell -> Chip -> Bank, larger blocks and higher Cycle rewards.
- Unify architecture unlocks to cleared-unit requirements plus a single `unlockCost` for Cell, Chip and Bank. Remove `unlockCycles` from config, types, game logic, simulator and UI; locked cards show units plus one cost.
- Update tests, `DESIGN.md`, README roadmap/changelog and bump the version to 0.29.0.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `achievements`: achievement cards show a clear header, description and localized reward line.
- `architecture-tab`: locked cards show cleared-unit requirements and one Cycle cost; unlocks use `unlockCost` only.
- `help-modal`: Help includes an Architecture block explaining tier progression.

## Impact

- Code: `src/config.ts`, `src/types.ts`, `src/Game.ts`, `src/UI.ts`, `src/i18n.ts`, `src/style.css`, `index.html`, `scripts/simulate-balance.ts`.
- Docs: `DESIGN.md`, `README.md`.
- Tests: `tests/Shop.test.ts`, `tests/Game.test.ts`, `tests/UI.test.ts`, `tests/i18n.test.ts`.
- Version: 0.28.5 -> 0.29.0.
