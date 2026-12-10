## Context

The game is English-only. Every visible string lives in one of three places:
hard-coded in `index.html`, hard-coded inside `UI.ts`, or stored as display data in
`config.ts` (`UPGRADES`, `ACHIEVEMENTS`, `ACHIEVEMENT_CATEGORIES`, `TIPS`,
`INTRO.text`). Game logic (`Game.ts`) also builds HUD strings with English tokens
(`CELL`, `Cell`, `KB`) and formats numbers with a hard-coded `en-US` formatter.
There is no language setting, no selector, and no way to change text at runtime.

Constraints that shape the design (from `AGENTS.md` and `DESIGN.md`):

- TypeScript `strict`, no `any`; outside data is `unknown` until validated.
- HTML is read/changed only in `UI.ts`; `Game.ts` never imports `UI.ts`; `Shop.ts`
  has no DOM; only `Save.ts` touches `localStorage`.
- Only Vite, Vitest and TypeScript as dev dependencies.
- Dark pixel-art look, VT323 only, hard edges, no new visual language.
- The game must keep running on a live language switch without reloading or
  losing progress.
- `SAVE.format` is 7 today; old saves must keep loading.

## Goals / Non-Goals

**Goals:**

- Add a typed English/Spanish dictionary where English is the base schema and
  TypeScript fails if Spanish is missing or has extra keys.
- Move all user-facing text out of `config.ts`, `index.html` and `UI.ts` into the
  dictionary; `config.ts` keeps only data (ids, prices, thresholds, geometry).
- Detect the starting language from `navigator.language` (`es*` → Spanish, else
  English) when there is no saved choice.
- Add a compact, accessible `EN | ES` selector in the top bar and inside the title
  screen, and switch language instantly without reload or progress loss.
- Persist the choice in `localStorage` and format numbers per locale
  (`10,240` in English, `10.240` in Spanish).
- Store the best record location as structured numbers so it displays correctly in
  either language.
- Keep the retro design intact; no Spanish label may overflow the 5-column HUD,
  the sidebar tabs, or shop buttons.

**Non-Goals:**

- No language beyond English and Spanish.
- No translation of internal identifiers, save keys, or achievement ids.
- No plural engine or ICU formatting; a tiny `{placeholder}` interpolation is
  enough.
- No changes to game balance, grid geometry, or pulse/shield behavior.
- No rewrite of the save format; locale is stored outside the game save.

## Decisions

### 1. A single typed i18n module (`src/i18n.ts`)

`Locale = 'en' | 'es'`. The `en` object is declared without `as const` so its
values widen to `string`; `type Messages = typeof en`. `es` is typed as
`const es: Messages = { ... }`, so TypeScript rejects any missing or extra key
(structural check on the object literal). Dictionaries are exposed as
`Record<Locale, Messages>`. The module holds the active locale
(`getLocale`/`setLocale`), a guarded `detectLocale()` (`navigator.language`
starts with `es`), `messages()` for the active dictionary, and a shared
`formatNumber(n)` that returns an `Intl.NumberFormat` for the active locale
(`en-US` vs `es-ES`). Dynamic strings use plain templates with `{name}` tokens
resolved by a small `interpolate()` helper. The module is DOM-free, so `Game.ts`,
`Shop.ts`, `Achievements.ts` and `Intro.ts` may import it without breaking the
layer rules.

Alternative rejected: keeping English strings in `config.ts` and layering
Spanish on top. That duplicates English, keeps two sources of truth, and leaves
"missing translation" invisible to the compiler.

Alternative rejected: a runtime `t('a.b.c')` key-path lookup. It loses compile-time
key safety and provides little benefit for two languages.

### 2. `config.ts` becomes pure data

Remove display text: `Upgrade.name/description`, `AchievementCategory.name`,
`AchievementDefinition.name/description`, the `TIPS` object, and `INTRO.text`.
Keep every id, price, growth, `maxLevel`, threshold, reward, condition, category
id and geometry value. Add explicit unions now that text is gone:
`export type AchievementId` (the 19 ids) and
`export type TipId = 'bits' | 'shield' | 'protected' | 'map'`. Keep
`INTRO.typeMs` and `INTRO.avatarSize`. Add `export const LOCALE = { key:
'640k-enough-locale' }`.

`Shop.ts` and `Achievements.ts` keep returning the same item shapes but fill
`name`/`description` from the active dictionary by id, so the public API for
`UI.ts` barely changes. Tests only read ids and numbers, so they keep passing.

### 3. Locale persistence lives in `Save.ts`

Only `Save.ts` touches `localStorage`. Add `readLocale(): Locale | null` and
`writeLocale(locale: Locale)` using the new `LOCALE.key`, validating the stored
value is exactly `en` or `es`. A dedicated key is required because `writeMuted()`
overwrites `SOUND.settingsKey` with `{ muted }`; storing locale there would
clobber sound and vice versa. `Reset game` already deletes only the save, so the
language choice survives a reset, which is the expected behavior.

### 4. Structured best record

`BestRecord` gains optional `bestBank?`, `bestChip?`, `bestCell?` (and keeps
`bestLocation: string` as a legacy fallback). `HudState` gains `bank`, `chip`,
`cell` numbers. `Game.getState()` still produces `locationPath`/`locationIndex`/
`ramCleared` but builds them through `i18n`, and `main.ts` writes the structured
fields into the record. `UI.setTitleRecord()` formats a short path from the
structured fields in the active locale, falling back to `bestLocation` when the
numeric fields are absent (old records). `isValidRecord` accepts records with or
without the new numeric fields so old saves and the existing round-trip test
continue to work. The record has its own storage key, so this does not bump
`SAVE.format`.

### 5. Localized HUD, short path in HUD, long labels in the map

The HUD shows the short path `B00 › C00 › CELDA 00` (English: `CELL`) so it keeps
`white-space: nowrap` at 24px on one line. The memory map uses long labels
(`BANCO 00`, `CHIP 00`, `CELDA 00`) and breadcrumbs rooted at `Sistema`, where
space is available. `Game.getState()` reads the active locale to build these
strings, so after a language switch `main.ts` calls `game.getState()` and
`ui.update()` to refresh them.

Alternative rejected: adding only structured HUD fields and formatting in
`UI.ts`. It is more type churn and still needs `main.ts` coordination; letting
`Game` read the DOM-free i18n module is simpler and keeps `Game`'s state contract.

### 6. Runtime switch orchestration in `main.ts`, rendering in `UI.ts`

`main.ts` reads the locale (`readLocale() ?? detectLocale()`) and calls
`setLocale()` **before** `new UI()`, then sets `document.documentElement.lang`.
A single `applyLanguage(locale)` does: `setLocale`, `writeLocale`, set
`<html lang>`, `ui.applyLanguage()`, `refresh(game.getState())`, and refresh of
any open surface. `Game` is never recreated, so progress is untouched.

`UI.applyLanguage()` re-renders everything it owns:

- static chrome via `data-i18n` / `data-i18n-aria-label` attributes scanned by
  `localizeStatic()`;
- top-bar and title-screen selector pressed states;
- shop item name/description (rows keep element refs) and level/price;
- achievements (the list has no per-row listeners, so it is rebuilt from
  translated items and category headings);
- the open memory map (`renderMap()`), breadcrumbs and stats;
- the title record and the reset/`NEW GAME` confirm labels, which today are
  captured as English text at bind time and must be re-rendered from keys;
- the sound button label and any active tip text.

`Intro` gains `setText(text)` (its `characters` become mutable); `UI` calls it on
language change, and `complete()` uses the stored text. In-flight toasts may
finish in their original language; new ones use the active locale.

### 7. Language selector

A small `role="group"` with two buttons (`EN`, `ES`), `aria-pressed` reflecting the
active one, styled like `.sound-button`/`.intro-button`. It lives in `.title-bar`
and is mirrored in the title-screen dialog because that modal covers the header
on first launch. The two instances share one handler. The header uses
`flex-wrap`, so the extra control wraps cleanly on narrow screens.

### 8. Spanish terminology

Fixed glossary: System→Sistema, Bank→Banco, Chip→Chip, Cell→Celda,
Pulse→Pulso (Pulso Perforante, Pulso Explosivo), Shield→Escudo, Pin→Pin,
CPU Cycles→Ciclos de CPU. The title subtitle becomes «640 KB deberían ser
suficientes para cualquiera.». The 1981 intro is rewritten in natural, ironic
Spanish, preserving meaning and tone. All 19 achievement names/descriptions and
7 upgrade names/descriptions are authored in Spanish in the `es` dictionary.

## Risks / Trade-offs

- **Missed string on switch** → Centralize text in `i18n.ts`, drive static text
  through `data-i18n`, and add a smoke test that every `data-i18n` key exists in
  both dictionaries.
- **Label captured at bind time stays English** → `bindReset`/`bindTitleScreen`
  render from keys and `applyLanguage()` re-renders them.
- **HUD overflow with Spanish** → Short path in the HUD, `nowrap` retained, verify
  desktop and `≤700px`; adjust font-size only if measured overflow appears.
- **Record shown in the wrong language** → Structured numeric fields formatted at
  display time, `bestLocation` only as fallback.
- **Save compatibility** → Locale uses its own key; record fields are optional and
  validated leniently; `SAVE.format` stays 7; old records and saves still load.
- **Type parity drift** → `es: Messages` makes missing/extra keys a compile error;
  `pnpm typecheck` is part of `build`.
- **Broken layer rules** → `i18n.ts` has no DOM and no imports from UI/Game, so all
  modules may depend on it safely.

## Migration Plan

1. Land `config.ts` cleanup and `i18n.ts` first (compiles on its own).
2. Add `Save.ts` locale + structured record support (backward compatible).
3. Add `data-i18n` attributes and selector markup in `index.html`.
4. Wire `UI.ts`, `Shop.ts`, `Achievements.ts`, `Intro.ts`, `Game.ts`, `main.ts`.
5. Add CSS for the selector and overflow fixes, then docs and the 0.17.0 bump.
6. Verify `pnpm typecheck`, `pnpm test:run`, `pnpm build`; smoke-test EN/ES on
   desktop and `≤700px`, including hot-swap mid-run and persistence after reload.

Rollback: revert the commit; because the locale key and record fields are
additive and optional, no stored data becomes unreadable.

## Open Questions

None blocking. Number grouping and short-vs-long paths are already decided
(per-locale formatting; short HUD, long map). Any further copy tweaks are content
edits inside the `es` dictionary only.
