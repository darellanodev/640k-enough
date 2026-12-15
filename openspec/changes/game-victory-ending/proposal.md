## Why

Clearing the final bit of Cell 10,240 currently stops the simulation with no acknowledgement, no sound and no way forward from the saved state. The game needs a clear ending that rewards the 640 KB milestone and lets the player continue through Reboot or return to the title screen.

## What Changes

- Add a single victory event when a run reaches the last bit of Cell 10,240, either during normal play or right after collecting offline progress.
- Play a synthesized victory fanfare from `Sound.ts`, respecting the global mute setting.
- Add a blocking victory modal with the retro header, animated pixel portrait dialogue, run summary (Cells cleared, BIOS Chips including pending chips from the run, Reboots, lifetime CPU Cycles earned) and two actions: REBOOT SYSTEM and TITLE SCREEN.
- REBOOT SYSTEM performs the existing Reboot directly, keeping the BIOS Chips earned by the completed run and starting a fresh run at Cell 1.
- TITLE SCREEN saves the completed run and returns to the title screen. CONTINUE GAME on a finished save reopens the victory modal.
- Add a Complete 640 KB debug button to the Debug Tools when `DEBUG_MODE` is true. It jumps to the last Cell and completes it through the normal path so achievements and the victory sequence fire.
- Add all new text in English and Spanish in `src/i18n.ts` and document the victory modal in `DESIGN.md`.
- Add tests for the normal and offline victory flows, direct Reboot from the victory modal, the finished-save CONTINUE flow and debug button visibility.
- Bump the version to `0.26.0`.

Out of scope: new enemy types, new Shop upgrades, price or balance changes, and save-format changes.

## Capabilities

### New Capabilities

- `victory-sequence`: Victory trigger at 640 KB, victory fanfare, blocking victory modal with portrait dialogue and run summary, REBOOT SYSTEM and TITLE SCREEN actions, finished-save CONTINUE behavior and localized defeat-of-640-KB copy.

### Modified Capabilities

- `offline-progress`: When offline progress reaches the final bit, COLLECT closes the offline summary and opens the victory sequence.
- `title-screen`: CONTINUE GAME on a finished save reopens the victory modal instead of resuming a stopped run.
- `prestige-system`: The victory modal's REBOOT SYSTEM action performs Reboot directly using the existing reward and reset rules.
- `debug-mode`: The Debug Tools section gains a Complete 640 KB button that jumps to the last Cell and completes it through the normal path; the section now has 6 buttons.
- `design-system-doc`: The design guide documents the victory modal, its portrait dialogue, summary rows and two actions.

## Impact

- `src/Game.ts`: victory callback, completion trigger and offline collect integration.
- `src/main.ts`: victory callback wiring, saving, title-screen and finished-save CONTINUE flow, direct Reboot from victory, debug Complete 640 KB wiring.
- `src/Sound.ts` and `src/config.ts`: victory fanfare definition.
- `src/UI.ts`, `index.html`, `style.css`: victory dialog, second Intro instance, localized summary and debug button.
- `src/i18n.ts`: English and Spanish victory and debug strings.
- Tests for Game, UI, i18n and integration flows.
- `README.md` and `DESIGN.md`.
- `package.json` and `package-lock.json` version update to `0.26.0`.
- No dependency changes and no save-format change.
