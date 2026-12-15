## MODIFIED Requirements

### Requirement: Offline calculation
The system SHALL calculate offline progress with a pure, deterministic model that uses only permanent normal and explosive pulses, their current speed, damage and radius, and the sector health rules. The model SHALL apply `OFFLINE.efficiency`, SHALL stop adding time at `OFFLINE.maxHours`, and SHALL NOT depend on clicks, temporary pulses or piercing pulses. The hit rate SHALL be calibrated so one base Normal pulse produces about 0.80 raw hits per second. With the default efficiency of 0.65, 60 seconds SHALL yield about 30-35 bits and 600 seconds SHALL yield about 310 bits, never multiple complete Cells. The model SHALL apply the Cycle multiplier supplied in `OfflineInput.cycleMultiplier` to the CPU Cycles earned, and it SHALL use a factor of 1 when the multiplier is absent or invalid.

#### Scenario: Normal absence
- **WHEN** the elapsed time is between `OFFLINE.minSeconds` and `OFFLINE.maxHours`
- **THEN** the result reports the elapsed time, the bits and sectors earned, and the CPU Cycles earned

#### Scenario: Calibrated base pulse
- **WHEN** one base Normal pulse is active for 60 seconds with the default efficiency
- **THEN** the result clears about 30-35 bits and earns about 60-65 CPU Cycles

#### Scenario: Ten-minute absence
- **WHEN** one base Normal pulse is active for 600 seconds with the default efficiency
- **THEN** the result clears about 310 bits, stays below one complete Cell, and reports no cleared sectors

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

## ADDED Requirements

### Requirement: Offline double-count guard
Applying an offline result SHALL immediately persist the updated run with `lastSeenAt` set to the current time. Activating COLLECT SHALL also persist the updated run with a refreshed `lastSeenAt`. While an offline summary is pending, unloading the page SHALL refresh `lastSeenAt` so hidden or unloaded saves cannot cause the same offline interval to be granted again.

#### Scenario: Applying offline progress saves a fresh timestamp
- **WHEN** an offline result is applied and the summary opens
- **THEN** the applied bits and Cycles are saved with a fresh `lastSeenAt`
- **AND** reloading before COLLECT grants no offline progress for the same period

#### Scenario: Collect saves a fresh timestamp
- **WHEN** the player activates COLLECT
- **THEN** the updated run is saved with a refreshed `lastSeenAt`
- **AND** reloading after COLLECT grants no offline progress for the same period

#### Scenario: Unload while the summary is pending
- **WHEN** the page unloads while the offline summary is still waiting for COLLECT
- **THEN** the saved `lastSeenAt` is refreshed
- **AND** reloading grants no additional offline progress for the time the summary was open
