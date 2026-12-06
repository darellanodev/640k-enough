## Context

The HUD already shows the current location (`B00 › C00 › CELL 00`) and cumulative KB, but there is no way to see the full 640 KB journey or where the player sits inside it. The redesign-bar change left the LOCATION card as a semantically clickable-ready button, so the natural place to open a memory map is that card.

The game's data model is linear: `Game.state.sector` (1 to 10,240) identifies the active Cell; everything before it is complete, the active Cell is partially destroyed, and everything after it is empty. The save format stores only the active Cell, so the map needs no new persistence. The reference prototype (`map-tmp.html`) used simulated data and a DOM-heavy five-view layout; this change replaces it with a four-level view backed by real state and the game's own visual language.

## Goals / Non-Goals

**Goals**

- Open a 640K RAM map modal from the HUD LOCATION card.
- Render four semantic zoom levels (System, Banks, Chips, Cells) with real per-Cell progress.
- Show a blinking `YOU ARE HERE` marker at every level.
- Pause gameplay while the map is open and resume on close.
- Let the player jump back to play by clicking only the active Cell.
- Match the game's dark-mode pixel aesthetic exactly (palette, VT323, 3px borders, hard shadow, no pure white).
- Keep canvas drawing isolated in a new `src/MemoryMap.js` and DOM work in `UI.js`.

**Non-Goals**

- Replaying completed Cells or jumping to future Cells (needs per-Cell persistence the save does not have).
- Editing bits from the map.
- A fifth "play screen" view; clicking the active Cell simply closes the modal.
- New sounds or new dependencies.
- Changing the save format.

## Decisions

### 1. Native `<dialog>` for the modal

Use a single `<dialog id="memory-map">` with `.showModal()`. It provides focus trapping, `Esc` handling, a backdrop, and focus restoration for free. Alternative: a custom overlay div, which would require re-implementing all of that. Chosen: native dialog plus an explicit Close button.

### 2. Four views, no play view

The prototype had System -> Banks -> Chips -> Cells -> Play. Since the play screen is already the game itself and completed/future Cells are not playable, the map stops at Cells. Left-click zooms in, right-click on the viewport or a breadcrumb zooms out, `Esc`/Close dismisses. This keeps scope small and avoids a redundant fifth view.

### 3. Derive completion from `sector`

`currentIndex = sector - 1` (0-based). For a Cell index `i`:
- `i < currentIndex` -> complete
- `i === currentIndex` -> partial (or complete when `finished`)
- `i > currentIndex` -> empty

This reuses the existing save with no migration. The active Cell's mini-grid uses the real 512-bit state exposed by `Game`.

### 4. Hybrid DOM cards + canvas mini-grids

`UI.js` owns the dialog DOM: breadcrumbs, stat lines, and one `<button class="map-card">` per Bank/Chip/Cell so labels, focus and hover stay accessible. Each card contains a small `<canvas>` that `MemoryMap` draws into using the same pixel-snapping rules as the game. The System level is one larger canvas (128x80). Alternative: an all-canvas map with manual hit regions. That is fewer elements but loses native button semantics and crisp text; the hybrid matches the reference and the game's typography better.

### 5. Separate `MemoryMap.js` for logic and drawing

`src/MemoryMap.js` exports pure helpers (`toBankChipCell`, `toGlobalIndex`, `cellStatus`, `cellsInBank`, `cellsInChip`) and a small class that tracks the current level and renders System or mini-grids into a supplied canvas context. It has no DOM access, keeping the AGENTS.md boundary: canvas drawing lives in canvas modules, DOM in `UI.js`.

### 6. Pause via a `Game` flag

`Game` gains `paused`, `pause()` and `resume()`. The animation loop keeps running but skips `update()` while paused, so pulses freeze and the scene stays visible behind the modal. `UI` receives `onOpen`/`onClose` callbacks from `main.js`, which call `game.pause()`/`game.resume()`; `UI` never imports `Game`.

### 7. Map data exposed through `Game.getMemoryMapData()`

Return `{ sector, currentIndex, finished, currentBits }`, where `currentBits` is a 512-entry array describing the active Cell's bits. `Game` reads it from the grid and hands plain data to `UI`, preserving the no-DOM-in-Game and no-canvas-in-UI rules.

### 8. Palette from `config.js`

Add map colors to `COLORS` (`mapDone`, `mapPartial`, `mapEmpty`, `mapHere`, `mapLine`) and a `MAP` block for grid dimensions. `YOU ARE HERE` uses the existing cyan (`#5cc8da`) rather than pure white, respecting the "no pure white" pillar. Blinking uses a CSS animation disabled under `prefers-reduced-motion`.

### 9. Version 0.11.0

This is a new roadmap feature, so MINOR: `0.10.0 -> 0.11.0`. Offline progress moves to `0.12.0`, prestige/statistics/settings to `0.13.0`, `1.0.0` stays reserved. Update `package.json`, `package-lock.json` (via `npm version`), README roadmap/changelog.

## Risks / Trade-offs

- [Large or slow System canvas] -> Render 128x80 once per open at a fixed integer scale with `imageSmoothingEnabled = false`; only redraw on level change, not per frame.
- [Modal canvas sized wrong on first open] -> Size and DPR-scale canvases inside the open handler, after `showModal()`, when layout is known.
- [Opening during `pendingAdvance` shows a stale Cell] -> `getMemoryMapData()` reports 512/512 for `pendingAdvance`, so the map shows a full active Cell; closing returns to the normal advance.
- [Right-click also triggers the browser menu] -> Call `preventDefault()` only on the map viewport's `contextmenu` event.
- [Leaking grid objects into `UI`] -> `getMemoryMapData()` returns a plain array/typed array copy, not `Grid` or `BitBlock` instances.
- [Accessibility of disabled/future Cells] -> Render them as non-actionable cards with `aria-disabled="true"` and no click handler; the active Cell is the only clickable one.
- [Pixel text blur] -> Use the bundled VT323 font for labels and keep canvases on integer pixel scales.

## Migration Plan

No data migration. The save format stays at 4. The map is derived at open time from `sector`, current Cell bits and `finished`. Older saves (formats 1-3) already load through the existing path and produce valid map data.

## Open Questions

- None blocking. Exact card sizes and the System canvas scale will be tuned during implementation against the existing `.hud`/`.shop` pixel spacing.
