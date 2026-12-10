## 1. Config and Locale Foundation

- [x] 1.1 In `src/config.ts`, remove all user-facing display text from data: `Upgrade.name`/`description`, `AchievementCategory.name`, `AchievementDefinition.name`/`description`, the `TIPS` object, and `INTRO.text`. Keep balance data, ids, prices, thresholds, conditions, rewards, categories, and `INTRO.typeMs`/`avatarSize`.
- [x] 1.2 Add to `src/config.ts`: explicit `export type AchievementId` (19-value union), explicit `export type TipId = 'bits' | 'shield' | 'protected' | 'map'`, and `export const LOCALE = { key: '640k-enough-locale' }`.
- [x] 1.3 Create `src/i18n.ts` with `type Locale = 'en' | 'es'`, an `en` base object (no `as const`) so `type Messages = typeof en`, and `const es: Messages` so TypeScript enforces ES parity (missing or unknown keys are errors).
- [x] 1.4 In `src/i18n.ts`, add `dictionaries: Record<Locale, Messages>`, module locale state with `getLocale()`/`setLocale()`, `detectLocale()` (`navigator.language` starts with `es` else `en`, guarded), `messages()`, and `interpolate(template, vars)` for `{placeholder}` values.
- [x] 1.5 In `src/i18n.ts`, add `formatNumber(value)` using `Intl.NumberFormat` per locale (`en-US` -> `10,240`; `es-ES` -> `10.240`).
- [x] 1.6 Author the complete EN and ES catalog: app/tagline/version, header buttons, HUD labels and short location path builders, shop titles/notes/Lv/MAX/reset, 7 upgrade names and descriptions, achievements UI (4 category names, 19 names and descriptions, Unlocked/Locked, toast templates), memory map labels/breadcrumbs/stats/hint/`YOU ARE HERE`, title screen, intro text, 4 tips, confirmation strings, and all aria labels.
- [x] 1.7 Apply the mandatory Spanish glossary exactly: Sistema, Banco, Chip, Celda, Pulso (Perforante/Explosivo), Escudo, Pin, Ciclos de CPU; subtitle «640 KB deberían ser suficientes para cualquiera.»; natural ironic 1981 intro.

## 2. Locale Persistence and Records

- [x] 2.1 In `src/Save.ts`, add `readLocale(): Locale | null` and `writeLocale(locale)` using `LOCALE.key`, validating stored value is `'en'` or `'es'` (invalid or absent returns null). Keep locale storage independent from the muted settings key.
- [x] 2.2 Extend `BestRecord` and `isValidRecord` in `src/Save.ts` with optional `bestBank`, `bestChip`, `bestCell` numbers; keep the required legacy `bestLocation` string as fallback. Old records must still validate.
- [x] 2.3 Add `bank`, `chip`, `cell` numeric fields to `HudState` in `src/types.ts` (additive) while keeping `locationPath`, `locationIndex`, and `ramCleared` strings.
- [x] 2.4 Populate the new numeric `HudState` fields in `Game.getState()` and expose them for record saving; keep strings localized.
- [x] 2.5 In `src/main.ts`, write structured `bestBank`/`bestChip`/`bestCell` plus legacy `bestLocation` in `saveRecord()`.

## 3. Static Markup and Styles

- [x] 3.1 In `index.html`, add `data-i18n` attributes to static text nodes and `data-i18n-aria` to static `aria-label` values across header, HUD, shop, achievements, memory map, intro, and title screen. Keep English text as the no-JS fallback.
- [x] 3.2 Add a compact accessible `EN | ES` selector (`role="group"`, two buttons, `aria-pressed`) in `.title-bar` next to Sound/Intro.
- [x] 3.3 Mirror the language selector inside `#title-screen` (the modal covers the header on first launch) sharing the same handler and pressed state.
- [x] 3.4 In `src/style.css`, add `.language-selector`/`.lang-button` styles matching `.sound-button`/`.intro-button` (compact, 2px border, panel background, accent active state) and allow clean wrapping in `.title-bar`.
- [x] 3.5 Verify and adjust Spanish no-overflow: HUD 5-column and 2-column `<=700px`, 260px sidebar tabs/buttons, title buttons, one-line location path, and map breadcrumbs.

## 4. Runtime UI Localization

- [x] 4.1 Add `UI.localizeStatic()` that reads `data-i18n`/`data-i18n-aria` and applies `messages()` values, including a text-node-safe mechanism for labels containing accent markup; call it on init.
- [x] 4.2 Replace literal strings in `src/UI.ts` with `messages()`/`interpolate`: sound button, reset button, title buttons, record, map stats/labels/breadcrumbs, shop `Lv`/`MAX`, achievements state/reward, toast kicker/reward, and tip label/close.
- [x] 4.3 Remove bind-time label capture in `bindReset` and `bindTitleScreen`; render button labels from i18n keys so they update on language change.
- [x] 4.4 Extend `ShopRow` with name/description element references and add `UI.updateShopText(items)` to refresh shop text without recreating buttons or listeners.
- [x] 4.5 Update `createAchievements` to resolve category headings, names, descriptions, and status labels from i18n by id, and to translate map labels/breadcrumbs/stats.
- [x] 4.6 Implement `UI.applyLanguage(locale)` that re-renders static chrome, selector pressed state, shop text, achievements, open memory map, title record, sound/reset/title labels, and updates `document.documentElement.lang`.
- [x] 4.7 In `src/Intro.ts`, make `characters` mutable, store the active text, add `setText(text)` and use stored text in `complete()`; UI calls `setText(messages().intro.text)` on language change (restarting if the intro is open).

## 5. Data Sources and Game Strings

- [x] 5.1 In `src/Shop.ts`, return `name`/`description` from i18n keyed by `UpgradeId` (config keeps only numbers and ids). Keep `getItems()` DOM-free.
- [x] 5.2 In `src/Achievements.ts`, keep `AchievementItem` data-only (id/category/condition/threshold/reward/completed); UI resolves localized names/descriptions/toast names by id.
- [x] 5.3 In `src/Game.ts`, import `src/i18n.ts` (no DOM) and build localized `locationPath` (short `B00 › C00 › CELDA 00`), `locationIndex` (`Celda 1 / 10.240`), `ramCleared`, and percentage strings using `messages()`/`formatNumber`.
- [x] 5.4 Replace every `Intl.NumberFormat('en-US')` in `src/UI.ts` and `src/Game.ts` with the shared locale-aware `formatNumber`.
- [x] 5.5 Ensure `src/Intro.ts` no longer reads intro text from `config.ts`.

## 6. Wiring and Hot-Swap

- [x] 6.1 In `src/main.ts`, resolve `const locale = readLocale() ?? detectLocale()` and call `setLocale(locale)` BEFORE `new UI()`; set `document.documentElement.lang` and call `ui.localizeStatic()`.
- [x] 6.2 Bind both language selectors: on change, `writeLocale(locale)`, `setLocale(locale)`, `ui.applyLanguage(locale)`, `ui.update(game.getState())`, and `refresh()`. Do not recreate `Game` or reset progress.
- [x] 6.3 Confirm the chosen language persists after reload and that `Reset game` clears progress but not the locale preference.
- [x] 6.4 Confirm the intro shows the active-language text on first open and after a live language switch.

## 7. Documentation and Version

- [x] 7.1 Update `DESIGN.md`: document the compact `EN | ES` selector (placement, VT323 compact styling, accent active state, pressed state) and the Spanish no-overflow rule.
- [x] 7.2 Update `AGENTS.md`: add `src/i18n.ts` to the architecture table, note `config.ts` is pure data, and note the locale storage key.
- [x] 7.3 Update `README.md`: mention the language selector in How to play; roadmap inserts Bilingual UI EN/ES at 0.17.0, moves Offline progress to 0.18.0 and Prestige/statistics/settings to 0.19.0 (1.0.0 unchanged); add the 0.17.0 changelog entry.
- [x] 7.4 Run `npm version 0.17.0 --no-git-tag-version` to update `package.json` and `package-lock.json`.

## 8. Verification

- [x] 8.1 Add tests: EN/ES key parity, `interpolate`, `detectLocale`, `formatNumber`, locale read/write in `Save`, and optional structured record fields.
- [x] 8.2 Run `pnpm typecheck` and fix all errors.
- [x] 8.3 Run `pnpm test:run` and keep existing plus new tests green.
- [x] 8.4 Run `pnpm build` successfully.
- [x] 8.5 Manually verify EN/ES hot-swap (no reload, no lost progress), persistence after reload, and no overflow at desktop and `<=700px`.
