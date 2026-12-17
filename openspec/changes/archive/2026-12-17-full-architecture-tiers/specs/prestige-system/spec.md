# prestige-system

## MODIFIED Requirements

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
