## 1. Pattern data and config

- [x] 1.1 Move `src/patterns.json` to `src/data/patterns.json` and keep the 10 valid 32x24 patterns (512 `#` each).
- [x] 1.2 Update `src/config.js`: set `GRID.rows` to 24, set `MAP.cellRows` to 24, bump `SAVE.format` to 5, and align related comments.

## 2. Grid and shield logic

- [x] 2.1 Refactor `src/Grid.js` to load patterns, select `patterns[(sector-1) % patterns.length]`, and generate 512 active `BitBlock`s only on `#` cells with random 0/1 values and existing health rules.
- [x] 2.2 Add a 32x24 spatial `cells` lookup (`BitBlock|null`) for block lookup/collision/click/hover/drawing so `.` holes are empty and passable.
- [x] 2.3 Update shield generation to require every covered cell to be an active non-covered `#` cell; allow sectors with no valid shield placement.
- [x] 2.4 Update grid serialization/restore for format 5 active-bit order and safe regeneration path for legacy saves.

## 3. Game state, save migration, and map data

- [x] 3.1 Update `src/Save.js` to accept formats 1-5, validate format 5 payloads, and expose enough info for legacy migration.
- [x] 3.2 Update `src/Game.js` load flow: format 5 restores exact patterned cell; formats 1-4 preserve sector/cycles/levels/achievements and regenerate the current cell pattern.
- [x] 3.3 Update `src/Game.js` `getMemoryMapData()` to return 32x24 (768) cell states distinguishing holes, destroyed active bits, and live 0/1 bits.

## 4. UI and memory map rendering

- [x] 4.1 Update `src/MemoryMap.js` to render 32x24 bit maps with distinct visuals for holes vs destroyed active bits vs live bits.
- [x] 4.2 Update `src/UI.js` memory-map cell rendering/text to use 32x24 canvases and show destroyed active bits out of 512.

## 5. Docs, versioning, and verification

- [x] 5.1 Update `README.md`, `AGENTS.md`, and `DESIGN.md` for the 32x24 patterned grid, 512 active bits, cyclic patterns, and save format 5 migration.
- [x] 5.2 Bump version to `0.12.0` with `npm version 0.12.0 --no-git-tag-version` and update README changelog/roadmap.
- [x] 5.3 Run verification (`npm run test:run`, `npm run build`) and fix any regressions.
