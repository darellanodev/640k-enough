## Context

The game already has protected bits with extra health and a "Shields & Pins" achievement category, but no physical plate obstacle. Today `Game.collect()` records a plate when an armored bit is destroyed and `Game.armorHit()` records a pin when an armored bit survives a hit. Those calls were placeholders. This change introduces a real Shield plate so plate and pin progress comes from a distinct obstacle.

The codebase separates domain logic from rendering. `Grid` owns the 512 bits and their cached drawing. `Pulse` moves in sub-steps and asks `Grid` for nearby collisions. `Game` coordinates rewards, sounds and achievements. `Effects` owns fixed animation pools. `Save` is the only `localStorage` user. The new Shield must fit those boundaries and remain testable without a DOM.

## Goals / Non-Goals

**Goals:**

- Add a rectangular Shield plate obstacle with perimeter pins.
- Block all damage to covered bits until the plate starts falling.
- Make pulses bounce on the plate and remove one pin per collision.
- Let clicks remove pins but never damage covered bits.
- Make the last pin turn the plate loose; the next impact drops it, disables collision immediately and exposes the bits.
- Generate a guaranteed plate in sector 1, then a 70% chance per sector with random 3-5 x 3-4 sizes, margin and no overlap.
- Keep protected bits independent so Pulse Damage remains useful.
- Persist plates with save format 4 while accepting formats 1-3.
- Add pin and plate sounds, falling effects, docs and version 0.10.0.

**Non-Goals:**

- Shields that move, regenerate or contain multiple plate layers.
- Damage or health on the plate itself; pins are the only counter.
- Rewards for dropping a plate.
- Offline progress; it moves to 0.11.0.
- New external dependencies, images or audio files.

## Decisions

### 1. Shield is a separate domain layer

`src/Shield.js` exports a `Shield` class and pin helpers. It stores `column`, `row`, `width`, `height`, `pins` and a state. It has no DOM, canvas or `localStorage` code. It handles geometry, nearest-pin selection, state transitions and serialization.

`Grid` owns `shields`, generation, the coverage map, collision lookup and drawing of attached plates. `Effects` owns falling pins and plates. `Game` coordinates events, sounds and achievements.

Alternative considered: add shields inside `BitBlock`. Rejected because a plate spans many cells and would duplicate state across bits.

Alternative considered: make `Shield` draw itself. Rejected because the hidden grid cache and the `Effects` pools already own the relevant drawing paths.

### 2. Shield state machine

```
ACTIVE --hit, pins > 1--> ACTIVE
ACTIVE --hit, pins == 1--> LOOSE
LOOSE  --hit--> DROPPING --> GONE
```

- `ACTIVE`: attached, blocks covered bits, bounces pulses.
- `LOOSE`: zero pins, still blocks and still bounces. It is one hit from falling.
- `DROPPING`: starts on the next pulse or click. Collision turns off and covered bits become hittable immediately.
- `GONE`: removed from `Grid`; only the falling animation remains.

The hit that removes the last pin still bounces. The following hit drops the plate and does not bounce, so a pulse can hit an exposed bit in the same movement.

### 3. Pin layout and selection

One pin sits at the center of each perimeter cell, with shared corners:

```
w=5, h=3

x x x x x
x       x
x x x x x

pinCount = 2*w + 2*h - 4 = 12
```

The pin list is generated once from `column`, `row`, `width` and `height`. Remaining pins are stored as a boolean array or an equivalent compact structure. On impact, the remaining pin with the smallest squared distance to the contact point is removed. Ties use the lower pin index.

Alternative considered: fixed clockwise order. Rejected because knocking the nearest pin reads better and avoids a predictable pattern.

### 4. Generation rules

Config values:

```js
SHIELD {
  firstSector: 1,
  guaranteedFirst: true,
  baseChance: 0.7,
  maxPerSector: 1,
  minWidth: 3,
  maxWidth: 5,
  minHeight: 3,
  maxHeight: 4,
  margin: 1,
  placementAttempts: 30,
}
```

`Grid.generate(sector)` clears shields and rolls one plate. Sector 1 always gets one. Later sectors get one with 70% probability. Width and height are inclusive random values. Placement picks a column and row inside the grid with a one-cell margin on every side and retries until the rectangle does not overlap another plate.

`Grid` accepts an optional random function for deterministic tests. Production keeps `Math.random`.

Alternative considered: no guaranteed first plate. Rejected because testing and discovering the mechanic should not depend on luck.

### 5. Coverage and damage order

`Grid` keeps a coverage map from cell index to shield. A bit is covered while a `Shield` is present and not `DROPPING`.

- `Grid.blocksInArea()` excludes covered bits, so clicks and blasts cannot damage them.
- `Grid.findCollision()` skips covered bits, as a second guard against edge cases.
- `Pulse` checks `Grid.findShieldCollision()` before `Grid.findCollision()` on every sub-step.
- When a plate starts dropping, `Grid` removes it from the coverage map before the next sub-step, so exposed bits are immediately hittable.

Alternative considered: only rely on plate collision to shield bits. Rejected because a pulse could clip a bit at a plate edge before touching the plate boundary.

### 6. Interaction rules

| Source | ACTIVE plate | LOOSE plate | Covered bits |
| --- | --- | --- | --- |
| Normal pulse | Bounce, remove one pin | Bounce, remove one pin | Ignored |
| Piercing pulse | Bounce, remove one pin | Bounce, remove one pin | Ignored |
| Blast pulse direct hit | Bounce, remove one pin, no blast | Bounce, remove one pin, no blast | Ignored |
| 3x3 blast area | No pin damage | No pin damage | Ignored |
| Click on plate | Remove one pin, click consumed | Remove one pin, click consumed | Ignored |
| Click outside plate | No effect on plate | No effect on plate | Normal damage only to uncovered bits |

A hit or click that drops a loose plate consumes that impact but turns collision off immediately. For clicks the drop click is consumed; the next click can hit the exposed bits. For pulses the current movement continues without a bounce, so the same pulse may hit an exposed bit.

Normal bounces use axis reflection. No random angle is added.

### 7. Cached drawing and animations

Attached plates and pins are drawn by `Grid` inside the existing hidden cache. The plate is a semi-transparent steel rectangle over the covered cells, with a light top/left edge and dark bottom/right edge. Pins are small rivets in the armor palette. When a pin is removed or the plate starts falling, `Grid` marks the cache dirty.

Falling pins and plates are animated by `Effects` using two fixed pools: `maxFallingPins = 32` and `maxFallingPlates = 4`. Each entry stores position, velocity, rotation, spin, life and max life. Gravity pulls the object down, rotation changes slightly and alpha fades to zero. Pools are allocated at construction and never grown. If a pool is full, the animation is skipped.

Alternative considered: animate in `Shield`. Rejected because `Grid` redraws on most frames and animations need an independent time-based pool.

### 8. Sounds and achievements

Add `pin` and `plate` entries to `SOUND.effects` in `config.js`. `Sound.js` needs no code change. `Game` plays `pin` when a pin is removed and `plate` when a plate starts falling.

Remove the placeholder mapping:

- `Game.collect()` no longer calls `achievements.recordPlate()` for armored bits.
- `Game.armorHit()` no longer calls `achievements.recordPin()`.

`Game` records a pin when `Shield` removes one and records a plate when one starts falling. The existing `looseScrew`, `unscrewed`, `heavyDuty` and `demolitionExpert` achievements then track real Shields.

### 9. Save format 4

`SAVE.format` becomes `4`. `Grid.serialize()` adds:

```js
shields: [
  { c, r, w, h, pins: "111100...", state: "active" }
]
```

Only plates that still exist are saved; dropped plates are gone. Falling animations are cosmetic and never saved. A `state` of `"loose"` is valid when every pin is removed.

`Save.isValid()` accepts formats 1-4. Formats 1-3 and format 4 saves without `shields` load with an empty list and receive plates only when a sector is generated. Validation checks integer coordinates, allowed dimensions, a pin string of length `2*w + 2*h - 4` with only `0` and `1`, and a known state.

Alternative considered: save animation progress. Rejected because a reload should not carry mid-air debris; the plate is already gone for gameplay purposes.

### 10. Version and documentation

The feature is version `0.10.0`. README moves Offline progress to `0.11.0` and adds the Shield mechanic to the current release notes. `AGENTS.md` gains `Shield.js` in the architecture table and format 4 in the save notes. `index.html` gains one hint sentence about plates and pins.

## Risks / Trade-offs

- **Pulse tunneling at plate edges** → Reuse the existing sub-step movement and check plate collision before bits on every sub-step.
- **Covered bits damaged through click area edges** → Filter covered bits in `blocksInArea()` and set the coverage map before any damage resolution.
- **Loose plate feels unresponsive** → Keep it visibly identical except for missing pins; the next impact drops it immediately.
- **Too many plates in late sectors** → One plate per sector and a tunable `baseChance` in `config.js`.
- **Plate generation blocks important bits** → Maximum 5x4 cells and a required outer margin; protected and normal bits remain reachable after the plate falls.
- **Achievement progress changes for old saves** → Keep the existing counters, stop incrementing them from armored bits and let real Shields add from now on.
- **Animation pool exhaustion** → Fixed small pools; skipped animations never affect gameplay.
- **Format 4 rejected by older builds** → Accepted trade-off; only the current build is supported.

## Migration Plan

1. Add `Shield.js` and tests.
2. Add generation, coverage and save fields with format 4.
3. Wire pulse, click, blast and game events.
4. Add effects, sounds, hint, docs and version.
5. Load an old format 3 save to verify it still works; then start a new game and verify the guaranteed sector 1 plate.

Rollback is a normal code revert. Old saves remain untouched until the new build writes format 4.

## Open Questions

None.
