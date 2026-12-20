# shop-economy Specification

## Purpose
Shop pricing and level caps for 640K Enough: an agile opening funded by early achievements, capped upgrades staggered across the run, reachable Extra Pulse, and safe save loading when caps change.
## Requirements
### Requirement: Agile opening preserved

The first purchases SHALL stay cheap enough that achievements earned in the first minutes fund a dynamic opening. In particular, the first levels of Normal Pulse (`extraPulse`), Normal Speed, Normal Damage, Click Size, and Click Bonus SHALL remain at their low `basePrice` values (20, 80, 120, 100, and 60 respectively).

#### Scenario: First achievements buy the opening upgrades
- **WHEN** a new player earns the starting achievements (first bit, first byte, first Cell, and first pin)
- **THEN** they can afford at least the first level of every opening upgrade without grinding

### Requirement: Capped upgrades stretch across the run
Buying every finite-cap upgrade to its maximum SHALL cost between 10M and 14M Cycles in total. The cost SHALL be staggered so that General upgrades are the cheapest to finish, followed by Normal, then Blast, and finally Piercing.

#### Scenario: Total capped cost is in target range
- **WHEN** the total cost of all finite-cap upgrades is summed at their rebalanced prices
- **THEN** the sum is between 10,000,000 and 14,000,000 Cycles

#### Scenario: Per-type costs increase by group
- **WHEN** the same upgrade type (Speed or Size) is compared across Normal, Blast, and Piercing
- **THEN** the Normal total is below the Blast total, and the Blast total is below the Piercing total

### Requirement: Extra Pulse is reachable at level 49

Normal Pulse (`extraPulse`) SHALL keep `basePrice` 20 and `maxLevel` 49, and its `growth` SHALL remain about 1.22 so the full curve costs below 48M Cycles. All 49 levels SHALL be reachable within total run income (~48M Cycles), keeping the Overclocked achievement attainable.

#### Scenario: Full Extra Pulse curve fits total income
- **WHEN** the total cost of all 49 Extra Pulse levels is summed
- **THEN** it is below 48,000,000 Cycles

#### Scenario: Opening Extra Pulse prices stay low
- **WHEN** the first three Extra Pulse prices are computed
- **THEN** levels 1, 2 and 3 cost 20, 24 and 29 Cycles respectively

### Requirement: Late-tier extra-pulse density

Chip and Bank extra-pulse pricing SHALL allow normal gameplay to reach the target pulse-density ranges without changing Bit or Cell extra-pulse balance.

#### Scenario: Chip pulse density
- **WHEN** the realistic human profile is in Chip gameplay
- **THEN** it SHALL be able to purchase 5–8 total pulses, with 6–7 as the comfort target.

#### Scenario: Bank pulse density
- **WHEN** the realistic human profile is in Bank gameplay
- **THEN** it SHALL be able to purchase 4–7 total pulses, with 5–6 as the comfort target.

#### Scenario: Bit and Cell unchanged
- **WHEN** late-tier prices are rebased
- **THEN** Bit and Cell upgrade definitions SHALL remain unchanged.

### Requirement: Level caps match mechanics
Speed upgrades SHALL have `maxLevel` 15 and Click Bonus SHALL have `maxLevel` 20. Size upgrades SHALL keep `maxLevel` 6 because radius is capped at `PULSE.maxRadius` 12 (base radius 6, +1 per level). Piercing Pulse Damage SHALL keep `maxLevel` 5 because maximum bit health is 6.

#### Scenario: Speed and Click Bonus caps raised
- **WHEN** the rebalanced `UPGRADES` are inspected
- **THEN** Normal, Blast, and Piercing Speed each have `maxLevel` 15
- **AND** Click Bonus has `maxLevel` 20

#### Scenario: Size and Piercing Damage caps unchanged
- **WHEN** the rebalanced `UPGRADES` are inspected
- **THEN** every Size upgrade still has `maxLevel` 6
- **AND** Piercing Pulse Damage still has `maxLevel` 5

### Requirement: Piercing Damage is a mid-to-late goal, Normal and Blast Damage stay unlimited
Piercing Pulse Damage SHALL use `basePrice` about 1200 and growth about 2.4 with `maxLevel` 5. Normal Pulse Damage and Blast Pulse Damage SHALL keep no maximum level, as required by `pulse-power`.

#### Scenario: Piercing Damage curve is stretched
- **WHEN** the Piercing Pulse Damage prices are computed
- **THEN** its first price is about 1200 and its growth is about 2.4

#### Scenario: Normal and Blast Damage have no cap
- **WHEN** the rebalanced `UPGRADES` are inspected
- **THEN** Normal Pulse Damage and Blast Pulse Damage have no maximum level

### Requirement: Temporary Piercing Pulse stays a meaningful decision
The Temporary Piercing Pulse `basePrice` SHALL be between 800 and 1200 Cycles, keeping `growth` 1.35 and `sectorLimit` 3, so buying one remains a real decision in mid sectors (50-200) and late sectors (1000+).

#### Scenario: Temporary price is in target range
- **WHEN** `TEMPORARY_UPGRADES.piercingPulse` is inspected
- **THEN** its `basePrice` is between 800 and 1200 inclusive
- **AND** its `growth` is 1.35 and its `sectorLimit` is 3

### Requirement: Saves load safely when caps change
Loading any save format from 1 to 10 SHALL NOT fail when `maxLevel` values change. A saved level above a new `maxLevel` SHALL be clamped to the new maximum, and a saved level below a raised `maxLevel` SHALL be kept as saved. No save format bump is required.

#### Scenario: Saved level above a lowered cap is clamped
- **WHEN** a save with a level above the new `maxLevel` is loaded
- **THEN** the loaded level equals the new `maxLevel` and loading succeeds

#### Scenario: Saved level below a raised cap is kept
- **WHEN** a save with a level below the new `maxLevel` is loaded
- **THEN** the loaded level is unchanged and loading succeeds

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

