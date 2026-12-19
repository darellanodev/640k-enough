# touch-canvas-input Specification

## Purpose

Define touch and pointer behavior on the game canvas so taps stay instant, coordinate mapping stays correct and multi-touch or long-press actions do not break bits unexpectedly.

## ADDED Requirements

### Requirement: Canvas accepts primary-pointer taps immediately
The game canvas SHALL break the targeted bit on `pointerdown` for primary pointers only, using the existing CSS-to-canvas coordinate mapping. Secondary pointers and non-primary touches MUST NOT trigger a break, and a touch MUST NOT wait for a click delay or produce a duplicate break.

#### Scenario: Primary tap breaks the targeted bit
- **WHEN** a primary touch pointer goes down on a bit in the canvas
- **THEN** the bit at the mapped canvas coordinates is broken immediately on `pointerdown`
- **AND** the tap produces no duplicate break on a later click event

#### Scenario: Responsive canvas coordinates
- **WHEN** the canvas is displayed at a smaller responsive CSS size or has a CSS border
- **THEN** the touch coordinates are mapped through the canvas bounding box and border offsets to the 960x600 canvas coordinates
- **AND** the bit under the finger is the one that receives the break

#### Scenario: Secondary pointer is ignored
- **WHEN** a second finger or non-primary pointer touches the canvas while a primary pointer already exists
- **THEN** that non-primary pointer does not break any bit
- **AND** it does not change the primary pointer's hover or input state

#### Scenario: Context menu is suppressed on the canvas
- **WHEN** a touch or mouse long-press fires `contextmenu` on the game canvas
- **THEN** the browser context menu is prevented on the canvas
- **AND** the page context menu remains available outside the canvas

### Requirement: Touch input does not leave hover state behind
Canvas hover SHALL be driven by mouse movement only. Touch movement MUST NOT create a hover highlight, and pointer release, cancellation or leaving the canvas SHALL clear the stored pointer so no stale hover remains.

#### Scenario: Touch drag does not create hover
- **WHEN** a touch pointer moves across the canvas
- **THEN** the stored pointer and hover highlight are not updated by that movement

#### Scenario: Touch end clears hover
- **WHEN** a touch pointer ends, is cancelled or leaves the canvas
- **THEN** the stored pointer is cleared and no hover highlight remains

### Requirement: Canvas keeps touch scrolling and removes browser touch artifacts
The game canvas SHALL keep `touch-action: manipulation`, disable text selection and use a transparent tap highlight so taps feel immediate without blocking page scrolling.

#### Scenario: Canvas touch CSS contract
- **WHEN** the game stylesheet is applied to the canvas
- **THEN** the canvas has `touch-action: manipulation`
- **AND** `user-select: none`
- **AND** `-webkit-tap-highlight-color: transparent`

#### Scenario: Page still scrolls from the canvas
- **WHEN** the player swipes vertically starting on the canvas
- **THEN** the page can scroll to reach the sidebar below
- **AND** no swipe or pinch gesture is implemented by the game
