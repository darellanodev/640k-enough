## MODIFIED Requirements

### Requirement: Tier pulse combat
Each tier SHALL have its own pulse type and stats from `src/config.ts`. Pulses SHALL damage the current tier's units using their tier damage and carry leftover power across unit hits. A unit's health SHALL equal the combined health of its child units. Bank Architecture SHALL use a tuned `pulse.damage` and `damagePerLevel` for the finale so base Bank hits visibly advance the Bank's 25% progress quarters, while Bank prices, layout, unlock rules and combat formulas stay unchanged.

#### Scenario: Chip Pulse damages a Chip
- **WHEN** a Chip Pulse hits a living Chip
- **THEN** the Chip loses health equal to the pulse damage
- **AND** leftover power carries to the next unit hit

#### Scenario: Bank Pulse damages a Bank
- **WHEN** a Bank Pulse hits a living Bank
- **THEN** the Bank loses health equal to the pulse damage

#### Scenario: Bank hits visibly advance quarters
- **WHEN** a base Bank Pulse hits a living Bank
- **THEN** the Bank's emptied-quarter progress visibly advances according to its remaining health

#### Scenario: Late-tier rebalance preserves combat formulas
- **WHEN** Chip or Bank base damage or damage upgrades are rebased
- **THEN** runtime size damage, tier manual-click damage and pulse hit formulas SHALL remain unchanged.

#### Scenario: Bank finale is agile for the human profile
- **WHEN** the balance simulator runs the realistic human profile from Bank Architecture to 640 KB
- **THEN** the Bank stretch completes in about 6-9 minutes and the greedy bot remains above about 2.5-3 minutes
