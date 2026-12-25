## MODIFIED Requirements

### Requirement: Pulse and manual mining
Excavation pulses SHALL collide and mine solid world cells and manual contour
mining SHALL award CPU Cycles and apply the configured manual click bonus/radius.

#### Scenario: Manual contour mining
- **WHEN** the player taps or clicks a visible solid contour cell
- **THEN** the cell SHALL be damaged/excavated by manual mining and SHALL award
  the configured 0/1 cycles plus applicable click bonus

#### Scenario: Architecture tab
- **WHEN** Excavation is active
- **THEN** the Classic Architecture tab SHALL be hidden or clearly marked as not
  applicable and SHALL not break sidebar layout
