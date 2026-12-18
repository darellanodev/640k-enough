## MODIFIED Requirements

### Requirement: Agile opening preserved

The first purchases SHALL stay cheap enough that achievements earned in the first minutes fund a dynamic opening. In particular, the first levels of Normal Pulse (`extraPulse`), Normal Speed, Normal Damage, Click Size, and Click Bonus SHALL remain at their low `basePrice` values (20, 80, 120, 100, and 60 respectively).

#### Scenario: First achievements buy the opening upgrades
- **WHEN** a new player earns the starting achievements (first bit, first byte, first Cell, and first pin)
- **THEN** they can afford at least the first level of every opening upgrade without grinding

### Requirement: Extra Pulse is reachable at level 49

Normal Pulse (`extraPulse`) SHALL keep `basePrice` 20 and `maxLevel` 49, and its `growth` SHALL remain about 1.22 so the full curve costs below 48M Cycles. All 49 levels SHALL be reachable within total run income (~48M Cycles), keeping the Overclocked achievement attainable.

#### Scenario: Full Extra Pulse curve fits total income
- **WHEN** the total cost of all 49 Extra Pulse levels is summed
- **THEN** it is below 48,000,000 Cycles

#### Scenario: Opening Extra Pulse prices stay low
- **WHEN** the first three Extra Pulse prices are computed
- **THEN** levels 1, 2 and 3 cost 20, 24 and 29 Cycles respectively
