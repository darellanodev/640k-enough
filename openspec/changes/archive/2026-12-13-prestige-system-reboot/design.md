## Context

The run currently ends at 640 KB and offers no permanent reason to start again. The game already persists a single run, the Shop keeps upgrade levels, and offline progress estimates a deterministic result. Reboot adds a second layer of progression without changing the physics of Pulses, Shields or Cells.

The design must protect three existing contracts:

- CPU Cycles and achievement counters are integers, and the save validator rejects non-integer counts.
- Blocks draw one pip per health point, so damage must stay an integer.
- The sidebar is 260 px wide and currently uses a two-column tab strip.

## Goals / Non-Goals

**Goals**

- Give the player a permanent reward for finishing at least Bank 00.
- Keep the formula and balance in `config.ts`, easy to tune later.
- Reset the run cleanly while preserving achievements and records.
- Apply the bonus to active bit rewards and offline CPU Cycles, including integer-safe accounting.
- Make the system discoverable from the first run through an always-visible, locked System tab.
- Keep save formats 1-11 playable and initialize prestige data at 0.

**Non-Goals**

- No prestige skill tree, multiple currencies or choice of bonuses.
- No damage, speed, shield or pattern changes.
- No statistics or settings screen in this version; they move to 0.24.0.
- No changes to `Pulse.ts`, `Shield.ts` or `Grid.ts`.

## Decisions

### Currency and formula

The currency is **BIOS Chips**. One chip is earned per whole point of `floor(sqrt(ramKb))` when the current run has cleared at least Bank 00 (64 KB, 1,024 sectors).

- At 64 KB the preview is 8 chips.
- At 640 KB the preview is 25 chips.
- Below 64 KB the preview is 0 and Reboot is locked.

The threshold lives in `PRESTIGE` as both `unlockSector` and `unlockRamKb`, kept together in one block. The calculation takes `ramKb` from the HUD state, so the preview and the final award use the same number. The award uses total memory cleared in the current run, not current cycle balance or shop spending.

### Permanent bonus

Each owned chip grants +4% CPU Cycles: `multiplier = 1 + prestigePoints * PRESTIGE.cycleBonusPerChip`.

The multiplier applies to:

- CPU Cycles from destroying bits, including click bonuses.
- CPU Cycles estimated by offline progress.

It does not apply to achievement rewards, which remain fixed payouts. It does not affect shop prices, block health or damage.

### Integer-safe cycle accounting

`Game` keeps a `cycleCarry` accumulator. For each bit reward it computes `exact = reward * multiplier + carry`, adds `Math.floor(exact)` to the cycle balance, and stores the fraction in `cycleCarry`. This preserves the economy without fractional cycles or fractional achievement counters.

`Offline.calculate` receives the multiplier through `OfflineInput.cycleMultiplier` and floors the final cycle total. The field is optional and defaults to 1, so existing inputs and tests keep working. Offline damage and sector costs remain unchanged.

### Reset boundary

`Game.resetRun(multiplier)` owns the run reset: sector 1, 0 cycles, full 640 KB, a fresh first Cell, base pulse stats, one starting pulse, no click bonuses, no upgrades, no Piercing, no auto-buy, cleared effects and a reset carry. It does not touch the `Achievements` object, so completed achievements and their counters survive.

`Shop.reset()` sets every level to 0 and syncs the level map with `Game`. `main.ts` calls the reset in this order: `Prestige.reboot()` updates prestige data, then `Game.resetRun()`, then `Shop.reset()`.

`Prestige` owns points and reboot count and provides a pure preview plus a reboot operation against a small target interface (`resetRun`, `resetShop`). It has no DOM, canvas or `Game` import. Data flow stays one-way: `main.ts` connects `Prestige`, `Game`, `Shop` and `UI`.

### Preservation

Reboot preserves BIOS Chips, reboot count, achievements and their stats, best record, closed tips, intro state, locale and sound settings. It does not delete the save or the best-record key; it writes a fresh format 12 save after the reset.

### Save format 12

`prestigePoints` and `rebootCount` are additive fields in the stored save. Format 12 validates them as non-negative integers. Formats 1-11 are accepted and load with both values at 0. Loading a format 12 save restores the multiplier before any offline calculation runs.

### UI

The sidebar becomes three tabs in one row: **Shop**, **Awards**, **System** (Spanish: **Tienda**, **Logros**, **Sistema**). The existing tab semantics and keyboard navigation extend to all three tabs. The System panel is always selectable:

- Before 64 KB it shows locked state, progress toward the threshold and a disabled Reboot button.
- At 64 KB or later it shows BIOS Chips, reboot count, current multiplier and pending chips, with an enabled Reboot button.

The Reboot button opens a native `<dialog>` styled by the design system. The modal explains what resets, what is preserved, the chips earned now, the resulting total and multiplier, and offers Cancel and Reboot. The modal pauses the game while open and closes only through its buttons or Escape, like other non-blocking confirmations. The game resumes after a confirmed reboot.

All new text lives in `src/i18n.ts` with matching English and Spanish keys. The file stays UTF-8 without BOM. Tab labels use short forms so three tabs fit 260 px.

### Testing

- `Prestige.test.ts`: formula, threshold lock, multiplier and reboot data changes.
- `Game.test.ts`: resetRun clears the run and preserves achievements; cycle carry credits boosted integer rewards; offline input carries the multiplier.
- `Offline.test.ts`: multiplier increases earned cycles without changing bits or sectors.
- `Shop.test.ts`: reset clears levels and syncs the game.
- `Save.test.ts`: format 11 to 12 migration, invalid prestige fields and persistence.
- `UI.test.ts` / `i18n.test.ts`: three tabs, locked and unlocked System panel, locale keys.

## Risks / Trade-offs

- **Accidental reboot**: the confirmation modal lists losses and gains, and the button starts no run until the player confirms.
- **Balance runaway**: each chip is worth a fixed +4%; future versions can tune `PRESTIGE` without touching code.
- **Fractional cycles**: the carry keeps active rewards exact; offline rounds down once, which is predictable.
- **Save corruption**: prestige fields are optional for old formats and validated as integer counts. A bad format 12 save is rejected like any other invalid save.
- **Tab width**: three short labels replace two longer labels; mobile keeps the existing stacked layout and the same tab controls.
- **Achievement progress**: reboot deliberately keeps achievement counters, so long-term goals still progress across runs.

## Migration Plan

1. Bump `SAVE.format` to 12.
2. `readSave` returns `prestigePoints` and `rebootCount`, defaulting to 0 for formats 1-11 or missing fields.
3. `isValid` accepts formats 1-12 and requires integer prestige fields only for format 12.
4. On CONTINUE GAME, load prestige data and set the game cycle multiplier before the offline estimate.
5. On NEW GAME, clear prestige data and reset the multiplier to 1.
6. Save prestige fields on every normal save, including after Reboot.
