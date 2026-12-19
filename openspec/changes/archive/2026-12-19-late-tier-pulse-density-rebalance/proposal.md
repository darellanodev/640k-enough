# Why

Chip and Bank extra pulses currently scale too quickly: their late-tier prices concentrate purchases near the base pulse, leaving only 2–3 active pulses on comfortable boards. The v0.30.0 combat changes are not fully represented in the balance simulator, so observed pacing cannot be trusted for tuning.

# What Changes

- Synchronize the balance simulator with real v0.30.0 combat, including tier pulse size damage, tier-scaled manual clicks, and segmented Chip/Bank quarter rewards.
- Reduce Chip and Bank extra-pulse prices and/or growth enough for normal human play to reach 5–8 total pulses in Chip and 4–7 in Bank.
- Rebalance Chip and Bank base/upgrade damage as needed while keeping Bit and Cell configurations unchanged.
- Update shop tests, balance documentation and the v0.31.0 project version metadata.

# Capabilities

### New Capabilities
- None.

### Modified Capabilities
- `balance-simulator`: its documented and executable simulation SHALL cover v0.30.0 combat and segmented rewards.
- `shop-economy`: late-tier extra-pulse pricing SHALL support the requested Chip and Bank pulse-density ranges.
- `architecture-tiers`: tier pulse combat SHALL remain consistent with rebased Chip and Bank damage values.

# Impact

Affected code and files include `scripts/simulate-balance.ts`, `src/config.ts`, `tests/Shop.test.ts`, `docs/balance-analysis.md`, `package.json`, `package-lock.json`, `README.md`, and OpenSpec balance/economy/tier specs. No runtime dependency changes are planned.
