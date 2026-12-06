## Context

640K Enough has a stable retro terminal / memory aesthetic implemented across `index.html`, `src/style.css`, `src/config.js`, and canvas classes (`Game`, `Grid`, `BitBlock`, `Pulse`, `Effects`, `MemoryMap`, `PixelArt`). The rules are consistent in code but undocumented, which makes future UI work easy to drift.

## Goals / Non-Goals

**Goals:**
- Produce a root `DESIGN.md` that accurately documents the current visual system.
- Make tokens and rules explicit (colors, typography, component states, layout, spacing, pixel/canvas rules).
- Keep the guide grounded in real code values, not aspirational redesign.

**Non-Goals:**
- No UI redesign, refactor, or behavior change.
- No new runtime tokens/CSS variables beyond documenting existing ones.
- No dependency, build, or save-format changes.

## Decisions

- **Document the current system, not a new one.** Rationale: the request asks for a strict coherence guide; inventing new patterns would create mismatch. Alternative considered: propose a refreshed design system, rejected as out of scope.
- **Single root `DESIGN.md`.** Rationale: easy to discover and matches the request. Alternative: docs/ folder, rejected because the user asked for a root file.
- **Use concrete values from code.** Rationale: hex codes, px sizes, and component states must be copy-safe. Alternative: descriptive-only guide, rejected as ambiguous.
- **Cover both DOM UI and canvas visuals.** Rationale: the game look depends on both (`style.css` and `config.js`/canvas drawing). Alternative: CSS-only doc, rejected because it would miss pulses/bits/map states.

## Risks / Trade-offs

- [Guide drifts from code] → Treat `DESIGN.md` as required update when visual tokens/components change; keep it aligned with `config.js`/`style.css`.
- [Overly strict guide blocks needed evolution] → Document current rules as default; future intentional changes should update the guide in the same change.
- [Literal values duplicate source of truth] → Accept small duplication for clarity; point back to `src/config.js` and `src/style.css` as implementation sources.
