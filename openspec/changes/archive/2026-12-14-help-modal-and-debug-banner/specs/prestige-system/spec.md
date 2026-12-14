## MODIFIED Requirements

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
