# capacity-expanded-toast Specification

## Purpose

Define the capacity-expanded event emitted when Bit pulse caps rise and the reusable toast that announces it.

## Requirements

### Requirement: Capacity expanded event during active Bit play
The game SHALL emit `onCapacityExpanded` with a `CapacityExpandedEvent` whenever completing a Cell during active Bit-tier gameplay raises an effective pulse cap. The event kind SHALL be `normal` for Normal pulses or `special` for special pulses, and `limit` SHALL be the new effective limit. For special events, `limit` SHALL be the highest effective special cap, respecting Blast max 5 and temporary Piercing max 3. When both caps rise on the same Cell, events SHALL be emitted in the order normal then special. No event SHALL be emitted on save load, offline progress, debug or silent advances, Cell/Chip/Bank tier completions, or when a Cell completion does not raise a cap.

#### Scenario: Normal and special rise together
- **WHEN** the active Bit player completes Cell 4 and Cells 0 through 3 were previously complete
- **THEN** the game emits a `normal` event with the new effective Normal cap followed by a `special` event with the new highest special cap

#### Scenario: Special cap milestones
- **WHEN** the active Bit player completes Cells 4, 8, 12 and 16 in sequence
- **THEN** the special events report limits 2, 3, 4 and 5 respectively

#### Scenario: No event when a cap does not rise
- **WHEN** the active Bit player completes a Cell that only raises a cap already clamped at its absolute maximum or raises no cap
- **THEN** no capacity-expanded event is emitted for that cap

#### Scenario: Higher tier completion emits nothing
- **WHEN** the player completes a Cell while in the Cell, Chip or Bank tier
- **THEN** no capacity-expanded event is emitted

#### Scenario: Silent paths emit nothing
- **WHEN** sectors advance through offline progress, saved-game loading, debug shortcuts or a silent `advanceSector(false)` call
- **THEN** no capacity-expanded event is emitted

### Requirement: Capacity toast coordination and lifecycle
The UI SHALL show capacity-expanded notices in a reusable card placed below the Chip toast when it is visible, or at the top-left of the game frame otherwise, without covering or replacing the Chip toast, Bank banner or achievement toasts. Coincident notices SHALL be queued in FIFO order, each displayed for `CAPACITY_TOAST.durationMs`. The card SHALL display `Capacidad ampliada a X pulsos` or `Capacidad especial ampliada a X pulsos` in Spanish, and `Capacity expanded to X pulses` or `Special capacity expanded to X pulses` in English. It SHALL follow the pixel-art design tokens, respect reduced motion, update visible text on language change and not play a sound.

#### Scenario: Normal and special notices queue in order
- **WHEN** normal and special capacity-expanded events arrive together
- **THEN** the normal notice displays first and the special notice displays after it with FIFO queueing

#### Scenario: Placement below a visible Chip toast
- **WHEN** the Chip toast is visible and a capacity-expanded notice appears
- **THEN** the capacity card is positioned below the Chip toast without overlapping it

#### Scenario: Chip toast appears while capacity notice is visible
- **WHEN** the Chip toast appears while the capacity card is visible
- **THEN** the capacity card shifts below the Chip toast without being replaced or covering it

#### Scenario: Language change updates the visible notice
- **WHEN** the language changes while a capacity-expanded notice is visible or queued
- **THEN** its text uses the selected language

#### Scenario: Auto-dismiss and reduced motion
- **WHEN** the configured display duration elapses
- **THEN** the card hides automatically
- **AND** its transitions respect `prefers-reduced-motion`
