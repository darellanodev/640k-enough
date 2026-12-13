## MODIFIED Requirements

### Requirement: Offline time tracking
The save SHALL store `lastSeenAt` as a millisecond timestamp and SHALL increase the save format to 12. While the page is visible, each save SHALL refresh `lastSeenAt`; while the page is hidden, saves SHALL keep the previous value so background autosaves do not erase offline time. Saves from formats 1-11, or saves without a valid timestamp, SHALL load with no offline gain.

#### Scenario: Visible save refreshes the timestamp
- **WHEN** the game saves while the page is visible
- **THEN** the stored `lastSeenAt` is the current time

#### Scenario: Hidden save keeps the timestamp
- **WHEN** the game saves because the page becomes hidden or is unloading
- **THEN** the stored `lastSeenAt` keeps the last visible time

#### Scenario: Old save without a timestamp
- **WHEN** a format 1-11 save is loaded
- **THEN** the run loads normally and no offline progress is granted

#### Scenario: Short absence
- **WHEN** the elapsed time since `lastSeenAt` is below `OFFLINE.minSeconds`
- **THEN** no offline progress is calculated and no summary modal is shown

### Requirement: Offline calculation
The system SHALL calculate offline progress with a pure, deterministic model that uses only permanent normal and explosive pulses, their current speed, damage and radius, and the sector health rules. The model SHALL apply `OFFLINE.efficiency`, SHALL stop adding time at `OFFLINE.maxHours`, and SHALL NOT depend on clicks, temporary pulses or piercing pulses. The model SHALL apply the Cycle multiplier supplied in `OfflineInput.cycleMultiplier` to the CPU Cycles earned, and it SHALL use a factor of 1 when the multiplier is absent or invalid.

#### Scenario: Normal absence
- **WHEN** the elapsed time is between `OFFLINE.minSeconds` and `OFFLINE.maxHours`
- **THEN** the result reports the elapsed time, the bits and sectors earned, and the CPU Cycles earned

#### Scenario: Long absence reaches the cap
- **WHEN** the elapsed time exceeds `OFFLINE.maxHours`
- **THEN** the result uses only `OFFLINE.maxHours` of progress and marks itself as capped

#### Scenario: Partial current sector
- **WHEN** the saved sector still has living bits
- **THEN** the calculation charges only the remaining health of that sector before moving to later sectors

#### Scenario: Armor and shields add time
- **WHEN** the sector range has protected bits or shield plates
- **THEN** the calculated cost includes their extra health and pin time, while the earned Cycles still follow the normal bit rewards

#### Scenario: Prestige multiplier applies to offline Cycles
- **WHEN** the offline input has a Cycle multiplier greater than 1
- **THEN** the reported CPU Cycles earned are multiplied by that factor and rounded down to an integer
- **AND** the bits and sectors reported are unchanged
