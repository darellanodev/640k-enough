## Context

The right sidebar is currently one `<aside class="shop">` panel rendered by `UI.js`. The game already has the progression data needed for achievements, but it is spread across `Game.js` (bits, sectors, cycles, pulses), `Shop.js` (upgrade levels), and the grid's armored bits, which act as the game's shields. Saves use format 2 and contain the current sector, cycles, grid state, and Shop levels.

The change adds a second sidebar tab, a domain layer for achievements, save-format support, and toast feedback. It must keep the existing architecture: `Game.js` owns gameplay state, `Shop.js` owns upgrade levels, `UI.js` owns DOM updates, `Save.js` owns local storage, and `Sound.js` owns Web Audio.

## Goals / Non-Goals

**Goals**

- Add accessible `Shop` and `Achievements` tabs without changing the Shop purchase flow.
- Define 19 data-driven achievements in `config.js`.
- Award every achievement bonus exactly once and include the reward in the player's cycles.
- Persist achievement completion and counters in save format 3 while loading formats 1 and 2.
- Reconcile achievements from old saves silently, without toasts.
- Show temporary, non-blocking unlock toasts and play a sound through the existing sound layer.
- Add unit tests for conditions, one-time rewards, serialization, and old-save handling.
- Remove ZIP delivery instructions from project documentation.

**Non-Goals**

- No statistics screen, settings screen, prestige system, or offline progress.
- No new dependencies, assets, frameworks, or external fonts.
- No redesign of the Shop or changes to upgrade balance.
- No separate Shield or Pin entity; armored bits remain the shield representation.

## Decisions

### 1. Add a pure `Achievements` domain class

Create `src/Achievements.js` with no DOM, audio, or storage access. It owns the completed set, the progression counters, condition evaluation, serialization, and item presentation data.

- `check(context)` returns an array of newly unlocked achievement definitions.
- Gameplay code increments counters through small recording methods.
- `getItems()` merges definitions with completed state for the UI.
- `serialize()` and `load()` handle the save payload.

Alternative considered: put achievement logic in `UI.js`. Rejected because conditions are gameplay rules, not presentation, and must be unit-testable without a document.

Alternative considered: put all logic inside `Game.js`. Rejected because it would mix many counters and definitions into the loop and make the class harder to test.

### 2. Store achievement definitions in `config.js`

Each definition has `id`, `category`, `name`, `description`, `type`, `threshold`, and `reward`. Categories and order live in the same config so the UI can group achievements without hard-coded lists.

`ACHIEVEMENT_SETTINGS` holds `toastMs` (about 4,200 ms) and `maxToasts` (3). `SOUND.effects.achievement` defines the unlock sound. Balance changes stay out of classes.

Alternative considered: define achievements in `Achievements.js`. Rejected because `AGENTS.md` requires new balance values in `config.js`.

### 3. Count events where they happen and evaluate centrally

`Game.js` owns one `Achievements` instance and records:

- one bit cleared and the block reward in `collect()`;
- one sector cleared in `advanceSector()`;
- one pin when an armored bit is hit but survives;
- one plate when an armored bit is destroyed;
- the current pulse count from `this.pulses.length`.

`Shop.js` pushes its current levels to `Game` whenever levels change, so `Game` can evaluate `Full Spec` without importing `Shop.js`. `Pulse.js` passes the hit block to the armor event so `Game` can distinguish a pin hit from an unarmored hit; `Game.clickAt()` uses the same counter helper when a click damages an armored bit.

Evaluation checkpoints are:

- after `collect()`;
- after `advanceSector()`;
- after loading a save, once Shop levels are restored;
- after a successful Shop purchase.

`Game` pays rewards by adding them directly to `state.cycles`; they are not routed through `collect()`, so they do not increase `cyclesEarned`.

### 4. Report unlocks through a callback

`Game` accepts an `onAchievement` callback in its constructor or through a setter. For each new unlock it calls the callback with `{ id, name, reward }` after applying the cycles.

`main.js` wires the callback to `ui.showAchievementToast(name, reward)` and `sound.play('achievement')`. The `Achievements` class stays presentation-free, and `UI.js` remains the only file that manipulates toast elements.

Alternative considered: have `Achievements` import `UI` or `Sound`. Rejected by the project's ownership rules.

### 5. Reconcile old saves silently

When a save has no achievement block, `Achievements` starts with empty completion and zero counters. The load flow then reconstructs what can be reconstructed:

- `bitsCleared` from `TOTAL_BITS - state.bitsLeft`;
- `sectorsCleared` from the restored sector;
- `pulseCount` from the restored pulse list;
- upgrade levels from the restored Shop levels;
- `cyclesEarned` as current cycles plus the cycles already spent on Shop levels, estimated with the same price formula as `Shop.getPrice()`;
- `pinsKnocked` and `platesBroken` remain zero because historical hits are not stored.

`main.js` calls a silent reconciliation method after both `game.load()` and `shop.load()`. Silent reconciliation completes eligible achievements and pays their bonuses, but does not call the unlock callback. A completion flag or a `silent` argument prevents toasts during load.

Alternative considered: skip reconciliation and only count achievements from the next session. Rejected because it would feel unfair to returning players.

### 6. Extend the save shape to format 3

`SAVE.format` becomes `3`. The achievement payload is:

```js
achievements: {
  completed: [id, ...],
  stats: {
    bitsCleared, sectorsCleared, pinsKnocked,
    platesBroken, cyclesEarned
  }
}
```

`Save.js` accepts formats 1, 2, and 3. Validation ignores unknown achievement ids, collapses duplicates, and normalizes missing or invalid counters to zero. Formats 1 and 2 omit the block and rely on reconciliation.

Alternative considered: keep format 2 and treat achievements as an optional extra field. Rejected because `AGENTS.md` says the format must change when the saved data shape changes.

### 7. Build tabs with semantic HTML and direct DOM helpers

`index.html` replaces the single Shop aside content with:

- a tab list containing two buttons;
- a Shop panel that contains the existing heading, note, list, save note, and reset button;
- an Achievements panel containing grouped lists;
- a toast container outside the panels.

`UI.js` owns tab selection, ARIA state, panel visibility, and keyboard handling. It renders achievements from `Achievements.getItems()` and reuses the existing pixel-panel styling. The reset button stays in the Shop panel because it is not an achievement control.

CSS uses the existing variables and hard pixel shadows. The toast layer is fixed, bottom-centered, `pointer-events: none`, and has a short fade/slide animation.

### 8. Keep the test surface small and direct

`tests/Achievements.test.js` covers:

- each condition type at its threshold;
- one-time rewards across repeated checks;
- multiple unlocks in one pass;
- serialization round-trip;
- ignoring unknown ids and normalizing bad counters;
- silent reconciliation behavior.

The existing `tests/Shop.test.js` stays unchanged. Verification runs `npm run test:run` and `npm run build`.

## Risks / Trade-offs

- **Old saves cannot recover every historical counter** → Memory, sector, pulse, upgrade, and estimated cycle achievements can be reconciled; pin and plate counters start at zero. This is documented in the spec and is preferable to inventing data.
- **Counting exact cycles earned requires estimating past spending** → The estimate uses the current Shop levels and price growth. It can be slightly off if balance values changed between sessions, but it never blocks loading and never double-pays existing format 3 achievements.
- **Toast queue could delay messages during a burst** → The queue is bounded by the config limit and the toast duration. Non-blocking presentation keeps gameplay responsive.
- **More checks in the game loop** → Evaluation only runs after meaningful events, not every frame, and checks a small fixed definition list.
- **Tabs add DOM behavior** → ARIA roles, keyboard handling, and the mobile layout are covered by explicit spec scenarios and a manual responsive check.
- **Save compatibility regression** → Format 3 remains backward-compatible, and validation keeps old formats loadable; tests cover serialization and malformed achievement data.
