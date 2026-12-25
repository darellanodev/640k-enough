# Excavation world and fog

## Purpose

Define the Excavation world representation, starting room and illuminated contour.

## Requirements

### Requirement: Excavation world size and initial room
The Excavation mode SHALL represent a world of exactly 5,242,880 cells in a 2560 x 2048 grid and SHALL create an 8 x 6 excavated starting cave centered on (1280, 1024) for a new run.

#### Scenario: World allocation
- **WHEN** a new Excavation world is initialized
- **THEN** the world storage SHALL contain exactly 2560 * 2048 addressable cells

#### Scenario: Starting cave
- **WHEN** a new Excavation run starts
- **THEN** the centered 8 x 6 cave SHALL be excavated and SHALL contain zero active pulses

### Requirement: Two-cell illuminated contour
The renderer SHALL keep unexcavated off-camera and non-visible space dark and SHALL render only excavated cells plus solid bit cells at Manhattan or Chebyshev distance no greater than 2 from any excavated cell within the camera viewport.

#### Scenario: Interior excavated cell
- **WHEN** an excavated cell is visible in the viewport
- **THEN** it SHALL be rendered and SHALL not belong to the fog area

#### Scenario: Solid contour
- **WHEN** a solid bit is within 2 cells of an excavated cell and is inside the viewport
- **THEN** its 0/1 glyph SHALL be eligible for rendering

#### Scenario: Outside contour
- **WHEN** a solid bit is farther than 2 cells from every excavated cell or is outside the viewport
- **THEN** it SHALL remain in fog and SHALL not be rendered
