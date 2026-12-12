## ADDED Requirements

### Requirement: Temporary Piercing Pulse purchase
The system SHALL offer a temporary "Piercing Pulse" shop item that is not a permanent upgrade. Buying it SHALL cost CPU Cycles using `basePrice: 400` and `growth: 1.35` based on how many temporary Piercing Pulses were bought in the current Cell, and SHALL spawn one active Piercing Pulse immediately in the current Cell. The player MAY buy it multiple times in the same Cell up to `sectorLimit: 3`.

#### Scenario: Buy a temporary Piercing Pulse
- **WHEN** the player buys a temporary Piercing Pulse with enough CPU Cycles and fewer than 3 were bought in the current Cell
- **THEN** the price is deducted, one active Piercing Pulse spawns immediately, and the per-Cell temporary purchase count increases by 1

#### Scenario: Limit reached
- **WHEN** the player has already bought 3 temporary Piercing Pulses in the current Cell
- **THEN** the temporary Piercing Pulse purchase is unavailable until the next Cell

### Requirement: Temporary Piercing Pulse lifetime
Temporary Piercing Pulses SHALL exist only for the current Cell. When the Cell is cleared and the next Cell starts, all temporary Piercing Pulses SHALL be removed. Permanent pulses SHALL remain.

#### Scenario: Sector advance clears temporaries
- **WHEN** the player clears a Cell and the game advances to the next Cell
- **THEN** every temporary Piercing Pulse is removed and permanent pulses continue into the next Cell

### Requirement: Temporaries do not affect Extra Pulse rules
Temporary Piercing Pulses SHALL NOT count toward the Extra Pulse permanent upgrade limit and SHALL NOT change Extra Pulse price.

#### Scenario: Extra Pulse remains independent
- **WHEN** the player has temporary Piercing Pulses active
- **THEN** Extra Pulse availability and price depend only on permanent Extra Pulse level as before

### Requirement: Pulse-count achievements include temporary pulses
Active pulse-count achievements SHALL count temporary Piercing Pulses as active pulses.

#### Scenario: Temporary pulse counts toward pulse achievements
- **WHEN** a temporary Piercing Pulse is spawned and total active pulses meet a pulse-count achievement threshold
- **THEN** that pulse-count achievement can unlock

### Requirement: Full Spec remains permanent-only
The Full Spec achievement SHALL evaluate only permanent upgrades. Buying or owning temporary Piercing Pulses SHALL NOT be required for Full Spec.

#### Scenario: Full Spec ignores temporaries
- **WHEN** all permanent upgrades are at their required level but no temporary Piercing Pulse has been bought
- **THEN** Full Spec can unlock

### Requirement: Auto-buy temporary Piercing Pulse
The Temporaries shop section SHALL provide an Auto-buy toggle for temporary Piercing Pulse. When Auto-buy is enabled, the game SHALL attempt to buy exactly 1 temporary Piercing Pulse at the start of each new Cell if the player has enough CPU Cycles and the per-Cell limit is not reached.

#### Scenario: Auto-buy succeeds
- **WHEN** a new Cell starts, Auto-buy is enabled, the player has enough CPU Cycles, and the per-Cell temporary limit is not reached
- **THEN** exactly 1 temporary Piercing Pulse is bought and spawned for that Cell

#### Scenario: Auto-buy cannot buy
- **WHEN** a new Cell starts and Auto-buy is enabled but the player lacks enough CPU Cycles or the limit is reached
- **THEN** no temporary Piercing Pulse is bought and the game continues normally

### Requirement: Auto-buy state persists
The Auto-buy toggle state SHALL be saved in the game save and restored on load. Saves without this field SHALL default Auto-buy to off.

#### Scenario: Auto-buy restored
- **WHEN** the player enables Auto-buy, saves, and reloads the game
- **THEN** Auto-buy is still enabled

### Requirement: Piercing stat upgrades apply to temporary pulses
Existing permanent Piercing upgrades (Piercing Damage, Piercing Speed, Piercing Size) SHALL apply to every temporary Piercing Pulse that is spawned.

#### Scenario: Upgraded stats used
- **WHEN** the player has Piercing stat upgrades and buys a temporary Piercing Pulse
- **THEN** the spawned temporary pulse uses those upgraded Piercing stats

### Requirement: Save format 9 migration
The save format SHALL increase to version 9 and SHALL remain backward compatible with formats 1-8. When loading a save with format <= 8, the system SHALL refund the exact geometric-sum cost of previously bought permanent `piercingPulse` levels into CPU Cycles, remove that obsolete upgrade key, clamp `piercingPulseDamage` to level 5 and refund the exact geometric-sum cost of levels above 5, and initialize `autoBuyPiercing` to false.

#### Scenario: Format 8 save migrated
- **WHEN** a format 8 save contains permanent `piercingPulse` levels and/or `piercingPulseDamage` above 5
- **THEN** loading produces a format-9-compatible state with refunded CPU Cycles, `piercingPulse` removed, `piercingPulseDamage` clamped to at most 5, and `autoBuyPiercing` set to false

#### Scenario: Older formats still load
- **WHEN** a valid save from format 1-7 is loaded
- **THEN** the game loads it without progress loss and applies the same v9 migration rules
