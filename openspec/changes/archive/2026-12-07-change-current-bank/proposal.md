## Why

CURRENT BANK shows `X.X / 64 KB`, which mixes a kilobyte unit into a mid-scale progress card while CURRENT CHIP already uses a percent. This makes the two hierarchy cards read differently and duplicates the KB unit that RAM CLEARED already represents for the global total.

## What Changes

- Change the CURRENT BANK main HUD value to show destroyed-bit percentage with one decimal (for example `0.6%`, using `bankPercent.toFixed(1) + '%'`) instead of `X.X / 64 KB`.
- Keep CURRENT BANK's green progress bar behavior and continuous updates based on destroyed bits in the active Bank.
- Keep RAM CLEARED as the only HUD card that shows kilobytes (`X.X / 640 KB`).
- Keep CURRENT CHIP percentage format and all other HUD card meanings/order unchanged.
- Update `DESIGN.md` to match the CURRENT BANK percentage format and finished-state example.

## Capabilities

### New Capabilities

- None.

### Modified Capabilities

- `hud-memory-hierarchy`: Change the CURRENT BANK main value requirement from kilobytes to percentage with one decimal, and align the finished-state expectation.

## Impact

- Affected code: `src/Game.ts` (HUD state value formatting), `src/types.ts` (HUD state field naming/shape as needed), `src/UI.ts` (render the renamed/updated field if renamed), `index.html` (initial placeholder text).
- Affected docs/specs: `DESIGN.md`, `openspec/specs/hud-memory-hierarchy/spec.md` (via delta sync on archive).
- No gameplay, save format, audio, dependency, or canvas behavior changes.
