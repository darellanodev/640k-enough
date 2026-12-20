# destroyed-bit-outline Specification

## Purpose

Define the static outline that keeps destroyed Bits visible as empty slots in the Bit grid, its cached pixel-art rendering, and its guarantee that gameplay is unchanged.

## Requirements

### Requirement: Destroyed Bit cells show an empty outline
The Bit grid SHALL render a static inner outline in every slot whose Bit has been destroyed, so cleared memory cells stay visible as empty positions.

#### Scenario: Live Bit is destroyed
- **WHEN** a live Bit loses its last health and becomes destroyed
- **THEN** its slot shows a PIXEL-thick inner outline inset by PIXEL inside the block bounds
- **AND** the slot has no fill

#### Scenario: Destroyed protected Bit
- **WHEN** a Bit that had armor or protection is destroyed
- **THEN** its slot shows the same outline as any other destroyed Bit

#### Scenario: Pattern hole stays empty
- **WHEN** a grid position is an empty pattern hole with no Bit block
- **THEN** the position remains completely empty with no outline

### Requirement: Outline is cached and matches the design tokens
The Grid SHALL draw destroyed-Bit outlines into the existing grid cache layer, using the existing border color token at low opacity with pixel-snapped geometry.

#### Scenario: Grid cache redraws
- **WHEN** the Bit grid cache is redrawn after a Bit is destroyed
- **THEN** each destroyed Bit contributes an outline drawn in the cached canvas
- **AND** the outline uses `COLORS.border` at 0.35 global alpha

#### Scenario: No blur or fill
- **WHEN** a destroyed-Bit outline is drawn
- **THEN** it uses plain pixel-aligned rectangles with no blur, glow, gradient, or fill

#### Scenario: Canvas alpha is restored
- **WHEN** the outline is drawn with reduced opacity
- **THEN** the drawing context alpha is restored before drawing other grid elements

### Requirement: Outline does not change gameplay
Adding the destroyed-Bit outline SHALL NOT alter Bit health, rewards, collision, pulse caps, toasts, saves, or tier-board rendering.

#### Scenario: Destroying a Bit still awards its reward
- **WHEN** a Bit is destroyed
- **THEN** its reward and destruction side effects run exactly as before

#### Scenario: Higher tier boards are unchanged
- **WHEN** the Cell, Chip, or Bank architecture is active
- **THEN** their cleared-unit rendering is not changed by this feature
