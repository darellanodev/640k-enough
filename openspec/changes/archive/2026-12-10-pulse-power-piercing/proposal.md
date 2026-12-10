## Why

Protected bits cap at 6 health, so raising Pulse Damage above 6 gives no real benefit and the upgrade stops mattering. Residual power makes extra damage always useful and physically intuitive, without artificial wall-reload rules.

## What Changes

- Pulses gain a per-leg `remainingPower` reserve equal to their total damage, refilled on every bounce (wall, Shield pin, or a bit they fail to pass through).
- On a bit hit: if power exceeds the bit's current health, the bit breaks and the pulse keeps going, subtracting that health (residual perforation); if power equals health, the bit breaks, the pulse rebounds and refills; if power is below health, the pulse deals partial damage, rebounds and refills.
- Normal and Blast pulses use residual perforation. Blast still detonates when it breaks a bit. Piercing Pulse keeps its full perforation (unchanged).
- Pulse Damage upgrade becomes unlimited (no max level); exponential price growth self-limits it.
- Partial damage stays visible through bit pips. The reserve is runtime only, so no save format change.
- Balance change: version 0.17.1 (PATCH).

## Capabilities

### New Capabilities
- `pulse-power`: residual power reserve, residual perforation on bit hits, refill on bounce, and unlimited Pulse Damage scaling.

### Modified Capabilities
<!-- No existing spec covers pulse damage or perforation. -->

## Impact

- `src/Pulse.ts`: new `remainingPower`, `setDamage`, `replenish`, residual hit resolution, bounce refills, residual loop for non-piercing pulses.
- `src/Game.ts`: `addPulse` and `setPulseDamage` use `setDamage` so the reserve stays in sync.
- `src/config.ts`: `pulseDamage.maxLevel` set to `Number.POSITIVE_INFINITY`.
- `tests/Pulse.test.ts`: new unit tests (multi-perforation, exact break, partial damage vs harder bit, refill after bounce, Blast detonation).
- `README.md`: changelog entry for 0.17.1 and roadmap note.
- No new dependencies, no save format change, no UI text change.
