## Context

Excavation is independent of Classic, but its sidebar currently remains the
Classic shop and the Excavation game only receives one extra-pulse special case.
The world/game/save/pulse model needs to support a manual opening phase and a
separate shop.

## Goals / Non-Goals

**Goals:**
- Zero-pulse 8x6 new-run starts.
- Independent applicable-pulse shop and persisted upgrades.
- Real Normal/Blast/Piercing and click upgrade effects.
- Non-applicable Architecture handling and corrected bottom layout.

**Non-Goals:**
- Add Classic/Excavation shared saves or dependencies.
- Implement Cell/Chip/Bank pulse tiers in Excavation.

## Decisions

- Keep Excavation shop and balance logic in Excavation modules, with only
  allowed DOM integration in `main.ts`/`index.html`/`style.css`.
- Use a format 4 Excavation save carrying cycles, map, pulse state/count/types
  and upgrade levels; validate and preserve format 2/3 compatibility.
- Represent pulse type and modifiers explicitly; pulse purchases spawn in
  excavated cave coordinates.
- Blast pulses apply an area effect on destruction; Piercing pulses pass through
  and hit each crossed bit once; Normal pulses use normal collision.
- Classic-equivalent values unavailable through allowed Excavation/shared files
  will be isolated in an Excavation balance table rather than inferred from or
  coupled to Classic modules.

## Risks / Trade-offs

- Save format migration → Preserve valid old maps/counters and default missing
  shop fields safely.
- Sidebar ownership → Excavation UI should populate/replace its own shop rather
  than mutate Classic shop state.
- Pulse rendering/effects → Start with deterministic type-specific behavior and
  focused tests.
- Layout overlap → Separate HUD text and controls into distinct absolute/grid
  regions.

## Migration Plan

Formats 2/3 remain loadable. New run data uses format 4. Invalid fields fall
back to safe defaults, including zero pulses.

## Open Questions

- None for scope. Exact Excavation balance values will be chosen in a
  self-contained Excavation table unless allowed shared/localized data already
  supplies them.
