# Tasks: Full Architecture Tiers

## 1. Config and types
- [x] 1.1 Add `CHIP_ARCHITECTURE`, `BANK_ARCHITECTURE` and `CHIP_SHIELD` to `src/config.ts` with thresholds, costs, grid sizes, pulse stats and scaling; update `ArchitectureTier` comments.
- [x] 1.2 Extend `UpgradeId`, `UpgradeGroup`, `UPGRADES` and shop display data with the Chip Pulse and Bank Pulse upgrades.
- [x] 1.3 Add shared types in `src/types.ts` for the tier board save, tier config and tier-aware offline input.

## 2. Generic tier board engine
- [x] 2.1 Replace `CellGrid`/`CellBlock` with `TierGrid`/`TierBlock` driven by a `TierConfig`; render Cell (4×4), Chip (8×8) and Bank (5×2) boards from the current sector with labels, health and integrity bars.
- [x] 2.2 Generate Chip shields from `CHIP_SHIELD`; generate no shields in the Bank tier.
- [x] 2.3 Keep board collision, shield pins/drops, caching, serialization and `setScale` working for all three tiers.
- [x] 2.4 Add unit tests for tier board generation, unit health equivalence (Chip = 16 Cells, Bank = 64 Chips) and cleared-unit handling.

## 3. Pulse and Game transitions
- [x] 3.1 Extend `Pulse` to scales `bit | cell | chip | bank` with per-tier sprites, stats and generic unit-hit damage carry.
- [x] 3.2 Implement one `Game` transition (`buyArchitecture`) that sets the target tier, removes all previous pulses, resets target pulse stats, regenerates the board at the current sector and grants 1 free pulse.
- [x] 3.3 Apply Bank pre-destroyed count `min(9, floor(chipsCleared / 64))` so at least the current Bank stays alive; recompute `bitsLeft` from the sector.
- [x] 3.4 Trigger final victory when `B09` is destroyed, and keep victory reachable from lower tiers at 640 KB.
- [x] 3.5 Add tests for Cell → Chip (64 Chips, Cell Pulses removed, 1 Chip Pulse) and Chip → Bank (10 Banks, completed Banks kept, Chip Pulses removed, 1 Bank Pulse, victory on `B09`).

## 4. Shop
- [x] 4.1 Show only the active tier's pulse group (bit groups in `bit`, Cell/Chip/Bank groups in their tiers); hide previous-tier pulse groups.
- [x] 4.2 Wire `Extra Chip Pulse`, `Extra Bank Pulse`, their Damage/Speed/Size upgrades and tier pulse icons; apply gating in `Shop`.
- [x] 4.3 Reset Chip and Bank pulse levels in `Shop.reset()`.
- [x] 4.4 Add tests for tier shop gating and reset.

## 5. Architecture tab UI
- [x] 5.1 Add the fourth tab and Architecture panel in `index.html` and `style.css` (4-column short labels + icons within the 260px sidebar).
- [x] 5.2 Render the four tier cards (Bit → Cell → Chip → Bank) with state `Completed`, `Active`, `Ready` (blinking) or `Locked` and requirement/cost text in `UI.ts`.
- [x] 5.3 Put the purchase button in the Ready card and remove the architecture offer from the Shop panel.
- [x] 5.4 Add all Architecture tab i18n keys in EN and ES.
- [x] 5.5 Add UI tests for the four cards and their states.

## 6. Save format 14
- [x] 6.1 Bump `SAVE.format` to 14 and persist the tier plus generalized tier board.
- [x] 6.2 Keep formats 1–13 loading (format 13 `cellBoard` maps to the Cell board; formats 1–12 load as before).
- [x] 6.3 Reject invalid tier boards instead of partially loading.
- [x] 6.4 Add Save tests covering formats 1, 5, 12, 13 and 14 and round-trip for Cell/Chip/Bank.

## 7. Tier-aware Offline
- [x] 7.1 Extend `OfflineInput`/`OfflinePulse` with tier information and keep the bit calibration unchanged.
- [x] 7.2 Generalize the deterministic calculation and application to the active tier's units and pulse stats.
- [x] 7.3 Update `Game.getOfflineInput` and `applyOffline` for the active tier.
- [x] 7.4 Add Offline tests for Cell/Chip/Bank inputs and keep existing bit tests passing.

## 8. Prestige and Debug
- [x] 8.1 Ensure Reboot resets `architectureTier` to `bit` and zeroes Cell, Chip and Bank pulse upgrade levels.
- [x] 8.2 Add Debug actions `Next Architecture Tier` and direct Cell/Chip/Bank jumps (free, skip requirements, grant 1 pulse) plus i18n and UI buttons.
- [x] 8.3 Add tests for Reboot reset and debug tier jumps.

## 9. Docs, version and closeout
- [x] 9.1 Update `README.md` (feature list, roadmap, changelog) and `DESIGN.md` (Architecture tab and tier boards).
- [x] 9.2 Bump version to 0.28.0 (`npm version 0.28.0 --no-git-tag-version`).
- [x] 9.3 Run `pnpm typecheck`, `pnpm test:run` and `pnpm build`.
- [x] 9.4 Archive `cell-architecture-mode` once its remaining work is absorbed and verified.
