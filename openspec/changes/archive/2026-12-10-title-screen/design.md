## Context

`main.ts` currently loads any save, builds achievements, then either starts the game or opens the System Intro. The title screen takes over that decision so the player makes an explicit choice first. The run save (`640k-enough-save`) is the same data the Reset button erases, so historical progress must live under a separate key. Visual rules come from `DESIGN.md`: flat pixel UI, hard offset shadows, no blur, VT323 font, colors only from tokens.

## Goals / Non-Goals

**Goals:**
- Centered title overlay on launch; gameplay stopped while it is visible.
- Resume a saved run directly from CONTINUE GAME without the System Intro.
- Start a fresh run through the System Intro from NEW GAME.
- Persist a best record independently of the run save.
- Cover the new UI in `DESIGN.md` and the roadmap/changelog in `README.md`.

**Non-Goals:**
- No new gameplay, balance, or upgrade changes.
- No new dependencies, frameworks, or engines.
- Not a separate HTML page; it is a `<dialog>` overlay in the existing SPA.

## Decisions

### Native `<dialog>` owned by `UI.ts`
Reuse the existing `.intro`/`.memory-map` overlay pattern so DOM stays in `UI.ts`. Alternatives: a separate page would break the single-page flow, and building DOM inline in `main.ts` would violate the HTML-only-in-`UI.ts` rule.

### Defer save load until the player chooses
At startup, read the save only to know whether a valid run exists; keep the live game/shop fresh (sector 1). CONTINUE loads the save + shops + achievements, closes the overlay, then starts. NEW GAME calls `deleteSave()` (state is already fresh), opens the System Intro, and starts on START SYSTEM. Alternatives: reloading the page loses path control, and adding `Game.reset()` is too much surface for this feature.

### Best record under its own key
Store `{ bestRamKb, bestSector, bestLocation }` under `RECORD.key = '640k-enough-record'` with `readRecord`/`writeRecord` in `Save.ts`. A pure `updateBestRecord(current, next)` returns the improved record or null. `deleteSave` never touches this key, so Reset and NEW GAME preserve it.

### Record metric from numeric progress
Expose a numeric `ramKb` on the HUD state (`types.ts` + `Game.getState()`), compare on each save tick and on `pagehide`, and only overwrite when the new value is strictly greater. Progress is monotonic within a run, so strict `>` prevents jitter from lowering the record.

### Styling within existing tokens
Reuse `:root` tokens; primary button uses the accent tint `rgba(16,185,129,.12)`; logo uses `image-rendering: pixelated`; add a `--star` token for `#F2CC60`; no blur (hard offset shadows only).

### Missing-logo fallback
Render the image inside a fixed 64x64 frame with a monogram "DA" underneath. On image `error`, hide the broken image and show the monogram so the layout stays intact.

## Risks / Trade-offs

- Deferred load changes startup order → keep `refresh()`/achievements working for the fresh state and rebuild achievements after CONTINUE.
- NEW GAME in-button confirm could double-fire → reuse the `RESET_CONFIRM_MS` timestamp pattern from `bindReset`.
- Numeric progress jitter could lower the record → strict `>` on a monotonic value.
- Logo file absent today → monogram fallback keeps the footer clean.

## Migration Plan

1. Add `TITLE`/`RECORD` constants and `BestRecord` read/write/update in `Save.ts`; expose numeric `ramKb` on the HUD state.
2. Add the `<dialog id="title-screen">` markup and `.title-screen` styles.
3. Add `UI.ts` title methods and wire the startup gating and record updates in `main.ts`.
4. Delete `title-screen-tmp.html`; update `DESIGN.md` and `README.md`.
5. Bump to `0.15.0`; run `npm run typecheck` and `npm test`.

## Open Questions

- Should NEW GAME erase achievements? Default: yes (they live in the run save); the best record survives.
