## Context

The game ends at Cell 10,240 of 640 KB. `Game` already marks `state.finished`, stops pulse updates and unlocks `enoughForAnybody`, but the run stops silently: there is no fanfare, no ending screen and no action beyond reloading. `Intro` already renders the 16x16 pixel portrait from `src/data/intro_avatar.json` with a typewriter and synthesized voice, and `Prestige` already owns BIOS Chips, the Reboot count and the reset rules.

Hard constraints from the project:

- `Game` owns state and reports events through callbacks; it never imports `UI` or `main`.
- `Sound.ts` is the only file using Web Audio; sound values live in `src/config.ts`.
- User-facing text lives only in `src/i18n.ts` with matching EN and ES keys.
- The save format is `12`; this feature adds no save fields, so the format stays unchanged.
- NEW GAME keeps its current total-restart semantics (only the best record survives); REBOOT keeps achievements, counters and BIOS Chips.
- CPU Cycles in the summary use the existing lifetime counter `achievements.stats.cyclesEarned`.

## Goals / Non-Goals

**Goals:**

- Emit one victory event when Cell 10,240 is completed in normal play or right after collecting offline progress.
- Play a synthesized fanfare through the existing sound pipeline.
- Show a blocking victory modal with the retro header, portrait dialogue and run summary.
- Let the player perform a direct Reboot or return to the title screen from the modal.
- Reopen the victory modal when CONTINUE GAME loads a finished save.
- Add the Complete 640 KB debug button behind `DEBUG_MODE`.
- Cover the flows with Vitest tests and update README and DESIGN.md for version `0.26.0`.

**Non-Goals:**

- No new save fields, no save-format change and no per-run cycle counter.
- No enemy types, Shop upgrades or price/balance changes.
- No change to NEW GAME's reset semantics.
- No new audio files, dependencies or frameworks.

## Decisions

### 1. One victory event owned by `Game`

`Game` gets an `onVictory` callback (same style as `onAchievement` and `onTip`) and a private `victoryNotified` flag. A single `notifyVictory()` method emits only once per run:

- Normal play: in `advanceSector()`, after the run becomes finished and achievements are checked, request `onSound('victory')` and call `onVictory()`.
- Offline: `applyOffline()` only marks the run finished. `finishOffline()` runs achievements and then, when finished, requests the fanfare and calls `onVictory()`. This keeps the offline summary modal first and makes `COLLECT` the trigger for victory.
- Loading a finished save or resetting a run does not emit the event. `resetRun()` clears the flag. A finished save loaded from storage sets the flag so automatic updates cannot duplicate the event; CONTINUE reopens the modal directly from `main.ts`.

`main.ts` handles `onVictory` by refreshing state, saving (which also updates the best record), pausing the game and opening the victory modal. Keeping this in one callback prevents offline collection and normal completion from opening the modal twice.

### 2. Fanfare in data, playback in `Sound`

Add `victory` to `SOUND.effects` in `src/config.ts` with a short rising arpeggio and final chord using the existing `SoundEffect` shape (`wave`, `gain`, `minGap`, `priority`, `notes`). It is played through the existing `onSound('victory')` callback, so mute, unlock and voice limits work unchanged. The effect gets `priority: true` so the global gap does not drop the ending moment; its own `minGap` prevents stacking if triggered repeatedly in debug tests.

No code is added to `Game` beyond reporting the sound name, and no audio assets are added.

### 3. Victory modal reuses `Intro` and the existing modal pattern

`index.html` gets a native `<dialog id="victory" class="victory">` with a `.victory-panel`. It contains:

- Kicker/title block: `640.0 / 640 KB CLEARED` and `SYSTEM MEMORY LIBERATED`, using the same retro accent style as offline/prestige modals.
- Dialogue row with a second `<canvas id="victory-avatar">` and a text area `#victory-text`. `UI` creates a second `Intro` instance on that canvas, using the same avatar data, typewriter and an `onVoice` callback wired by `main.ts` to `sound.playVoice`. Clicking the dialogue area completes the text, as in the intro.
- Summary rows: Cells cleared (`10,240 / 10,240`), BIOS Chips total including pending chips with a pending note (for example `35 (+25)`), Reboots performed, and lifetime CPU Cycles earned. Values use `formatNumber`.
- Actions: primary `REBOOT SYSTEM` (`#victory-reboot`) and secondary `TITLE SCREEN` (`#victory-title`).

`UI.openVictory(summary)` fills the summary, starts the dialogue, opens with `showModal()`, raises the debug banner if active and focuses `#victory-reboot`. Escape cancellation is prevented. `UI.closeVictory()` stops the dialogue and closes the dialog. `applyLanguage()` refreshes the summary and, when the victory modal is open, sets the new dialogue text and restarts the typewriter without closing the modal.

`VictorySummary` is a small shared type in `src/types.ts`: `{ chipsTotal, chipsPending, reboots, cyclesEarned }`. `main.ts` builds it from `prestige.points + game.getState().pendingChips`, `prestige.rebootCount` and `achievements.stats.cyclesEarned`.

### 4. Reboot and Title Screen actions

Extract the existing System-tab confirm logic in `main.ts` into a shared `performReboot()` helper. It invokes `prestige.reboot(...)` with the existing `resetRun` and `resetShop` targets, syncs Prestige into `Game`, refreshes, saves and starts/resumes play.

- `REBOOT SYSTEM` in the victory modal closes the modal and calls `performReboot()` directly. No `#reboot-dialog` is opened. At 640 KB, `Prestige.reboot` awards the 25 pending chips, increments the Reboot count, updates the multiplier and resets the run to Cell 1 while keeping achievements, counters, best record and settings.
- `TITLE SCREEN` closes the victory modal, saves the completed run and best record, pauses the game and opens the title screen with CONTINUE GAME available. The save is not deleted until NEW GAME is confirmed.
- `CONTINUE GAME` on a finished save closes the title screen and opens the victory modal directly, without offline calculation, System Intro, fanfare replay or duplicate rewards.
- `NEW GAME` keeps the current behavior: if a save exists it requires the two-click confirmation, then it erases the save, resets achievements/prestige/shop/run state, opens the System Intro and starts fresh; only the best record survives. Because NEW GAME can now be reached from the title screen after a run has already started, `newGame()` must also reset the in-memory `Game`, `Shop` and `Achievements` state, not only local storage.

### 5. Complete 640 KB debug button

`UI.createDebugTools()` creates a sixth button `#debug-complete` when `DEBUG_MODE` is true, and `bindDebug` wires an `onComplete` callback through `main.ts` to a new `Game` debug method. `Game.completeDebugRun()` does nothing when `!DEBUG_MODE` or already finished; otherwise it places the run on Cell 10,240, loads that Cell, sets remaining bits to that Cell and completes it through the normal completion path (`clearCellNow` style: clear Cell, `completeCell`, `advanceSector`). Skipped Cells are not simulated and award no cycles. The normal path then runs achievements, plays the fanfare and opens the victory modal. The button label comes from `src/i18n.ts` in EN and ES.

### 6. Tests, docs and version

- `Game.test.ts`: victory callback fires once on last-Cell completion and after `finishOffline` on a finished state; it does not fire during `applyOffline`; debug complete triggers victory, ignores finished runs and is gated by `DEBUG_MODE`.
- `Prestige.test.ts` / flow tests: direct Reboot from the victory state awards 25 chips, increments the Reboot count and resets to Cell 1 while preserving achievements/record.
- `UI.test.ts`: victory modal content/summary, pending note, Escape blocked, focus, language update, Reboot/Title callbacks, direct Reboot does not open `#reboot-dialog`, debug button exists only with `DEBUG_MODE`.
- `i18n.test.ts`: automatic EN/ES key parity covers new keys; add explicit checks for victory and debug complete labels if useful.
- Update `README.md` (How to play, Roadmap, Changelog for `0.26.0`) and `DESIGN.md` (new victory modal section after the debug banner).
- Bump `package.json` and `package-lock.json` to `0.26.0`.

## Risks / Trade-offs

- [Double victory modal after offline collect] → `Game.victoryNotified` guard plus a single `onVictory` handler in `main.ts`; the offline collect handler skips resuming when the state is finished.
- [Game loop keeps running after title return or victory] → pause on victory and title return; Reboot and Continue explicitly resume/start the loop only when appropriate.
- [NEW GAME called after gameplay leaves old in-memory run] → reset `Game`, `Shop`, `Achievements` and prestige in `newGame()`, and test the post-victory path.
- [Fanfare dropped by sound gap] → mark the effect as priority and give it its own `minGap`; mute path is unchanged.
- [Language switch loses victory state] → keep the summary and open state in `UI`; refresh DOM and restart only the dialogue text.
- [Continue on finished save replays rewards] → loading never emits victory and Continue only opens the modal; no Prestige or achievement mutation happens there.
- [Debug complete leaves achievement counters low] → accepted because skipped Cells are intentionally not simulated; the button still unlocks `enoughForAnybody` and opens the victory modal.

## Migration Plan

No save migration is needed: `SAVE.format` stays `12` and no save keys change. Old saves load as before. Finished saves from earlier versions also open the victory modal when continued. Version is bumped from `0.25.3` to `0.26.0` as a new roadmap feature. Rollback is a normal revert of source, tests, docs and version files.

## Open Questions

None. All product decisions (lifetime CPU Cycles, pending-chip display, NEW GAME semantics, direct Reboot and debug complete behavior) were confirmed before writing the specs.
