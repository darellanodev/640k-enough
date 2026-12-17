# offline-progress

## MODIFIED Requirements

### Requirement: Offline calculation
The system SHALL calculate offline progress with a pure, deterministic model that uses the active architecture tier's pulses and unit health rules. In the `bit` tier it SHALL use only permanent normal and explosive pulses, their current speed, damage and radius, and the sector health rules; in the `cell`, `chip` and `bank` tiers it SHALL use the active tier's pulse count and stats with the health of that tier's units (Cells, Chips or Banks), including protected health and shields where the tier has shields. The model SHALL apply `OFFLINE.efficiency`, SHALL stop adding time at `OFFLINE.maxHours`, and SHALL NOT depend on clicks, temporary pulses or piercing pulses. For the base bit tier the hit rate SHALL be calibrated so one base Normal pulse produces about 0.80 raw hits per second; with the default efficiency of 0.65, 60 seconds SHALL yield about 30-35 bits and 600 seconds SHALL yield about 310 bits, never multiple complete Cells. The model SHALL apply the Cycle multiplier supplied in `OfflineInput.cycleMultiplier` to the CPU Cycles earned, and it SHALL use a factor of 1 when the multiplier is absent or invalid.

#### Scenario: Calibrated base pulse
- **WHEN** one base Normal pulse is active in the bit tier for 60 seconds with the default efficiency
- **THEN** the result clears about 30-35 bits and earns about 60-65 CPU Cycles

#### Scenario: Ten-minute absence
- **WHEN** one base Normal pulse is active in the bit tier for 600 seconds with the default efficiency
- **THEN** the result clears about 310 bits, stays below one complete Cell, and reports no cleared sectors

#### Scenario: Normal absence
- **WHEN** the elapsed time is between `OFFLINE.minSeconds` and `OFFLINE.maxHours`
- **THEN** the result reports the elapsed time, the bits and sectors earned, and the CPU Cycles earned

#### Scenario: Long absence reaches the cap
- **WHEN** the elapsed time exceeds `OFFLINE.maxHours`
- **THEN** the result uses only `OFFLINE.maxHours` of progress and marks itself as capped

#### Scenario: Partial current unit
- **WHEN** the saved run still has a partially damaged current unit in the active tier
- **THEN** the calculation charges only the remaining health of that unit before moving to later units

#### Scenario: Armor and shields add time
- **WHEN** the range has protected bits or shield plates
- **THEN** the calculated cost includes their extra health and pin time, while the earned Cycles still follow the normal rewards

#### Scenario: Tier pulse model
- **WHEN** the offline input is from the `cell`, `chip` or `bank` tier
- **THEN** the model uses that tier's pulse count and stats and that tier's unit health

#### Scenario: Prestige multiplier applies to offline Cycles
- **WHEN** the offline input has a Cycle multiplier greater than 1
- **THEN** the reported CPU Cycles earned are multiplied by that factor and rounded down to an integer
- **AND** the bits and sectors reported are unchanged

### Requirement: Offline application
Applying an offline result SHALL advance the run through the active tier's units (Cells, Chips or Banks), destroy the requested progress in scan order, add the earned CPU Cycles, and clamp progress at `TOTAL_BITS` and sector 10,240. It SHALL NOT play sounds, spawn effects, call sector auto-buy, spend CPU Cycles on temporary pulses, or depend on `autoBuyPiercing`.

#### Scenario: Partial unit progress
- **WHEN** an offline result destroys less than the current unit has left
- **THEN** the earliest living progress in scan order is destroyed and the run stays in the same unit

#### Scenario: Full unit advancement
- **WHEN** an offline result clears the current unit
- **THEN** the next unit starts and its progress is applied before any later unit

#### Scenario: Final cap
- **WHEN** an offline result would pass the last bit of the game
- **THEN** the run ends at 640 KB and sector 10,240 with no extra Cycles or bits

#### Scenario: Auto-buy does not spend offline
- **WHEN** `autoBuyPiercing` is enabled and offline progress is applied
- **THEN** no temporary Piercing Pulse is bought and no CPU Cycles are spent
