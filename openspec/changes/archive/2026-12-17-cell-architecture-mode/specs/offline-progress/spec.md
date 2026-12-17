## MODIFIED Requirements

### Requirement: Offline calculation
The system SHALL calculate offline progress with a pure, deterministic model that uses only permanent normal and explosive pulses, their current speed, damage and radius, and the sector health rules. The model SHALL apply `OFFLINE.efficiency`, SHALL stop adding time at `OFFLINE.maxHours`, and SHALL NOT depend on clicks, temporary pulses or piercing pulses. The hit rate SHALL be calibrated so one base Normal pulse produces about 0.80 raw hits per second. With the default efficiency of 0.65, 60 seconds SHALL yield about 30-35 bits and 600 seconds SHALL yield about 310 bits, never multiple complete Cells. The model SHALL apply the Cycle multiplier supplied in `OfflineInput.cycleMultiplier` to the CPU Cycles earned, and it SHALL use a factor of 1 when the multiplier is absent or invalid. When `architectureTier` is `cell`, the model SHALL instead use the active Cell Pulses, their current speed, damage and radius, and the current Chip's real Cell board health and rewards, following the same efficiency, `OFFLINE.maxHours` cap and Cycle multiplier rules; in that tier the result SHALL report destroyed Cells as `sectorsCleared`, the active bits of destroyed Cells as `bitsCleared`, full Cell rewards as `cyclesEarned`, and any partial remaining damage applied to the first living Cell without awarding its reward or bits.

#### Scenario: Calibrated base pulse
- **WHEN** one base Normal pulse is active for 60 seconds with the default efficiency
- **THEN** the result clears about 30-35 bits and earns about 60-65 CPU Cycles

#### Scenario: Ten-minute absence
- **WHEN** one base Normal pulse is active for 600 seconds with the default efficiency
- **THEN** the result clears about 310 bits, stays below one complete Cell, and reports no cleared sectors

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

#### Scenario: Cell-tier offline uses Cell Pulses and board state
- **WHEN** a `cell` tier run calculates offline progress with active Cell Pulses
- **THEN** damage per second follows those Cell Pulses' speed, damage and radius with `OFFLINE.efficiency`
- **AND** the current Chip's real Cell health and stored rewards are charged before later Chips use Cell-tier estimates
- **AND** the run stops adding progress at `OFFLINE.maxHours`

#### Scenario: Cell-tier partial Cell damage
- **WHEN** the offline damage is less than the current living Cell's remaining health
- **THEN** the result records only partial damage on that Cell
- **AND** no reward, active bits or cleared Cell progress are granted for that partial damage

#### Scenario: Cell-tier rewards follow the Cycle multiplier
- **WHEN** a cell-tier offline result destroys Cells and the input has a Cycle multiplier greater than 1
- **THEN** the reported CPU Cycles are the stored Cell rewards multiplied by that factor and rounded down
- **AND** the reported cleared Cells and active bits are unchanged

### Requirement: Offline application
Applying an offline result SHALL advance the run through Cells, Chips and Banks, destroy the requested bits in scan order, add the earned CPU Cycles, and clamp progress at `TOTAL_BITS` and sector 10,240. It SHALL NOT play sounds, spawn effects, call sector auto-buy, spend CPU Cycles on temporary pulses, or depend on `autoBuyPiercing`. When the active tier is `cell`, applying the result SHALL destroy the scheduled Cells on the restored 4 by 4 board, award each destroyed Cell's full reward, apply any recorded partial damage to the first living Cell, advance to the next Chip when all 16 Cells are cleared, and mark the run finished when the final Chip is cleared, without removing or adding Cell Pulses.

#### Scenario: Partial sector bits
- **WHEN** an offline result destroys fewer bits than the current sector has left
- **THEN** the first living bits in scan order are destroyed and the run stays in the same sector

#### Scenario: Full sector advancement
- **WHEN** an offline result clears the current sector
- **THEN** the next sector starts and its bits are applied before any later sector

#### Scenario: Final cap
- **WHEN** an offline result would pass the last bit of the game
- **THEN** the run ends at 640 KB and sector 10,240 with no extra Cycles or bits

#### Scenario: Auto-buy does not spend offline
- **WHEN** `autoBuyPiercing` is enabled and offline progress is applied
- **THEN** no temporary Piercing Pulse is bought and no CPU Cycles are spent

#### Scenario: Cell-tier offline application updates the Chip board
- **WHEN** a cell-tier offline result is applied
- **THEN** destroyed Cells are marked cleared, their full rewards are credited and the partial Cell damage is stored
- **AND** a Chip whose 16 Cells are all cleared advances to the next fresh Chip board
- **AND** active Cell Pulses stay in place and no sounds, effects or temporary purchases run

#### Scenario: Cell-tier offline final cap
- **WHEN** a cell-tier offline result clears every Cell up to the final Chip
- **THEN** the run ends at 640 KB and sector 10,240 with no extra Cells or Cycles beyond the final Cell
