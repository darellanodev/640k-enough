## Why

The in-game INTRO button replays a cinematic that adds little value after the run starts, while new players have no quick reference for the core rules. At the same time, debug tooling can reach a public build without any obvious on-screen warning, and the System tab already has the data to keep prestige progress visible before the first reboot.

## What Changes

- Replace the header INTRO replay button with a compact `?` Help button.
- Add a pixel-art Help modal that pauses the game and summarizes the objective, bits, shields, pulses, offline progress, reboot, the 640 KB RAM Map and achievements. It closes with a CLOSE/CERRAR button or Escape and resumes the game.
- Keep the intro cinematic as the automatic first-run/NEW GAME experience; remove the manual replay entry point.
- Show a persistent, localized DEBUG MODE banner at the top of the screen while `DEBUG_MODE` is true, painted above dialogs; render nothing when false.
- Keep BIOS Chips, Reboots and Cycle Bonus rows always visible in the System tab, including below 64 KB, and use a clearer Spanish Reboot label.
- Add English and Spanish strings for all new UI text.

## Capabilities

### New Capabilities

- `help-modal`: compact Help entry point and modal with essential gameplay instructions, pause/resume behavior, close controls and localized content.

### Modified Capabilities

- `game-intro`: the intro opens automatically for the first run/NEW GAME only; the title-bar replay button is removed.
- `debug-mode`: an always-visible DEBUG MODE banner appears while the flag is on and is absent from the DOM when off.
- `prestige-system`: BIOS Chips, Reboots and Cycle Bonus stay visible before unlock, together with progress toward 64 KB.
- `internationalization`: new Help, Reboot and Debug banner strings in English and Spanish, and updated top-bar control wording.
- `design-system-doc`: document the Help button/modal, the debug banner and the always-visible prestige status rows.

## Impact

- `index.html`: remove the INTRO button, add the Help button and `#help` dialog.
- `src/UI.ts`: Help bindings/open/close, debug banner creation, prestige rendering remains behavior-compatible.
- `src/i18n.ts`: new keys, remove unused intro-button labels.
- `src/style.css`: Help modal and debug banner styles using existing design tokens.
- `src/main.ts`: pause/resume wiring for the Help modal.
- `tests/UI.test.ts`: Help modal, INTRO replacement, permanent prestige rows and debug banner coverage.
- `README.md` and `DESIGN.md`: feature documentation and version history.
