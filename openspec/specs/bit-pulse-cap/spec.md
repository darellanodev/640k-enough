# bit-pulse-cap Specification

## Purpose

Define the dynamic pulse purchase caps of the Bit architecture tier, their enforcement, and their display in the Shop.

## Requirements

### Requirement: Cell-driven Bit pulse caps
The Bit architecture tier SHALL limit pulse purchases with dynamic caps derived from completed Cells: Normal pulses start at a cap of 3 and gain 1 every 2 completed Cells, and special pulses (Blast and temporary Piercing) start at a cap of 1 and gain 1 every 4 completed Cells. Each effective cap SHALL be clamped to its absolute maximum (`extraPulse` 49, `explosivePulse` 5, temporary Piercing `sectorLimit` 3). Caps SHALL apply only when `architectureTier` is `bit`. Completed Cells SHALL be derived from state as `finished ? TOTAL_SECTORS : sector - 1`, without adding a save field or changing `SAVE.format`.

#### Scenario: Normal and special caps grow with completed Cells
- **WHEN** `cellsCleared` is 0, 1, 2, 4, 8, 12 or 16
- **THEN** the effective Normal cap is 3, 3, 4, 5, 7, 9 and 11 respectively
- **AND** the effective Blast and Piercing caps are 1, 1, 1, 2, 3, 3 and 3 respectively
- **AND** the Blast cap reaches 4 at 12 completed Cells and 5 at 16 completed Cells, while Piercing clamps to 3

#### Scenario: Absolute maxima cap the dynamic values
- **WHEN** enough Cells are cleared for Normal to exceed 49 or Blast to exceed 5
- **THEN** the effective caps remain 49 and 5

#### Scenario: Caps apply only to the Bit tier
- **WHEN** the architecture tier is `cell`, `chip` or `bank`
- **THEN** dynamic Bit caps are not used to block or label those tier pulse upgrades

#### Scenario: Old saves keep progress above the cap
- **WHEN** a save loads in the Bit tier with an upgrade level above the current dynamic cap
- **THEN** the saved level and existing pulses remain unchanged
- **AND** further purchases are blocked until the dynamic cap rises above the saved level

### Requirement: Server-side Bit cap enforcement
`Shop.buy` SHALL reject Bit-tier `extraPulse` and `explosivePulse` purchases when the current level is at or above the effective dynamic cap, and `Game.canBuyTemporaryPiercing` and `Game.buyTemporaryPiercing` SHALL reject temporary Piercing purchases when the current per-Cell count is at or above the effective Piercing cap. Rejected purchases SHALL NOT spend Cycles or change any level.

#### Scenario: Blocked purchase changes nothing
- **WHEN** a player at the current Normal, Blast or temporary Piercing cap attempts to buy another pulse below the absolute maximum
- **THEN** the purchase is rejected
- **AND** no Cycles are spent and the level or per-Cell count is unchanged

#### Scenario: Completing the next Cell allows another purchase
- **WHEN** the player completes the Cell that raises the effective cap
- **THEN** the next purchase up to the new cap is allowed if affordable

### Requirement: Shop dynamic cap display
`ShopItem` SHALL expose whether a Bit upgrade is blocked by the dynamic cap, the current effective cap and the next Cell that expands it. `TemporaryPiercingItem` SHALL expose the current effective per-Cell limit, absolute limit, cap-blocked state and next expanding Cell. When a Bit upgrade is at or above its cap and the cap is below its absolute maximum, the Shop row SHALL be disabled and show `LÍMITE level/cap · SE AMPLÍA EN CELDA N` in Spanish or `CAP level/cap · EXPANDS AT CELL N` in English, where `N` is `2 * (floor(cellsCleared / 2) + 1)` for Normal and `4 * (floor(cellsCleared / 4) + 1)` for special pulses. At the absolute maximum the existing MAX/maxed display SHALL be used. The temporary Piercing panel SHALL show the same cap-blocked label and disabled button when its effective limit is reached below 3, and otherwise show the existing count/limit display.

#### Scenario: Normal cap row in Spanish and English
- **WHEN** Normal Pulse is at level 3, the effective cap is 3 and `cellsCleared` is 1
- **THEN** the row is disabled and shows `LÍMITE 3/3 · SE AMPLÍA EN CELDA 2` in Spanish and `CAP 3/3 · EXPANDS AT CELL 2` in English

#### Scenario: Blast cap row names the next four-Cell boundary
- **WHEN** Blast Pulse is at level 1, the effective cap is 1 and `cellsCleared` is 1
- **THEN** the row is disabled and shows the next expansion at Cell 4

#### Scenario: Temporary Piercing panel shows the effective cap
- **WHEN** the player has bought 1 temporary Piercing Pulse while its effective limit is 1
- **THEN** the Piercing purchase is disabled and the panel shows the cap label with its next expanding Cell
- **AND** when the effective limit reaches 3 and the count is 3, the existing 3/3 count/limit display is used

#### Scenario: Language change updates cap labels
- **WHEN** the language changes while a cap-blocked shop row or temporary Piercing panel is visible
- **THEN** its cap label and description update to the selected language
