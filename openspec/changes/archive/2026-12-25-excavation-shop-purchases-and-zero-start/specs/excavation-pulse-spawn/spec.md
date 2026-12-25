## MODIFIED Requirements

### Requirement: Active Excavation pulses
Excavation SHALL maintain all pulses in an active collection and SHALL update,
collide and render each pulse. The collection SHALL support an empty state.

#### Scenario: Pulse is added
- **WHEN** Excavation receives a request to add a pulse
- **THEN** the active pulse collection SHALL increase immediately and the new pulse SHALL be simulated and rendered

#### Scenario: Zero-pulse start
- **WHEN** a new Excavation run starts
- **THEN** the active pulse collection SHALL be empty until the player purchases or otherwise adds a pulse

#### Scenario: Multiple pulses update
- **WHEN** `update(dt)` is executed with multiple active pulses
- **THEN** each active pulse SHALL advance according to delta time
