# offline-progress

## Purpose

Resume a saved run with a deterministic estimate of the bits, sectors and CPU
Cycles earned while the page was closed, and show the result in a blocking
summary before play continues.

## Requirements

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

### Requirement: Offline achievements
Offline progress SHALL record bit, sector and Cycle statistics, and SHALL reconcile achievements without showing toasts while the summary modal is open. Newly earned achievements SHALL appear as toasts after the player confirms the summary.

#### Scenario: Achievements unlock after collecting
- **WHEN** offline progress reaches an achievement threshold and the player activates COLLECT
- **THEN** the achievement is unlocked and its toast is shown

#### Scenario: No toasts before collecting
- **WHEN** offline progress unlocks achievements while the summary modal is visible
- **THEN** no achievement toast is shown until COLLECT

### Requirement: Offline summary modal
After CONTINUE GAME, when there is valid offline progress, the game SHALL show a blocking pixel-art modal that follows the design system and keeps the title screen closed. The modal SHALL show the elapsed time (with a note when the cap was reached), the bits cleared, the sectors cleared, the CPU Cycles earned, and one COLLECT button. Escape SHALL NOT close the modal, and gameplay SHALL stay paused until COLLECT. When the offline result finishes the run, the victory modal and fanfare MUST wait until COLLECT; after COLLECT the offline modal closes and the victory sequence opens instead of resuming gameplay.

#### Scenario: Summary is shown
- **WHEN** CONTINUE GAME loads a run with valid offline progress
- **THEN** the title screen closes, the offline modal opens, gameplay is paused, and the numbers match the applied result.

#### Scenario: Cap note
- **WHEN** the offline result reached `OFFLINE.maxHours`
- **THEN** the modal shows the elapsed time with the localized maximum-time note.

#### Scenario: Victory is deferred while the summary is open
- **WHEN** offline progress reaches the final bit of Cell 10,240 and the offline summary is displayed
- **THEN** only the offline modal is open, the run is marked finished, and neither the victory modal nor the victory fanfare has started.

#### Scenario: Collect resumes play
- **WHEN** the player activates COLLECT and the offline result did not finish the run
- **THEN** the modal closes, gameplay resumes from the updated state, achievement toasts may appear, and the run is saved.

#### Scenario: Collect finishes the run and opens victory
- **WHEN** the player activates COLLECT and the offline result finished the run
- **THEN** the offline modal closes, achievements reconcile and their toasts may appear, the victory fanfare plays, the victory modal opens, the run is saved, and gameplay stays paused for the victory modal.

#### Scenario: Escape is ignored
- **WHEN** the player presses Escape while the offline modal is open
- **THEN** the modal stays open.
