## Why

The Shop separates pulse purchases (General and Temporaries) from the upgrades of each pulse type (Normal, Blast, Piercing), forcing the player to hunt through the list. Nobody wants to scroll a long shop looking for the upgrade that belongs to a pulse they just bought. Grouping each pulse with its own Damage, Speed and Size upgrades directly below it — hidden until that pulse exists — makes the shop read instantly and removes the hunt.

## What Changes

- Reorganize the Shop tab into three sections, in this order:
  1. **Permanent Pulses** — Extra Pulse (normal) always visible, with Normal Damage/Speed/Size nested directly below it, hidden until the player owns at least one normal pulse.
  2. **Permanent Pulses (continued)** — Blast Pulse always visible, with Blast Damage/Speed/Size nested directly below it, hidden until the player owns at least one blast pulse.
  3. **Temporary Pulses** — Piercing Pulse (temporary) always visible with its Auto-buy toggle, with Piercing Damage/Speed/Size nested directly below it, hidden until the first temporary piercing pulse is bought.
  4. **Manual Click** — Click Size and Click Bonus grouped at the end (no pulse icon).
- Add a pixel-art pulse icon before the text of only the three main pulse buy buttons (Extra Pulse, Blast Pulse, Piercing Pulse). Sub-upgrades and Manual Click items get no icon.
- Visually mark nested sub-upgrades (slight left indent and a vertical guide line) so they clearly belong to the pulse above them.
- Remove the old General/Normal/Blast/Piercing group headings; only the three section headings remain.
- Shop visibility rule for normal sub-upgrades: shown when `extraPulse >= 1` **or** any of `normalPulseDamage`, `normalPulseSpeed`, `normalPulseSize` is above 0, so old saves that already bought normal upgrades without an extra pulse never lose sight of their progress. The same defensive rule applies to blast and piercing sub-upgrades.
- Keep the existing buy guard (no sub-upgrade can be bought while its pulse is locked), prices, growth, max levels, combat effects and the Full Spec achievement unchanged. No save format change.
- Version bump: minor release `0.24.1` → `0.25.0`.

## Capabilities

### New Capabilities
- None. This is a reorganization of existing shop behavior, not a new capability.

### Modified Capabilities
- `shop-unlocks`: pulse-type upgrade groups become nested under their pulse and hidden until that pulse is owned, with old-save progress always visible.
- `sidebar-tabs`: the "Rendering shop upgrades" scenario changes to the three-section nested layout (Permanent Pulses, Temporary Pulses, Manual Click).

## Impact

- `src/Shop.ts`: stricter unlock rule for the normal group (plus defensive rules for blast/piercing) in `isGroupUnlocked`; `getItems()` returns items in display order. `buy()` guard already routes through `isGroupUnlocked`, so it stays correct. The `UPGRADES` order in `src/config.ts` does not change, so save loading is unaffected.
- `src/UI.ts`: `createShop()` builds section lists (permanent list, piercing sub-list inside the Temporaries block, manual-click list after it), inserts pulse icon canvases from `PixelArt.ts`, and localizes the new section headings. Bottom-of-panel dynamic Debug Tools section is untouched.
- `src/PixelArt.ts`: reused as-is (`createPulseSprite`); UI inserts the sprite canvas into buttons.
- `index.html`: add the manual-click list container after the Temporaries block and the piercing sub-list container inside it; repoint the Temporaries heading.
- `src/style.css`: nested item indent/guide and `.pulse-icon` sizing (pixelated, no smoothing).
- `src/i18n.ts`: new `shop.sections` keys (EN/ES); old group headings and the temporaries title key are removed.
- `src/Achievements.ts`: no change — Full Spec reads upgrade levels directly, not visible items.
- `src/Save.ts`: no change — save format 12 stays; only visibility logic changes.
- Tests: `tests/Shop.test.ts` (new-game visibility, per-type unlock, old-save compatibility, buy guards) and `tests/UI.test.ts` (section order, nesting, icons only on main pulse buttons).
- Docs: `README.md` (changelog, roadmap) and `DESIGN.md` (shop structure, nesting, icons).
