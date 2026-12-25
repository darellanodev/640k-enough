## MODIFIED Requirements

### Requirement: Excavation world size and initial room
The Excavation mode SHALL represent a world of exactly 5,242,880 cells in a 2560 x 2048 grid and SHALL create an 8 x 6 excavated starting cave centered on (1280, 1024) for a new run.

#### Scenario: World allocation
- **WHEN** a new Excavation world is initialized
- **THEN** the world storage SHALL contain exactly 2560 * 2048 addressable cells

#### Scenario: Starting cave
- **WHEN** a new Excavation run starts
- **THEN** the centered 8 x 6 cave SHALL be excavated and SHALL contain zero active pulses
