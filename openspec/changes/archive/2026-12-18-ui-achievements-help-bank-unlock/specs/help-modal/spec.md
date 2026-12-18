## MODIFIED Requirements

### Requirement: Help modal content explains the essentials

The Help modal SHALL present short, scannable instructions covering the objective, bits and shields, pulses and clicks, architecture tiers, offline progress and Reboot, and where to find the RAM Map and achievements. All text SHALL come from the translation catalog.

#### Scenario: Core rules are listed

- **WHEN** the Help modal is open
- **THEN** it states that the goal is to clear 640 KB in 10,240 cells
- **AND** it explains `0` bits, `1` bits, protected bits and breaking shield Pins
- **AND** it describes Normal, Blast and Piercing pulses and manual clicks
- **AND** it explains that moving up the architecture layers Bit -> Cell -> Chip -> Bank breaks larger blocks and pays far more Cycles
- **AND** it mentions offline progress and the permanent Reboot multiplier

#### Scenario: Map and achievements are referenced

- **WHEN** the Help modal is open
- **THEN** it mentions that the LOCATION card opens the 640 KB RAM Map
- **AND** it mentions that achievements are in the sidebar
