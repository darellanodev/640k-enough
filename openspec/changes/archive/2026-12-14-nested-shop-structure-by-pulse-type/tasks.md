## 1. Shop logic (no DOM)

- [x] 1.1 Update `Shop.isGroupUnlocked()` in `src/Shop.ts`: normal unlocked when `extraPulse >= 1` or any Normal sub-upgrade level > 0; blast when `explosivePulse >= 1` or any Blast sub-upgrade level > 0; piercing when `game.piercingUnlocked === true` or any Piercing sub-upgrade level > 0
- [x] 1.2 Make `Shop.getItems()` return visible items in display order: `extraPulse`, Normal subs, `explosivePulse`, Blast subs, Piercing subs, `clickSize`, `clickBonus` (keep `UPGRADES` order in `config.ts` unchanged)
- [x] 1.3 Confirm the `buy()` guard still blocks locked sub-upgrades (no Cycles spent) via the updated `isGroupUnlocked()`, and that Full Spec (`allUpgrades`) is untouched

## 2. Text and markup

- [x] 2.1 Replace `shop.groups` with `shop.sections` (`permanent`, `temporary`, `manualClick`) in EN and ES in `src/i18n.ts`; remove the unused `temporaries.title` key; keep files strict UTF-8 without BOM
- [x] 2.2 In `index.html`: add an empty Manual Click list (`ul#shop-manual-list`) after `div.temporaries`, add an empty Piercing sub-list (`ul#piercing-shop-list`) inside `div.temporaries` after the temporary Piercing button, and repoint the Temporaries `h3` to `shop.sections.temporary`

## 3. Rendering (UI + styles)

- [x] 3.1 Rework `UI.createShop()`/`updateShop()`/`updateShopText()` in `src/UI.ts` to render the three sections into their containers in the ordered item order, with section headings from `shop.sections`, nested rows directly below their pulse, and rebuild-on-visible-key-change behavior preserved
- [x] 3.2 Insert pulse icons in `src/UI.ts`: first child canvas from `PixelArt.createPulseSprite()` with class `pulse-icon` and `aria-hidden="true"` on `extraPulse` (`normal`), `explosivePulse` (`explosive`) and the static temporary Piercing button (`piercing`, once at bind time); no icons on sub-upgrades or Manual Click items
- [x] 3.3 Add CSS in `src/style.css`: `.pulse-icon` (~24px, `image-rendering: pixelated`) and nested sub-upgrade treatment (left indent + vertical guide with existing CSS variables, no gradients/blur)

## 4. Tests

- [x] 4.1 Update `tests/Shop.test.ts`: new game shows only `extraPulse`, `explosivePulse`, `clickSize`, `clickBonus`; Normal subs appear at `extraPulse >= 1`; old-save loads with Normal/Blast/Piercing sub-levels > 0 and pulse level 0 keep subs visible and buyable; locked Normal buy is refused without spending
- [x] 4.2 Update/add `tests/UI.test.ts`: three sections in order (Permanent, Temporary, Manual Click last), subs rendered directly below their pulse and hidden until unlock, `.pulse-icon` present only on the three main pulse buttons, Piercing subs inside the Temporaries block
- [x] 4.3 Run the full suite and confirm Achievements/Save/i18n tests still pass unchanged

## 5. Docs and version

- [x] 5.1 Bump version 0.24.1 to 0.25.0 with `npm version 0.25.0 --no-git-tag-version` (updates `package.json` and `package-lock.json`)
- [x] 5.2 Update `README.md` (changelog entry for 0.25.0 and roadmap) and `DESIGN.md` (Shop sections, nesting and pulse icons)

## 6. Verification

- [x] 6.1 Run `pnpm typecheck` passes
- [x] 6.2 Run `pnpm test:run` passes
- [x] 6.3 Run `pnpm build` passes
