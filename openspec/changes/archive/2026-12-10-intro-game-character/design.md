## Context

The game currently loads a save, builds the HUD and shop, and calls `game.start()` immediately. There is no first-run story screen and no gameplay pause before the player is ready. The project keeps DOM access in `UI.ts`, canvas drawing in a small set of modules, Web Audio in `Sound.ts`, and balance or timing constants in `config.ts`. Saves use format 5 and must keep migrating without losing progress.

## Goals / Non-Goals

**Goals:**

- Add a first-run intro that is also replayable from the title bar.
- Animate a 16x16 portrait with independent eyes and mouth from existing JSON data.
- Type the dialogue with a short retro blip per visible non-space character.
- Persist `introSeen` through the existing save system with a safe format migration.
- Keep the existing pixel-art, DOM, canvas, and audio module boundaries intact.

**Non-Goals:**

- Multiple intro screens, branching dialogue, or new story content.
- New portrait assets beyond `src/data/intro_avatar.json`.
- New dependencies, audio files, fonts, or runtime libraries.
- Changing the five-column HUD layout.

## Decisions

### New DOM-free intro controller

Create `src/Intro.ts` with a class that owns dialogue progress, eye/mouth state, blink scheduling, frame selection, and portrait drawing. `UI.ts` creates the dialog and canvas, then passes the canvas and callbacks to the controller.

`Intro.ts` receives `get2d()` canvas access and is added to the documented canvas-allowed module list in `AGENTS.md` and `DESIGN.md`, next to `MemoryMap.ts`. This mirrors the existing pattern where `MemoryMap.ts` has no DOM and `UI.ts` owns its canvases.

Alternatives considered: putting animation in `UI.ts` mixes canvas drawing into the DOM module; putting the modal in `Game.ts` conflicts with the DOM boundary and game-loop ownership.

### Portrait frames and timing

Import `intro_avatar.json` with the existing JSON module support. Validate the palette and all four frames as 16 rows of 16 characters before use. The canvas backing size stays 16x16 and CSS scales it to 128x128 with `image-rendering: pixelated`; drawing disables smoothing.

Eyes and mouth are separate booleans. Eyes use blink frames only during the blink window; the mouth uses open frames only while typing. Frame lookup combines the two states so all four JSON frames are used.

Timing values live in a new `INTRO` block in `config.ts`. The JSON animation values remain the source for talk, blink, and blink-duration numbers. Reduced motion disables blinking while keeping the typewriter readable.

### Typewriter and completion

A single interval, driven by `deltaTime` inside the intro's own animation frame, reveals characters at a configurable speed. The controller emits the visible text through a callback and emits a voice event only for non-space characters. `complete()` reveals the full text, stops mouth movement, and emits the remaining voice events only if desired; the planned behavior is to skip the burst of remaining blips and close the mouth.

Clicking the dialog completes the text unless the click lands on the START SYSTEM button. The native dialog is used for focus management. Escape is intercepted while the first-run intro is open; replay closes normally.

### Voice blips

Add `Sound.playVoice()` rather than a new `SoundName` effect. The method uses a configured square wave, low gain, random frequency between 140 and 170 Hz, and a duration between 30 and 40 ms. It respects mute, `maxVoices`, and a minimum gap, and returns silently unless the audio context is running.

The existing global pointerdown and keydown listeners already unlock audio. The intro therefore types silently on a cold page load until the first gesture, and the START SYSTEM click unlocks audio without error. A manual unlock attempt from intro pointer events is optional and must not create multiple contexts.

### Save format and lifecycle

Add `introSeen` to the stored and loaded save shapes. Increase `SAVE.format` to 6 and accept formats 1 through 6. Missing values normalize to false. Reset already deletes the save, so the intro returns after a reset.

`main.ts` decides whether to start directly or open the intro. When the intro is required, it builds the UI and game but delays `game.start()` until the intro closes, then writes `introSeen` and saves. Autosave is skipped while the first-run intro is open. Replay from the title bar pauses an already running game and resumes it on close.

### Title-bar trigger

Place a compact `INTRO` button next to the existing Sound button. It uses the standard two-pixel border and three-pixel hard shadow. The HUD remains unchanged at five columns.

## Risks / Trade-offs

- [Audio lock before first gesture] → Skip blips silently until the context is running; never throw from the intro.
- [Timer leaks on rapid replay] → Cancel all timers and animation frames when the intro closes and reset state on open.
- [Save migration mistakes] → Keep old formats valid, default missing `introSeen` to false, and test format 5 loads.
- [Double game start] → Start only once, after the intro closes, or start immediately for returning players.
- [Reduced-motion accessibility] → Disable blinking but keep the typewriter and a readable static portrait.
- [Canvas boundary drift] → Document `Intro.ts` in the canvas-allowed list and keep DOM ownership in `UI.ts`.

## Migration Plan

1. Increase the save format and accept old formats in `Save.ts`.
2. Default missing `introSeen` to false so existing players see the intro once.
3. Deploy the new UI and intro module.
4. Rollback is safe: format 6 saves remain readable by the new validator, and old code ignores unknown data only if the format check is reverted carefully. Keep the format bump in the release.

## Open Questions

None. The dialogue text, animation timings, size, and replay placement are defined in the approved plan.
