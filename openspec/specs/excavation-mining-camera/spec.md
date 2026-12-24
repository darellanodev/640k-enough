# Excavation mining and camera

## Purpose

Define Excavation mining interactions and camera navigation.

## Requirements

### Requirement: Pulse and manual mining
Excavation pulses SHALL collide with and damage solid world cells, excavate cells when their health reaches zero, award CPU Cycles, emit particles and play retro sound; visible contour cells SHALL also be damageable by primary pointer/touch input. A destroyed visible `0` bit SHALL award 1 CPU Cycle and a destroyed visible `1` bit SHALL award 3 CPU Cycles.

#### Scenario: Pulse breaks a solid cell
- **WHEN** any active pulse damages a solid cell to zero health
- **THEN** the cell SHALL become excavated and the run SHALL receive the associated CPU Cycles

#### Scenario: Multiple pulses
- **WHEN** multiple pulses are active
- **THEN** each pulse SHALL participate in collision and mining independently

#### Scenario: Manual contour mining
- **WHEN** the player taps or clicks a visible solid contour cell without exceeding the drag threshold
- **THEN** that cell SHALL receive manual damage and SHALL be excavated if health reaches zero, with the same 0/1 reward rules as pulse mining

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
