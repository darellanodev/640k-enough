# accessible-dialogs-and-focus Specification

## Purpose

Define accessible names, modal semantics, keyboard focus visibility and contrast for the game's controls and dialogs in both English and Spanish.

## ADDED Requirements

### Requirement: Dialogs expose modal semantics and labelled titles
Every native dialog SHALL declare `role="dialog"`, `aria-modal="true"` and `aria-labelledby` pointing to its visible title heading. The 640K RAM Map title MUST have an id and the dialog MUST reference it.

#### Scenario: Dialog attributes
- **WHEN** the intro, help, RAM map, title screen, offline progress, reboot or victory dialog is present in the document
- **THEN** it has `role="dialog"` and `aria-modal="true"`
- **AND** its `aria-labelledby` points to an existing heading that names the dialog

#### Scenario: Keyboard dialog behavior is preserved
- **WHEN** the player presses `Escape` while help, the RAM map or the reboot dialog is open
- **THEN** the dialog closes (reboot behaves as cancel)
- **AND** title screen, offline progress, victory and first-run intro still prevent Escape and stay open

### Requirement: Controls have bilingual accessible names
Icon, symbol and stateful controls SHALL expose descriptive English and Spanish accessible names from `i18n.ts` where their visible content is symbolic or stateful, including the help button, language buttons, sound control and dialog close controls. State attributes such as `aria-pressed` MUST stay synchronized with the visible state.

#### Scenario: English and Spanish labels
- **WHEN** the active locale is English or Spanish
- **THEN** icon and symbol controls expose the matching locale's accessible label
- **AND** switching language updates those labels without reload

#### Scenario: Sound control state
- **WHEN** the player toggles sound
- **THEN** the sound control's accessible name and `aria-pressed` state match the new sound state
- **AND** the visible sound text remains consistent with the active locale

### Requirement: Keyboard focus is consistently visible
Every interactive control SHALL show a visible focus indicator when focused via keyboard, using the `--star` token or an equally visible existing accent treatment with no removal of outlines. The indicator MUST be distinguishable on the dark background and panel surfaces.

#### Scenario: Tab navigation shows focus
- **WHEN** the player moves through header buttons, HUD controls, canvas, tabs, shop buttons, map cards, dialog actions and links using `Tab` or arrow keys
- **THEN** the focused control displays a visible focus ring or accent outline
- **AND** pointer clicks do not force the keyboard ring

#### Scenario: Focus ring uses the star token
- **WHEN** a control receives keyboard focus through `:focus-visible`
- **THEN** it displays an outline using `var(--star)` (or a component-specific star-accented treatment)
- **AND** the outline has sufficient contrast against the adjacent panel or background

### Requirement: Informative text has legible dark-mode contrast
Informative interface text SHALL meet at least WCAG AA contrast (`4.5:1` for normal text) against its dark surface, and focus indicators and control boundaries SHALL remain clearly visible. Decorative or purely graphical canvas pixels are excluded.

#### Scenario: Text contrast check
- **WHEN** informative HUD, sidebar, modal, tooltip and toast text is rendered on its configured dark background
- **THEN** its text-to-background contrast ratio is at least `4.5:1`
- **AND** any failing token is adjusted without changing the overall dark palette or pixel-art look
