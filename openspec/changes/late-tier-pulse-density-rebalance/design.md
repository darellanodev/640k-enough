# Context

The v0.30.0 release added segmented Chip and Bank units, tier-scaled manual clicks, and pulse size damage. The current balance script is based on an older balance and models neither the full v0.30.0 combat nor segmented quarter rewards. Late-tier extra-pulse upgrades still use expensive, fast-growing prices.

# Goals / Non-Goals

**Goals:**
- Make the deterministic simulator faithful to v0.30.0 combat.
- Validate human pulse density and tier pacing from measured simulations.
- Lower late-tier extra-pulse cost enough to reach comfortable pulse counts.
- Keep the release within the requested human pacing targets.

**Non-Goals:**
- Changing Bit or Cell balance.
- Adding new pulse types or architecture tiers.
- Changing the 25% segment reward percentage or unit health model.

# Decisions

## Simulator fidelity

The script SHALL import size damage, tier click scaling, and segmented reward constants from `src/config.ts` where available. Manual tier clicks SHALL use `(CLICK_DAMAGE + clickBonus) * baseDamage * CLICK_ARCHITECTURE_FACTOR`. Segmented units SHALL pay one micro-reward for each newly emptied quarter and their final payment SHALL avoid double-paying those quarters.

## Balance tuning

Human comfort caps SHALL be adjusted only after the simulator is faithful. Candidate Chip and Bank extra-pulse curves SHALL be tested for 5–8 and 4–7 total pulses respectively, with the human profile targeting roughly 6–7 Chip pulses and 5–6 Bank pulses. Base pulse damage SHALL be compensated downward when cheaper density makes pacing too fast.

## Versioning

The implementation SHALL move the project to `0.31.0` and update package metadata, changelog and roadmap according to the repository rules.

# Risks / Trade-offs

- [A low extra-pulse price may make pacing too fast] -> Reduce late-tier base damage or damage upgrade scaling and re-run the human profile.
- [Simulator approximations may not equal browser physics] -> Preserve the same formulas and constants used by runtime code and call out remaining approximations in the script header.
- [Late-tier purchases may distort unlock-saving behavior] -> Human targets SHALL be enforced only while preserving save-for-unlock behavior.

# Migration Plan

Update the simulator and documentation first, tune constants, update tests and version metadata, then run typecheck, tests and build. Existing saves use current upgrade identifiers and require no save-format migration unless their level ranges change.

# Open Questions

- Final numeric Chip/Bank prices and damage values are to be selected by measured simulation, not predetermined in this design.
