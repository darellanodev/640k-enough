## Why

Pulse Speed and Pulse Damage are global, which makes Normal, Blast, and Piercing pulses grow as one. The game now has residual perforation (`remainingPower`), so per-pulse damage progression is meaningful. This change gives each pulse type its own Speed, Damage, and Size upgrades so players can specialize builds and extend shop progression without adding temporary or consumable pulses.

## What Changes

- Remove the global `pulseSpeed` and `pulseDamage` upgrades and replace them with 9 per-pulse permanent upgrades: Normal/Blast/Piercing Damage, Normal/Blast/Piercing Speed, and Normal/Blast/Piercing Size.
- Add Size (radius) as a new physical upgrade per pulse type, with all constants, costs, growth, and conservative max caps defined in `config.ts`. Blast Size changes only the Blast pulse's physical/visual radius; the Blast explosion remains 3x3.
- Make each pulse read damage, speed, and radius by its own type. Pulse movement, wall/block/Shield collisions, and canvas rendering scale with dynamic radius without tunneling.
- Keep residual perforation (`remainingPower`) behavior, but use each pulse type's own damage when initializing, refilling, and applying hits.
- Reorganize the Shop UI into clear groups (General, Normal, Blast, Piercing) using existing `DESIGN.md` tokens/borders (no new visual pattern).
- Add EN/ES translation keys for the 9 upgrades and any new group labels.
- Keep Full Spec dynamic: it unlocks when the player has at least one level in every permanent upgrade in the current upgrade tree.
- Bump save format to 8 (keep formats 1-7 loadable). Migration 7->8 copies old `pulseSpeed` and `pulseDamage` levels to the equivalent Normal, Blast, and Piercing upgrades, clamped to each target `maxLevel`; new Size upgrades initialize to level 0. No progress is lost.

## Capabilities

### New Capabilities
- `pulse-upgrades`: Per-pulse-type permanent upgrades for Damage, Speed, and Size, with per-type pulse stats, shop grouping, and save migration.

### Modified Capabilities
- `pulse-power`: Reserve/damage behavior remains, but damage and refill values come from the pulse's own type upgrade instead of one global Pulse Damage value.
- `achievements`: Full Spec continues to mean one level in every upgrade, now evaluated against the expanded per-pulse upgrade tree.

## Impact

- Affected code: `src/config.ts`, `src/types.ts` (if needed), `src/Pulse.ts`, `src/Game.ts`, `src/Shop.ts`, `src/Save.ts`, `src/UI.ts`, `src/i18n.ts`, `src/PixelArt.ts` (radius scaling), tests for Shop/Save/Pulse/Achievements.
- Affected specs/docs: `openspec/specs/pulse-power/spec.md` delta, `openspec/specs/achievements/spec.md` delta, new `pulse-upgrades` delta/spec for this change, `README.md` (changelog + upgrades description), `DESIGN.md` only if a new visual shop pattern is introduced (not planned).
- No new dependencies. No audio, Shield, Pin, bit pattern, or base income changes.
- Out of scope: temporary/consumable Piercing Pulse, consumables shop section.
