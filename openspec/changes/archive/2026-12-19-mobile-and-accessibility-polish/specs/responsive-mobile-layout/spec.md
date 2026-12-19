# responsive-mobile-layout Specification

## Purpose

Define how the game layout, sidebar and modals adapt to tablet and phone widths without horizontal overflow or unusable touch targets.

## ADDED Requirements

### Requirement: Sidebar stacks below the canvas at 900px and narrower
At viewports `900px` wide or narrower, the application SHALL use a single-column layout with the title bar, HUD, game canvas and sidebar stacked in that order. The canvas SHALL use the available column width and the sidebar MUST NOT remain sticky or height-constrained.

#### Scenario: Tablet-width one-column layout
- **WHEN** the viewport width is 900px or less
- **THEN** the app grid has one column with areas `title`, `hud`, `screen` and `shop` in order
- **AND** the game canvas is displayed above the sidebar
- **AND** the sidebar is static with no maximum height or inner vertical scroll

#### Scenario: Canvas scales without horizontal overflow
- **WHEN** the viewport is 900px or narrower
- **THEN** the game frame and canvas fit within the available width
- **AND** the page has no horizontal scrollbar

### Requirement: Phone layout adds compact, touch-friendly adjustments
At viewports `600px` wide or narrower, the layout SHALL reduce spacing, use a two-column HUD with the location control spanning the full row, and keep tabs and shop purchase buttons at least 40px high where practical for finger taps. All text and controls MUST remain readable without horizontal overflow.

#### Scenario: Compact HUD and controls at 600px
- **WHEN** the viewport width is 600px or less
- **THEN** the HUD uses two columns and the location control spans the full row
- **AND** the four sidebar tabs remain visible and selectable with a minimum touch height of 40px
- **AND** shop purchase buttons have a minimum touch height of 40px

#### Scenario: Spanish text does not overflow on narrow screens
- **WHEN** the active locale is Spanish and the viewport is 600px or narrower
- **THEN** HUD labels, tabs, shop rows and modal actions wrap or fit without horizontal overflow
- **AND** buttons keep their text fully visible

### Requirement: Every modal fits within small viewports
All native dialogs and their panels SHALL fit within the viewport on small screens using a maximum height of `92dvh`, vertical scrolling when content exceeds that height and a width capped to the viewport. Title, offline and intro panels MUST NOT be clipped off-screen.

#### Scenario: Tall and short modal content
- **WHEN** any dialog opens on a viewport whose height is shorter than its content
- **THEN** the dialog panel stays within the viewport
- **AND** its content scrolls vertically so every action remains reachable
- **AND** no dialog causes horizontal page overflow

#### Scenario: Compact modal spacing
- **WHEN** a dialog opens at 600px wide or narrower
- **THEN** panel padding and gaps are compacted
- **AND** title-screen record rows and action rows wrap within the panel
- **AND** close, collect, cancel and confirm controls remain visible or reachable by scrolling
