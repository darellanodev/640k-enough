# Proposal: Full Architecture Tiers

## Why
The engine already has the `ArchitectureTier` type and a working Bit → Cell jump, but the Cell upgrade is buried in the Shop and the two top tiers (Chip 8×8 and Bank 5×2) are only typed, not playable. Players cannot see the memory hierarchy as a progression, and the 640 KB endgame has no distinct scale steps. This change gives architecture its own home and completes all four tiers.

## What Changes
- Add a dedicated **Architecture** sidebar tab that shows the four tiers (Bit → Cell → Chip → Bank) as cards with Completed / Active / Ready (blinking) / Locked states, requirements and costs. The buy action lives inside the Ready card.
- Remove the "Upgrade to Cell Architecture" button from the Shop tab.
- Generalize the board engine into one `TierGrid` driven by a `TierConfig`, so the same code renders 4×4 Cells, 8×8 Chips and 5×2 Banks.
- Add the **Chip tier** (8×8 = 64 Chips): buying it sets tier `chip`, removes all Cell Pulses, grants 1 free Chip Pulse, and unlocks the Chip Pulse shop group (Extra Chip Pulse, Chip Damage, Chip Speed, Chip Size). Chip shields work like cell shields.
- Add the **Bank tier** (5×2 = 10 Banks): buying it sets tier `bank`, removes all Chip Pulses, grants 1 free Bank Pulse, unlocks the Bank Pulse shop group (Extra Bank Pulse, Bank Damage, Bank Speed, Bank Size), and shows the 10 Banks of the full System, pre-destroying banks already cleared while leaving at least the current bank alive. No shields at bank scale. Destroying the last Bank triggers the final victory.
- Victory is reachable from any tier by clearing 640 KB; the bank tier is the acceleration, not a hard gate.
- Extend the save format to 14 to persist the generalized current board and the `chip`/`bank` tiers, keeping full backward compatibility with formats 1–13.
- Generalize Offline Progress to the current tier's units (Cells, Chips or Banks) instead of bits only.
- Reboot resets the architecture tier to `bit` and zeroes all Cell/Chip/Bank pulse upgrade levels.
- Add Debug actions to jump to the next tier (free, skipping requirements) and to jump directly to Cell, Chip or Bank.
- Update i18n (EN/ES), README and DESIGN.

BREAKING (internal): `CellGrid` is replaced by a generic `TierGrid`; `Pulse` and `Offline` gain tier-aware paths. No breaking change for players.

## Capabilities
### New Capabilities
- `architecture-tiers`: the four-tier engine (`TierConfig`/`TierGrid`), per-tier boards (4×4 Cells, 8×8 Chips, 5×2 Banks), per-tier pulse types and stats, per-tier shields, upgrade transitions, and final victory.
- `architecture-tab`: the dedicated Architecture sidebar tab with four status cards and the in-card purchase action.

### Modified Capabilities
- `offline-progress`: offline calculation must use the current tier's units (Cells/Chips/Banks) and pulse stats, not bits only.
- `prestige-system`: Reboot must reset the architecture tier to `bit` and all Cell/Chip/Bank pulse upgrade levels to 0.
- `debug-mode`: add Next Architecture Tier (free, skips requirements) and direct Cell/Chip/Bank jumps.
- `shop-unlocks`: add Chip Pulse and Bank Pulse groups, each visible only in its tier; hide prior-tier pulse groups.
- `sidebar-tabs`: add a fourth Architecture tab (EN Shop/Arch./Awards/System; ES Tienda/Arq./Logros/Sistema) with accessible tab semantics.
- `cell-bit-patterns`: generalize the saved board to a tier-aware board (format 14) while keeping patterned cells.
- `hud-memory-hierarchy`: make the progress/location readout reflect the active tier's unit (Cell, Chip or Bank).

## Impact
- `src/config.ts`: `ArchitectureTier` docs, `CHIP_ARCHITECTURE`, `BANK_ARCHITECTURE`, `CHIP_SHIELD`, chip/bank upgrades, new `UpgradeId`/`UpgradeGroup` members, save format 14.
- `src/types.ts`: generalized tier board save types.
- `src/CellGrid.ts` → `src/TierGrid.ts` (+ `TierConfig`), `src/CellBlock.ts` → generic tier block, `src/Pulse.ts` (tier scales + sprites), `src/Game.ts` (active board, transitions, victory).
- `src/Shop.ts`: chip/bank groups and gating.
- `src/UI.ts`, `index.html`, `style.css`: Architecture tab, remove Shop offer, debug buttons.
- `src/i18n.ts`: new EN/ES keys.
- `src/Save.ts`: format 14 read/write/migration.
- `src/Offline.ts`: tier-aware calculation.
- `src/Prestige.ts`: reset tier and levels through the target interface.
- `src/main.ts`: wiring for the new tab and debug.
- Docs: `README.md`, `DESIGN.md`. Tests across the touched modules.
