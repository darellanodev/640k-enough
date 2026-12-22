## Why

Saved runs restored in a higher architecture can receive pulses from other
architectures when shop upgrades are reapplied during load. This mixes pulses
of incompatible scales on the active board and violates the architecture
isolation expected when continuing or applying offline progress.

## What Changes

- Rebuild pulses strictly for the active architecture after save/load and shop
  upgrade restoration.
- Prevent tier pulses from scales different from the active architecture.
- Keep offline input and tier changes consistent with the active architecture.
- Add a save/load regression test for a `cell` run with historical pulse
  upgrades.
- Release this bug fix as `0.38.1`.

## Capabilities

### New Capabilities

- `tier-pulse-restoration`: Restores only pulses belonging to the active
  architecture.

### Modified Capabilities

- `architecture-tiers`: Architecture switching and restoration must maintain
  pulse scale exclusivity.
- `pwa-save-persistence`: Loading and offline restoration must preserve the
  active architecture and its pulse set.

## Impact

- `src/Game.ts`
- `src/Shop.ts`
- `src/Offline.ts`, if defensive active-tier filtering is needed
- `src/Save.ts`, if save-time architecture persistence needs correction
- Game/save unit tests
- Patch release metadata and README release notes
