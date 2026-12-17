## MODIFIED Requirements

### Requirement: Reboot resets the current run
Confirming Reboot SHALL start a fresh run. The reset MUST set the sector to 1 (`B00 › C00 › CELL 00`), CPU Cycles to 0, memory to the full 640 KB, the active pulses to the starting pulse, all Shop upgrade levels to 0, click bonuses to 0, Piercing to locked and auto-buy Piercing to off. Temporary and blast pulse state MUST be discarded. The reset MUST also set the architecture tier back to `bit`, clear `cellArchitectureUnlocked` to false, discard any 4 by 4 Cell board and Cell shields, and reset every Cell Pulse upgrade level and Cell Pulse so the fresh run starts with the normal bit pulses only.

#### Scenario: Confirmed Reboot starts from the first Cell
- **WHEN** the player confirms Reboot from any unlocked sector
- **THEN** the HUD shows sector 1 with 0 CPU Cycles and a full memory bar
- **AND** only the starting pulse is active
- **AND** every Shop upgrade is back at level 0
- **AND** Piercing and auto-buy Piercing are locked

#### Scenario: Reboot resets the architecture tier
- **WHEN** the player reboots from a `cell` tier run with unlocked Cell Architecture, a Chip board and Cell Pulse upgrades
- **THEN** the new run has architecture tier `bit`
- **AND** `cellArchitectureUnlocked` is false so the offer must be earned again
- **AND** the Cell board and shields are discarded and the bit grid is active
- **AND** Cell Pulse upgrade levels are 0 and no Cell Pulse is active

#### Scenario: The new run uses the new multiplier
- **WHEN** Reboot adds BIOS Chips
- **THEN** the restarted run uses the updated CPU Cycle multiplier immediately

### Requirement: Reboot from the victory modal
The victory modal SHALL offer a REBOOT SYSTEM action that performs the same BIOS Chip reward and run reset as the System-tab Reboot without opening its confirmation dialog. Starting from a completed 640 KB run, it SHALL award the pending 25 BIOS Chips, add them to the total, increase the Reboot count, apply the new multiplier, reset the run to Cell 1 and reset the shop, click bonuses, Piercing state and auto-buy state, and preserve BIOS Chips, Reboot count, achievements and counters, best record, closed tips, intro state, locale and sound settings. It SHALL also reset the architecture tier to `bit`, clear the architecture unlock flag and discard the Cell board, Cell shields and Cell Pulse state.

#### Scenario: Direct reboot at 640 KB
- **WHEN** the player activates REBOOT SYSTEM in the victory modal
- **THEN** the victory modal closes without opening the System-tab Reboot confirmation dialog, total BIOS Chips increase by 25, Reboot count increases by 1, the multiplier updates, the run resets to Cell 1, the shop resets, and the result is saved.

#### Scenario: Reboot keeps permanent progress
- **WHEN** REBOOT SYSTEM runs from the victory modal
- **THEN** achievements and counters, best record, closed tips, intro state, locale and sound settings remain intact and gameplay resumes on a fresh run.

#### Scenario: Victory reboot returns to the bit tier
- **WHEN** the player activates REBOOT SYSTEM from a completed run while in the `cell` tier
- **THEN** the new run starts in the `bit` tier with `cellArchitectureUnlocked` false
- **AND** the Cell board, Cell shields and Cell Pulse upgrades are discarded and the bit pulses are the only active pulses

### Requirement: Prestige data survives reload
The save SHALL be format 13 and SHALL persist `prestigePoints` as a non-negative integer, `rebootCount` as a non-negative integer, and the architecture fields defined by the Cell Architecture save format. Formats 1-11 MUST remain loadable with both prestige values initialized to 0; format 12 MUST restore its saved prestige values and load with safe architecture defaults (tier `bit`, unlock false). A reload MUST restore the BIOS Chips, reboot count and CPU Cycle multiplier before offline progress is calculated.

#### Scenario: Format 11 save migrates
- **WHEN** a format 11 save is loaded
- **THEN** it keeps its run, Shop levels and achievements
- **AND** BIOS Chips and reboot count start at 0
- **AND** the architecture tier starts as `bit` with the offer locked

#### Scenario: Format 12 save restores prestige
- **WHEN** a format 12 save with prestige data is loaded
- **THEN** the saved BIOS Chips and reboot count are restored
- **AND** the cycle multiplier matches the restored chip total
- **AND** the architecture tier is `bit` with the offer locked

#### Scenario: Format 13 save restores prestige and architecture
- **WHEN** a format 13 save with prestige data and Cell Architecture state is loaded
- **THEN** the saved BIOS Chips, reboot count and architecture fields are restored
- **AND** the cycle multiplier matches the restored chip total before offline progress is calculated

#### Scenario: Invalid prestige data is rejected
- **WHEN** a format 12 or 13 save contains a negative or fractional prestige value
- **THEN** the save is treated as invalid and is not loaded
