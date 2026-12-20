# Destroyed Bit Outline

## Why

In the Bit architecture, destroyed bits vanish completely from the board, so cleared cells read as empty background instead of erased memory slots. Higher tier boards already keep cleared units visible as dark outlined slots; matching that cue in the Bit grid makes progress clearer without changing gameplay.

## What Changes

- Draw a subtle, static inner outline on every destroyed Bit block in the Bit grid.
- Use the existing border color token at low opacity, with no fill, so active bits and pulses keep full contrast.
- Leave pattern holes (positions with no bit) completely empty, and draw the same outline for destroyed armored bits.
- Keep the outline inside the existing Grid cache so it adds no per-frame work.
- No changes to balance, pulse caps, Shop behavior, toasts, saves, tier boards, or the memory map.
- Bump the version from 0.35.0 to 0.35.1 (PATCH, visual polish).

## Capabilities

### New Capabilities

- `destroyed-bit-outline`: The Bit grid renders a subtle static inner outline for every destroyed bit while keeping pattern holes empty.

### Modified Capabilities

None.

## Impact

- Affected code: `src/BitBlock.ts`, `src/Grid.ts`, and Bit grid rendering tests.
- Affected docs and release metadata: `README.md` changelog, `package.json`, and `package-lock.json`.
- No public APIs, dependencies, save format changes, or gameplay systems affected.
