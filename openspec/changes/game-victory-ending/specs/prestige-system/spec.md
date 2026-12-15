## ADDED Requirements

### Requirement: Reboot from the victory modal
The victory modal SHALL offer a REBOOT SYSTEM action that performs the same BIOS Chip reward and run reset as the System-tab Reboot without opening its confirmation dialog. Starting from a completed 640 KB run, it SHALL award the pending 25 BIOS Chips, add them to the total, increase the Reboot count, apply the new multiplier, reset the run to Cell 1 and reset the shop, click bonuses, Piercing state and auto-buy state, and preserve BIOS Chips, Reboot count, achievements and counters, best record, closed tips, intro state, locale and sound settings.

#### Scenario: Direct reboot at 640 KB
- **WHEN** the player activates REBOOT SYSTEM in the victory modal
- **THEN** the victory modal closes without opening the System-tab Reboot confirmation dialog, total BIOS Chips increase by 25, Reboot count increases by 1, the multiplier updates, the run resets to Cell 1, the shop resets, and the result is saved.

#### Scenario: Reboot keeps permanent progress
- **WHEN** REBOOT SYSTEM runs from the victory modal
- **THEN** achievements and counters, best record, closed tips, intro state, locale and sound settings remain intact and gameplay resumes on a fresh run.
