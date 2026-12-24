## Why

Excavation destroys bits correctly, but CPU Cycles can remain frozen or use the
world storage values directly instead of the game's 0/1 bit rewards. The fix is
needed to keep the Excavation HUD and purchases based on the actual earned
balance.

## What Changes

- Correct Excavation 0/1 bit rewards for pulse and manual destruction.
- Synchronize the Excavation cycles balance and HUD immediately after mining.
- Preserve and restore cycles in the independent Excavation save.
- Add pulse/manual/save-load regression coverage.
- Release the fix as patch `1.2.2`.

## Capabilities

### New Capabilities

- None.

### Modified Capabilities

- `excavation-hud-save`: CPU Cycle rewards and HUD/save synchronization are
  required, in addition to existing counters and persistence.
- `excavation-mining-camera`: Pulse and manual mining must award cycles through
  the same destruction flow.

## Impact

- Excavation game, save and test modules.
- Excavation integration points in `src/main.ts` and `index.html` only as needed.
- `package.json`, lockfile and `docs/CHANGELOG.md`.
