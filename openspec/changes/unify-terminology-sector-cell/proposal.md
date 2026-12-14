## Why

The game's memory hierarchy is Bit > Cell > Chip > Bank > System, and the HUD and most UI text already say "Cell". Some player-visible strings in the translation catalog, the HTML fallbacks, README.md and DESIGN.md still say the old term "sector", which confuses players. The internal code and save keys intentionally keep the name `sector`, so this change only unifies the words shown to players.

## What Changes

- Replace player-visible "sector/sectors" with "cell/cells" (EN) and "celda/celdas" (ES) in `src/i18n.ts`: canvas aria label, help objective, furthest cell title, offline cleared label, reboot reset text, and the debug +64 KB button (6 EN + 6 ES strings).
- Replace the matching fallback texts in `index.html` (visible before the catalog is applied): aria label, help objective, furthest cell title, offline cleared label, and reboot reset text.
- Replace all "sector" occurrences in README.md (current prose and historical changelog/roadmap entries) and the single stats-row mention in DESIGN.md with "cell".
- Update the two assertions in `tests/i18n.test.ts` that lock the debug button text.
- Correct the literal UI quote in `openspec/specs/help-modal/spec.md` ("10,240 cells").
- Bump the version from 0.25.1 to 0.25.2 (PATCH) and add a changelog entry in README.md.
- No change to internal identifiers or saved data: `sector` keys in `Save.ts`, `TOTAL_SECTORS`, `state.sector`, i18n keys (`canvas.sectorAria`, `title.furthestSector`, `offline.sectors`, `prestige.resetSector`), and the `offline-sectors` HTML id stay as they are.

## Capabilities

### New Capabilities
- None.

### Modified Capabilities
- `help-modal`: the Help objective scenario quotes the player-visible text "10,240 cells" instead of "10,240 sectors".

## Impact

- `src/i18n.ts`, `index.html`, `tests/i18n.test.ts`: displayed text only; no logic change.
- `README.md`, `DESIGN.md`, `openspec/specs/help-modal/spec.md`: documentation text only.
- `package.json` / `package-lock.json`: version 0.25.2.
- No save-format change, no migration, no new dependencies.
