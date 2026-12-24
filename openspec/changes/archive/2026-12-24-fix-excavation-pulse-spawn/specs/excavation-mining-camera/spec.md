## MODIFIED Requirements

### Requirement: Pulse and manual mining
Excavation pulses SHALL collide with and damage solid world cells, excavate cells when their health reaches zero, award CPU Cycles, emit particles and play retro sound; visible contour cells SHALL also be damageable by primary pointer/touch input.

#### Scenario: Pulse breaks a solid cell
- **WHEN** any active pulse damages a solid cell to zero health
- **THEN** the cell SHALL become excavated and the run SHALL receive the associated CPU Cycles

#### Scenario: Multiple pulses
- **WHEN** multiple pulses are active
- **THEN** each pulse SHALL participate in collision and mining independently

#### Scenario: Manual contour mining
- **WHEN** the player taps or clicks a visible solid contour cell without exceeding the drag threshold
- **THEN** that cell SHALL receive manual damage and SHALL be excavated if health reaches zero
