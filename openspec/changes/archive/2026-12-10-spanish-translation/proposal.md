## Why

The game currently ships with English-only UI text, so Spanish-speaking players cannot read the HUD, shop, achievements, memory map, tips, or intro in their language. Adding full English/Spanish support expands the audience while keeping the retro terminal identity, and it is the next step on the roadmap after the contextual tips feature.

## What Changes

- Add a typed i18n module (`src/i18n.ts`) with `en` as the base schema and `es` required by TypeScript to cover every key.
- Move all player-facing text out of `config.ts`, `index.html`, and hard-coded UI strings into the i18n dictionaries; `config.ts` keeps only data (ids, prices, thresholds, geometry).
- Detect the initial language from `navigator.language` (`es` when it starts with `es`, otherwise `en`) and persist the player's choice in `localStorage`.
- Add a compact, accessible `EN | ES` selector in the top bar and mirrored inside the title screen (the title dialog covers the header on first launch).
- Switch language at runtime without reloading and without losing progress: HUD, shop, achievements, memory map, tips, toasts, intro, title screen, and button labels update instantly.
- Format numbers per active locale (`10,240` in English, `10.240` in Spanish) through a shared formatter.
- Store the best record location as structured numbers (bank/chip/cell) and format it at display time, keeping the legacy `bestLocation` string as a fallback for old records.
- Localize the HUD location path (`B00 › C00 › CELDA 00`) and the long map labels (`BANCO 00`, `CHIP 00`, `CELDA 00`).
- Update `DESIGN.md`, `README.md`, and `AGENTS.md` for the selector, the Spanish no-overflow rule, and the new module.
- Bump the version from `0.16.0` to `0.17.0` and update the roadmap/changelog.

## Capabilities

### New Capabilities

- `internationalization`: Typed English/Spanish translation system with locale detection, persistence, an accessible hot-swap selector, locale-aware number formatting, and localized game text and records.

### Modified Capabilities

- `sidebar-tabs`: The tab labels and the achievement unlock toast text are localized instead of fixed English strings.
- `contextual-tips`: The tip text and the `TIP`/`Close` labels are localized; tips use simple text in the active language.
- `hud-memory-hierarchy`: HUD labels, the location path, and the secondary Cell index are localized, and numbers follow the active locale while staying readable in one line.
- `memory-map`: System/Bank/Chip/Cell labels, breadcrumbs, and the active Cell progress text are localized.
- `achievements`: The 19 achievement names and descriptions and the `Unlocked`/`Locked` states are localized.
- `design-system-doc`: The design guide documents the language selector styling and the rule that Spanish labels must not overflow the HUD, tabs, or shop buttons.

## Impact

- New file `src/i18n.ts`; changes in `config.ts`, `Save.ts`, `UI.ts`, `Shop.ts`, `Achievements.ts`, `Intro.ts`, `Game.ts`, `main.ts`, `index.html`, `src/style.css`.
- New `LOCALE` storage key in `Save.ts`; `BestRecord` gains optional numeric location fields. `SAVE.format` stays at 7.
- No new runtime dependencies; Vite, Vitest, and TypeScript remain the only development dependencies.
- Tests: existing Shop/Achievements/Intro/Save/MemoryMap tests keep passing; new i18n coverage for dictionary parity and locale helpers.
- Docs: `README.md`, `DESIGN.md`, `AGENTS.md` updated.
