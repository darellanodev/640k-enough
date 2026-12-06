## Why

The game rewards clearing 5,242,880 bits across 10,240 Cells, but the HUD only shows the current location and a global KB tally. Players have no way to see where they are inside the 640 KB memory structure or how the whole journey is progressing. A zoomable in-game memory map turns that abstract total into a concrete, explorable place.

## What Changes

- The LOCATION card in the HUD becomes an actionable control that opens a new **640K RAM Map** modal.
- The map offers four semantic zoom levels: **System** (128 x 80, one pixel per Cell), **Banks** (10 cards), **Chips** (64 cards) and **Cells** (16 cards), matching the game's real memory hierarchy.
- Navigation: left-click zooms in, right-click or the breadcrumb bar zooms out. Escape and a Close button dismiss the modal.
- The map is fed by real save data: Cells before the current one are complete, the current Cell is partial with its real destroyed bits, and later Cells are empty. A blinking `YOU ARE HERE` marker highlights the player at every level.
- The game pauses while the map is open and resumes when it closes.
- Clicking the **active** Cell closes the map and returns to play. Completed and future Cells are informational only.
- The temporary reference files `map-tmp.html` and `map-tmp-readme.md` are removed after integration.
- No save format change: the map is derived from the existing `sector` and current Cell state.

## Capabilities

### New Capabilities

- `memory-map`: an interactive, zoomable 640K RAM map modal opened from the HUD LOCATION card, showing real per-Cell progress with semantic zoom and a current-position marker.

### Modified Capabilities

<!-- No existing requirement changes: hud-memory-hierarchy's LOCATION card was already specified as clickable-ready, and this change adds a new capability on top of it. -->

## Impact

- New file: `src/MemoryMap.js` (canvas drawing and map navigation logic, no DOM).
- Modified: `index.html` (dialog markup), `src/UI.js` (modal wiring), `src/Game.js` (pause/resume and map data), `src/main.js` (connections), `src/config.js` (map colors), `src/style.css` (modal styling).
- New tests: `tests/MemoryMap.test.js`.
- Docs: `AGENTS.md` (architecture and canvas list), `README.md` (feature, roadmap, changelog).
- Removed: `map-tmp.html`, `map-tmp-readme.md`.
- No new dependencies. No change to save format 4 or older formats.
