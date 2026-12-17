## Why

In the mid and late game, Cells of 512 bits are cleared in 4 to 5 seconds and the screen fills with small bit pulses, making progress hard to read. This change adds an extensible architecture tier engine and the first upgrade, from Bit to Cell, so the player zooms out to a 4 x 4 Chip View with larger Cell Pulses and a new upgrade path. The tier type also prepares future Chip and Bank scales.

## What Changes

- Add the `ArchitectureTier` type (`bit`, `cell`, `chip`, `bank`) and the `CELL_ARCHITECTURE` configuration block. Only `bit` and `cell` are active playable tiers in this change; `chip` and `bank` stay typed and reserved.
- When the player is in the `bit` tier, has cleared at least 1 Chip (`>= 16` Cells) and reaches `cycles >= CELL_ARCHITECTURE.unlockCycles` (12,000 CPU Cycles), unlock a persistent per-run offer that stays unlocked even if Cycles are spent before purchasing. The Shop tab shows a highlighted blinking `Upgrade to Cell Architecture` rectangle at the top once unlocked.
- Buying the offer switches to `architectureTier = 'cell'`, removes all active bit pulses (Normal, Blast and temporary Piercing), builds the current Chip as a 4 x 4 board of 16 large Cells, grants 1 initial Cell Pulse, hides bit pulse shop sections and temporary Piercing, and shows the `Cell Pulses` shop group plus Manual Click adapted to Cells.
- Represent each Cell with the real aggregate of its 512 bits: health is the sum of bit max health (including protected rolls for its sector index) and CPU Cycles reward is the sum of its bit rewards, awarded when the Cell is destroyed.
- Add Cell Pulses: larger, heavier pulses that bounce against the 16 Cells, deal configured damage, carry residual power (`remainingPower`) to the next Cell, and have upgrades `Extra Cell Pulse`, `Cell Damage`, `Cell Speed` and `Cell Size`. Cell Pulses persist across Cells and Chips while in the Cell tier.
- Add Chip-level Cells shields that cover one or more complete Cells of the 4 x 4 board and use Pins that break on impact like existing shields.
- Advance to the next 4 x 4 Chip when all 16 Cells of the current Chip are cleared, keeping Cell Pulses and their upgrades.
- Extend offline progress to compute Cell-tier progress from active Cell Pulses and their stats.
- Reset `architectureTier`, the unlock flag, the Chip board and Cell Pulse upgrades on Reboot, returning the player to the Bit tier.
- Increment the save format (`SAVE.format`) and persist `architectureTier`, `cellArchitectureUnlocked`, the 4 x 4 Cell board state and Cell Pulse upgrade levels while keeping every older save format loadable.
- Add a `DEBUG_MODE` Debug Tools action `Unlock Cell Arch.` for tests that enables the blinking offer instantly without buying it.
- Add English and Spanish UI copy, update `README.md` and `DESIGN.md`, and bump the version as a new roadmap feature (MINOR).

## Capabilities

### New Capabilities

- `cell-architecture`: Architecture tier engine, unlock detection for the Blinking Upgrade to Cell Architecture offer, purchase transition, 4 x 4 Chip board and Cell aggregate state, Cell Pulse combat and upgrades, Cell-scale shields, save persistence and backward compatibility for the Cell tier, and documentation/i18n for the new scale.

### Modified Capabilities

- `offline-progress`: Offline calculation and application must use active Cell Pulses and Cell-tier board state when the player is in the Cell tier, while keeping the existing Bit-tier behavior.
- `prestige-system`: Reboot must reset the architecture tier, the architecture unlock offer, the Cell board and Cell Pulse upgrades back to the Bit tier.
- `debug-mode`: Debug Tools must add an action that unlocks the Cell Architecture offer instantly for testing, gated by `DEBUG_MODE` like the existing tools.

## Impact

- Affected code: `src/config.ts`, `src/types.ts`, `src/i18n.ts`, `src/Game.ts`, `src/Grid.ts`, `src/BitBlock.ts`, `src/Pulse.ts`, `src/PixelArt.ts`, `src/Shop.ts`, `src/Save.ts`, `src/Offline.ts`, `src/Prestige.ts`, `src/UI.ts`, `src/main.ts`, `src/style.css`, `index.html`.
- New modules may be added for Cell board state/drawing and Cell Pulse sprites; the architecture table in `AGENTS.md` must stay accurate if modules are added.
- Tests: Vitest coverage for unlock gating, purchase transition, Cell Pulse combat and Chip advance, save format compatibility and Reboot reset, plus updates to existing Shop, Offline, Prestige, Debug, UI and Save tests.
- Docs: `README.md` roadmap/changelog and `DESIGN.md` document the Chip View (4 x 4 Cells) and Cell Pulses.
- Version: MINOR bump (`0.27.2` to `0.28.0`) via `npm version`.
- No new runtime dependencies, no ZIP files, and no changes to the existing active change `chip-cleared-toast`.
