## 1. Configuration and save foundations

- [x] 1.1 Add an `INTRO` block to `src/config.ts` with the exact dialogue text, typewriter speed, portrait display size, and animation timings from `intro_avatar.json`.
- [x] 1.2 Add voice settings to `SOUND` in `src/config.ts`: square wave, low gain, 140-170 Hz range, 30-40 ms duration, and minimum gap.
- [x] 1.3 Raise `SAVE.format` to 6 in `src/config.ts`.
- [x] 1.4 Update `src/Save.ts` save shapes with `introSeen`, normalize missing values to false, and accept formats 1 through 6.
- [x] 1.5 Add unit tests proving format 5 saves load with `introSeen` false and format 6 saves preserve the value.

## 2. Intro controller

- [x] 2.1 Create `src/Intro.ts` as a DOM-free controller that imports `intro_avatar.json` and validates the palette and all four 16x16 frames.
- [x] 2.2 Draw the portrait through `get2d()` with smoothing disabled, separate eye and mouth state, and the four JSON frame combinations.
- [x] 2.3 Implement delta-time typewriter progress, text and voice callbacks, and `complete()` to reveal the full text and close the mouth.
- [x] 2.4 Implement the 90 ms talking mouth, 2.5-4 s random blink for 150 ms, reduced-motion handling, and full timer cleanup on close.
- [x] 2.5 Add unit tests for frame selection and voice filtering that ignores spaces.

## 3. Voice playback

- [x] 3.1 Add `Sound.playVoice()` using the configured frequency range, duration, and wave.
- [x] 3.2 Make `playVoice()` respect mute, `maxVoices`, and `minGap`, and return silently unless the audio context is running.
- [x] 3.3 Confirm the existing global pointerdown and keydown unlock path covers the START SYSTEM click.

## 4. Modal, canvas, and controls

- [x] 4.1 Add a native intro dialog with title, 16x16 portrait canvas, dialogue text, and START SYSTEM button to `index.html`.
- [x] 4.2 Add the compact `INTRO` button next to the Sound button in the title bar without changing the five-column HUD.
- [x] 4.3 Add intro dialog, portrait, and replay-button styles to `src/style.css` using existing color tokens, 3px border, 6px hard shadow, backdrop color, pixelated rendering, and no blur or gradients.
- [x] 4.4 Wire `UI.ts` to create the portrait canvas, own the dialog and controls, open and close the intro, and update text through the controller callback.
- [x] 4.5 Complete the text on dialog click except when the target is the START SYSTEM button.
- [x] 4.6 Block Escape on the first-run intro and allow normal closing when replayed.

## 5. Game lifecycle and persistence

- [x] 5.1 Update `main.ts` to delay `game.start()` while the first-run intro is open and skip autosave during that time.
- [x] 5.2 On first intro completion, save `introSeen` as true and start the game.
- [x] 5.3 Make the title-bar INTRO button pause the running game and resume it on close without resetting progress.
- [x] 5.4 Start immediately for returning players with `introSeen` true.

## 6. Documentation and release

- [x] 6.1 Add `src/Intro.ts` to the canvas-allowed module list and architecture table in `AGENTS.md`, and document save format 6.
- [x] 6.2 Document the intro dialog, 128x128 portrait, and title-bar INTRO button in `DESIGN.md`.
- [x] 6.3 Update the README folder structure, changelog, and roadmap for version 0.14.0, moving later roadmap items down.
- [x] 6.4 Run `npm version 0.14.0 --no-git-tag-version` and verify the version appears from `package.json`.

## 7. Verification

- [x] 7.1 Run `pnpm typecheck`.
- [x] 7.2 Run `pnpm test:run`.
- [x] 7.3 Run `pnpm build`.
- [x] 7.4 Manually verify first visit, replay, mute, locked audio, reduced motion, reset, and old-save migration.
