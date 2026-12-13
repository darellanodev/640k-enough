## Why

Progress stops completely when the page is closed, so returning players find nothing new. Offline progress lets a saved run keep clearing bits at a reduced rate and rewards the player with a clear welcome summary.

## What Changes

- Add an offline progress model in a new pure module `src/Offline.ts` (no DOM) that estimates bits, sectors and CPU Cycles earned while the game was closed.
- Add `OFFLINE` constants to `src/config.ts`: minimum absence, maximum hours, efficiency, and model weights.
- Persist `lastSeenAt` in the save and raise the save format from 10 to 11, keeping formats 1-10 loadable with no offline gain when the timestamp is missing.
- Only refresh `lastSeenAt` while the page is visible, so background autosaves do not erase offline time.
- Apply offline results in `Game.ts`: advance sectors, destroy the first N bits of a partial sector in scan order, add CPU Cycles, clamp at 640 KB / sector 10,240, and reconcile achievements silently.
- Show a blocking pixel-art modal after CONTINUE GAME with elapsed time, bits/sectors cleared and CPU Cycles gained; COLLECT closes it and reveals achievement toasts.
- Add EN and ES text for the modal in `src/i18n.ts`.
- Cover the model, save compatibility and achievement reconciliation with Vitest tests.
- Update README, DESIGN and AGENTS docs, and bump the version to 0.22.0.

## Capabilities

### New Capabilities
- `offline-progress`: offline calculation rules, save timestamp, application to game state and the welcome summary modal.

### Modified Capabilities
- `title-screen`: CONTINUE GAME may now show the offline summary before play resumes.

## Impact

- New file: `src/Offline.ts`.
- Modified: `src/config.ts`, `src/Save.ts`, `src/Game.ts`, `src/main.ts`, `src/UI.ts`, `src/i18n.ts`, `index.html`, `src/style.css`.
- Tests: new `tests/Offline.test.ts`, plus save and game coverage where needed.
- Docs: `README.md`, `DESIGN.md`, `AGENTS.md`.
- Save format 11; formats 1-10 still load.
- No new dependencies.
