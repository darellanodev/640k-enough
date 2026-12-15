## 1. Visible UI strings

- [x] 1.1 Replace the 6 EN and 6 ES `sector` strings in `src/i18n.ts` with `cell/cells` / `celda/celdas` (keep UTF-8 without BOM)
- [x] 1.2 Replace the 5 fallback texts in `index.html` (canvas aria-label, help objective, FURTHEST CELL, CELLS CLEARED, Back to Cell 1)
- [x] 1.3 Update the 2 literal-text assertions in `tests/i18n.test.ts` (debug bank EN/ES to CELLS/CELDAS)

## 2. Documentation

- [x] 2.1 Replace all 28 `sector` lines in `README.md` (numbers table, how-to-play prose, roadmap and changelog) with `cell/cells`
- [x] 2.2 Replace the stats label in `DESIGN.md` line 213 (`SECTORS CLEARED` to `CELLS CLEARED`)
- [x] 2.3 Update the literal UI quote in `openspec/specs/help-modal/spec.md` (10,240 sectors to 10,240 cells)

## 3. Version and verification

- [x] 3.1 Bump PATCH 0.25.1 -> 0.25.2 with `npm version 0.25.2 --no-git-tag-version` and add the README changelog entry
- [x] 3.2 Run `pnpm typecheck`, `pnpm test:run` and `pnpm build`; confirm `i18n.ts` has no BOM and no visible `sector` remains
