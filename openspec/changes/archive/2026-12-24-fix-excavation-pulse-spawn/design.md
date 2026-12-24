## Context

Excavation has a single pulse field and independently persists world/progress data. External Classic integrations do not synchronize pulse additions into Excavation, and Excavation saves do not contain pulse state.

## Goals / Non-Goals

**Goals:**
- Maintain one active pulse collection in Excavation.
- Spawn pulses only in excavated world cells.
- Synchronize external pulse additions and save/load behavior.
- Cover the behavior with a focused regression test.

**Non-Goals:**
- Modify `src/modes/classic/`.
- Change Classic pulse economy or movement rules.
- Persist exact pulse positions as a first-pass requirement.

## Decisions

- **Use `Pulse[]` as the simulation/render source of truth.** Each frame updates and renders every element, avoiding a parallel single-pulse state.
- **Centralize spawn in a world-valid location helper.** Prefer the starting-room center, then search outward for the nearest excavated cell.
- **Expose a small Excavation pulse API.** External integration calls `setPulseCount(count)` or equivalent so purchases/debug additions synchronize immediately.
- **Extend the independent save format.** Persist supported pulse count in Excavation save data with validation and legacy format compatibility.
- **Keep exact pulse positions ephemeral.** Restored pulses are spawned through the same valid-location helper rather than trusting saved coordinates.

## Risks / Trade-offs

- [External UI and Classic shop remain separate] -> Add only an explicit Excavation integration path and avoid changing Classic internals.
- [Save format changes] -> Accept legacy format 2 and migrate defaults safely.
- [Testing private simulation state] -> Provide narrow public/testable methods for pulse count and spawned coordinates.

## Migration Plan

Load legacy Excavation saves with pulse count defaulting to one. New saves include validated pulse state. Invalid pulse values fall back safely. Revert can restore the previous format because legacy reads remain supported.

## Open Questions

- Whether external purchase/debug actions should count from the Classic shop or require Excavation-specific controls. The implementation should use the smallest authorized integration that reaches `ExcavationGame`.
