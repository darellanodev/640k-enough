## MODIFIED Requirements

### Requirement: Architecture card states

Each card SHALL show one of four states: Completed, Active, Ready (blinking when requirements are met and the cost is affordable) or Locked. A Locked card SHALL show the exact cleared-unit requirement and the single Cycle cost. The Cycle cost shown for the purchase SHALL be the same `unlockCost` used to make the tier available; no second Cycles threshold SHALL be shown.

#### Scenario: Completed and Active states

- **WHEN** the active tier is `cell`
- **THEN** the Bit card shows Completed and the Cell card shows Active

#### Scenario: Ready state blinks when affordable

- **WHEN** the next tier's requirements are met and the player has enough Cycles
- **THEN** that card shows Ready with a blinking animation

#### Scenario: Locked state shows exact requirements

- **WHEN** the next tier's requirements are not met or the player cannot afford it
- **THEN** that card shows Locked with the cleared-unit requirement and one Cycle cost
- **AND** no additional Cycles threshold is displayed
