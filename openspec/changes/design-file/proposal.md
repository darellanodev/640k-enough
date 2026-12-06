## Why

The project has a clear visual identity, but the rules live implicitly across `index.html`, `src/style.css`, `src/config.js`, and canvas classes. A single design guide makes future UI work consistent and prevents accidental drift (wrong colors, rounded corners, new fonts, or non-pixel effects).

## What Changes

- Add a root `DESIGN.md` that documents the current design system as the strict visual reference for future features.
- Capture the real tokens and patterns already used by the game: palette, typography, UI components, canvas/pixel rules, and layout/spacing.
- No runtime behavior, game logic, save format, or dependency changes.

## Capabilities

### New Capabilities
- `design-system-doc`: A root design guide that documents the project's visual identity, color tokens, typography, UI components, and layout rules.

### Modified Capabilities
- None.

## Impact

- Affected code: new documentation file `DESIGN.md` only (no source code changes).
- APIs/dependencies/systems: none.
- Future UI/canvas changes should follow `DESIGN.md` together with existing `AGENTS.md` pixel-art rules.
