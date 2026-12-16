## Context

The game currently has one playable scale: each of the 10,240 Cells is a 32 x 24 grid of 512 active bits inside a 960 x 600 pixel canvas. Pulses (`normal`, `explosive`, `piercing`) collide with `BitBlock` tiles and shields through `Grid` and `Pulse`. In the mid and late game a Cell can be cleared in 4 to 5 seconds, filling the canvas with small bit pulses. The Shop sells bit-pulse upgrades plus Manual Click upgrades, Prestige resets the run, Offline estimates progress from permanent pulses, the debug tools are gated by `DEBUG_MODE`, and saves currently use format 12.

The project follows `AGENTS.md`: all design constants live in `src/config.ts`, canvas drawing only happens in the approved canvas modules, DOM changes live in `src/UI.ts`, `Game` reports state through callbacks, text lives in `src/i18n.ts` in English and Spanish, no `any` is used, ES module imports keep the `.js` extension, and each delivery bumps the version with SemVer (MINOR for a new roadmap feature).

## Goals / Non-Goals

**Goals:**

- Introduce an extensible `ArchitectureTier` engine (`bit`, `cell`, `chip`, `bank`) that activates only `bit` and `cell` in this change.
- Track active play time per Cell and unlock a persistent `Upgrade to Cell Architecture` offer after at least 1 Chip is cleared and a Cell is cleared in 5 seconds or less.
- Make the purchase atomic: spend CPU Cycles, switch tier to `cell`, remove all bit pulses, grant 1 Cell Pulse, generate the current Chip as a 4 x 4 board of 16 Cells, hide bit-pulse/temporary shop sections and expose the `Cell Pulses` shop group plus Manual Click upgrades adapted to Cells.
- Aggregate each Cell from its real 512 bits (health and reward), draw a clean pixel-art Chip View with code, pattern/integrity and health bar, and advance to the next Chip after all 16 Cells are cleared.
- Add Cell Pulse combat (large sprite, natural bounces, configured damage, residual `remainingPower` across Cell destruction), upgrades (`Extra Cell Pulse`, `Cell Damage`, `Cell Speed`, `Cell Size`) and Cell-scale shields covering one or more whole Cells with breakable Pins.
- Persist the new state in save format 13 with full backward compatibility for formats 1-12, support Cell-tier offline progress, reset everything correctly on Reboot, and add the `Unlock Cell Arch.` debug action.
- Add localized copy, update `README.md` and `DESIGN.md`, add automated tests and bump the version as a MINOR feature.

**Non-Goals:**

- No playable `chip` (8 x 8 Cells) or `bank` (5 x 2) scale, offers, shop groups or boards in this change; the type union and tier field stay ready for them.
- No change to bit-tier balance, pulse types, normal bounce rules, existing achievements, or the active `chip-cleared-toast` OpenSpec change.
- No new runtime dependencies, frameworks, audio/image assets, or ZIP delivery.
- No new dedicated achievements for the Cell tier in this step.

## Decisions

### 1. Tier engine and configuration

- `src/config.ts` exports `ArchitectureTier = 'bit' | 'cell' | 'chip' | 'bank'` and a `CELL_ARCHITECTURE` block. Game state carries `architectureTier: ArchitectureTier` and `cellArchitectureUnlocked: boolean`; `GameState`/`HudState` expose them so `Shop` and `UI` can react without owning tier logic.
- Only `'bit'` and `'cell'` are accepted by play/save logic in this build. `'chip'` and `'bank'` are rejected by save validation and unusable from UI.
- Initial calibration values (all in `src/config.ts`, easy to tune after playtesting):

| Setting | Value |
| --- | --- |
| `CELL_ARCHITECTURE.unlockMaxSeconds` | `5` |
| `CELL_ARCHITECTURE.minChipsCleared` | `1` |
| `CELL_ARCHITECTURE.unlockCost` | `15_000` CPU Cycles |
| Board | `4 x 4` Cells, `16` Cells per Chip |
| Cell Pulse base | speed `320`, damage `60`, radius `14`, max radius `26` |
| Cell stat steps | damage `+10` per level, speed `+10%` per level, radius `+2` per level |
| `extraCellPulse` | base price `2_000`, growth `2.2`, max level `9` |
| `cellPulseDamage` | base price `800`, growth `2.1`, no max level |
| `cellPulseSpeed` | base price `600`, growth `1.95`, max level `15` |
| `cellPulseSize` | base price `900`, growth `4.6`, max level `6` |
| `CELL_SHIELD` | chance `0.7`, max `1` per Chip, size `1-2` Cells wide by `1-2` Cells high, placement attempts `30` |

- Alternative considered: hard-coding tier numbers in classes. Rejected by the project rule that balance values live in `config.ts`.

### 2. Cell board data model and rendering

- Add `src/CellBlock.ts` (one Cell target: offset 0-15, sector index, active-bit count, health, max health, stored reward, alive state, damage and drawing) and `src/CellGrid.ts` (the 4 x 4 board, Cell shield placement/collision, restore/serialize, drawing). Keep `Grid.ts` behavior for the bit tier unchanged to minimize regression risk; share the bit-health roll and pattern lookup through small exported helpers instead of duplicating protected-bit rules.
- Both modules are documented in the architecture table of `AGENTS.md`, and `CellGrid.ts` is added to the approved canvas-drawing modules list.
- Cell aggregates are generated from the real sector pattern: for sector index `s`, iterate the 512 active pattern bits, roll each bit's max health with the existing sector rules, sum max healths for the Cell's `maxHealth`, and sum `(value === 1 ? 3 : 1) * maxHealth` for the Cell's stored reward. Current health equals max health; destroying the Cell credits the stored reward once through the existing integer-safe multiplier/carry and subtracts the active-bit count from `bitsLeft`.
- Progression keeps `sector = cleared Cells in the run + 1`. The current Chip is `chipIndex = floor((sector - 1) / 16)` and its tiles map to sector indices `chipIndex * 16 + 1 ... + 16`. Because Cells can be destroyed out of order, the board stores per-tile alive/health state rather than relying on sector order. Entering the Cell tier mid-Chip marks offsets with sector index below `state.sector` as already cleared/empty (no reward). Every destroyed Cell increments sector progress; after all 16 tiles are dead the next Chip is generated at the next boundary, keeping Cell Pulses.
- Canvas drawing uses pixel snapping and the design-system palette. Each tile shows a localized code prefix (`CELL 00`-`CELL 15` in English, Spanish equivalent in `i18n.ts`) plus two-digit number drawn with `PixelArt` glyphs (add the needed letter glyphs, e.g. `C`, `E`, `L`, `D`, `A`, and space), a miniature pixel pattern/integrity state based on the Cell's sector pattern, and a segmented health bar. Cleared tiles draw an empty/cleared state with no health bar. Cell shields draw over tiles.
- Shop icons for Cell Pulses use the same sprite helper from `PixelArt.ts` as the canvas pulse.

### 3. Unlock timing and purchase flow

- `Game` keeps `cellClearElapsed` in seconds (or `cellClearTimeSeconds` while active). It resets when a new Cell starts (sector advance, Chip advance, entering the Cell tier, loading/rebooting) and increments only in `update(dt)` while the run is active and not paused, finished, loading or applying offline progress.
- On a normal bit-tier Cell clear, after incrementing progression, compute `chipsCleared = floor(clearedCells / 16)` and the Cell's recorded clear time. If tier is `'bit'`, `chipsCleared >= CELL_ARCHITECTURE.minChipsCleared`, `clearTime <= unlockMaxSeconds`, and the flag is false, set `cellArchitectureUnlocked = true`. Thus clearing the 16th Cell in 5 seconds or less satisfies both requirements at once. The flag is per run and persists in saves until Reboot.
- `Game` owns `buyCellArchitecture()` (or equivalent): checks tier `'bit'`, unlocked and affordable, spends `unlockCost`, sets tier `'cell'`, clears every active bit pulse (normal, explosive, temporary piercing), adds exactly 1 Cell Pulse from `CELL_ARCHITECTURE.pulse`, initializes the current Chip's 4 x 4 board, resets the Cell timer, and emits state changes. If any check fails nothing changes.
- Offer presentation lives in `UI.ts`: a highlighted rectangular button at the top of the Shop tab (static element in `index.html` or created by `UI`), updated from a small offer view-model (`visible`, `affordable`, `price`) produced by `Game`/`main`. CSS uses `--star`/`--accent` borders and hard retro shadows with a blinking keyframe animation; `prefers-reduced-motion` shows a static highlighted state instead of flashing. Text comes from `i18n.ts`.
- Alternative considered: making the architecture upgrade a normal `UPGRADES` entry. Rejected because it changes tier and replaces the whole catalog/board instead of adding a stat level; the offer gets its own purchase path and view-model.

### 4. Shop behavior in the Cell tier

- Add a `cellPulse` upgrade group and upgrade IDs `extraCellPulse`, `cellPulseDamage`, `cellPulseSpeed`, `cellPulseSize` to `config.ts`. `Shop.isGroupUnlocked` returns true for `cellPulse` only while `architectureTier === 'cell'`, and hides `normal`, `blast`, `piercing` while in `'cell'`. `Shop.getItems()` therefore returns only Cell Pulse upgrades and the two Manual Click upgrades in the Cell tier.
- `UI.createShop`/`updateShop` handles the new group heading and main/nested rows the same way as other pulse groups: `extraCellPulse` is the main button with the Cell Pulse icon and the three stat upgrades are nested. The temporary Piercing block and the architecture offer are hidden in the Cell tier. Manual Click upgrades stay visible and use the existing click stats.
- `Shop` delegates to `Game`: `addCellPulse()`, `setCellPulseDamage/Speed/Radius()`. Cell Pulse stats initialize from `CELL_ARCHITECTURE.pulse`; damage upgrades add the configured step, speed multiplies by the configured per-level factor, and radius adds the configured step capped at max radius.
- `Shop.load` must not add bit pulses while tier is `'cell'`; it restores stored levels, reapplies stats and adds only the extra Cell Pulses (the free initial Cell Pulse is created by `Game` when entering/loading the Cell tier). `Shop.reset` zeroes all levels, including the Cell group.

### 5. Pulse combat and clicks

- Extend `Pulse.ts` so a pulse carries its scale (`bit` or `cell`) while sharing movement, wall bouncing, sub-stepping, natural bounce reflection, anti-stuck turn and drawing structure. Bit pulses keep their existing types and behavior; Cell Pulses use the Cell base stats and the larger Cell Pulse sprite from `PixelArt.ts` (`createCellPulseSprite` or equivalent).
- Game keeps active Cell Pulses across Cells and Chips; switching to the Cell tier removes all bit pulses and creates the one free Cell Pulse. `Game` exposes `addCellPulse`, stat setters and a cell pulse count of `1 + extraCellPulse` level after load.
- Cell Pulse collision uses the Cell board's nearby-tile lookup (3 x 3 around the pulse on a 4 x 4 board) and Cell shield checks. A hit knocks shield Pins / drops loose shields before touching Cells. Against a living Cell, damage equals the pulse's upgraded damage; if the Cell survives and the power is spent, the pulse bounces naturally. If the Cell is destroyed and damage remains, the leftover is kept as `remainingPower` and carries to the next Cell hit in the same movement; the destroyed Cell is reported once. No Blast explosion or Piercing pass-through rules apply to Cell Pulses.
- Manual clicks in the Cell tier use the current `CLICK_PATTERNS` shape centered on the clicked Cell and clamped to the 4 x 4 board, applying `CLICK_DAMAGE + clickBonus` to each selected living Cell; clicking a Cell shield knocks a Pin instead. Destroyed Cells use the same reward path as a pulse kill.
- Alternative considered: a separate CellPulse class. Rejected to keep one movement/bounce implementation and preserve the natural-bounce pillar; a shared scale field plus a board adapter keeps bit-tier paths untouched.

### 6. Cell-scale shields

- `src/config.ts` gains `CELL_SHIELD`. When the Cell board is created (entering the Cell tier on the current Chip and each new Chip), roll up to `maxPerChip` shields with `baseChance`. Each shield rectangle aligns to complete Cell tiles (1-2 by 1-2 within the 4 x 4 board) and is placed over living Cells using bounded replacement attempts.
- Reuse the existing `Shield`/Pin mechanics and state model (`active`/`loose`/`dropping`, nearest-Pin knock, loose shield drops on next impact) scaled to Cell-grid coordinates. Impacting Cell Pulses and clicks knock a Pin and bounce/consume without damaging covered Cells; active and loose shields block Cell damage. Shield state and Pins are saved with the Cell board and regenerated only with a new Chip board.
- Alternative considered: deriving Cell shields from bit-level shields. Rejected because the requirement is whole-Cell coverage and mixing bit grids with the zoomed board would complicate save state.

### 7. Save format 13

- `SAVE.format` becomes `13`. Format 13 persists `architectureTier`, `cellArchitectureUnlocked`, optional `cellBoard` (16 Cell records with offset, active-bit count, health, max health, reward, plus Cell shields and Pins) and the new upgrade IDs inside the existing `levels` map, alongside existing run fields. The existing `bits`/`health`/`maxHealth`/`shields` fields remain present and valid so shared run validation and old readers of those fields keep working; in the Cell tier they can hold a placeholder consistent bit state while the active board is `cellBoard`.
- Validation: formats 1-12 keep existing validation and receive defaults (`architectureTier: 'bit'`, `cellArchitectureUnlocked: false`, no `cellBoard`, missing new upgrade levels 0). Format 13 requires a valid `'bit'`/`'cell'` tier, boolean unlock flag, valid Cell board when tier is `'cell'` (16 cells with valid integer health `<= maxHealth`, non-negative reward, active-bit count, valid shields), and valid level counts. Unknown tier values or malformed Cell boards reject the save. Formats `< 5` regeneration and formats 5-12 grid migration stay unchanged.
- `Game.getSaveData` includes the new fields; `Game.load` restores the Cell board when the tier is `'cell'` and creates the initial Cell Pulse, then `main.ts` continues with `prestige.load`, `game.setPrestige` and `shop.load(levels)` so Cell stat upgrades and extra Cell Pulses apply.
- Alternative considered: separate storage key for Cell state. Rejected because progression and Shop levels belong to the run and must migrate/reset atomically with the save.

### 8. Offline, Reboot and Debug

- **Offline:** extend `OfflineInput`/`OfflineResult` with an optional tier and Cell-tier board data. The bit-tier model stays unchanged (same calibration and tests). In the Cell tier, `calculateOffline` uses active Cell Pulse speed/damage/radius stats with `OFFLINE.efficiency` and `OFFLINE.maxHours`, consumes real current-Chip Cell health and stored rewards (including shields' blocking time), and deterministically estimates later Chips from the existing sector health/reward rules. It reports destroyed Cells as `sectorsCleared`, their active bits as `bitsCleared`, their multiplied full rewards as `cyclesEarned`, and records any partial damage for the first living Cell in an optional result field. `Game.getOfflineInput` supplies the Cell snapshot; `applyOffline` branches by tier to mark Cells cleared, credit rewards, apply partial damage, advance Chips and finish at the last Chip without sounds/effects/temp purchases, and preserves Cell Pulses. The summary modal keeps using its existing bits/sectors/cycles fields.
- **Reboot:** `Game.resetRun` resets tier to `'bit'`, unlock flag to false, Cell timer, board and Cell Pulses; `Shop.reset` clears all upgrade levels including the Cell group. Both System-tab and victory-modal reboot paths call the same reset target.
- **Debug:** `UI.createDebugTools` adds a 7th button `Unlock Cell Arch.` / `Desbloquear Arq. Celda` with an id following the `debug-` convention, created only when `DEBUG_MODE` is true and localized through `i18n.ts`. `main.bindDebug` wires it to a `Game` debug method that sets `cellArchitectureUnlocked = true` only when tier is `'bit'`, gated by `DEBUG_MODE`, without spending Cycles or switching tier; the normal refresh/save flow persists it. When the flag is false neither the button nor the action exists.
- Existing debug actions keep their documented behavior; the new action only unlocks the offer for testing.

### 9. Localization, documentation and versioning

- Add English base strings and Spanish translations to `src/i18n.ts`: architecture offer name/description, `Cell Pulses` section, `Extra Cell Pulse`, `Cell Damage`, `Cell Speed`, `Cell Size` names/descriptions, Cell code prefix, and debug button label. All translations live in the catalog only; files stay UTF-8 without BOM and language switching updates the offer, shop and debug text live.
- Update `README.md` (changelog and roadmap for the MINOR feature), `DESIGN.md` (4 x 4 Chip View, Cell tiles/health bar, blinking offer, Cell Pulse rules, Cell shields), and `AGENTS.md` (architecture table/canvas modules, save format 13, tier rules). Bump the version from `0.27.2` to `0.28.0` with `npm version 0.28.0 --no-git-tag-version` and keep `package-lock.json` in sync.

## Risks / Trade-offs

- [Cell progression can become inconsistent with out-of-order Cell destruction or mid-Chip entry] → derive Chip boundaries from `sector = cleared Cells + 1`, persist per-tile alive/health state in the board, and add tests for mid-Chip purchase, out-of-order kills and Chip advance.
- [Save format 13 could break old saves or accept malformed state] → keep formats 1-12 accepted with defaults, add explicit validators for tier, unlock flag, Cell board and levels, and add round-trip, legacy and invalid-save tests.
- [Pulse combat coupling between bit grid and Cell board] → keep `Grid` unchanged and give Cell tier its own board adapter with shared movement/bounce core; only Cell Pulses use Cell collision.
- [Balance values are estimates] → keep every number in `CELL_ARCHITECTURE`, `CELL_SHIELD`, `UPGRADES` and `OFFLINE` in `config.ts`, and avoid hard-coding balance assertions in tests beyond config values and formula checks.
- [Offline Cell-tier estimate can drift from live play] → use exact restored current-Chip state, deterministic future estimates from sector rules, and relative/property tests for scaling with Cell Pulse stats.
- [Blinking offer and reduced motion] → use hard retro border flash with `prefers-reduced-motion` static highlighted fallback; no gradients or blur.
- [Pixel code labels need new letter glyphs] → add only the needed glyphs in `PixelArt.ts` and test localized code strings without external fonts.
- [Temporary/debug interactions in the Cell tier] → gate the new debug action by tier and flag, keep Cell Pulses persistent across Chips, and verify Reboot resets both boards and shop levels.

## Migration Plan

1. Add config types/constants, upgrade entries and Cell aggregate/shield settings.
2. Implement `CellBlock`/`CellGrid`, Cell Pulse sprite/stats, `Pulse` scale handling, tier state and Cell Pulse combat/click paths in `Game`.
3. Implement unlock timing/offer, purchase transition, Shop catalog/group filtering and UI rendering/styling.
4. Extend save format to 13 with validation/migration; update Reboot, Offline, Debug tools and wire callbacks in `main.ts`.
5. Add i18n strings, update docs/AGENTS/version, write and update Vitest suites, then run `pnpm typecheck`, `pnpm test:run` and `pnpm build`.
6. Rollback is a normal code revert; old format 1-12 saves remain compatible with the new build. Format 13 saves are only readable by builds that include this change.

## Open Questions

- None blocking before implementation. Initial balance values in the table above are the agreed starting calibration and remain easy to tune in `src/config.ts` after playtesting.
