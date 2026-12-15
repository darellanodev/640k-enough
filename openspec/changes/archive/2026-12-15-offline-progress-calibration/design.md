## Context

`Offline.calculateOffline` estimates progress from pulse speed, radius and damage.
`OFFLINE.hitSpacing` is 24, so a base pulse (speed 420) is modeled at 17.5 raw
hits per second. Active play with one base Normal pulse clears a 512-bit Cell in
about 640 seconds, or about 0.80 effective hits per second. Offline progress is
therefore over-rewarded by roughly 22 times.

Separately, `main.ts` applies offline results and opens the summary without
saving. If the player reloads before COLLECT, the `pagehide` save keeps the old
`lastSeenAt`, so the same absence can be granted again. The COLLECT handler
also saves without forcing a fresh mark.

Save format 12 already stores `lastSeenAt` and `writeSave(data, markSeen)` can
force a timestamp refresh. No save schema change is needed.

## Goals / Non-Goals

**Goals:**

- Match offline gain to the measured active-play rate for a base pulse.
- Preserve predictable scaling for pulse speed, size, damage and explosive
  pulses without introducing exponential offline growth.
- Persist a fresh `lastSeenAt` as soon as offline progress is applied and when
  COLLECT is pressed, and prevent a pending summary's unload from preserving
  an old timestamp.
- Cover the calibration and anti-double-count behavior with Vitest.

**Non-Goals:**

- No changes to the offline summary UI, active combat in `Pulse.ts`, shop
  prices, or save format.
- No new offline-specific upgrades or temporary pulses.
- No change to the meaning of hidden autosaves during normal play.

## Decisions

### Calibrate with `OFFLINE.hitSpacing` only

Set `OFFLINE.hitSpacing` to 525. A base pulse then produces `420 / 525 = 0.80`
raw hits per second. With `OFFLINE.efficiency = 0.65`, 60 seconds yields about
31 bits and 62 Cycles in sector 1; 600 seconds yields about 312 bits (about
0.61 of a Cell). This matches the measured active-play rate.

Keep `OFFLINE.sizeWeight` at 0.35 and `OFFLINE.blastFactor` at 1.35. Size
scales linearly with radius and reaches only 1.35 at maximum radius, while
blast only applies when a bit breaks, so neither creates runaway scaling.
Changing them as well would compound tuning and make the calibration harder to
reason about.

Alternative considered: adjust `OFFLINE.efficiency` instead of `hitSpacing`.
Rejected because efficiency is an intentional offline penalty on top of the
raw hit rate; keeping it at 0.65 preserves that model.

### Keep save behavior in `main.ts`

`Game.applyOffline` and `Game.finishOffline` remain state-only. `main.ts`
already owns all saving and `Game` must not import `Save.ts`.

Add one local helper in `main.ts` that opens the summary after applying an
offline result: mark `gameStarted` true, call `game.applyOffline`, pause,
call `save(true)` to store the updated state with a fresh `lastSeenAt`, refresh
the UI, then open the modal. Use it from `showOfflineIfDue`, `continueGame` and
the debug offline action. This removes the three duplicated apply/open blocks
and guarantees a save happens at the moment offline progress is applied.

The COLLECT handler calls `save(true)` explicitly after finishing offline.
The `pagehide` handler calls `save(game.offlinePending)` instead of
`save(false)`: with a pending summary it refreshes the timestamp, and during
normal play it keeps the old mark so offline time is still measured. This
prevents a reload before COLLECT from counting the pending interval again.

Alternative considered: add a special save function or flag to `Save.ts`.
Rejected because the existing `markSeen` parameter already expresses the
needed behavior and save format 12 needs no change.

### Tests

Add a calibrated base-pulse test in `tests/Offline.test.ts` covering 60 seconds
(30-35 bits, 60-65 Cycles) and 600 seconds (about 310 bits, no cleared sector).
Extend the existing `weakPulse` test duration to 600 seconds so its original
"charges only remaining sector health" intent still produces a nonzero result.

Add a `tests/Save.test.ts` case that loads an old timestamp, applies/saves a
collected offline result with `writeSave(data, true)`, reloads, and verifies
elapsed time is near zero and `calculateOffline` returns null. Also cover the
pending-unload path by writing with `markSeen = true` and confirming reload
grants nothing.

## Risks / Trade-offs

- Players with large pulse counts or upgrades still scale with speed, damage
  and radius; only the base rate is calibrated. The unchanged size and blast
  factors keep that scaling modest.
- `weakPulse` test duration grows from 60 to 600 seconds of simulated time;
  it is pure arithmetic and remains fast.
- The anti-double-count behavior lives in `main.ts`, which has no direct unit
  tests. Tests cover the save/timestamp contract it relies on, and build plus
  manual reload checks cover wiring.
- The 60-second boundary remains `OFFLINE.minSeconds`; the calibration does not
  change the minimum absence threshold or `maxHours` cap.

## Migration Plan

No data migration is needed: save format stays 12 and old saves continue to
load. Apply the `config.ts` constant change, `main.ts` save wiring, tests, and
patch version 0.25.3 updates to `package.json`, `package-lock.json` and
`README.md`.
