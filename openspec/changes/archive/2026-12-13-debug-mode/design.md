## Context

After 0.22.1 (offline progress) and 0.23.0 (Prestige/Reboot in the System tab), mid/late-game paths are slow to reach in normal play: 64 KB cleared to unlock Reboot, long offline waits, advanced sectors. The game runs from a single-page app where `main.ts` wires `Game`, `Shop`, `Prestige` and `UI` together. `UI` owns all DOM and throws via `byId()` if an element is missing from `index.html`; `Game` owns state and reports changes through a callback; `Prestige` owns BIOS Chips/reboots and stays in sync with `Game` via `setPrestige()` and with the save file via `main.save()` (which overrides the prestige fields from the `Prestige` instance).

Constraints: `DEBUG_MODE` must be a single boolean in `src/config.ts` (all constants live there). `SAVE.format` must stay 12. No new dependencies. Chat/docs split from AGENTS.md: project text in simple English.

## Goals / Non-Goals

**Goals:**
- One flag (`DEBUG_MODE`, `true` in the repo) enables/disables all debug tooling.
- When off, no debug DOM exists and no debug action is reachable from the UI.
- Five quick actions for testing cycles, sectors, offline flow and prestige multiplier.
- Visible testing aid only: actions modify normal game state and persist through the usual save flow.

**Non-Goals:**
- No balance, combat or prestige formula changes.
- No save-format change, no new settings/statistics screen (roadmap 0.24.0).
- No protection against cheating in a dev build with the flag on (accepted; flag ships `false`).

## Decisions

### 1. Flag and values in `src/config.ts`
Add `export const DEBUG_MODE = true;` with a comment "Dev only: set to false before release", plus `DEBUG = { cycles: 100_000, sectors: 1_024, offlineSeconds: 600, prestigePoints: 10 }` next to `PRESTIGE`/`OFFLINE`. Alternative (build-time env flag) rejected: one visible constant is simpler to audit before release and matches the other balance values.
Note: when `true`, the code is bundled; with `false`, the UI section is never created and the Game methods are guarded no-ops (dead-ish code, but harmless and instantly reversible).

### 2. Dynamic DOM creation in `UI.ts`, no static markup
`index.html` gets no debug elements. `UI` creates the section with `document.createElement` and appends it to the existing `#system-panel` (after `#reboot-button`) only when `DEBUG_MODE` is on; element refs are nullable and never fetched with the throwing `byId()`. IDs: `debug-tools`, `debug-title`, `debug-cycles`, `debug-clear-cell`, `debug-bank`, `debug-offline`, `debug-chips`.
Alternative (static HTML + `hidden` toggling) rejected: elements would exist in the DOM in production and `byId()` would need defensive lookups everywhere.
Texts are set from `src/i18n.ts` (`debug.title/cycles/clearCell/bank/offline/chips`, EN+ES parity is type-enforced) in `applyLanguage()` — JS-created buttons do not use `data-i18n`.
Wiring mirrors `bindPrestige`: `bindDebug({ onCycles, onClearCell, onAdvanceBank, onOffline, onPrestigePoints })`. If the flag is off, `bindDebug` is a no-op in `main.ts` wiring too, so the callbacks are never reachable.
Style: `.debug-tools` separated block (`margin-top` + `border-top: 2px solid var(--border)`, like `.temporaries`), full-width `.debug-button`s, title styled like `.prestige-label`. Pixel-art tokens only (DESIGN.md).

### 3. Game actions guarded, silent where specified
All debug methods in `Game` start with `if (!DEBUG_MODE) return;` (defense in depth behind the missing UI):
- **+100K cycles**: direct `state.cycles += DEBUG.cycles` + `stateChanged`. Deliberately NOT `collect()`: no multiplier, no carry, no achievement counters.
- **Clear Cell**: `grid.forceClear(grid.remaining)`, then `completeCell()` + immediate `advanceSector()` — the normal sector-advance path (sound, temporary-pulse cleanup, auto-buy, tips) runs once, exactly like a real clear. No-op when finished.
- **+64 KB (silent)**: advance `DEBUG.sectors` completed sectors from the current one, clamped at `TOTAL_SECTORS`. Target math: completing N sectors from sector S lands on sector S+N with a fresh Cell (`bitsLeft = TOTAL_BITS - (S+N-1) * BITS_PER_SECTOR`, `grid.generate(S+N)`) — so from sector 1 it lands on 1025 with 64 KB cleared, unlocking Prestige (sector > 1024 / 64 KB rule). If the jump would complete the last sector (or pass it), clamp to finished: sector `TOTAL_SECTORS`, `bitsLeft = 0`, `grid.generate(TOTAL_SECTORS)` + `forceClear(remaining)` (like `applyOffline` finished), `finished = true`. `pendingAdvance = false`; temporary pulses filtered and pulses reset if the sector changed; `piercingPurchasedThisSector = 0`. NO `recordSector/recordBits/recordCycles`, NO `checkAchievements`, NO auto-buy, NO sound, NO cycle rewards — this silence is the confirmed testing semantics.

### 4. +10 BIOS Chips through the single owner
New `Prestige.addPoints(n)` (floor/clamp ≥ 0, like `load()`). `main.ts` handler: if flag off, nothing; else `prestige.addPoints(DEBUG.prestigePoints)`, `game.setPrestige(prestige.points, prestige.rebootCount)` (recomputes the multiplier and resets the fractional carry, same as a load), `refresh()`, `save()`. This keeps the three copies (Prestige instance, Game fields, save file) in sync — editing only `Game` would be overwritten by `main.save()` and lost on reload.

### 5. Simulate 10m offline reuses the real flow
In `main.ts`, same shape as `showOfflineIfDue()`: guards (started, not `offlinePending`, not finished), `calculateOffline(DEBUG.offlineSeconds, game.getOfflineInput())`; null or zero bits/cycles → do nothing (no modal, no pause — confirmed semantics). Otherwise `applyOffline(result)`, pause, `refresh()`, `ui.openOffline(result)`. COLLECT goes through the existing `bindOffline` handler (`finishOffline` → achievements toasts → resume → save), so `offlinePending` behaves exactly like a real offline return. The 600 s value passes the ≥60 s gate; the 8 h cap is irrelevant.

### 6. Tests without jsdom
- Game/Prestige: direct method tests with the existing fake canvas (sums, advance, +64 KB unlock + clamp/finished, `addPoints`).
- UI: with the auto-creating fake document, click tests assert the 5 callbacks fire; the flag-off case uses `vi.doMock` of `src/config.js` (spread `importOriginal`) + dynamic re-import, asserting no `debug-*` element is created and `bindDebug` wires nothing.

## Risks / Trade-offs

- Flag forgotten `true` at release → players see debug buttons and can inflate saves. Mitigation: loud comment in `config.ts`, note in README/AGENTS.md, changelog reminder; accepted dev-tooling risk.
- Silent +64 KB desyncs achievement counters from the sector. Mitigation: intended semantics (testing jump); counters catch up through normal play; no save corruption since sector/bitsLeft stay consistent.
- `setPrestige` resets the fractional cycle carry when adding chips. Mitigation: same behavior as loading a save; negligible in dev testing.
- UI flag-off test needs module mocking. Mitigation: `vi.doMock` with `importOriginal` keeps all other constants intact.
