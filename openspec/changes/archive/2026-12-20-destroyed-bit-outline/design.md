# Design: Destroyed Bit Outline

## Context

The Bit grid draws active tiles through `BitBlock.draw(ctx)` and caches them on a hidden canvas. `Grid.redrawCache()` only calls `block.draw(ctx)` when `block.alive` (src/Grid.ts:387), so a destroyed Bit leaves no pixels behind. Cleared slots look like holes instead of erased memory cells.

Higher tier boards already keep cleared units visible: `TierBlock.draw()` draws a dark slot with a `COLORS.border` frame and a muted code label (src/TierBlock.ts:97). This change gives the Bit grid a lighter equivalent that does not compete with active bits or pulses. It is a visual-only PATCH over v0.35.0.

## Goals / Non-Goals

**Goals:**
- Draw a static inner outline in every destroyed Bit slot in the Bit architecture.
- Keep the outline subtle: no fill, `COLORS.border` at 0.35 alpha, PIXEL-aligned geometry.
- Render outlines inside the existing Grid cache so there is no per-frame cost.
- Cover destroyed armored/protected bits and leave pattern holes (`null` cells) empty.
- Leave gameplay, saves, caps, toasts, and higher tier boards untouched.

**Non-Goals:**
- No change to active Bit tiles, hover outlines, shields, or pulse sprites.
- No animation, fade, blur, glow, or new color literal.
- No change to `TierBlock` cleared-unit rendering.
- No rebalance or simulator change.

## Decisions

### Add `BitBlock.drawEmpty(ctx)`
`BitBlock` owns Bit tile visuals, so the destroyed outline lives there. `Grid.redrawCache()` branches on `block.alive`: live blocks call `draw(ctx)`, dead blocks call `drawEmpty(ctx)`.

Geometry: inner outline inset by `PIXEL` inside `x, y, width, height`, with `PIXEL`-thick strips on the four sides, drawn with `ctx.fillRect`. This matches the pixel-grid strips used by `BitBlock.draw` and the hover outline in `Grid.draw`.

### Reuse `COLORS.border` at 0.35 alpha
No new palette token is needed: `COLORS.border` (`#2B3544`) is already the frame color for cleared tier units and fits the dark theme. `drawEmpty` sets `ctx.globalAlpha = 0.35`, draws the four strips, and restores the previous alpha.

Alternatives considered:
- TierBoard-style fill plus code label: rejected because Bit cells are small; a fill and glyph would add noise and compete with active bits and pulses.
- Drawing outlines per frame in `Grid.draw`: rejected because the cache already redraws only when the grid is dirty.
- Adding a dedicated outline color token: rejected because the existing border token already matches the cleared-unit language.
- Editing the model or save format: rejected because nothing about gameplay or persistence changes.

### Leave pattern holes untouched
`Grid.cells` uses `null` for holes and only creates `BitBlock` instances for active pattern positions. Iterating `Grid.blocks` and drawing `drawEmpty` for dead blocks naturally skips holes, so no extra check is needed. Destroyed armored bits remain `BitBlock` instances with `health <= 0`, so they get the same outline.

### Keep the cache invalidation path
`Grid.hit()` already marks the cache dirty when a block is destroyed, and `redrawCache()` is called on the next draw. No new invalidation flag or event is required.

## Risks / Trade-offs

- [Outline is too faint to read on the dark background] -> Use the upper end of the agreed range (0.35 alpha) and verify visually; the value is one constant if it needs tuning.
- [Outline looks like an active tile] -> No fill, low alpha, and inset from the block edge keep it visually distinct from live tiles.
- [Global alpha leaks into shields or later draws] -> Save and restore `ctx.globalAlpha` inside `drawEmpty`; `drawShields` also resets alpha to 1.
- [Cache shows stale pixels after destruction] -> `Grid.hit()` sets `dirty = true`; no change needed.
- [Fake canvas tests cannot observe pixels] -> Test `BitBlock.drawEmpty` with a fake context that records `fillRect`, `fillStyle`, and `globalAlpha`; verify the grid cache branch separately only if a suitable canvas fake is available.
- [Accidentally changing tier boards or gameplay] -> Changes stay in `BitBlock.ts` and `Grid.ts`; no `TierBlock`, balance, save, or UI files are touched.

## Migration Plan

No data migration and no save-format change. Version bumps from 0.35.0 to 0.35.1 (PATCH) with a changelog entry.

## Open Questions

None.
