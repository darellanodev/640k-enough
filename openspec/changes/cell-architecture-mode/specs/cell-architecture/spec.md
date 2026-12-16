## ADDED Requirements

### Requirement: Architecture tier engine
The game SHALL define an extensible `ArchitectureTier` scale with values `bit`, `cell`, `chip` and `bank`, and SHALL activate only `bit` and `cell` in this change. The active tier SHALL be part of the game state, SHALL start as `bit` on a new run and SHALL load as `bit` from every save format older than 13. The `chip` and `bank` values SHALL stay typed and reserved, with no board, offer, shop group or gameplay path that activates them in this build.

#### Scenario: New run starts in the bit tier
- **WHEN** a new game starts or a save from format 1 to 12 is loaded
- **THEN** the active architecture tier is `bit`
- **AND** the 32 by 24 bit grid is the active board

#### Scenario: Chip and Bank tiers stay inactive
- **WHEN** the player plays this build, including after buying the Cell Architecture upgrade
- **THEN** no offer, button, shop purchase or automatic rule switches the tier to `chip` or `bank`

### Requirement: Cell Architecture unlock offer
While the active tier is `bit`, the top of the Shop tab SHALL always render the rectangular `Upgrade to Cell Architecture` button using design tokens, and SHALL hide it once the active tier switches to `cell`. While locked (before completing at least `CELL_ARCHITECTURE.minChipsCleared` Chip and reaching `cycles >= CELL_ARCHITECTURE.unlockCycles`), the button SHALL be disabled and SHALL show the exact requirements and progress in its description and tooltip (`title`). When the active tier is `bit`, the run has completed at least `CELL_ARCHITECTURE.minChipsCleared` Chip (`chipsCleared >= 1`, 16 Cells), and the player's current CPU Cycle balance reaches `cycles >= CELL_ARCHITECTURE.unlockCycles` (12,000 CPU Cycles), the game SHALL set a persistent per-run `cellArchitectureUnlocked` flag. Once set, the flag SHALL remain true for the rest of the run until Reboot, even if the player spends CPU Cycles below `CELL_ARCHITECTURE.unlockCycles` before buying the upgrade. When unlocked and the player can afford `CELL_ARCHITECTURE.unlockCost`, the button SHALL enable clicking and activate the blinking highlighted state; when unlocked and the balance is below `CELL_ARCHITECTURE.unlockCost`, the button SHALL stay visible and disabled without blinking.

#### Scenario: Offer is visible and disabled with requirements at run start
- **WHEN** a run starts in the `bit` tier before 1 Chip is cleared and before reaching `CELL_ARCHITECTURE.unlockCycles`
- **THEN** the `Upgrade to Cell Architecture` button is visible at the top of the Shop tab and disabled
- **AND** its description and tooltip show the required Chip count and CPU Cycles

#### Scenario: Reaching unlock Cycles before any Chip is cleared does not unlock
- **WHEN** the player has cleared fewer than 16 Cells in the run and reaches `CELL_ARCHITECTURE.unlockCycles` CPU Cycles
- **THEN** `cellArchitectureUnlocked` stays false and the offer remains disabled

#### Scenario: Completed Chip below unlock Cycles does not unlock
- **WHEN** the run has completed at least 1 Chip and the player's CPU Cycle balance stays below `CELL_ARCHITECTURE.unlockCycles`
- **THEN** `cellArchitectureUnlocked` stays false and the offer remains disabled

#### Scenario: Reaching unlock Cycles after a completed Chip unlocks the offer
- **WHEN** the run has completed at least 1 Chip and the player reaches `cycles >= CELL_ARCHITECTURE.unlockCycles`
- **THEN** `cellArchitectureUnlocked` becomes true
- **AND** the flag survives saving and reloading

#### Scenario: Completing the first Chip with enough Cycles unlocks the offer
- **WHEN** the player clears the 16th Cell of the first Chip while holding at least `CELL_ARCHITECTURE.unlockCycles` CPU Cycles
- **THEN** that clear completes the Chip and satisfies both unlock conditions
- **AND** `cellArchitectureUnlocked` becomes true

#### Scenario: Offer stays unlocked if Cycles drop below the threshold
- **WHEN** `cellArchitectureUnlocked` has become true and the player spends CPU Cycles so the balance drops below `CELL_ARCHITECTURE.unlockCycles`
- **THEN** `cellArchitectureUnlocked` stays true until Reboot
- **AND** the architecture offer remains visible and disabled in the Shop tab

#### Scenario: Affordable unlocked offer blinks and enables purchase
- **WHEN** the offer is unlocked and the current CPU Cycle balance is at least `CELL_ARCHITECTURE.unlockCost`
- **THEN** the button is enabled and displays the blinking highlight effect until clicked or Cycles drop below cost

### Requirement: Upgrade to Cell Architecture purchase
Activating the offer SHALL spend `CELL_ARCHITECTURE.unlockCost` CPU Cycles and SHALL switch the active tier to `cell`. On purchase the game SHALL remove every active bit pulse (Normal, Blast and temporary Piercing), SHALL create exactly 1 initial Cell Pulse, and SHALL build the current Chip as a 4 by 4 board of 16 Cells. The offer SHALL no longer appear. The Shop tab SHALL hide every bit-pulse group and the temporary Piercing area, SHALL keep Manual Click upgrades, and SHALL show the `Cell Pulses` group. If the balance is insufficient the purchase SHALL leave tier, pulses, board, balance and shop unchanged.

#### Scenario: Insufficient cycles prevent the purchase
- **WHEN** the player activates the unlocked offer with fewer CPU Cycles than the configured cost
- **THEN** no CPU Cycles are spent, the tier stays `bit`, active bit pulses stay unchanged and the offer remains visible

#### Scenario: Purchase switches to the Cell tier
- **WHEN** the player activates the affordable offer
- **THEN** `CELL_ARCHITECTURE.unlockCost` CPU Cycles are deducted
- **AND** the active architecture tier becomes `cell`
- **AND** every active bit pulse, including temporary Piercing, is removed
- **AND** exactly 1 Cell Pulse is active

#### Scenario: Shop catalog changes on purchase
- **WHEN** the player is in the `cell` tier
- **THEN** the Shop hides normal, Blast, Piercing and temporary Piercing sections and the architecture offer
- **AND** the `Cell Pulses` group is shown with `Extra Cell Pulse` as the main button carrying the Cell Pulse icon and `Cell Damage`, `Cell Speed` and `Cell Size` nested under it
- **AND** Manual Click upgrades stay available

### Requirement: Chip board and Cell aggregates
In the `cell` tier the canvas SHALL draw the current Chip as a clean 4 by 4 board of 16 large pixel-art Cells on the 960 by 600 canvas, using the pixel grid. Each tile SHALL show its Cell code (`CELL 00` to `CELL 15`, localized in the active language), a visual pattern or integrity state, and a health bar while alive; destroyed Cells SHALL render as cleared and SHALL NOT grant rewards again. Each Cell SHALL represent the real 512 active bits of its sector index: its `maxHealth` SHALL be the sum of those bits' max health (including protected rolls for that sector), its current `health` SHALL start at `maxHealth`, its reward SHALL be the sum of those bits' real rewards, and its active-bit count SHALL be the number of those bits. When the player enters the `cell` tier partway through a Chip, Cells already cleared by earlier sector progression SHALL appear cleared and reward nothing. Destroying a Cell SHALL award its full stored reward once (with the CPU Cycle multiplier and integer carry), reduce `bitsLeft` by its active-bit count, record bit and Cell progression, and increase cleared progress. Clearing all 16 Cells of the Chip SHALL advance to a fresh Chip board of 16 new Cells using the next sector indices, keeping existing Cell Pulses.

#### Scenario: Cell values match the real bit aggregates
- **WHEN** a Cell is generated for a sector index
- **THEN** its `maxHealth` equals the sum of `maxHealth` of that sector's 512 active bits, including protected bits
- **AND** its reward equals the sum of the real CPU Cycle rewards of those bits
- **AND** its health bar starts full

#### Scenario: Entering mid-Chip shows earlier Cells cleared
- **WHEN** the player buys the upgrade while the current Chip has already cleared Cells from earlier progression
- **THEN** the board shows all 16 positions of the current Chip
- **AND** the already cleared positions appear empty and have no reward
- **AND** the remaining positions are alive with their real health and reward

#### Scenario: Destroying a Cell awards its aggregate reward once
- **WHEN** a Cell's health reaches 0
- **THEN** its stored reward is credited once through the CPU Cycle multiplier and integer carry
- **AND** `bitsLeft` decreases by its active-bit count
- **AND** the tile becomes cleared and cannot be damaged or rewarded again

#### Scenario: Clearing all 16 Cells advances the Chip
- **WHEN** the last alive Cell of the current Chip is destroyed
- **THEN** the next Chip is generated as a fresh 4 by 4 board of 16 Cells for the next sector indices
- **AND** existing Cell Pulses and Cell Pulse upgrades are kept
- **AND** the board matches the current Chip for HUD, map and save progression

### Requirement: Cell Pulse combat and manual clicks
Cell Pulses SHALL be larger and heavier than bit pulses, using the base speed, damage and radius from `CELL_ARCHITECTURE.pulse`. In the `cell` tier they SHALL move with `deltaTime`, bounce off the arena walls and the 16 Cells with natural bounces (no random angle except the existing anti-stuck turn), and damage a Cell on impact by the Cell Pulse damage. When a hit destroys a Cell and damage remains, the residual power SHALL carry as `remainingPower` to the next Cell hit in the same movement instead of being lost; when the hit damage is exhausted on a living Cell the Cell Pulse SHALL bounce. Cell Pulses SHALL persist across Cells and Chips while the tier is `cell`. Manual clicks in the `cell` tier SHALL target Cells using the existing click pattern levels centered on the clicked Cell and clamped to the 4 by 4 board, applying `CLICK_DAMAGE + clickBonus` per affected Cell (or knocking a shield Pin when a shield is clicked).

#### Scenario: Cell Pulse damages and bounces
- **WHEN** a Cell Pulse with remaining power hits a living Cell
- **THEN** the Cell loses health equal to the Cell Pulse damage
- **AND** the Cell Pulse keeps inside the arena and follows a natural bounce when its power is exhausted on the living Cell
- **AND** no random angle is added to a normal bounce

#### Scenario: Residual damage carries to the next Cell
- **WHEN** a Cell Pulse hit destroys a Cell and has damage left over
- **THEN** the leftover power is kept as `remainingPower` and can damage the next Cell hit in the same movement
- **AND** the destroyed Cell's reward is granted only once

#### Scenario: Cell Pulse persists across Cells and Chips
- **WHEN** a Cell is destroyed or a Chip advances
- **THEN** existing Cell Pulses remain active
- **AND** only temporary Piercing pulses from the bit tier are absent

#### Scenario: Manual click damages Cells
- **WHEN** the player clicks a living Cell tile in the `cell` tier
- **THEN** the clicked Cell and the Cells selected by the current click pattern lose `CLICK_DAMAGE + clickBonus` health
- **AND** a Cell destroyed by the click awards its reward through the normal Cell path

#### Scenario: Cell Pulse never changes pulse type rules
- **WHEN** a Cell Pulse collides with a Cell
- **THEN** it does not trigger Blast explosions or Piercing pass-through rules from bit pulses
- **AND** Cell Pulse combat uses Cell-tier rules only

### Requirement: Cell Pulse upgrades and shop group
In the `cell` tier the Shop SHALL list the `Cell Pulses` group containing `Extra Cell Pulse`, `Cell Damage`, `Cell Speed` and `Cell Size`, with prices, growth and level caps from `src/config.ts`. Buying `Extra Cell Pulse` SHALL add one active Cell Pulse. Buying `Cell Damage` SHALL increase Cell Pulse damage per hit by the configured step per level, `Cell Speed` SHALL increase Cell Pulse speed by the configured factor per level, and `Cell Size` SHALL increase Cell Pulse radius by the configured step per level up to the configured maximum radius. These levels SHALL be saved and restored on reload, and SHALL be hidden outside the `cell` tier.

#### Scenario: Buying Extra Cell Pulse adds a pulse
- **WHEN** the player buys `Extra Cell Pulse` and can afford it
- **THEN** the level increases by 1, the price is deducted and one additional Cell Pulse becomes active

#### Scenario: Cell stat upgrades change Cell Pulse stats
- **WHEN** the player buys `Cell Damage`, `Cell Speed` or `Cell Size`
- **THEN** every active Cell Pulse gets the upgraded damage, speed or radius from the configured scaling
- **AND** the radius never exceeds the configured maximum

#### Scenario: Cell Pulse levels survive reload
- **WHEN** a `cell` tier run with Cell Pulse upgrade levels is saved and loaded
- **THEN** the levels and resulting Cell Pulse stats are restored
- **AND** the active Cell Pulse count is 1 plus the `Extra Cell Pulse` level

#### Scenario: Cell Pulse upgrades cannot be used in the bit tier
- **WHEN** the active tier is `bit`
- **THEN** the `Cell Pulses` group is not shown and cannot be bought

### Requirement: Cell-scale shields
In the `cell` tier, Shields SHALL be Chip-level plates covering whole Cells of the 4 by 4 board (rectangles of one or more complete Cells) instead of fragments of bits. Shield generation SHALL use `CELL_SHIELD` settings in `src/config.ts` (rectangles up to the configured Cell width and height, configurable chance and maximum per Chip). Each shield SHALL have Pins around its border. An impacting Cell Pulse or click on a shield SHALL knock the nearest Pin and bounce or consume the click without damaging the covered Cells; when no Pins remain the shield SHALL become loose, and the next impact SHALL drop it. Active and loose shields SHALL block Cell Pulse damage to the Cells they cover. Shield state and Pins SHALL persist for the current Chip in the save, and SHALL be reset when a new Chip board is generated.

#### Scenario: Cell shield covers complete Cells
- **WHEN** a Chip with a shield is generated in the `cell` tier
- **THEN** the shield rectangle is aligned to whole Cell tiles of the 4 by 4 board
- **AND** its size and count follow `CELL_SHIELD` limits
- **AND** covered Cells cannot be damaged while the shield blocks them

#### Scenario: Impact breaks a Pin and bounces
- **WHEN** a Cell Pulse hits an active shield
- **THEN** the nearest Pin breaks, the pulse bounces and the covered Cells keep their health

#### Scenario: Loose shield drops on the next impact
- **WHEN** all Pins of a shield are broken and an impact hits the loose shield again
- **THEN** the shield drops and no longer blocks Cell Pulses

#### Scenario: Cell shield state persists
- **WHEN** a cell-tier run with a damaged or loose Cell shield is saved and reloaded
- **THEN** the shield position, state and remaining Pins are restored for the current Chip

### Requirement: Save format 13 and Cell board persistence
`SAVE.format` SHALL increment to 13. Format 13 SHALL persist `architectureTier`, `cellArchitectureUnlocked`, the current Chip's 4 by 4 Cell board (destroyed state, current and maximum health, reward, active-bit count and Cell shields) and Cell Pulse upgrade levels alongside the existing run fields. Formats 1 to 12 SHALL remain accepted and SHALL load with tier `bit`, `cellArchitectureUnlocked` false and no Cell board, keeping their existing migrations. A format 13 save with an invalid `architectureTier`, non-boolean `cellArchitectureUnlocked`, invalid levels or an invalid Cell board SHALL be rejected. Loading a cell-tier save SHALL restore the board, shields, Cell Pulses (count 1 plus Extra Cell Pulse level) and Cell Pulse stats; loading a bit-tier save SHALL ignore Cell board data.

#### Scenario: Format 12 save loads with safe defaults
- **WHEN** a valid format 12 save is loaded
- **THEN** the run loads normally with tier `bit`, `cellArchitectureUnlocked` false and the existing bit grid
- **AND** missing Cell Pulse levels default to 0

#### Scenario: Format 13 cell save round-trips
- **WHEN** a cell-tier run with damaged Cells, a Cell shield and Cell Pulse upgrade levels is saved and reloaded
- **THEN** the tier is `cell`, the board matches the saved Cells and shield, and the Cell Pulses and levels match
- **AND** `cellArchitectureUnlocked` is restored

#### Scenario: Invalid format 13 data is rejected
- **WHEN** a format 13 save contains an unknown tier, a non-boolean unlock flag, invalid Cell board values or invalid upgrade levels
- **THEN** the save is treated as invalid and is not loaded

### Requirement: Cell Architecture localization and documentation
All new user-facing text for this feature, including the offer name, offer description, `Cell Pulses` section, `Extra Cell Pulse`, `Cell Damage`, `Cell Speed`, `Cell Size`, Cell code prefix and the Debug Tools unlock action, SHALL live in `src/i18n.ts` with English base strings and matching Spanish translations, SHALL switch live with the language selector and SHALL be stored as UTF-8 without BOM. `README.md` SHALL document the feature in the changelog and roadmap, and `DESIGN.md` SHALL document the Chip View (4 by 4 Cells) and Cell Pulses; the release SHALL use the project's MINOR version bump rule for a new roadmap feature.

#### Scenario: English and Spanish strings switch live
- **WHEN** the player changes the language while the offer, Cell tier Shop or Debug Tools are visible
- **THEN** the offer, Cell Pulse section and upgrade names, Cell tile code prefix and debug button update between English and Spanish without reload or progress loss

#### Scenario: Documentation covers the new scale
- **WHEN** the feature is delivered
- **THEN** `README.md` contains the changelog and roadmap entry for the Cell Architecture feature
- **AND** `DESIGN.md` documents the 4 by 4 Chip View, Cell tiles and Cell Pulse rules
- **AND** the version bump follows the MINOR rule for a new roadmap feature
