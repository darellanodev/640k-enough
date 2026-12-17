# Design: Full Architecture Tiers

## Context
The game already has `ArchitectureTier = 'bit' | 'cell' | 'chip' | 'bank'`, `CELL_ARCHITECTURE`, `CellGrid`/`CellBlock`, a `cell` scale in `Pulse`, and a `cell` branch in `Game` and `Save` (format 13). The Cell upgrade button still lives inside the Shop panel. `chip` and `bank` are typed but not playable. `Offline` is bit-only. Prestige/reset, shields and the shop predate the tier engine.

Constraints: strict TypeScript, no `any`; canvas drawing only in the drawing modules; DOM only in `UI.ts`; constants in `config.ts`; text in `i18n.ts`; save formats 1–13 must keep loading; 60 FPS with many pulses; modules keep the existing separation.

## Goals / Non-Goals

**Goals:**
- One generic board engine (`TierGrid` + `TierConfig`) rendering Cell (4×4), Chip (8×8) and Bank (5×2) boards with health, labels and integrity bars.
- Reusable tier transitions (Cell → Chip → Bank) that clear previous pulses and grant 1 free pulse.
- Dedicated Architecture sidebar tab with four status cards and in-card purchase.
- Format 14 save, tier-aware Offline, Reboot reset, Debug jumps.
- Backward compatibility with formats 1–13 and existing tests.

**Non-Goals:**
- No new pulse behavior (Piercing, Blast) beyond the new tier pulse type.
- No redesign of the HUD layout, memory map or intro.
- No live balance tuning beyond the proposed config numbers.
- Not touching the separate `chip-cleared-toast` change.

## Decisions

### 1. Generic `TierGrid` driven by `TierConfig`
Replace `CellGrid`/`CellBlock` with `TierGrid`/`TierBlock`. A `TierConfig` (in `config.ts` as part of `CELL_ARCHITECTURE`, `CHIP_ARCHITECTURE`, `BANK_ARCHITECTURE`) describes:
- `tier`, `prefix` (`CELL`/`C`/`B`), `columns`, `rows` (4×4, 8×8, 5×2), `gap`, `padding`, `cellsPerUnit` (child units per unit).
- `pulse` stats and scaling, `shield` config (cell/chip only), `unitsPerBank`.

`TierGrid.generate(sector, random)` generates the board from the current sector:
- Cell: sector index → 16 Cells, one pattern each.
- Chip: chip index from `floor((sector-1)/16)`, 64 Chips; each Chip holds the health of its 16 Cells (sum of active/health rolls).
- Bank: bank index from `floor((sector-1)/1024)`, 10 Banks; each Bank holds the health of its 64 Chips.

Units keep `health`, `maxHealth`, `activeBits`, `reward`, `rewarded`, label and integrity bar. Already-cleared units are generated as destroyed (`health=0`) and are not counted in rewards.

Alternatives considered: separate `ChipGrid`/`BankGrid` (rejected: duplication and three render paths) or a pure data grid with no per-unit objects (rejected: hurts drawing and collision code reuse).

### 2. Tier-aware `Pulse`
Extend `PulseScale` to `'bit' | 'cell' | 'chip' | 'bank'`. Each tier gets a sprite and base stats from its config. `resolveUnitHit` replaces the cell-only branch and works on any `TierGrid`; leftover power carries across unit hits. Damage comes from the tier's `pulse.damage` plus its Damage upgrade.

### 3. Single transition entry in `Game`
`Game.buyArchitecture(target)` handles Cell, Chip and Bank: checks unlock + cost, spends Cycles, sets `architectureTier`, removes all pulses, resets the target tier's pulse stats to base, regenerates the target board at the current sector, and grants 1 free pulse. The free pulse rule is the same for all tiers. For Bank, pre-destroyed banks = `min(9, floor(chipsCleared / 64))`, so `B09` stays alive. `bitsLeft` is recomputed from the sector for non-bit tiers to keep HUD, Offline and Save consistent.

### 4. Shop gating by tier
Add `chipPulse` and `bankPulse` to `UpgradeGroup`/`UpgradeId` and to `UPGRADES`. `Shop.isGroupUnlocked` returns true for a tier group only when the active tier matches; bit pulse groups are hidden outside `bit`. `Shop.reset()` zeroes all levels (including chip/bank) so Reboot resets them. Each tier group main purchase renders its pixel pulse icon; sub-upgrades do not.

### 5. Architecture tab
Add a fourth tab (`Architecture`) to `index.html` and a panel whose four cards are rendered by `UI.ts`. Card state is derived (same pattern as the existing `deriveArchitectureOffer`):
- `Completed` for tiers below the active tier.
- `Active` for the current tier.
- `Ready` (blinking) for the next tier when requirements are met and affordable.
- `Locked` otherwise, showing cleared-unit requirement and cost.
The buy button lives in the Ready card. The old `#architecture-offer` markup and logic are removed from the Shop panel. Tabs stay a CSS grid (now 4 columns) with short labels plus small icons, still within the 260px sidebar.

### 6. Save format 14
Bump `SAVE.format` to 14. Store `architectureTier` (`bit` accepted in saves; `cell|chip|bank` for boards) and a generalized `tierBoard: { tier, units[], shields? }`. Keep reading format 13 `cellBoard` as the Cell board when `tier === 'cell'`. Formats 1–12 continue to load as before (bit tier). Invalid tier boards are rejected, not partially loaded.

### 7. Tier-aware Offline
Extend `OfflinePulse` to carry its tier/scale; `OfflineInput` carries the active tier. The bit model keeps its exact calibration and tests. For `cell`/`chip`/`bank`, the same pure model converts hits to unit health using that tier's pulse stats, efficiency and `maxHours`, with unit rewards/protected/shield rules. `Game.getOfflineInput` emits the active tier's pulses; `applyOffline` advances the active tier's units and calls the same achievements/effects-free path.

### 8. Reboot and Debug
`Game.resetRun` already resets tier to `bit`; ensure `cell/chip/bank` pulse stats and shop levels reset via `Shop.reset()`. Debug adds `debugNextArchitecture()` and `debugSetTier(tier)` that bypass requirements/cost, apply the same transition and grant 1 pulse; UI adds the buttons under `#debug-tools`.

### 9. Proposed numbers (tunable in `config.ts`)
- `CHIP_ARCHITECTURE`: `minBanksCleared: 1`, `unlockCycles: 1_200_000`, `unlockCost: 1_500_000`, 8×8, `CHIP_SHIELD` analogous to `CELL_SHIELD`, pulse `{speed: 300, damage: 1200, radius: 16, maxRadius: 30}`, per level `damage: 200`, `speed: 0.1`, `radius: 2`.
- `BANK_ARCHITECTURE`: `minBanksCleared: 3`, `unlockCycles: 25_000_000`, `unlockCost: 30_000_000`, 5×2, no shields, pulse `{speed: 280, damage: 16000, radius: 18, maxRadius: 34}`, per level `damage: 2500`, `speed: 0.1`, `radius: 2`.

## Risks / Trade-offs
- [Format 13 `cellBoard` compatibility] → Read it as the Cell tier board; cover with Save tests for formats 1, 5, 12, 13 and 14.
- [Progress/tier mismatch when entering Bank with ≥10 Banks cleared] → Clamp pre-destroyed banks to 9 so `B09` stays alive and victory fires only when it is destroyed.
- [Retiring all pulses could leave zero pulses] → Transition always grants 1 free pulse of the new tier.
- [Offline balance at higher tiers] → Keep bit calibration untouched; add calibration tests for cell/chip/bank and keep the model pure/deterministic.
- [Bank/Chip board readability on 960×600] → Compute tile sizes from canvas size with `snap()`, keep labels and integrity bars inside each tile; verify visually.
- [Larger `TierGrid` file] → Keep drawing cached and redraw only on grid changes to protect 60 FPS.

## Migration Plan
1. Config/types first, then `TierGrid` + `Pulse`, then `Game` transitions, shop, UI tab, Save 14, Offline, Prestige/Debug, tests, docs/version.
2. Save migration: formats 1–12 unchanged; format 13 `cellBoard` mapped to the Cell board; format 14 written going forward.
3. Rollback: keep format 13 reading path; reverting the feature leaves old saves loadable (new format 14 saves would be rejected by an older build, acceptable for an unreleased version).
