## Context

Save/load restores `architectureTier` in `Game.load()`, and shop upgrades are
restored afterward by `Shop.load()`. Tier pulse upgrades are applied by the
same `apply()` path used for live purchases. Because that path does not filter
by active architecture, historical levels for a different scale can add pulses
to the restored run.

## Goals / Non-Goals

**Goals:**
- Preserve strict pulse scale exclusivity for the active architecture.
- Reconstruct tier pulses deterministically from the active tier and saved
  upgrade levels.
- Keep transition, debug and offline paths from introducing cross-tier pulses.

**Non-Goals:**
- Changing pulse counts, prices or upgrade balance.
- Migrating old saves to a new format.
- Changing Bit pulse behavior.

## Decisions

- Reconciliation SHALL happen after `Game.load()` and `Shop.load()` have restored
  their state, rather than relying only on incremental `apply()` calls.
- `Shop.load()` SHALL not add pulses belonging to an inactive tier while
  restoring levels. Live purchases remain responsible for their existing
  `add*Pulse()` behavior.
- `Game` SHALL own a defensive active-tier pulse rebuild used at load
  reconciliation and other restoration boundaries.
- Save persistence SHALL continue to read `architectureTier` from live game
  state so the stored value cannot diverge from the displayed/active board.

## Risks / Trade-offs

- Rebuilding pulses during load could reset transient pulse state. Pulse
  position and velocity are not persisted, so restoration already creates fresh
  pulses; mitigation is to rebuild once through the normal constructor/reset
  path.
- Filtering `Shop.load()` plus rebuilding in `Game` could duplicate
  responsibilities. Mitigation is to make pulse reconstruction the canonical
  load operation and keep `Shop.load()` limited to level/stat restoration.

