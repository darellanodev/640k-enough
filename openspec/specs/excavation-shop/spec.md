# Excavation shop

## Purpose

Define the independent Excavation shop for pulse purchases and applicable upgrades.

## Requirements

### Requirement: Excavation independent shop
Excavation SHALL provide an independent shop for applicable Normal, Blast and
Piercing pulse purchases and upgrades, plus Click Size and Click Bonus.

#### Scenario: Affordable purchase
- **WHEN** an Excavation shop item is affordable and within its cap
- **THEN** the purchase SHALL spend its price, increase the item level and
  update the next price

#### Scenario: Unaffordable purchase
- **WHEN** an Excavation shop item is unaffordable or capped
- **THEN** its control SHALL remain disabled and no state SHALL change

#### Scenario: Pulse purchase
- **WHEN** the player purchases a pulse item
- **THEN** a pulse of the selected type SHALL spawn in an excavated cave cell
  and the pulse state SHALL be persisted
