# Excavation pulse spawn

## Purpose

Define active Excavation pulse spawning, rendering and persistence behavior.

## Requirements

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

### Requirement: Excavated pulse spawn
A newly spawned Excavation pulse SHALL use valid world coordinates in an excavated cell.

#### Scenario: Center is excavated
- **WHEN** the starting-room center is excavated
- **THEN** pulse spawn SHALL prefer coordinates at `(1280, 1024)`

#### Scenario: Center is unavailable
- **WHEN** the preferred center is not excavated
- **THEN** spawn SHALL use the nearest excavated cell within world bounds

### Requirement: Camera rendering
Every active Excavation pulse SHALL be transformed from world coordinates to canvas coordinates using camera position and zoom.

#### Scenario: Camera changes
- **WHEN** camera position or zoom changes
- **THEN** active pulses SHALL render at the corresponding camera-adjusted screen positions
