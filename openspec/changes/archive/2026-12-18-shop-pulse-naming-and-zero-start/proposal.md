# Proposal: Shop pulse naming and zero-pulse start

## Why

A new run currently starts with one active pulse, so the first Extra Pulse purchase does not change the opening experience in a visible way and the shop's nested labels repeat the pulse type that the card hierarchy already shows. Starting with no pulses makes the first purchase meaningful, and short nested labels reduce visual noise in both languages.

## What Changes

- Start every new run (new game, reboot, or reset) with 0 active pulses in the `bit` tier instead of 1. The player clicks manually until they can afford their first pulse.
- Lower the first `extraPulse` price to 20 Cycles so the first pulse is reachable with about 20 clicks.
- Keep granting 1 free pulse when entering the `Cell`, `Chip` or `Bank` architecture tiers.
- Rename the visible `extraPulse` purchase to "Normal Pulse" / "Pulso normal" in English and Spanish.
- Shorten the visible nested sub-upgrade names for every pulse group to "+ Damage", "+ Speed" and "+ Size" in English, and "+ Daño", "+ Velocidad" and "+ Tamaño" in Spanish. Internal upgrade ids, `UPGRADES` keys, save format 14 and type-specific descriptions stay unchanged.
- Keep old saves compatible: a `bit`-tier save with `extraPulse` level 0 loads with 0 pulses, without a save format bump.

## Capabilities

### New Capabilities

- `starting-pulses`: Zero-pulse new-run start, first-pulse affordability and the free pulse granted on tier transitions.

### Modified Capabilities

- `shop-economy`: The Extra Pulse base price changes from 50 to 20 Cycles and its opening prices update while the level cap, growth and total-income reachability stay the same.
- `shop-unlocks`: Visible shop labels change to "Normal Pulse" and short nested "+ Damage", "+ Speed" and "+ Size" names; visibility, nesting and purchase rules stay the same.
- `sidebar-tabs`: The Shop tab wording for the renamed and shortened labels is updated; layout, nesting and behavior stay the same.

## Impact

- `src/config.ts`: `INITIAL_STATE.pulses` changes from 1 to 0 and `extraPulse.basePrice` from 50 to 20. `SAVE.format` stays 14.
- `src/Game.ts`: existing pulse lists built from `INITIAL_STATE.pulses` naturally start empty; tier entry still adds its free pulse.
- `src/i18n.ts`: English and Spanish `upgrades` display names updated; descriptions and internal keys unchanged.
- `tests/Economy.test.ts`, `tests/Game.test.ts` and affected store/naming tests: expectations for the opening price, opening pulse count and shortened labels.
- `README.md`, `package.json` and `package-lock.json`: version `0.28.5`, changelog and roadmap/help wording.
- OpenSpec specs: `starting-pulses` (new), `shop-economy`, `shop-unlocks`, `sidebar-tabs`.
