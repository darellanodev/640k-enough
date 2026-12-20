## ADDED Requirements

### Requirement: Bank Pulse damage matches the finale description
The Bank Pulse Damage shop description SHALL match `BANK_ARCHITECTURE.damagePerLevel` in English and Spanish, and the finale rebalance SHALL preserve existing Bank upgrade `basePrice`, `maxLevel`, growth values and unlock rules.

#### Scenario: English description matches configured scaling
- **WHEN** the Bank Pulse Damage shop description is rendered in English
- **THEN** it shows the configured `BANK_ARCHITECTURE.damagePerLevel` damage increase

#### Scenario: Spanish description matches configured scaling
- **WHEN** the Bank Pulse Damage shop description is rendered in Spanish
- **THEN** it shows the configured `BANK_ARCHITECTURE.damagePerLevel` damage increase with Spanish number formatting

#### Scenario: Bank prices and caps stay unchanged
- **WHEN** the rebalanced Bank tier upgrades are inspected
- **THEN** the existing Bank upgrade prices, growth values and max levels remain unchanged
