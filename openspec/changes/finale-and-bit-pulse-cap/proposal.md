# Why

The opening Bit tier can snowball: permanent Normal and Blast pulses can be stacked in the first Cells instead of growing with the 640 KB journey, so early Cells lose tension. Meanwhile the final Bank stretch feels too resistant: clearing the last Banks takes too long and a single Bank hit barely moves its 25% progress quarters, making the run to 640 KB drag instead of feeling agile.

# What Changes

- Add a Cell-driven Bit-tier pulse cap: Normal pulses start at a cap of 3 and gain +1 every 2 completed Cells; Blast pulses start at a cap of 1 and gain +1 every 4 completed Cells; temporary Piercing Pulses start at a per-Cell cap of 1 and gain +1 every 4 completed Cells, never above their absolute limits.
- Block Bit-tier pulse purchases at their current dynamic cap, show the cap and the next Cell that expands it in the Shop, and keep existing saved levels and pulses above a cap without deleting progress.
- Show a reusable top-left capacity-expanded notice below the Chip toast, queued in FIFO order when multiple expansions happen together, and only during active Bit-tier play.
- Raise Bank pulse damage and Bank damage scaling without changing prices, so hits visibly empty Bank quarters and the final Bank stretch becomes agile, then re-validate with the balance simulator.
- Align the Bank damage shop description with the final damage-per-level value, update tests, simulation docs and project version metadata.

# Capabilities

### New Capabilities
- `bit-pulse-cap`: dynamic Bit-tier pulse caps driven by completed Cells, server-side purchase blocking, shop cap display and save compatibility.
- `capacity-expanded-toast`: active-play notifications when completing a Cell raises a Bit-tier pulse cap.

### Modified Capabilities
- `shop-economy`: Bank Pulse damage scaling and its shop description SHALL match the rebalanced finale values while preserving existing prices and caps.
- `architecture-tiers`: the Bank architecture SHALL use less resistant pulse damage and damage-per-level values while keeping its prices, layout and unlock rules.
- `balance-simulator`: the executable and documented simulation SHALL mirror dynamic Bit-tier caps and the rebalanced Bank finale.

# Impact

Affected areas include `src/config.ts`, `src/Shop.ts`, `src/Game.ts`, `src/UI.ts`, `src/i18n.ts`, `src/types.ts`, `src/style.css`, `index.html`, `src/main.ts`, `scripts/simulate-balance.ts`, tests, `docs/balance-analysis.md`, `README.md` and the project version metadata for `0.35.0`. No new dependencies and no save format bump are planned.
