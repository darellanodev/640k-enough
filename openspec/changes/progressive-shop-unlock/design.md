## Context

The Shop lists all 13 permanent upgrades grouped as General, Normal, Blast and Piercing, and every group is visible and buyable from the start. Blast upgrades only matter after the player owns a Blast Pulse (`explosivePulse`), and Piercing upgrades only matter after the player owns a Piercing Pulse, which is now a temporary, per-Cell purchase. Showing all groups at once lets players waste Cycles on upgrades with no active effect and floods the shop early in a run.

Current facts that shape the design:

- `Shop.getItems()` maps the whole `UPGRADES` array to `ShopItem`s with no visibility logic; `Shop.buy(id)` has no group guard.
- The UI builds the shop list once with `createShop`; `updateShop` only mutates existing rows and headings.
- `Game` owns runtime state and save data; the temporary Piercing purchase lives in `Game.buyTemporaryPiercing()` / `autoBuyTemporaryPiercing()`.
- `SAVE.format` is 9; `Save.ts` migrates formats 1..9 through `upgradeOldNames`, `migratePulseUpgrades` and `migrateTemporaryPiercing`.
- `Sidebar-tabs` spec currently says "every upgrade returned by the Shop is listed".
- Full Spec (`allUpgrades`) requires at least one level in every permanent upgrade and must stay unchanged.

## Goals / Non-Goals

**Goals:**
- General and Normal groups visible from the start.
- Blast group visible once `explosivePulse` level >= 1, permanently for the run.
- Piercing group visible once the player buys their first temporary Piercing Pulse, permanently for the run, even after the temporary pulse is removed.
- No purchase of a locked group, including programmatic/auto-buy paths.
- Piercing unlock persists across save/load, inferred from old saves when possible.
- Hide both group headings and rows while locked.

**Non-Goals:**
- Changing prices, growth or max levels (next feature).
- Changing pulse, shield or income mechanics.
- Hiding or changing the Temporaries section.
- Weakening the Full Spec achievement.

## Decisions

**Blast unlock is derived, Piercing unlock is latched.**
- Blast visibility is computed on demand from `Shop.levels.explosivePulse >= 1`; no extra flag needed because the level is already persisted.
- Piercing visibility uses a boolean `Game.piercingUnlocked` set to `true` on the first `buyTemporaryPiercing()` (including auto-buy) and reset on New Game. It cannot be derived from levels because the temporary pulse disappears, so a dedicated latch is required.
- Alternative considered: persist blast as a flag too. Rejected: redundant with the level already in the save.

**Shop owns the visibility rule.**
- Add `ShopGame.piercingUnlocked` to the Pick so `Shop` reads the live value.
- `Shop.getItems()` filters out items whose group is locked (General and Normal always pass, Blast checks the level, Piercing checks the latch). `Shop.buy(id)` returns `false` for a locked group before spending.
- `Shop.load()` and the internal `apply()` keep bypassing the guard so restoring saves re-applies invested levels even if a group would be considered locked; the migration guarantees old Piercing investments latch the group open.
- Alternative considered: guard in `Game`/`main`. Rejected: keeps the rule in one place and covers programmatic buys.

**UI rebuilds the list only when the visible set changes.**
- `main.ts` passes the `onBuy` handler into `createShop`; `UI` stores the last visible id set.
- `updateShop(min)` compares the incoming visible ids with the cached set and calls `createShop` to rebuild only when the set changes (an unlock event), otherwise mutates rows as today. This avoids rebuilding every frame while making new groups appear.
- Locked groups leave no heading behind because `createShop` already skips groups with zero items.
- Alternative considered: toggling `hidden` on existing heading and row `<li>`s. Works but keeps dead DOM and needs a join between heading `data-group` and item groups; rebuilding on unlock is simpler and rare.

**Save format 10 with a persisted Piercing latch.**
- Bump `SAVE.format` to 10 and add `piercingUnlocked` to the stored data.
- `readSave` accepts formats 1..10. For formats < 10, `piercingUnlocked` is derived as `piercingPulseDamage > 0 || piercingPulseSpeed > 0 || piercingPulseSize > 0 || autoBuyPiercing === true` after the existing migrations, so no player loses access to upgrades they already bought.
- Blast needs no stored flag; it is re-derived from the saved `explosivePulse` level.
- Alternative considered: keep format 9 and infer Piercing every time. Rejected: cannot distinguish "bought once, levels all zero" from never bought, and explicit state is clearer.

**Full Spec stays whole.**
- `Achievements` keeps receiving the full `upgradeLevels` array, so `allUpgrades` still requires level >= 1 in every permanent upgrade, which implies both groups were unlocked. No change to `Achievements.ts` or its spec.

## Risks / Trade-offs

- [Rebuilding the shop drops focus/scroll position on unlock] -> Rebuilds are rare (at most two per run) and happen right after a purchase; acceptable.
- [Old save with auto-buy on but no Piercing levels] -> Migration treats `autoBuyPiercing === true` as unlocked, avoiding a hidden-but-bought situation.
- [A code path buys a grouped upgrade without the Shop guard] -> `Shop.buy` is the single purchase entry; auto-buy for temporary Piercing is unaffected because it is not a grouped permanent upgrade.
- [New Game keeps stale unlock/levels] -> Reset clears `piercingUnlocked` and Shop levels; covered by a test for a fresh run hiding both groups.

## Migration Plan

1. Increment `SAVE.format` to 10 (constant in `config.ts`).
2. On load of formats < 10, derive `piercingUnlocked` from existing Piercing levels or `autoBuyPiercing`.
3. Keep accepting formats 1..9 unchanged; no progress is lost.
4. Rollback: formats < 10 simply ignore the extra field; no destructive change.

## Open Questions

None.
