## Context

The Bit tier currently lets players stack permanent Normal and Blast pulses from the first Cells, while temporary Piercing Pulses have a flat per-Cell limit of 3. The Bank tier finale also takes too long: the realistic human profile needs about 17 minutes from Bank Architecture to 640 KB, and the greedy bot about 21 minutes, with base Bank hits of 2,000 damage against Banks that have four 25% progress quarters.

The project keeps balance values in `src/config.ts`, domain logic without DOM in `Shop.ts` and `Game.ts`, all UI text in `src/i18n.ts`, and DOM work in `UI.ts`. Saves keep upgrade levels and must stay compatible without a format bump.

## Goals / Non-Goals

**Goals:**
- Cap Bit-tier pulses dynamically from completed Cells while preserving existing levels and pulses from older saves.
- Make shop purchase blocking authoritative in `Shop.ts` and `Game.ts`, and display the dynamic cap and next expanding Cell in the shop.
- Show a reusable top-left capacity-expanded card with queueing below the Chip toast, only during active Bit-tier play.
- Rebalance Bank pulse damage and damage-per-level so the final Bank stretch feels agile, validated with the balance simulator and documented.
- Keep Cell, Chip and Bank pulse caps and all upgrade prices unchanged.

**Non-Goals:**
- No new dependencies, no save format bump, no new sound effect.
- No changes to bounce behavior, pulse types, shield behavior or tier unlock rules.
- No dynamic pulse caps outside the Bit tier.
- No changes to the Cell or Chip architecture balance.

## Decisions

- **Cap helper in `src/config.ts`**: add pure constants and helpers for the normal and special cap formulas, effective Piercing cap and next expansion Cell. The absolute cap is always `min(dynamicCap, maxLevel)` using the existing `UPGRADES` and `TEMPORARY_UPGRADES` maxima. `cellsCleared` is derived as `finished ? TOTAL_SECTORS : sector - 1`.
- **Shared cap formulas**: normal starts at 3 with +1 every 2 completed Cells (max 49); special starts at 1 with +1 every 4 completed Cells (Blast max 5, temporary Piercing max 3). Next expansion Cells are `2 * (floor(cellsCleared / 2) + 1)` and `4 * (floor(cellsCleared / 4) + 1)`.
- **Authoritative purchase checks**: `Shop.buy` and `Game.canBuyTemporaryPiercing`/`buyTemporaryPiercing` reject purchases at the current dynamic cap before spending Cycles. Saved levels above the cap remain intact and pulses are not removed; purchases are blocked until the cap rises.
- **Cap display state**: `ShopItem` exposes `capBlocked`, `cap` and `nextCapCell`; `TemporaryPiercingItem` exposes its effective `limit`, absolute `maxLimit`, `capBlocked` and `nextCapCell`. Shop rows show `LÍMITE level/cap · SE AMPLÍA EN CELDA N` / `CAP level/cap · EXPANDS AT CELL N` only when blocked below the absolute max. At the absolute max the existing MAX behavior remains.
- **Game callback**: `Game` gets an optional `onCapacityExpanded?: (event: CapacityExpandedEvent) => void` callback, wired in `main.ts`. It emits only in active Bit-tier `advanceSector(true)` when completing a Cell raises a cap, with normal emitted before special when both rise together. Silent advances (`announceChip = false`), load, offline, debug and higher tiers emit nothing.
- **Toast queue in UI**: `UI` owns a single reusable capacity card positioned below the Chip toast (or top-left when the Chip toast is hidden). Events enter a FIFO queue; each notice displays for `CAPACITY_TOAST.durationMs`, re-renders on language change and respects reduced motion. It never covers or replaces the Chip toast, Bank banner or achievement toasts, and adds no sound.
- **Bank tuning**: change only `BANK_ARCHITECTURE.pulse.damage` and `BANK_ARCHITECTURE.damagePerLevel`, iterating with the balance simulator until the realistic human reaches 640 KB from Bank in about 6-9 minutes while Cell and Chip stay unchanged and the greedy bot remains above about 2.5-3 minutes in that stretch. Sync the `bankPulseDamage` description to the final `damagePerLevel`.
- **Simulator mirror**: `scripts/simulate-balance.ts` applies the same Bit dynamic cap when buying `extraPulse` and `explosivePulse` for both profiles, then reports the tuned Bank results.

## Risks / Trade-offs

- Dynamic caps could make the early Bit tier slower; keep the first cap at 3 Normal and 1 Blast/Piercing and validate that Bit remains agile in the simulator.
- Older saves with levels above the current dynamic cap would otherwise show confusing labels; keep levels/pulses intact, show the real level versus the current cap and block only further purchases.
- A capacity toast could overlap the Chip toast during milestone Cells; queueing below the Chip card avoids covering milestones while keeping feedback visible.
- Bank damage increases could also speed up the greedy bot too much; tune base damage and per-level scaling together and verify both profiles stay in their target ranges.
