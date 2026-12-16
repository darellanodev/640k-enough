## 1. Configuration, Types and Strings

- [x] 1.1 Add `ArchitectureTier` (`bit`, `cell`, `chip`, `bank`) and the `CELL_ARCHITECTURE` block to `src/config.ts` with the approved unlock cost, unlock cycles threshold (`unlockCycles`), `minChipsCleared`, board size and Cell Pulse base stats/scaling.
- [x] 1.2 Add `CELL_SHIELD`, `cellPulse` upgrade group, `extraCellPulse`, `cellPulseDamage`, `cellPulseSpeed` and `cellPulseSize` entries to `src/config.ts`, keeping all balance values out of classes.
- [x] 1.3 Add shared Cell-board/cell-shield/Cell-Pulse types to `src/types.ts` and expose `architectureTier` and `cellArchitectureUnlocked` through the game state/HUD state shape without placing presentation text in config.
- [x] 1.4 Add Cell-tier display strings to `src/i18n.ts` in English and Spanish (offer name/description, `Cell Pulses` section, the four Cell upgrades, Cell code prefix, debug unlock action), saved as UTF-8 without BOM.
- [x] 1.5 Extend pixel glyphs in `src/PixelArt.ts` for the localized Cell code letters and add a larger Cell Pulse sprite/icon helper used by both the canvas and the Shop main button.

## 2. Chip Board and Cell Aggregates

- [x] 2.1 Create `src/CellBlock.ts` for one Cell tile: offset, sector index, active-bit count, current/max health, stored reward, alive state, damage handling and pixel-art drawing with code, pattern/integrity and health bar.
- [x] 2.2 Create `src/CellGrid.ts` with the 4 x 4 board geometry, generation of 16 Cells from their sector patterns and protected-bit health rolls, and stored aggregate health/reward matching the real 512 bits.
- [x] 2.3 Mark offsets already cleared before entering the Cell tier mid-Chip as cleared/empty with no reward and no shield coverage.
- [x] 2.4 Implement Cell-scale shield generation and state in `CellGrid.ts` using `CELL_SHIELD` (whole-Cell rectangles, Pins, active/loose/drop state, nearest-Pin knock).
- [x] 2.5 Implement `CellGrid` collision lookup (nearby tiles, shield collision), manual-click Cell selection using click patterns clamped to 4 x 4, and Cell draw order (tiles, shields, pulses, effects).
- [x] 2.6 Implement `CellGrid.serialize()`/`restore()` for the 16 Cell records and Cell shields, and a way to advance to a fresh Chip board for the next 16 sector indices keeping Cell Pulses.

## 3. Cell Pulses and Game Engine

- [ ] 3.1 Extend `src/Pulse.ts` so pulses carry a bit/Cell scale while sharing substep movement, wall/Cell natural bounces, anti-stuck and drawing; Cell Pulses use `CELL_ARCHITECTURE.pulse` stats and the larger sprite.
- [ ] 3.2 Implement Cell Pulse hits against `CellGrid`: spending power and bouncing on living Cells, knocking shield Pins/dropping loose shields, carrying residual `remainingPower` across a destroyed Cell, and avoiding Blast/Piercing bit rules.
- [ ] 3.3 Add architecture tier state, active board selection (`Grid` vs `CellGrid`) and Cell Pulse stats (`addCellPulse`, damage/speed/radius setters, count `1 + extraCellPulse` after load) to `src/Game.ts`.
- [x] 3.4 Implement permanent per-run Cell Architecture unlock check in `Game.ts` when `architectureTier === 'bit'`, `chipsCleared >= CELL_ARCHITECTURE.minChipsCleared` (`>= 16` Cells), and `cycles >= CELL_ARCHITECTURE.unlockCycles`, keeping `cellArchitectureUnlocked` true even if Cycles drop afterward.
- [ ] 3.5 Implement `Game.ts` purchase transition: check unlocked/affordable, spend cost, set tier `cell`, remove all bit pulses including temporary Piercing, grant 1 initial Cell Pulse and create the 4 x 4 board.
- [ ] 3.6 Implement Cell destruction rewards in `Game.ts` (full stored reward once through cycle multiplier/carry, active-bit reduction, progression/achievement hooks), Chip advance after all 16 Cells, and Cell-tier manual click damage including click bonus and shields.
- [ ] 3.7 Implement `Game.ts` Reboot resets for tier, unlock flag, Cell board and Cell pulses, and provide the `DEBUG_MODE`-gated debug method that sets `cellArchitectureUnlocked` only in the `bit` tier.

## 4. Shop, Offer UI and Wiring

- [x] 4.1 Extend `src/Shop.ts` with the `cellPulse` visibility rules: show the Cell Pulses group only in the Cell tier, hide normal/blast/piercing groups and bit-pulse purchases (`extraPulse`, `explosivePulse`) there, handle `extraCellPulse`, Cell stat scaling, level persistence, `load()` and `reset()` without adding bit pulses in the Cell tier.
- [x] 4.2 Add the architecture offer view-model and purchase accessors to `Game.ts` (`visible`, `unlocked`, `affordable`, `price`, `chipsCleared`, `requiredChips`, `unlockCycles`) and add the always-visible (in `bit` tier) `Upgrade to Cell Architecture` button at the top of the Shop tab with locked requirement text/tooltip, reactive `updateShop` sync, blinking ready highlight using design tokens and reduced-motion static fallback.
- [x] 4.3 Update `src/UI.ts` shop rendering to add the `Cell Pulses` heading, Cell Pulse icon on `Extra Cell Pulse`, nested Cell stat rows, hide bit sections and temporary Piercing in the Cell tier, and keep Manual Click visible.
- [x] 4.4 Add the dynamic 7th Debug Tools button `Unlock Cell Arch.` / `Desbloquear Arq. Celda` in `src/UI.ts`, localized and created only when `DEBUG_MODE` is true, with a debug callback.
- [x] 4.5 Wire the offer purchase, Cell-tier refresh/save, Shop catalog updates, language updates and debug unlock action in `src/main.ts`, keeping the `Game`/`UI` callback separation.
- [x] 4.6 Update `index.html` and `src/style.css` for the architecture offer rectangle and blink animation, Cell Pulse icon layout, hidden temporary section state and responsive/reduced-motion behavior.

## 5. Save Format 13

- [ ] 5.1 Increment `SAVE.format` to 13 and extend save data types/payloads in `src/Save.ts` to persist `architectureTier`, `cellArchitectureUnlocked`, Cell board/shields and Cell Pulse upgrade levels alongside existing fields.
- [ ] 5.2 Update `Game.getSaveData()` and `Game.load()` to write/read Cell board state and restore a Cell-tier run with 1 initial Cell Pulse before `Shop.load` applies extra pulses and stats.
- [ ] 5.3 Add format 13 validation (allowed tiers only, boolean unlock flag, valid 16-Cell records, valid Cell shields, valid upgrade levels) and rejection of malformed values.
- [ ] 5.4 Keep formats 1-12 loadable with safe defaults (`bit` tier, unlock false, no Cell board, missing Cell levels 0) and preserve existing format migrations/regeneration.
- [ ] 5.5 Update `Shop.load()` ordering/behavior so a restored Cell-tier run applies Cell Pulse levels, installs the free initial Cell Pulse plus extra purchases, and does not create bit pulses while hidden.

## 6. Offline, Reboot and Debug Integration

- [ ] 6.1 Extend `OfflineInput`, `OfflineResult`, `calculateOffline()` and `Game.getOfflineInput()` for the Cell tier using active Cell Pulse stats, the current Chip's real Cell health/rewards/shields, `OFFLINE.efficiency`, `maxHours`, cycle multiplier and deterministic later-Chip estimates.
- [ ] 6.2 Implement Cell-tier `Game.applyOffline()` (clear Cells, award stored rewards, apply partial Cell damage, advance Chips, finish at the last Chip, keep Cell Pulses, no sounds/effects/temp purchases) and keep bit-tier offline behavior unchanged.
- [ ] 6.3 Verify and adjust System-tab and victory-modal Reboot paths to reset tier, unlock flag, Cell board/shields, Cell pulses and all Cell Pulse shop levels.
- [ ] 6.4 Ensure existing debug actions and save flow remain valid after the new format and tier state changes.

## 7. Tests and Verification

- [x] 7.1 Add tests for architecture tier defaults and unlock gating: no unlock before 1 Chip, no unlock below `unlockCycles`, unlock when `chipsCleared >= 1` and `cycles >= unlockCycles` (including completing the 16th Cell with enough Cycles), persistence of `cellArchitectureUnlocked` even after spending Cycles below `unlockCycles`, reset on Reboot, and disabled unaffordable offer.
- [ ] 7.2 Add tests for the purchase transition: insufficient cycles no-op, tier switches to `cell`, all bit/temporary pulses removed, exactly 1 Cell Pulse created, 4 x 4 board generated, and Shop/item visibility switches to Cell Pulses + Manual Click.
- [ ] 7.3 Add tests for Cell aggregates and combat: health/reward sums equal real bit aggregates (including protected bits), pre-cleared mid-Chip tiles, reward awarded once, Cell Pulse damage/natural bounces, residual `remainingPower` damage carry, click pattern damage, Cell shields pins/blocking/drop, and Chip advance after clearing all 16 Cells while keeping Cell Pulses.
- [ ] 7.4 Add tests for Cell Pulse upgrades and persistence: Extra Cell Pulse adds a pulse, damage/speed/size scaling with radius cap, levels survive reload, and levels cannot be used in the bit tier.
- [ ] 7.5 Add tests for save format 13 round-trip with Cell board/shields/levels, formats 1-12 loading with defaults, malformed format 13 rejection, and Reboot resetting tier/unlock/board/Cell shop levels through both reboot paths.
- [ ] 7.6 Add tests for Cell-tier offline calculation/application, the debug unlock action and its `DEBUG_MODE` gating, i18n EN/ES key parity and live language switching for the new text.
- [ ] 7.7 Run `pnpm typecheck`, `pnpm test:run` and `pnpm build` and fix all failures before delivery.

## 8. Documentation and Version

- [ ] 8.1 Update `README.md` changelog and roadmap with the new Cell Architecture feature and mark the release version.
- [ ] 8.2 Update `DESIGN.md` to document the 4 x 4 Chip View, Cell tiles/code/health bars, blinking architecture offer, Cell Pulse rules and Cell-scale shields.
- [ ] 8.3 Update `AGENTS.md` architecture/canvas tables, tier rules, save format 13 notes and debug tool notes for the new modules and state.
- [ ] 8.4 Bump the version from `0.27.2` to `0.28.0` with `npm version 0.28.0 --no-git-tag-version` and verify `package.json` and `package-lock.json` match.
- [ ] 8.5 Re-run `pnpm typecheck`, `pnpm test:run` and `pnpm build` after documentation/version updates, and confirm no ZIP files or edits to the separate `chip-cleared-toast` change were made.
