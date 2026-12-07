## 1. HUD value formatting

- [x] 1.1 Update `src/types.ts` and `src/Game.ts` to expose CURRENT BANK as a one-decimal percentage value (`bankPercent.toFixed(1) + '%'`) instead of `X.X / 64 KB`.
- [x] 1.2 Update `src/UI.ts` and `index.html` to render the CURRENT BANK percentage value (including initial placeholder).

## 2. Documentation and verification

- [x] 2.1 Update `DESIGN.md` CURRENT BANK examples/finished-state text to use percentage formatting while keeping RAM CLEARED in KB.
- [x] 2.2 Run `pnpm typecheck` and `pnpm test:run` and confirm both pass.
