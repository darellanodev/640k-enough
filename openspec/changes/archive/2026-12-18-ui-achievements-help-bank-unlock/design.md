# Design

## Achievement cards

`UI.createAchievements` builds each `li.achievement` with:
- `div.achievement-head` containing `strong` (name) and `span.achievement-status` (Unlocked/Locked);
- `p.achievement-description` (muted description);
- `span.achievement-reward` (cyan reward line).

The reward always uses `interpolate(messages().achievements.reward, { reward: formatNumber(item.reward) })`, yielding `+5,000 Cycles` in English and `+5.000 Ciclos` in Spanish. `updateAchievements` keeps toggling `.completed` and the state label.

CSS: header is a baseline-aligned flex row; state is muted, non-wrapping and accent when completed; description and reward get clear top spacing (4px); reward is its own cyan block line.

## Help modal

Add `help.architectureTitle` and `help.architecture` to both locales. Insert a new `.help-block` between PULSES and OFFLINE & REBOOT in `index.html`. Existing `.help-block` styles apply. Update DESIGN.md 4.12 from four to five blocks.

## Single-cost architecture unlocks

The `architecture-tiers` requirement already describes each unlock as minimum cleared units plus `unlockCost`. Remove `unlockCycles` from `TierArchitecture`, `ArchitectureCardState` and all consumers:
- `Game.checkArchitectureUnlocks` compares `cycles >= tier.unlockCost`;
- `Game.getArchitectureCards` no longer returns `unlockCycles`;
- `UI` interpolates requirement text with `cleared` and `required` only;
- `requirements` strings become `Chips cleared: {cleared} / {required}` / `Banks cleared: ...` (and ES equivalents), while the separate cost line shows the single Cycles figure.

The `unlockCost` values stay 15,000 / 700,000 / 4,000,000.

## Risks

Balance tests that used `unlockCycles` thresholds now use `unlockCost`. Unlock and purchase happen at the same threshold, so a card becomes Ready and affordable when the cost is reached.
