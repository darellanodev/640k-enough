## Why

Blast and Piercing upgrade groups are visible and buyable from the first second, even before the player owns a pulse of that type. This lets players spend Cycles on upgrades that do nothing yet and clutters the shop at the start of a run.

## What Changes

- Hide the Blast group (Blast Damage, Speed, Size) until the player buys their first Blast Pulse (`explosivePulse` level >= 1); keep it visible for the rest of the run.
- Hide the Piercing group (Piercing Damage, Speed, Size) until the player buys their first temporary Piercing Pulse; keep it unlocked permanently for the rest of the run, even after the temporary pulse disappears when the Cell is cleared.
- Keep the General and Normal groups visible from the start.
- Block purchase of any upgrade in a locked group, including programmatic or auto-buy paths.
- Persist the Piercing unlock in the save so it survives reload. **BREAKING (save format)**: bump `SAVE.format` from 9 to 10; keep backward compatibility with formats 1..9. Derive Piercing as unlocked on load when the save already has Piercing levels above 0 or `autoBuyPiercing === true`.
- Hide both the group heading and its rows in the Shop tab while locked.
- Keep the Full Spec achievement unchanged: it still requires at least one level in every permanent upgrade.
- Bump version to 0.20.0 and update the README roadmap and changelog.

## Capabilities

### New Capabilities
- `shop-unlocks`: rules for which upgrade groups are visible and buyable, how groups unlock, and how unlock state persists.

### Modified Capabilities
- `sidebar-tabs`: the Shop tab now hides locked groups instead of listing every upgrade returned by the Shop.

## Impact

- `src/config.ts`: save format constant; no price or balance changes.
- `src/Shop.ts`: visibility filtering, buy guard, unlock reads.
- `src/Game.ts`: persistent `piercingUnlocked` latch set on first temporary Piercing purchase; reset on New Game.
- `src/Save.ts`: format 10, persist and migrate `piercingUnlocked`.
- `src/UI.ts`: hide locked group headings and rows; rebuild shop list when the visible set changes.
- `src/main.ts`: wire unlock state into Shop/UI refresh.
- Tests: `tests/Shop.test.ts`, `tests/Save.test.ts`, `tests/Game.test.ts`, `tests/UI.test.ts`.
- `README.md`: roadmap, changelog and version 0.20.0.
