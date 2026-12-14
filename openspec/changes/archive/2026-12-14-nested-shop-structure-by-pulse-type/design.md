## Context

The Shop currently lists upgrades by `UpgradeGroup` (`general`, `normal`,
`blast`, `piercing`). Pulse purchases (`extraPulse`, `explosivePulse`) sit in
the `general` group together with the click upgrades, while the per-type
upgrades (Damage/Speed/Size) appear later under their own group headings.
The temporary Piercing Pulse is separate static markup after the whole list.
Players must hunt for the upgrades of the pulse they just bought.

Relevant current code:

- `src/Shop.ts`: `isGroupUnlocked()` — `blast` requires
  `levels.explosivePulse >= 1`, `piercing` requires
  `game.piercingUnlocked === true`, and `general`/`normal` are always
  unlocked. `buy()` already refuses locked groups. `getItems()` filters
  `UPGRADES` by unlock state and returns them in config order.
  `load()`/`reset()` iterate `UPGRADES` in config order.
- `src/UI.ts`: `createShop()` builds one list grouped by `SHOP_GROUPS`
  with a heading per group; `updateShop()` rebuilds only when the visible
  item ids change. The temporary Piercing Pulse uses static elements bound
  by `bindTemporaryPiercing()`/`updateTemporaryPiercing()`.
- `index.html`: `ul#shop-list` (dynamic) comes before `div.temporaries`
  (static Piercing button + Auto-buy toggle). Click upgrades therefore
  render before the Temporaries block today.
- `src/PixelArt.ts`: `createPulseSprite(type)` builds the pulse pixel
  sprite on a canvas; `src/Pulse.ts` caches one sprite per type.
- `src/Save.ts`: for saves before format 10, `piercingUnlocked` is derived
  from Piercing sub-upgrade levels or Auto-buy. `SAVE.format` is 12 and the
  levels shape does not change in this feature.

## Goals / Non-Goals

**Goals:**

- Reorganize the Shop tab into three sections in this order: Permanent
  Pulses, Temporary Pulses, Manual Click.
- Nest each pulse's Damage/Speed/Size upgrades directly below its pulse
  button, hidden until that pulse type is unlocked, with a visual indent
  and guide so the belonging is instant.
- Show a pixel-art pulse icon before the text of the three main pulse
  buttons only (Extra Pulse, Blast Pulse, temporary Piercing Pulse).
- Keep the old group headings gone: no General/Normal/Blast/Piercing
  headings; only the three section headings exist.
- Preserve all balance, prices, growth, max levels and combat behavior.

**Non-Goals:**

- No price, growth, max level, damage, speed, size or economy changes.
- No save format change and no new persisted fields.
- No changes to the temporary Piercing Pulse purchase flow, Auto-buy
  toggle, or sector limits.
- No new pulse types, sprites or upgrade ids.

## Decisions

### 1. Unlock rules live in `Shop.ts`, with an old-save safety rule for all three types

`isGroupUnlocked()` changes as follows:

- `normal`: `levels.extraPulse >= 1` **or** any of
  `normalPulseDamage`, `normalPulseSpeed`, `normalPulseSize` is `> 0`.
- `blast`: `levels.explosivePulse >= 1` **or** any Blast sub-upgrade is
  `> 0` (same defensive rule).
- `piercing`: `game.piercingUnlocked === true` **or** any Piercing
  sub-upgrade is `> 0` (same defensive rule, mirroring the existing
  pre-format-10 derivation in `Save.ts`).

Rationale: the sub-level clause guarantees that no saved progress can ever
be hidden, even if an old or edited save has sub-upgrade levels without
the matching pulse purchase. The `buy()` guard already calls
`isGroupUnlocked()`, so locked sub-upgrades stay unbuyable with no extra
code.

Alternative rejected: strict pulse-only rules for blast/piercing. The
owner chose one uniform rule for the three types.

### 2. Display order comes from `Shop.getItems()`, not from reordering `UPGRADES`

`getItems()` returns visible items in display order:

1. `extraPulse`, then Normal sub-upgrades (if unlocked)
2. `explosivePulse`, then Blast sub-upgrades (if unlocked)
3. Piercing sub-upgrades (if unlocked) — rendered in the Temporaries block
4. `clickSize`, `clickBonus`

The `UPGRADES` array order in `config.ts` stays unchanged so `load()` and
`reset()` keep applying levels in the current order (buying `extraPulse`
and `explosivePulse` creates pulses; reordering could change load-time
side effects). `UpgradeGroup` stays as the data model for applying typed
upgrades and for the buy guard; it is no longer the display structure.

Alternative rejected: reorder `UPGRADES` in `config.ts` to match the new
display. That would silently change `load()` application order.

### 3. Two dynamic lists plus a Piercing sub-list inside `.temporaries`

DOM structure (owner-confirmed decision):

- `ul#shop-list` stays before `div.temporaries` and now renders the
  Permanent Pulses section (heading + Extra Pulse block + Blast Pulse
  block, nested).
- A new empty list after `div.temporaries` (e.g. `ul#shop-manual-list`)
  renders the Manual Click section heading + `clickSize`/`clickBonus`.
- A new empty list inside `div.temporaries`, after the temporary Piercing
  button (e.g. `ul#piercing-shop-list`), renders the Piercing
  sub-upgrades nested. If Piercing is locked, the list stays empty.
- `ui.createShop()` renders each section into its container from the
  ordered `getItems()` result. The Temporary Pulses heading remains the
  existing static `h3` (repointed to the new i18n key).

Alternative rejected: move `div.temporaries` into the dynamic list and
render everything from one list. That breaks the static binding of the
temporary button/toggle and is more invasive than the owner-approved
two-list approach.

### 4. Icons are canvas sprites inserted by `UI.ts`

For the three main pulse buttons, `UI.ts` inserts
`createPulseSprite(type)` as the first child of the button, before the
name `strong`, with class `pulse-icon` and `aria-hidden="true"`:

- `extraPulse` → `normal`
- `explosivePulse` → `explosive`
- temporary Piercing button → `piercing` (inserted once when binding)

CSS sizes `.pulse-icon` to about 24px with
`image-rendering: pixelated`. `PixelArt.ts` stays the only place that
draws the sprite; `UI.ts` only moves the canvas node (DOM ownership stays
in `UI.ts`, canvas drawing stays in `PixelArt.ts`).

Alternative rejected: `<img>` from `toDataURL()`. Canvas reuse is simpler
and avoids encoding work per rebuild.

### 5. Nesting is a CSS treatment on sub-upgrade rows

Sub-upgrade `li`/`button` rows get a nested class (e.g. `shop-sub-item`):
a left indent plus a vertical guide (`border-left` in an existing CSS
variable color), no gradients, blur or smoothing (design pillars). Manual
Click items are not nested and have no icon. Sub-upgrades never get a
`pulse-icon`.

### 6. Section headings replace group headings in i18n

Replace `shop.groups` with `shop.sections`:
`{ permanent, temporary, manualClick }` in EN and ES
("Permanent Pulses", "Temporary Pulses", "Manual Click" /
"Pulsos permanentes", "Pulsos temporales", "Clic manual"). The static
Temporaries `h3` is repointed to `shop.sections.temporary`; the now-unused
`temporaries.title` key is removed. TypeScript `Messages` parity between
EN and ES enforces both locales stay in sync. Files stay strict UTF-8
without BOM.

### 7. Rebuild behavior is unchanged

`updateShop()` still rebuilds the lists only when the visible item ids
(key) change. An unlock therefore adds the nested rows exactly once,
without replacing buttons while the player is clicking. Heading text is
refreshed from the section keys on language change.

## Risks / Trade-offs

- **Button layout with icon**: shop buttons currently lay out name/price
  and description/level. Prepending the icon may require a flex wrapper
  around icon + name. Mitigation: verify visually and in `UI.test.ts`;
  keep the icon the first child and let CSS place it.
- **jsdom canvas in UI tests**: `createPulseSprite` needs a 2D context.
  Mitigation: follow the existing test fakes in `tests/UI.test.ts`
  (cast once with a short comment, per AGENTS.md) or mock minimally so
  icon presence/order can be asserted.
- **Spanish labels overflowing buttons**: "Pulsos permanentes" /
  "Pulsos temporales" are longer than the old headings. Mitigation: the
  design-system spec requires no overflow; check in the browser and in
  tests where feasible.
- **Full Spec achievement**: it checks levels directly
  (`Achievements.ts`, condition `allUpgrades`), not visible items, so
  hiding locked sub-upgrades cannot break it. No change needed; existing
  tests must keep passing.

## Migration Plan

- No save format change: `SAVE.format` stays 12. The old-save safety rule
  in `Shop.ts` (sub-levels `> 0` imply unlocked) covers saves created by
  older versions.
- Rollout is a single MINOR release: 0.24.1 → 0.25.0. Update
  `package.json`/`package-lock.json` via
  `npm version 0.25.0 --no-git-tag-version`, plus README changelog/roadmap
  and DESIGN.md shop notes.
- Rollback: revert the change; saves remain readable because the format
  did not change.

## Open Questions

None. DOM structure, compat rule scope, icon rendering, heading model and
version bump were confirmed with the project owner before this proposal.
