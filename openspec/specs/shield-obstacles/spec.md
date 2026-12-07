# shield-obstacles Specification

## Purpose

Sector obstacles made of Shield plates and Pins. A Shield protects the bits under
it until the player knocks off its Pins; once loose, the next impact makes the
plate fall and exposes the covered bits.

## Requirements

### Requirement: Shield generation
The system SHALL generate at most one Shield per sector. The first sector MUST attempt to contain a Shield. Later sectors SHALL attempt to contain a Shield with a 70% chance. Shield placement MUST choose a random width between 3 and 5 columns and a random height between 3 and 4 rows. Plates MUST stay inside the grid with at least a one-cell outer margin. Plates MUST NOT overlap another Shield. Every cell covered by a Shield MUST be an active patterned bit cell (`#`) that is not already covered. If no valid Shield placement exists for the selected pattern, the sector SHALL be generated without a Shield.

#### Scenario: First sector attempts a Shield
- **WHEN** the player starts a new game or loads a save that regenerates sector 1
- **THEN** the system attempts to place exactly one Shield and places it when the pattern has a valid active-bit area

#### Scenario: Later sectors use the configured chance
- **WHEN** any sector after the first is generated
- **THEN** the system attempts one Shield with a 70% probability and places no Shield otherwise

#### Scenario: Shield dimensions and placement are valid
- **WHEN** a Shield is generated
- **THEN** its width is between 3 and 5 columns, its height is between 3 and 4 rows, it keeps a one-cell margin from the grid edge, it does not overlap an existing Shield, and every covered cell is an active patterned bit cell

#### Scenario: Pattern has no valid Shield area
- **WHEN** the selected pattern has no rectangle that satisfies Shield placement rules
- **THEN** the sector loads without a Shield and remains playable

### Requirement: Shield pin layout
A Shield SHALL have one Pin at the center of each of its perimeter cells. Corner Pins MUST be shared between adjacent sides, so a Shield of width `w` and height `h` MUST have `2*w + 2*h - 4` Pins. Pins MUST keep their position relative to the plate until they are knocked off.

#### Scenario: Pin count for a 5 by 3 Shield
- **WHEN** a Shield of 5 columns by 3 rows is created
- **THEN** it has 12 Pins, with shared Pins at the four corners

#### Scenario: Pin positions follow the perimeter
- **WHEN** any Shield is created
- **THEN** every Pins sits on the perimeter of the plate and the total count equals `2*w + 2*h - 4`

### Requirement: Shield blocks covered bits
While a Shield is ACTIVE or LOOSE, all bits covered by the plate MUST be protected. Covered bits MUST NOT be damaged by pulses, mouse clicks, or blast effects. Protection ends immediately when the plate starts to fall.

#### Scenario: Pulse hits a covered bit
- **WHEN** a pulse reaches a bit covered by a Shield
- **THEN** the bit does not lose health and the pulse interacts with the plate instead

#### Scenario: Click lands on a covered bit
- **WHEN** the player clicks a bit covered by a Shield
- **THEN** the covered bit does not lose health

#### Scenario: Blast covers protected bits
- **WHEN** an explosive pulse blast covers bits protected by a Shield
- **THEN** the protected bits do not lose health and no Pins are removed by the blast

### Requirement: Pulse knocks Pins and bounces
When a pulse collides with an ACTIVE or LOOSE Shield, the pulse MUST bounce off the plate and exactly one remaining Pin MUST be knocked off. The bounce MUST use the same angle reflection rules as a normal block bounce, with no random angle. Normal, piercing, and explosive pulses MUST all bounce off the plate. A direct explosive hit MUST NOT trigger the blast effect.

#### Scenario: Normal pulse hits the plate
- **WHEN** a normal pulse collides with a Shield that still has Pins
- **THEN** the pulse bounces off the plate and one Pin is knocked off

#### Scenario: Piercing pulse hits the plate
- **WHEN** a piercing pulse collides with a Shield that still has Pins
- **THEN** the pulse bounces off the plate, one Pin is knocked off, and the pulse does not pass through

#### Scenario: Explosive pulse hits the plate
- **WHEN** an explosive pulse collides directly with a Shield that still has Pins
- **THEN** the pulse bounces, one Pin is knocked off, and no explosion occurs

#### Scenario: Nearest Pin is removed
- **WHEN** a pulse or click hits a Shield with several Pins left
- **THEN** the remaining Pin nearest to the impact point is removed

### Requirement: Click knocks a Pin
A mouse click on a Shield MUST knock off exactly one remaining Pin and MUST NOT damage or expose any covered bit in that click.

#### Scenario: Click hits an ACTIVE Shield
- **WHEN** the player clicks inside the area of a Shield that still has Pins
- **THEN** one Pin is knocked off and no bit loses health

#### Scenario: Click outside a Shield
- **WHEN** the player clicks a bit that is not covered by a Shield
- **THEN** the click behaves as before and damages the bit

### Requirement: Loose Shield falls on the next impact
When the last Pin is knocked off, the Shield MUST become LOOSE and remain in place with no Pins. The next pulse collision or mouse click on a LOOSE Shield MUST start its fall. At that moment the Shield MUST stop colliding, its covered bits MUST become exposed, and those bits MUST be destructible immediately, including by the same pulse movement that triggered the fall.

#### Scenario: Last Pin makes the Shield loose
- **WHEN** the last remaining Pin is knocked off
- **THEN** the Shield becomes LOOSE and stays in place without Pins

#### Scenario: Loose Shield is hit
- **WHEN** a pulse collides with a LOOSE Shield
- **THEN** the Shield starts falling, stops colliding immediately, and the pulse continues into the newly exposed bits

#### Scenario: Loose Shield is clicked
- **WHEN** the player clicks a LOOSE Shield
- **THEN** the Shield starts falling, stops colliding immediately, and no covered bit is damaged by that click

### Requirement: Shield fall animation and rewards
A falling Shield and its knocked Pins SHALL animate by falling under gravity with a slight rotation and a progressive fade out. Falling animations MUST use fixed-size pools and MUST NOT grow while the game runs. Falling Pins and falling plates MUST NOT grant bits or cycles when they disappear.

#### Scenario: Pin falls after being knocked
- **WHEN** a Pin is knocked off
- **THEN** it falls with gravity, rotates slightly, fades out, and disappears without granting a reward

#### Scenario: Plate falls when loose
- **WHEN** a LOOSE Shield is hit or clicked
- **THEN** the whole plate falls with gravity, rotates slightly, fades out, and disappears without granting a reward

### Requirement: Shield achievements and sounds
`pinsKnocked` MUST increase only when a real Shield Pin is knocked off. `platesBroken` MUST increase only when a real Shield plate starts to fall. Protected bits MUST NOT feed these counters. Knocking a Pin MUST play the `pin` sound and starting a plate fall MUST play the `plate` sound.

#### Scenario: Breaking a protected bit
- **WHEN** a protected bit is destroyed
- **THEN** `platesBroken` does not increase

#### Scenario: Knocking a Shield Pin
- **WHEN** a Pin is knocked off a real Shield
- **THEN** `pinsKnocked` increases by one and the `pin` sound plays

#### Scenario: Breaking a Shield plate
- **WHEN** a LOOSE Shield starts to fall
- **THEN** `platesBroken` increases by one and the `plate` sound plays

### Requirement: Shield persistence
The save format SHALL be 4 and SHALL store existing Shields with their column, row, width, height, Pin states, and state. Saves with formats 1, 2, and 3 MUST still load without Shields, and a Shield appears when the next sector is generated. Falling Shields MUST NOT be saved.

#### Scenario: Save and load a sector with a Shield
- **WHEN** a sector containing an ACTIVE or LOOSE Shield is saved and loaded
- **THEN** the Shield returns at the same position and size with the same remaining Pins and state

#### Scenario: Load an older save
- **WHEN** a format 1, 2, or 3 save is loaded
- **THEN** the game loads normally without Shields and keeps the saved bits, health, cycles, and achievements

#### Scenario: Invalid Shield data
- **WHEN** saved Shield data has invalid dimensions, position, Pin length, or state
- **THEN** the save is rejected as invalid

### Requirement: Shield guidance and version
The game SHALL explain Shields in the player hint. The release SHALL be version 0.10.0 and the roadmap SHALL move Offline progress to 0.11.0.

#### Scenario: Player reads the hint
- **WHEN** the player looks at the game hint
- **THEN** it explains that a Shield covers bits and can be removed by knocking off its Pins

#### Scenario: Version and roadmap
- **WHEN** the release is built
- **THEN** the version is 0.10.0 and the roadmap lists Offline progress as 0.11.0
