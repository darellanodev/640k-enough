## MODIFIED Requirements

### Requirement: Independent compact persistence
Excavation SHALL persist and restore its own run using a compact representation small enough for localStorage and SHALL validate data before use.

#### Scenario: Save round trip
- **WHEN** a valid Excavation run is serialized and then loaded
- **THEN** the excavated state, supported run counters and validated pulse count SHALL match the source run

#### Scenario: Invalid save
- **WHEN** persisted data is malformed or fails validation
- **THEN** Excavation SHALL ignore it and SHALL continue safely with a new run

#### Scenario: Legacy save
- **WHEN** a format 2 Excavation save is loaded
- **THEN** the run SHALL remain loadable and SHALL receive a safe default pulse count
