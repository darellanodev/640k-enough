## Context

The HUD was recently redesigned to five scale-ordered cards: CURRENT CHIP, CURRENT BANK, LOCATION, RAM CLEARED, CPU CYCLES. CURRENT CHIP shows percentage (`X.X%`) and CURRENT BANK currently shows kilobytes (`X.X / 64 KB`). Both cards already compute continuous destroyed-bit progress (`chipPercent`, `bankPercent`) in `Game.getState()` and render a green progress bar. RAM CLEARED is the global kilobyte counter (`X.X / 640 KB`).

## Goals / Non-Goals

**Goals:**
- Make CURRENT BANK use the same main-value format as CURRENT CHIP: one-decimal percentage.
- Keep KB units exclusive to RAM CLEARED.
- Keep the change small and consistent across state, markup, UI wiring, design doc, and spec.

**Non-Goals:**
- No change to progress-bar math, colors, layout order, responsive behavior, map/location behavior, or save format.
- No new HUD cards or gameplay mechanics.

## Decisions

- Format CURRENT BANK from `bankPercent` (`bankPercent.toFixed(1) + '%'`) instead of `bankKb`.
  - Rationale: `bankPercent` already exists and drives the bar; this removes duplicated unit formatting and matches CURRENT CHIP.
  - Alternative considered: keep `bankProgressText` name and only change its content. Rejected for clarity only if touched broadly; acceptable as a minimal option. Preferred: rename to `bankPercentText` for symmetry with `chipPercentText` and update the small set of references (`types.ts`, `Game.ts`, `UI.ts`, initial HTML text).
- Remove the now-unused `bankKb` calculation from `Game.getState()`.
  - Rationale: avoids dead code and keeps formatting source-of-truth obvious.
- Keep LOCATION/RAM CLEARED/CPU CYCLES behavior untouched.
  - Rationale: request is limited to CURRENT BANK main text.

## Risks / Trade-offs

- [Spec/doc drift] CURRENT BANK behavior is documented in `DESIGN.md` and `openspec/specs/hud-memory-hierarchy/spec.md` -> Mitigation: update `DESIGN.md` and include a delta spec for `hud-memory-hierarchy`.
- [Missed rename reference] Renaming `bankProgressText` could leave a stale reference -> Mitigation: update all known references (`types.ts`, `Game.ts`, `UI.ts`, `index.html`) and run `pnpm typecheck`.
- [User expectation about KB detail] Some users may liked KB at bank scale -> Mitigation: RAM CLEARED still shows KB; bank bar remains; change is explicitly requested.
