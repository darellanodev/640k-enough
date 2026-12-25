# Excavation mining and camera

## Purpose

Define Excavation mining interactions and camera navigation.

## Requirements

### Requirement: Pulse and manual mining
Excavation pulses SHALL collide and mine solid world cells and manual contour
mining SHALL award CPU Cycles and apply the configured manual click bonus/radius.

#### Scenario: Pulse breaks a solid cell
- **WHEN** any active pulse damages a solid cell to zero health
- **THEN** the cell SHALL become excavated and the run SHALL receive the associated CPU Cycles

#### Scenario: Multiple pulses
- **WHEN** multiple pulses are active
- **THEN** each pulse SHALL participate in collision and mining independently

#### Scenario: Manual contour mining
- **WHEN** the player taps or clicks a visible solid contour cell
- **THEN** the cell SHALL be damaged/excavated by manual mining and SHALL award
  the configured 0/1 cycles plus applicable click bonus

#### Scenario: Architecture tab
- **WHEN** Excavation is active
- **THEN** the Classic Architecture tab SHALL be hidden or clearly marked as not
  applicable and SHALL not break sidebar layout

### Requirement: Camera navigation
The Excavation camera SHALL support bounded zoom and pan, mouse/touch drag panning and explicit centering on the starting/world center.

#### Scenario: Wheel zoom
- **WHEN** the player uses the mouse wheel over the canvas
- **THEN** zoom SHALL change within the configured near/far bounds around the pointer

#### Scenario: Drag pan
- **WHEN** a primary pointer moves farther than approximately 6 pixels
- **THEN** the camera SHALL pan and SHALL not mine a bit from that gesture

#### Scenario: Center camera
- **WHEN** the player activates CENTER
- **THEN** the camera SHALL move to the configured starting/world center
