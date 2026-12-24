# Excavation HUD and save

## Purpose

Define Excavation HUD counters and independent persistence.

## Requirements

### Requirement: Excavation HUD
The Excavation view SHALL show excavated bit count, liberated KB out of 640 KB, percentage and CPU Cycles, plus controls to return to title and zoom/center the camera. The CPU Cycles value SHALL update immediately when Excavation awards cycles and SHALL remain synchronized with the in-memory balance.

#### Scenario: HUD updates after excavation
- **WHEN** a cell is excavated
- **THEN** excavated bits, liberated KB, percentage and CPU Cycles SHALL reflect the in-memory run

#### Scenario: HUD reflects restored cycles
- **WHEN** a valid Excavation save is loaded
- **THEN** the Excavation HUD SHALL show the restored validated CPU Cycles balance

### Requirement: Independent compact persistence
Excavation SHALL persist and restore its own run using a compact representation small enough for localStorage and SHALL validate data before use. CPU Cycles SHALL be included and restored without recalculation.

#### Scenario: Save round trip
- **WHEN** a valid Excavation run is serialized and then loaded
- **THEN** the excavated state, supported run counters and validated pulse count SHALL match the source run

#### Scenario: Invalid save
- **WHEN** persisted data is malformed or fails validation
- **THEN** Excavation SHALL ignore it and SHALL continue safely with a new run

#### Scenario: Legacy save
- **WHEN** a format 2 Excavation save is loaded
- **THEN** the run SHALL remain loadable and SHALL receive a safe default pulse count
