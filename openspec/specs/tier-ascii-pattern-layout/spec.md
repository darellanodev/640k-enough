# tier-ascii-pattern-layout Specification

## Purpose

Define validation, sparse layout, deterministic selection and breathable margins for global ASCII tier patterns.

## Requirements

### Requirement: Tier ASCII catalogs are valid
The game SHALL validate and load tier ASCII catalogs before constructing a tier board.

#### Scenario: Catalog dimensions and counts are valid
- **WHEN** the tier catalog test or game catalog loader inspects `cell-patterns.json`, `chip-patterns.json` or `bank-patterns.json`
- **THEN** every pattern SHALL have uniform row widths
- **AND** each Cell pattern SHALL contain exactly 16 `#`
- **AND** each Chip pattern SHALL contain exactly 64 `#`
- **AND** each Bank pattern SHALL contain exactly 10 `#`

### Requirement: Tier boards use global ASCII silhouettes
A non-Bit tier board SHALL use the real dimensions of a selected pattern as its layout and SHALL create units only at `#` positions.

#### Scenario: Sparse global layout
- **WHEN** a tier board is generated
- **THEN** `.` positions SHALL remain empty holes
- **AND** `#` positions SHALL receive the tier's units in deterministic row-major scan order
- **AND** the board SHALL use the selected pattern's row and column dimensions

#### Scenario: Pattern is centered with breathing room
- **WHEN** a selected pattern is laid out on the 960×600 canvas
- **THEN** the composition SHALL be centered
- **AND** perimeter margins SHALL target approximately 64–80 px where the pattern and canvas geometry permit

### Requirement: Pattern selection is deterministic
The game SHALL rotate tier patterns from hierarchy progress indexes.

#### Scenario: Hierarchy-based selection
- **WHEN** a tier board is generated
- **THEN** a Cell pattern SHALL be selected from the current Chip index
- **AND** a Chip pattern SHALL be selected from the current Bank index
- **AND** a Bank pattern SHALL be selected from the current Bank index
- **AND** save restore SHALL derive the same pattern selection for the same tier and progress
