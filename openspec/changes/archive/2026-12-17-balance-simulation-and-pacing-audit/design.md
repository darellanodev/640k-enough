## Context

`640K Enough` simulates electric pulses bouncing inside a `960×600` canvas across four architectural scales (`Bit` → `Cell` → `Chip` → `Bank`) to clear `5,242,880` bits (`10,240` Cells). Version `0.28.3` updated balance constants in `src/config.ts` and fixed partial unit HP in `src/TierGrid.ts`, but `docs/balance-analysis.md` still reflects pre-`0.28.3` measurements alongside projected estimates.

## Goals / Non-Goals

**Goals:**
- Run a deterministic, physics-accurate simulation of `v0.28.3` with `dt = 0.05s` across multiple seeded runs.
- Measure both an optimal **Greedy Tier-Up** bot (`0.05s` check interval) and a **Realistic Human** profile (`20–25s` shop interval, varied upgrades, early `Bit` clicking and short tier-entry bursts).
- Compare `0`-Reboot runs against `1`-Reboot runs at `64 KB`, `128 KB`, `192 KB`, and `256 KB` for both profiles.
- Update `docs/balance-analysis.md` with exact timings, bottleneck diagnostics toward `v1.0.0`, and the command to re-run `scripts/simulate-balance.ts`.

**Non-Goals:**
- Modifying any file in `src/`, `tests/`, or `package.json`.
- Adding any new npm dependency.
- Changing any game balance constants in this change.

## Decisions

1. **Direct TypeScript execution via Node.js v24 (`node scripts/simulate-balance.ts`)**
   - *Rationale*: Node `v24.2.0` natively strips TypeScript types, and `src/config.ts` has zero imports. The script can import `src/config.ts` directly and read `src/data/patterns.json` via `node:fs` without touching `package.json` or `tsconfig.json`.
   - *Alternative considered*: Using `vitest` or `esbuild` via Vite; unnecessary overhead when `node scripts/simulate-balance.ts` runs directly.

2. **Headless mirror of `Pulse`, `Grid`, `TierGrid`, `Shop`, `Prestige`, and `Achievements`**
   - *Rationale*: `Grid.ts` and `TierGrid.ts` create `<canvas>` elements (`document.createElement('canvas')`), which fail in plain Node without DOM mocks, and `Game.ts` couples to canvas/ResizeObserver. Mirroring the exact physics, collision, shield, reward, shop, achievement, and prestige formulas in `scripts/simulate-balance.ts` while importing all balance numbers from `src/config.ts` keeps the simulation fast, deterministic, and dependency-free.
   - *Alternative considered*: Running inside Vitest with JSDOM/canvas fakes; slower for multi-hour simulated runs across 5 seeds × 10 scenarios.

3. **Two distinct player profiles**
   - **Greedy Tier-Up**: Evaluates every `0.05s`, buys the highest `ΔDPS / price` upgrade in the active tier until `minChipsCleared` / `minBanksCleared` is met, then saves 100% of Cycles for `unlockCost`. In `Bank`, buys upgrades whose estimated cycle payback fits before `640 KB`.
   - **Realistic Human**: Evaluates every `22s` (within the `15–30s` range), buys varied affordable upgrades in the active tier (pulse count, damage, speed, size, `explosivePulse`, plus early `clickSize`/`clickBonus`) up to a comfortable tier cap before saving for `unlockCost`. Clicks at `~2.5 clicks/s` during the first `2.5 min` in `Bit`, and in `~1.5 clicks/s` bursts for `12s` upon entering `Cell`, `Chip`, and `Bank`.

## Risks / Trade-offs

- [Headless simulation diverges from `Game.ts` if future refactors change physics] → Keep `scripts/simulate-balance.ts` importing all constants from `src/config.ts` and document its assumptions in `docs/balance-analysis.md`.
- [Human heuristic is one plausible playstyle among many] → Clearly document the exact click cadence, shop interval, and upgrade cap parameters in `docs/balance-analysis.md`.
