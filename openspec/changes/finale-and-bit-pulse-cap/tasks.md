## 1. Dynamic Bit pulse caps

- [x] 1.1 Add pure cap helpers and constants in `src/config.ts` for normal, special and temporary Piercing pulse limits derived from cleared Cells, including effective maxima and next expansion Cell numbers.
- [x] 1.2 Derive cleared Cells in `Shop` and `Game` from state without changing `SAVE.format`, and enforce Bit-tier caps in `Shop.buy`, `Game.canBuyTemporaryPiercing` and `Game.buyTemporaryPiercing` while keeping existing levels and pulses from old saves.
- [x] 1.3 Expose cap state (`cap`, `capBlocked`, `nextCapCell`, effective limit and maxima) in `ShopItem` and `TemporaryPiercingItem` for Bit-tier normal, Blast and Piercing upgrades.
- [x] 1.4 Add EN/ES shop cap labels and update `bankPulseDamage` description to match the final Bank damage-per-level value; render blocked items disabled with the current level, cap and next Cell.

## 2. Capacity-expanded toast

- [x] 2.1 Add `CapacityExpandedEvent` and an optional `onCapacityExpanded` callback on `Game`, emitted only during active Bit gameplay when completing a Cell raises a cap (normal before special when both rise).
- [x] 2.2 Add `CAPACITY_TOAST` configuration, reusable toast markup and retro styles, placing the card below a visible Chip toast and queueing notices FIFO without covering Chip, Bank or achievement toasts.
- [x] 2.3 Wire the callback in `main.ts`, add EN/ES toast strings, refresh visible notices on language change, respect reduced motion, and keep the toast silent.

## 3. Bank finale rebalance

- [x] 3.1 Tune only `BANK_ARCHITECTURE.pulse.damage` and `BANK_ARCHITECTURE.damagePerLevel`, keeping Cell and Chip configurations and all prices unchanged.
- [x] 3.2 Verify per-hit progress advances the four quarters visibly and iterate with the simulator until the human Bank stretch is about 6-9 minutes, the greedy Bank stretch stays above about 2.5-3 minutes and earlier tiers remain balanced.

## 4. Simulation and documentation

- [x] 4.1 Update `scripts/simulate-balance.ts` to mirror dynamic Bit-tier caps for greedy and human purchases and report the v0.35.0 results; run it and record final timings.
- [x] 4.2 Update `docs/balance-analysis.md`, `README.md` changelog and roadmap, and relevant architecture notes in `AGENTS.md` for caps, toast and final balance values.

## 5. Tests, version and verification

- [x] 5.1 Add or update tests for cap formulas, bounds, server-side blocking, legacy saves, cap display, temporary Piercing limits, toast events, ordering, queue, offsets, languages and no-event paths.
- [x] 5.2 Update config, economy and shop tests for the final Bank values and dynamic cap behavior.
- [x] 5.3 Bump the version to `0.35.0` with `npm version 0.35.0 --no-git-tag-version` and update lock/version references as required.
- [x] 5.4 Run `pnpm typecheck`, `pnpm test:run`, `pnpm build` and `openspec validate`, then fix any failures.
