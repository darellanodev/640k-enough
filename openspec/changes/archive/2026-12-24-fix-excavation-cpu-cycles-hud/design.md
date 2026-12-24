## Context

Excavation has an independent world, HUD and save. Pulse and manual mining currently
converge on one excavation method, but that method adds the internal world value
(`1` or `2`) to cycles instead of applying the 0/1 bit reward rules. Excavation
also maintains a separately rendered HUD rather than the Classic `#cycles`
element.

## Goals / Non-Goals

**Goals:**
- Correct 0/1 Excavation cycle rewards for pulse and manual mining.
- Update and expose the Excavation cycle balance and HUD at destruction time.
- Preserve/restores cycles independently.
- Add focused regression coverage.

**Non-Goals:**
- Change Classic mode.
- Add Excavation shop, prestige or bonus mechanics that do not already exist.
- Redesign Excavation camera or mining.

## Decisions

- Convert world storage values to visible bit values explicitly, then award 1
  cycle for `0` and 3 cycles for `1`, matching the established game rules.
- Keep reward application in the shared Excavation destruction path so pulse and
  manual mining cannot diverge.
- Add a read-only Excavation state/snapshot accessor for tests and integration;
  no Classic state or save will be read.
- Keep HUD text updates in the Excavation-owned interface and invoke them in the
  destruction path, not only in the animation loop.
- Continue using `ExcavationSave.ts` for independent cycle persistence and
  validate restored values.

## Risks / Trade-offs

- Ambiguous mapping from world values `1/2` to displayed `0/1` → Mitigation:
  document and test the explicit mapping in the reward helper.
- DOM/HUD testability → Mitigation: test both the state accessor and HUD text
  through a minimal DOM/canvas fake.
- Existing saves with incorrect historical totals → Mitigation: preserve stored
  totals as validated state; do not silently rewrite history.

## Migration Plan

No save-format change is required unless implementation reveals a format defect.
Existing valid saves remain loadable. The 1.2.2 patch adds corrected future
rewards and tested restore behavior.

## Open Questions

- None blocking. The implementation will treat world `1` as displayed `0` and
  world `2` as displayed `1`, consistent with the current drawing code.
