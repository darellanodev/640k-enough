## Why

Excavation currently represents only one pulse, even though pulse purchases and debug actions can add pulses to the run. The missing active-pulse synchronization leaves newly added pulses absent from simulation, rendering and persistence.

## What Changes

- Replace the single Excavation pulse with an active pulse collection.
- Spawn added pulses in an excavated world cell, starting from the center and using the nearest valid excavated cell fallback.
- Synchronize purchases/debug pulse additions with Excavation immediately.
- Persist and restore Excavation pulse count/state.
- Add a regression test covering spawn validity, active-pulse growth and movement.
- Release the fix as a PATCH update from 1.2.0 to 1.2.1.

## Capabilities

### New Capabilities
- `excavation-pulse-spawn`: Define active Excavation pulse spawning, rendering and persistence behavior.

### Modified Capabilities
- `excavation-hud-save`: Excavation persistence SHALL include supported pulse state.
- `excavation-mining-camera`: Excavation pulse simulation SHALL cover every active pulse.

## Impact

Affected code includes Excavation game/saves/world code, Excavation tests, external integration entry points under `src/` that add pulses or start/debug Excavation, package version metadata and the changelog. `src/modes/classic/` remains unchanged and out of scope.
