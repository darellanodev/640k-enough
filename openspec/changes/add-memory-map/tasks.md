## 1. Map logic and config

- [x] 1.1 Create `src/MemoryMap.js` with pure helpers: `toBankChipCell(index)`, `toGlobalIndex(bank, chip, cell)`, `cellStatus(index, currentIndex, finished)`, `cellsInBank(bank)`, `cellsInChip(bank, chip)`, and a hit-test helper for the System grid.
- [x] 1.2 Implement a `MemoryMap` class that tracks the current level/target and draws the System canvas (128 x 80) and Bank/Chip/Cell mini-grids into a supplied canvas context, using `imageSmoothingEnabled = false` and integer pixel snapping.
- [x] 1.3 Add map colors (`mapDone`, `mapPartial`, `mapEmpty`, `mapHere`, `mapLine`) and a `MAP` config block to `src/config.js`.

## 2. Game integration

- [x] 2.1 Add `paused`, `pause()` and `resume()` to `src/Game.js`; make the animation loop skip `update()` while paused so pulses freeze but the scene stays visible.
- [x] 2.2 Add `Game.getMemoryMapData()` returning `{ sector, currentIndex, finished, currentBits }`, where `currentBits` is a 512-entry plain array of the active Cell's bit state (no `Grid`/`BitBlock` objects).

## 3. UI, markup and styles

- [x] 3.1 Add the `<dialog id="memory-map" class="memory-map">` markup to `index.html`: breadcrumbs, stats line, `#map-viewport`, Close button and hint.
- [x] 3.2 Wire `UI.bindMemoryMap(getData, onOpen, onClose)` in `src/UI.js`: open via the LOCATION card, render System/Banks/Chips/Cells, breadcrumbs, left-click zoom in, right-click zoom out, Escape/Close dismissal, and close-only-on-active-Cell click.
- [x] 3.3 Connect `UI` to `Game` in `src/main.js` (map data getter plus pause/resume callbacks) without `UI` importing `Game`.
- [x] 3.4 Style the modal in `src/style.css` with the game palette, 3px borders, hard shadow, VT323 labels, `YOU ARE HERE` highlight and a `prefers-reduced-motion` fallback.

## 4. Docs, cleanup and version

- [x] 4.1 Update `AGENTS.md`: add `src/MemoryMap.js` to the architecture table and to the canvas-drawing file list.
- [x] 4.2 Delete `map-tmp.html` and `map-tmp-readme.md`.
- [x] 4.3 Update `README.md` (how to play, folder structure, roadmap, changelog) and bump to 0.11.0 with `npm version 0.11.0 --no-git-tag-version`; move Offline progress to 0.12.0.

## 5. Tests and verification

- [x] 5.1 Add `tests/MemoryMap.test.js` covering index conversions, complete/partial/empty classification, cells per bank/chip, and System hit-testing.
- [x] 5.2 Run `pnpm test:run` and fix any failures.
- [x] 5.3 Run `pnpm build` and confirm it succeeds.
- [x] 5.4 Run `openspec validate add-memory-map` and manually verify in the browser: open from LOCATION, zoom in/out, breadcrumbs, `YOU ARE HERE`, pause/resume, active-Cell close, Escape/Close, and `v0.11.0`.
