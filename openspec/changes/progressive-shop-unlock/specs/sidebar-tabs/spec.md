## MODIFIED Requirements

### Requirement: Shop tab keeps the existing upgrade experience
The Shop tab SHALL render the existing upgrade list with each upgrade's name, description, price, level, and disabled state, and it SHALL show only upgrades whose group is unlocked. When a group is locked, both its group heading and its rows SHALL be hidden.

#### Scenario: Rendering shop upgrades
- **WHEN** the Shop tab is visible
- **THEN** every upgrade returned by the Shop is listed
- **AND** each item shows its price in CPU Cycles and its current level
- **AND** items that are unaffordable or maxed are disabled
- **AND** upgrades in a locked group are not listed and their group heading is not shown

#### Scenario: Newly unlocked group appears
- **WHEN** a purchase unlocks the Blast or Piercing group
- **THEN** the Shop shows that group's heading and rows without reloading the page

#### Scenario: Buying an upgrade
- **WHEN** the player activates an affordable upgrade button
- **THEN** the purchase is attempted through the existing Shop flow
- **AND** the refreshed price, level, and disabled state are shown
