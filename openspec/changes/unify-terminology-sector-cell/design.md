## Context

The game shows the hierarchy Bit > Cell > Chip > Bank > System. The HUD, RAM Map and most help texts already use "Cell"/"Celda", but 12 strings in `src/i18n.ts` (6 EN, 6 ES), 5 fallback texts in `index.html`, the README and one line of DESIGN.md still say "sector". A full-text audit confirmed the remaining `sector` names in code are internal identifiers and saved-data keys, which must not change or old saves would break.

User decisions for this chore (confirmed before Build): include the `index.html` fallbacks; rewrite the whole README including historical entries; only fix the literal UI quote in the main OpenSpec specs; keep i18n keys and HTML ids unchanged; bump PATCH to 0.25.2; include DESIGN.md.

## Goals / Non-Goals

**Goals:**
- Every player-visible occurrence of "sector/sectors" (EN) and "sector/sectores" (ES) becomes "cell/cells" / "celda/celdas", with Spanish gender agreement adjusted ("esta celda", "celdas completadas", "Vuelta a la celda 1", "CELDA MÁS LEJANA").
- `src/i18n.ts` stays strictly UTF-8 without BOM (it currently is: 21,299 bytes, first bytes `// Eve`).
- Only the two literal-text assertions in `tests/i18n.test.ts` change; internal-name fixtures stay untouched.

**Non-Goals:**
- Renaming internal code (`state.sector`, `TOTAL_SECTORS`, `advanceSector`, sound name `sector`) or saved-data keys (`sector`, `bestSector` in `Save.ts`).
- Renaming i18n keys or the `offline-sectors` HTML id.
- Rewriting "sector" prose in AGENTS.md or in OpenSpec main-spec prose that does not quote the UI (internal concept wording).

## Decisions

- **Values only, not keys/ids**: change the displayed strings in `src/i18n.ts` and the `index.html` fallbacks; keep `canvas.sectorAria`, `title.furthestSector`, `offline.sectors`, `prestige.resetSector` and `id="offline-sectors"`. Rationale: keys/ids are internal wiring; renaming them adds risk with zero player benefit. Alternative (full rename) was rejected by the user.
- **Full README rewrite**: all 28 lines, including the 0.1.0-0.24.0 changelog entries and the roadmap rows, use "cell". Rationale: the user chose a single terminology in all visible docs; historical entries describe the same game units. Alternative (current prose only) would leave 19 visible "sector" lines.
- **Spanish replacements**: `Celda de memoria.`, `...en 10.240 celdas.`, `CELDA MÁS LEJANA`, `CELDAS COMPLETADAS`, `Vuelta a la celda 1`, `+64 KB (1.024 CELDAS)`. Keep `COMPLETADAS` (the ES catalog intentionally differs from EN "CLEARED"), only the noun and its agreement change.
- **PATCH bump 0.25.1 -> 0.25.2** with `npm version` (syncs `package.json` and `package-lock.json`) plus a README changelog entry, per AGENTS.md versioning rules.

## Risks / Trade-offs

- [Risk] An automated text replace could touch an internal name or a save key -> Mitigation: edit exact visible strings file by file; verify afterwards with a grep that remaining `sector` hits are internal-only, and with the full test suite and a save-format load test.
- [Risk] The editor writes `i18n.ts` with a BOM or CRLF -> Mitigation: check the first bytes and line endings after saving; the file is currently UTF-8 no BOM.
- [Risk] Rewriting historical changelog entries makes old entries read as if "cell" existed then -> Mitigation: accepted by the user decision for one consistent visible terminology; no behavioral fact changes.
