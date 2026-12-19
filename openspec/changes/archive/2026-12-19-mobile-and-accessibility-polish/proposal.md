## Why

The game currently works with mouse and keyboard on desktop, but touch play, narrow screens and assistive technology are only partially covered. Taps on the canvas need to stay instant and safe from multi-touch, the sidebar must remain comfortable below tablet width, every modal must fit small viewports, and keyboard focus plus dialog semantics must be clear without breaking the retro pixel style.

## What Changes

- Canvas touch input accepts only primary pointers, keeps instant tap-to-break behavior, suppresses touch hover and the long-press context menu, and clears hover state on release or cancellation.
- Responsive layout collapses the sidebar under the canvas at `900px` or narrower, adds compact touch-friendly adjustments at `600px` or narrower, and prevents horizontal page overflow.
- Every modal fits within the viewport at `92dvh` or less and scrolls vertically when needed, with compact mobile padding and action rows.
- Dialogs expose `role="dialog"`, `aria-modal="true"` and a labelled title; the RAM map gets a labelled heading in both languages.
- New bilingual `aria-label` strings cover modal close and dialog controls, and a consistent `:focus-visible` ring uses the `--star` token from `DESIGN.md`.
- Sidebar tabs and shop buttons receive slightly roomier touch targets on small screens while keeping the current pixel-art shape.
- Version bumps from `0.32.0` to `0.33.0` because this is a new roadmap feature, with changelog, roadmap and design notes updated.

## Capabilities

### New Capabilities
- `touch-canvas-input`: primary-pointer touch input, hover cleanup and long-press context-menu prevention on the game canvas.
- `responsive-mobile-layout`: one-column layout at tablet width, compact phone adjustments, touch-friendly controls and no horizontal overflow.
- `accessible-dialogs-and-focus`: dialog roles and labels, bilingual accessible names, visible keyboard focus and contrast-safe text.

### Modified Capabilities
- `sidebar-tabs`: the small-screen layout requirement now applies at `900px` and narrower, with additional compact touch adjustments at `600px` and narrower.

## Impact

- `index.html`: dialog attributes and map title id.
- `src/style.css`: responsive breakpoints, modal sizing/scrolling, touch affordances and focus-visible ring.
- `src/Game.ts`: pointer filtering, hover cleanup and context-menu handling on the canvas.
- `src/i18n.ts`: new English and Spanish accessible labels.
- `src/UI.ts`: dialog labels and any control aria updates.
- `tests/`: touch input, modal semantics and i18n tests.
- `README.md`, `DESIGN.md`, `package.json`, `package-lock.json`: version and documentation updates.
- No save format change, new dependency or new game balance value.
