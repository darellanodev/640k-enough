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
Excavation SHALL persist and restore its own compact independent run, validate
data, and include CPU Cycles, pulse state/types/count and applicable upgrade
levels.

#### Scenario: Save round trip
- **WHEN** a valid Excavation run is serialized and then loaded
- **THEN** the excavated state, supported run counters and validated pulse count SHALL match the source run

#### Scenario: Shop save round trip
- **WHEN** a valid Excavation run is saved and loaded
- **THEN** cycles, pulse state/types/count and upgrade levels SHALL match the
  source run

#### Scenario: Invalid save
- **WHEN** persisted data is malformed or fails validation
- **THEN** Excavation SHALL ignore it and SHALL continue safely with a new run

#### Scenario: Legacy save
- **WHEN** a format 2 or format 3 Excavation save is loaded
- **THEN** supported counters SHALL remain loadable and missing shop fields SHALL
  receive safe defaults
