## Why

New players start directly in a memory sector with no story or explanation of the 640 KB goal. A short first-run intro gives the game a memorable retro character moment and states the challenge in the game's own voice.

## What Changes

- Add an intro modal shown before the first game session.
- Render a 16x16 pixel-art engineer portrait from `src/data/intro_avatar.json` on a 128x128 pixelated canvas.
- Animate eyes and mouth independently: talk frames while the dialogue types, random blinks while idle, and a closed mouth when typing stops.
- Type the intro dialogue letter by letter, with click-to-complete behavior.
- Play a short retro voice blip for each visible non-space character, respecting mute and browser audio lock.
- Add a prominent `START SYSTEM` button that closes the intro and begins play.
- Persist `introSeen` in the save data so the intro appears automatically only on the first run. Increase the save format from 5 to 6 and migrate older saves.
- Add a discreet `INTRO` button in the title bar to replay the intro at any time; replay pauses and resumes the game.
- Document the new modal, portrait, and title-bar control in the design guide.

## Capabilities

### New Capabilities

- `game-intro`: First-run intro modal behavior, portrait animation, typewriter dialogue, voice blips, save persistence, replay, and game lifecycle integration.

### Modified Capabilities

- `design-system-doc`: Document the intro modal, pixelated avatar canvas, and title-bar `INTRO` control inside the existing visual design rules.

## Impact

- New module: `src/Intro.ts` (DOM-free portrait animation, typewriter state, and rendering).
- Updated: `src/UI.ts`, `src/Sound.ts`, `src/Save.ts`, `src/config.ts`, `src/main.ts`, `index.html`, `src/style.css`.
- Updated docs: `AGENTS.md`, `DESIGN.md`, `README.md`.
- Save data gains `introSeen`; old saves migrate without losing progress.
- Version increases from `0.13.0` to `0.14.0`.
- No new dependencies or runtime libraries.
