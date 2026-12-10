## Why

The game currently shows one static help paragraph below the canvas that players read once and then ignore, and it takes vertical space away from the play area. Contextual tips delivered at the exact moment a mechanic appears teach the game better and can be dismissed without clutter.

## What Changes

- Replace the static help paragraph under the canvas with a small TIP card anchored to the bottom-left corner inside the play area, with a ~12-16 px inner margin and dark-mode hard-edge styling.
- Each TIP card has a compact header with the `TIP` label on the left and a clickable `Close` control on the right, plus the tip text below.
- Show only one TIP card at a time. Queue additional tips FIFO without duplicates and show the next one automatically after a short ~300 ms pause once the player closes the current card.
- Add four progressive tips, each triggered by a specific in-game moment: manual clicking (`bits`), a Shield appearing (`shield`), steel-framed protected Bits (`protected`), and inspecting progress on the RAM Map after the first Cell (`map`).
- Persist the IDs of closed tips in save data so a tip is not shown again. Increase the save format from 6 to 7 and migrate older saves.
- Remove the static help paragraph from the HTML and document the TIP component in the design guide.
- Reset (full new game) clears the closed-tip history so tips can appear again.

## Capabilities

### New Capabilities

- `contextual-tips`: Progressive contextual TIP cards, single-card FIFO queue, close control, trigger conditions, and closed-tip persistence.

### Modified Capabilities

- `design-system-doc`: Document the TIP card component (placement, header, Close control, colors, borders, shadow, motion) inside the existing visual design rules.

## Impact

- Updated: `src/config.ts`, `src/Game.ts`, `src/Save.ts`, `src/UI.ts`, `src/main.ts`, `index.html`, `src/style.css`.
- Updated docs: `AGENTS.md`, `DESIGN.md`, `README.md`.
- Save data gains closed-tip IDs; older saves (formats 1-6) migrate without losing progress.
- Version increases from `0.15.1` to `0.16.0`.
- No new dependencies or runtime libraries.
