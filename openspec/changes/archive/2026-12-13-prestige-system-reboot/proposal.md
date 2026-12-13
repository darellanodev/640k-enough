## Why

The run currently ends at 640 KB with no reason to start again from the beginning. A prestige system turns that ending into a new beginning: the player can reboot the memory, keep a permanent reward, and replay the same 10,240 sectors with a stronger economy.

## What Changes

- Add a prestige currency, **BIOS Chips**, earned by rebooting a run after completing **Bank 00** (64 KB, 1,024 sectors).
- Award `floor(sqrt(ramKb))` BIOS Chips for the current run: 8 chips at the unlock threshold and 25 chips at 640 KB.
- Grant a permanent CPU Cycles multiplier of `1 + chips * 0.04` to bit rewards and offline progress. Achievement rewards are not multiplied.
- Add a Reboot flow that resets the run to sector 1, 0 CPU Cycles, the starting pulse, no Shop levels, and locked Piercing/auto-buy. It preserves BIOS Chips, reboot count, achievements, best record, tips, intro state, locale, and sound settings.
- Add a third sidebar tab, **System**, always visible with a progress lock until Bank 00 is complete, plus a pixel-art confirmation modal that explains what is reset and preserved.
- Rename the sidebar tab labels to the short forms **Shop**, **Awards**, and **System** so they fit one row in the 260 px sidebar.
- Persist `prestigePoints` and `rebootCount` in save format 12. Formats 1-11 load with both values at 0.
- Update the README roadmap so 0.23.0 is only the prestige system and move statistics and settings to 0.24.0.

## Capabilities

### New Capabilities

- `prestige-system`: BIOS Chips calculation, unlock threshold, permanent cycle multiplier, Reboot reset and preservation rules, System tab and confirmation modal behavior, and save format 12 persistence.

### Modified Capabilities

- `sidebar-tabs`: the sidebar now has three tabs (Shop, Awards, System) with accessible semantics and corrected locale labels.
- `offline-progress`: save format becomes 12, and offline CPU Cycle gains include the prestige multiplier while the rest of the offline model stays unchanged.

## Impact

- New module `src/Prestige.ts` with pure point and reboot logic.
- `src/config.ts` gains a `PRESTIGE` block.
- `src/Game.ts` gains a clean run reset, a cycle multiplier, and prestige-aware offline input.
- `src/Shop.ts` gains a level reset used by Reboot.
- `src/Save.ts` accepts and persists format 12 while keeping formats 1-11 working.
- `src/Offline.ts` applies the prestige cycle multiplier without changing its damage model.
- `src/UI.ts`, `index.html`, `src/style.css`, and `src/i18n.ts` add the System tab, progress lock, and confirmation modal in English and Spanish.
- `src/types.ts` adds prestige state to the HUD contract.
- `src/main.ts` connects prestige loading, saving, rebooting, and UI events.
- `README.md`, `DESIGN.md`, and `AGENTS.md` document the feature, the new UI, and the new module/save format.
- No changes to `Pulse.ts`, `Shield.ts`, or `Grid.ts` physics or patterns.
