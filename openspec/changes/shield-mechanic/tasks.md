## 1. Shield domain and configuration

- [ ] 1.1 Add `SHIELD` constants to `src/config.js` (first sector, guaranteed first plate, 70% chance, one per sector, 3-5 width, 3-4 height, margin, placement attempts, plate alpha, fall gravity, fade times, pool sizes).
- [ ] 1.2 Add `pin` and `plate` sound definitions to `SOUND.effects` in `src/config.js`.
- [ ] 1.3 Add any new Shield colors to `COLORS` in `src/config.js`, keeping the dark pixel-art palette and no pure white or black.
- [ ] 1.4 Create `src/Shield.js` with a class that stores column, row, width, height, Pin states, and state (`active`, `loose`, `dropping`, `gone`).
- [ ] 1.5 Implement Pin helpers in `src/Shield.js`: Pin count `2*w + 2*h - 4`, perimeter positions with shared corners, nearest remaining Pin lookup, and Pin removal.
- [ ] 1.6 Implement state transitions in `src/Shield.js`: `active` stays `active` while Pins remain, becomes `loose` on the last Pin, and becomes `dropping` when a loose plate is hit or clicked.
- [ ] 1.7 Export pure helpers from `src/Shield.js` as needed for tests, without DOM, canvas, or `localStorage`.

## 2. Generation and coverage

- [ ] 2.1 Add `shields` storage to `Grid` and clear it when a sector is generated.
- [ ] 2.2 Implement Shield generation in `Grid` using the configured chance, guaranteed first sector, random valid dimensions, outer margin, and no overlap.
- [ ] 2.3 Allow an optional random function in the generation path so tests can force sizes, positions, and chance outcomes.
- [ ] 2.4 Add a coverage lookup in `Grid` that reports whether a cell or point is covered by an `active` or `loose` Shield.
- [ ] 2.5 Filter covered blocks out of `blocksInArea` so clicks and blasts never touch protected bits.
- [ ] 2.6 Make `findCollision` skip blocks covered by a Shield.
- [ ] 2.7 Add `findShieldCollision` (or equivalent) to detect a plate hit before bit collisions and to report the impact point.
- [ ] 2.8 Draw attached Shield plates and Pins in the grid cache with semi-transparent steel and armor colors; keep drawing on the pixel grid.
- [ ] 2.9 Invalidate and redraw the grid cache when a Shield is generated, loses a Pin, or starts falling.

## 3. Pulse collisions

- [ ] 3.1 In `Pulse.update`, check for a Shield collision before bit collisions on every sub-step.
- [ ] 3.2 On a pulse hit against an `active` or `loose` Shield, bounce using the existing axis reflection with no random angle.
- [ ] 3.3 Knock exactly one remaining Pin per pulse hit, choosing the Pin nearest the impact point.
- [ ] 3.4 Keep the last-Pin hit as a bounce: the Shield becomes `loose` but the pulse does not pass through.
- [ ] 3.5 Make piercing pulses bounce off the plate instead of passing through.
- [ ] 3.6 Make direct explosive pulse hits bounce and skip the blast effect.
- [ ] 3.7 On the next hit against a `loose` Shield, start the fall, disable collision immediately, and let the same pulse movement reach the exposed bits.
- [ ] 3.8 Ensure blast effects do not damage covered bits and do not remove Pins.

## 4. Clicks and game wiring

- [ ] 4.1 In `Game.clickAt`, check for a Shield under the pointer before handling blocks.
- [ ] 4.2 On a click against an `active` or `loose` Shield, knock one nearest Pin and consume the click without damaging bits.
- [ ] 4.3 On a click against a `loose` Shield, start the fall, consume the click, and leave exposed bits undamaged by that click.
- [ ] 4.4 Report Shield events from `Pulse` and `Game` through callbacks (Pin knocked, plate dropped) without importing UI code.
- [ ] 4.5 In `Game`, record `pinsKnocked` when a real Pin is knocked and `platesBroken` when a real plate starts falling.
- [ ] 4.6 Remove the placeholder `recordPlate()` call for armored bits in `collect` and the placeholder `recordPin()` call in `armorHit`.
- [ ] 4.7 Keep armored bits and their health, reward, and damage behavior unchanged.
- [ ] 4.8 Start falling plate and Pin effects when events occur, without adding objects to the frame-loop path.

## 5. Effects and sounds

- [ ] 5.1 Extend `Effects.js` with fixed-size falling Pin and falling plate pools using `SHIELD.maxFallingPins` and `SHIELD.maxFallingPlates`.
- [ ] 5.2 Animate falling Pins with gravity, slight rotation, and fade out, then reuse the slot.
- [ ] 5.3 Animate falling plates with gravity, slight rotation, and fade out, then reuse the slot.
- [ ] 5.4 Make sure falling Pins and plates grant no bits, no cycles, and no achievements.
- [ ] 5.5 Play the `pin` sound when a Pin is knocked and the `plate` sound when a plate starts falling, through the existing sound callback.

## 6. Save compatibility

- [ ] 6.1 Bump `SAVE.format` to 4.
- [ ] 6.2 Include Shields in `Grid.serialize` as column, row, width, height, Pin state string, and state; do not save falling plates.
- [ ] 6.3 Restore Shields in `Grid.restore` and rebuild coverage and Pin visuals.
- [ ] 6.4 Update `Save.isValid` to accept formats 1 through 4 and validate Shield dimensions, position, Pin length, and state.
- [ ] 6.5 Load format 1, 2, and 3 saves without Shields; the next generated sector may contain one.
- [ ] 6.6 Preserve existing achievement counters when loading older saves.

## 7. UI, docs, and version

- [ ] 7.1 Update the hint in `index.html` to explain that Shields cover bits and are removed by knocking off their Pins.
- [ ] 7.2 Update `README.md` with the 0.10.0 Shield feature, changelog, and move Offline progress to 0.11.0.
- [ ] 7.3 Update `AGENTS.md` architecture notes for `src/Shield.js` and save format 4.
- [ ] 7.4 Bump the version to 0.10.0 in `package.json` and the lockfiles.
- [ ] 7.5 Confirm the in-game version still comes from `package.json` and is not hard-coded.

## 8. Tests

- [ ] 8.1 Add `tests/Shield.test.js` covering Pin count and perimeter positions, including shared corners.
- [ ] 8.2 Test that one hit removes exactly one nearest Pin.
- [ ] 8.3 Test the `active` to `loose` transition on the last Pin and the last-Pin bounce.
- [ ] 8.4 Test that the next hit on a `loose` Shield starts the fall, disables collision, and exposes bits.
- [ ] 8.5 Test that clicks on plates remove one Pin and do not damage covered bits.
- [ ] 8.6 Test that blasts ignore covered bits and do not remove Pins.
- [ ] 8.7 Test save format 4 round-trip for an `active` and a `loose` Shield.
- [ ] 8.8 Test that formats 1, 2, and 3 still load without Shields.
- [ ] 8.9 Test invalid Shield save data is rejected.
- [ ] 8.10 Test that guaranteed sector 1 generation and later 70% chance use the configured values.

## 9. Verification

- [ ] 9.1 Run `pnpm test` and fix failures.
- [ ] 9.2 Run `pnpm build` and fix failures.
- [ ] 9.3 Manually verify the first sector plate, Pin knock, loose state, plate fall, exposed bits, click behavior, and sounds.
- [ ] 9.4 Run `openspec validate shield-mechanic` and fix any artifact issues.
