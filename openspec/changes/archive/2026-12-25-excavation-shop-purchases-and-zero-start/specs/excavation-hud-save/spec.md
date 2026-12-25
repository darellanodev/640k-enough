## MODIFIED Requirements

### Requirement: Excavation HUD
The Excavation view SHALL show excavated bit count, liberated KB out of 640 KB,
percentage and CPU Cycles, plus controls to return to title and zoom/center the
camera. Bottom counter text SHALL not overlap bottom controls.

#### Scenario: HUD updates after excavation
- **WHEN** a cell is excavated
- **THEN** excavated bits, liberated KB, percentage and CPU Cycles SHALL reflect
  the in-memory run

### Requirement: Independent compact persistence
Excavation SHALL persist and restore its own compact independent run, validate
data, and include CPU Cycles, pulse state/types/count and applicable upgrade
levels.

#### Scenario: Shop save round trip
- **WHEN** a valid Excavation run is saved and loaded
- **THEN** cycles, pulse state/types/count and upgrade levels SHALL match the
  source run

#### Scenario: Legacy save
- **WHEN** a format 2 or format 3 Excavation save is loaded
- **THEN** supported counters SHALL remain loadable and missing shop fields SHALL
  receive safe defaults
