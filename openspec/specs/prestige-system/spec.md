# prestige-system

## Purpose

Define the Prestige (Reboot) system: BIOS Chips earned by clearing memory, the permanent CPU Cycle bonus they grant, the run reset on Reboot, the permanent progress it preserves, the System tab and confirmation dialog, and format 12 persistence.

## Requirements

### Requirement: Bank 00 unlocks BIOS Chips

The system SHALL keep Reboot locked until the current run has cleared at least Bank 00, defined by `PRESTIGE.unlockSector` (1,024 sectors) and `PRESTIGE.unlockRamKb` (64 KB). While locked, the pending BIOS Chips preview MUST be 0. After unlocking, the pending preview SHALL be `floor(sqrt(ramKb))` using the memory cleared in the current run. The award SHALL NOT depend on the current CPU Cycle balance or Shop spending.

#### Scenario: Reboot is locked before Bank 00

- **WHEN** the current run has cleared 63 KB
- **THEN** the System panel shows a locked Reboot with progress toward 64 KB
- **AND** the pending BIOS Chips preview is 0

#### Scenario: Bank 00 unlocks Reboot

- **WHEN** the current run reaches 64 KB
- **THEN** Reboot becomes available
- **AND** the pending BIOS Chips preview is 8

#### Scenario: Full memory preview

- **WHEN** the current run reaches 640 KB
- **THEN** the pending BIOS Chips preview is 25

### Requirement: BIOS Chips increase CPU Cycle gains

Each owned BIOS Chip SHALL grant a permanent +4% to CPU Cycles, using the multiplier `1 + prestigePoints * PRESTIGE.cycleBonusPerChip`. The multiplier MUST apply to CPU Cycles earned from destroying bits, including click bonuses, and to CPU Cycles earned by offline progress. It MUST NOT apply to achievement reward payouts. Active play MUST credit whole CPU Cycles with a carry accumulator so the saved cycle balance remains an integer.

#### Scenario: Active bit reward uses the multiplier

- **WHEN** the player owns 8 BIOS Chips and destroys a bit whose base reward is 3 CPU Cycles
- **THEN** the run credits the boosted whole-cycle amount and keeps any fraction in the carry accumulator

#### Scenario: Offline reward uses the multiplier

- **WHEN** offline progress is estimated with a cycle multiplier greater than 1
- **THEN** the earned CPU Cycles increase by that multiplier
- **AND** the bits and sectors cleared by the offline model do not change

#### Scenario: Achievement reward is excluded

- **WHEN** an achievement unlocks while the player owns BIOS Chips
- **THEN** its CPU Cycle reward is paid at the fixed definition value

### Requirement: Reboot resets the current run

Confirming Reboot SHALL start a fresh run. The reset MUST set the sector to 1 (`B00 · C00 · CELL 00`), CPU Cycles to 0, memory to the full 640 KB, the active pulses to the starting pulse, all Shop upgrade levels to 0, click bonuses to 0, Piercing to locked and auto-buy Piercing to off. The architecture tier MUST reset to `bit`, and every Cell, Chip and Bank pulse upgrade level MUST reset to 0. Temporary and blast pulse state MUST be discarded.

#### Scenario: Confirmed Reboot starts from the first Cell

- **WHEN** the player confirms Reboot from any unlocked sector
- **THEN** the HUD shows sector 1 with 0 CPU Cycles and a full memory bar
- **AND** only the starting pulse is active
- **AND** every Shop upgrade is back at level 0
- **AND** Piercing and auto-buy Piercing are locked

#### Scenario: Confirmed Reboot resets the architecture tier

- **WHEN** the player confirms Reboot while in the Cell, Chip or Bank tier
- **THEN** the architecture tier is `bit`
- **AND** every Cell, Chip and Bank pulse upgrade level is 0
- **AND** no Cell, Chip or Bank Pulse remains active

#### Scenario: The new run uses the new multiplier

- **WHEN** Reboot adds BIOS Chips
- **THEN** the restarted run uses the updated CPU Cycle multiplier immediately

### Requirement: Reboot preserves permanent progress

Reboot MUST preserve the total BIOS Chips, reboot count, unlocked achievements and their counters, the best record, closed tips, intro state, chosen locale and sound settings. It MUST NOT delete the best-record entry or reset achievement progress.

#### Scenario: Permanent data survives Reboot

- **WHEN** the player confirms Reboot
- **THEN** the BIOS Chip total and reboot count remain available
- **AND** completed achievements and their counters remain
- **AND** the best record is unchanged

#### Scenario: Preferences survive Reboot

- **WHEN** the player reboots after changing language or muting sound
- **THEN** the chosen language and mute setting stay the same

### Requirement: System tab explains and confirms Reboot

The sidebar SHALL provide an always-visible System panel. Before Bank 00 it MUST show the locked state, the progress toward the threshold, the current BIOS Chips, the reboot count and the active multiplier. After Bank 00 it MUST show the current BIOS Chips, reboot count, active multiplier and pending chips. The Reboot action MUST open a pixel-art confirmation dialog that lists what resets, what is preserved, the chips earned now, the resulting total and the new multiplier. The dialog MUST offer Cancel and Reboot, MUST pause the game while open, and MUST NOT reboot until the player confirms.

#### Scenario: Locked System panel

- **WHEN** the player opens the System tab before 64 KB
- **THEN** the panel shows the unlock threshold, current progress and a disabled Reboot button
- **AND** the BIOS Chips, Reboots and Cycle Bonus rows remain visible with their current values

#### Scenario: Unlocked System panel

- **WHEN** the player opens the System tab at 64 KB or later
- **THEN** the panel shows pending chips, total chips, reboot count and multiplier
- **AND** the Reboot button is enabled

#### Scenario: Confirmation dialog

- **WHEN** the player activates Reboot
- **THEN** the game pauses and the dialog explains the reset, the preserved data and the chips gained
- **AND** Cancel closes the dialog without changing the run
- **AND** Reboot applies the reset and resumes play

### Requirement: Prestige data survives reload

The save SHALL be format 12 and SHALL persist `prestigePoints` as a non-negative integer and `rebootCount` as a non-negative integer. Formats 1-11 MUST remain loadable with both values initialized to 0. A reload MUST restore the BIOS Chips, reboot count and CPU Cycle multiplier before offline progress is calculated.

#### Scenario: Format 11 save migrates

- **WHEN** a format 11 save is loaded
- **THEN** it keeps its run, Shop levels and achievements
- **AND** BIOS Chips and reboot count start at 0

#### Scenario: Format 12 save restores prestige

- **WHEN** a format 12 save with prestige data is loaded
- **THEN** the saved BIOS Chips and reboot count are restored
- **AND** the cycle multiplier matches the restored chip total

#### Scenario: Invalid prestige data is rejected

- **WHEN** a format 12 save contains a negative or fractional prestige value
- **THEN** the save is treated as invalid and is not loaded

### Requirement: Reboot from the victory modal

The victory modal SHALL offer a REBOOT SYSTEM action that performs the same BIOS Chip reward and run reset as the System-tab Reboot without opening its confirmation dialog. Starting from a completed 640 KB run, it SHALL award the pending 25 BIOS Chips, add them to the total, increase the Reboot count, apply the new multiplier, reset the run to Cell 1 and reset the shop, click bonuses, Piercing state and auto-buy state, and preserve BIOS Chips, Reboot count, achievements and counters, best record, closed tips, intro state, locale and sound settings.

#### Scenario: Direct reboot at 640 KB

- **WHEN** the player activates REBOOT SYSTEM in the victory modal
- **THEN** the victory modal closes without opening the System-tab Reboot confirmation dialog, total BIOS Chips increase by 25, Reboot count increases by 1, the multiplier updates, the run resets to Cell 1, the shop resets, and the result is saved.

#### Scenario: Reboot keeps permanent progress

- **WHEN** REBOOT SYSTEM runs from the victory modal
- **THEN** achievements and counters, best record, closed tips, intro state, locale and sound settings remain intact and gameplay resumes on a fresh run.
