## Why

The game currently jumps straight into play or the System Intro on load, so there is no front door to resume or start deliberately, and no place to show historical progress or author credit. A title screen gives the game a proper entry point.

## What Changes

- Show a centered title screen overlay on launch, with gameplay stopped while it is visible.
- Show **CONTINUE GAME** (highlighted) only when a valid save exists; it resumes the saved run directly without showing the System Intro.
- Keep **NEW GAME** always available. When a save exists, ask for an in-button confirmation (like the Reset button) before erasing it, then open the System Intro and start a fresh run after START SYSTEM.
- Persist the historical **best record** (best RAM KB + furthest location) in `localStorage` under its own key, independent of the run save, updating automatically when the player beats it.
- Render a footer with a 64x64 creator logo (`/logo_da_rounded_mini_64.png`, clean fallback if missing), "Created by Darellanodev", and a "★ Star on GitHub" link that opens `https://github.com` in a new tab.
- Remove the temporary `title-screen-tmp.html` mockup.

## Capabilities

### New Capabilities
- `title-screen`: launch overlay, continue/new-game flow, persistent best record, and footer credits.

### Modified Capabilities

## Impact

- Files: `src/UI.ts`, `src/Save.ts`, `src/config.ts`, `src/style.css`, `src/main.ts`, `src/Game.ts`, `src/types.ts`, `index.html`; docs `DESIGN.md`, `README.md`.
- Version: `0.14.1` -> `0.15.0` (`package.json`, `package-lock.json`).
- Removes `title-screen-tmp.html`.
- No new dependencies. The logo is referenced from `public/` and degrades gracefully until the file is added.
