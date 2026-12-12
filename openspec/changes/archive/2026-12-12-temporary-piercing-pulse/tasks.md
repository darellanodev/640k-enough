## 1. Config and types

- [x] 1.1 Update `src/config.ts`: remove permanent `piercingPulse` from `UPGRADES`; add temporary Piercing Pulse config (`basePrice: 400`, `growth: 1.35`, `sectorLimit: 3`); set `piercingPulseDamage.maxLevel` to 5; bump `SAVE.format` to 9.
- [x] 1.2 Update shared types (`src/types.ts` or local module types) as needed for temporary pulse metadata, temporary shop item state, and save fields (`autoBuyPiercing`).

## 2. Runtime and shop logic

- [x] 2.1 Update `src/Shop.ts`: add helpers for temporary Piercing Pulse price/limit/purchase and auto-buy flag state; keep permanent upgrade purchase/apply/load behavior unchanged except removed `piercingPulse`.
- [x] 2.2 Update `src/Game.ts`: spawn temporary Piercing Pulse on purchase with current piercing stats, track per-Cell temporary buys, remove temporary pulses on sector advance, run auto-buy (exactly 1) at new-Cell start when enabled and affordable.
- [x] 2.3 Update `src/Pulse.ts`/pulse creation path only as needed to mark/support temporary pulses while preserving existing movement/collision behavior.

## 3. UI and i18n

- [x] 3.1 Update `src/UI.ts` (and `index.html`/`src/style.css` only if needed) to render a `Temporaries` shop section with temporary Piercing Pulse buy control and Auto-buy toggle, matching existing pixel-art/DESIGN tokens.
- [x] 3.2 Update `src/i18n.ts` with English and Spanish keys for the Temporaries section, temporary Piercing Pulse labels/description, and Auto-buy label/state; keep file UTF-8 without BOM.
- [x] 3.3 Update `src/main.ts` wiring so UI actions call temporary purchase/auto-buy handlers and save/load includes the new state.

## 4. Save migration

- [x] 4.1 Update `src/Save.ts` to accept formats 1-9 and write format 9 including `autoBuyPiercing`.
- [x] 4.2 Implement migration for saves <= 8: refund exact geometric-sum cost for old permanent `piercingPulse` levels and remove the key; clamp `piercingPulseDamage` to 5 and refund exact geometric-sum cost for excess levels; default `autoBuyPiercing` to false.

## 5. Tests and verification

- [x] 5.1 Add/update Vitest tests for temporary Piercing Pulse purchase, per-Cell limit, and removal on sector advance.
- [x] 5.2 Add/update Vitest tests for Auto-buy buying exactly 1 on new Cell (enabled + enough Cycles, enabled + insufficient Cycles, disabled).
- [x] 5.3 Add/update Vitest tests confirming temporary pulses count for pulse-count achievements and Full Spec remains permanent-upgrades-only.
- [x] 5.4 Add/update Vitest tests for Save v8->v9 migration (refund/clamp/remove old key/default auto-buy) and backward-compatible loading of older formats.
- [x] 5.5 Run `pnpm typecheck`, `pnpm test:run`, and `pnpm build`; fix issues.

## 6. Docs and release metadata

- [x] 6.1 Update `README.md` changelog/feature notes for temporary Piercing Pulse, Temporaries/Auto-buy, `piercingDamage` cap, and save format 9.
- [x] 6.2 Update `DESIGN.md` only if a new Auto-buy/toggle visual pattern needs documenting.
- [x] 6.3 Bump version in `package.json` and `package-lock.json` with `npm version X.Y.Z --no-git-tag-version` (SemVer minor for this feature) and confirm in-game version comes from package metadata. (Do on delivery/version step.)