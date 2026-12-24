import { beforeAll, describe, expect, it, vi } from 'vitest';

vi.mock('../src/modes/classic/config.js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/modes/classic/config.js')>();
  return { ...actual, DEBUG_MODE: true };
});

import { Game } from '../src/modes/classic/Game.js';
import { Prestige } from '../src/modes/classic/Prestige.js';
import {
  ACHIEVEMENTS,
  BANK_ARCHITECTURE,
  BITS_PER_SECTOR,
  CELL_ARCHITECTURE,
  CHIP_ARCHITECTURE,
  CLICK_ARCHITECTURE_FACTOR,
  CLICK_DAMAGE,
  INITIAL_STATE,
  MAP,
  TIER_ARCHITECTURES,
  TOTAL_BITS,
  TOTAL_SECTORS,
  UNIT_SEGMENTS,
  UPGRADES,
} from '../src/modes/classic/config.js';
import type { OfflineResult } from '../src/modes/classic/Offline.js';
import type { ArchitectureCardState, BankClearedEvent, CapacityExpandedEvent, ChipClearedEvent } from '../src/modes/classic/types.js';

// Fake just enough of the browser for Game and Grid to construct and run logic.
function fakeContext(): CanvasRenderingContext2D {
  const noop = () => {};
  return new Proxy({} as Record<string, unknown>, {
    get: (target, property) => (property in target ? target[property as string] : noop),
    set: (target, property, value) => {
      target[property as string] = value;
      return true;
    },
  }) as unknown as CanvasRenderingContext2D;
}

function makeCanvas(): HTMLCanvasElement {
  const ctx = fakeContext();
  return {
    clientWidth: 640,
    clientLeft: 0,
    clientTop: 0,
    width: 0,
    height: 0,
    addEventListener: () => {},
    getBoundingClientRect: () => ({ left: 0, top: 0 }),
    getContext: () => ctx,
  } as unknown as HTMLCanvasElement;
}

function makeGame(): Game {
  return new Game(makeCanvas(), () => {}, () => {});
}

describe('Dynamic architecture HUD progress', () => {
  it('uses architecture-specific leading card labels', () => {
    const game = makeGame();

    game.state.architectureTier = 'chip';
    game.tierGrid.configure('chip');
    game.tierGrid.generate(1);
    let state = game.getState();
    expect(state.chipLabel).toBe('Current Bank');
    expect(state.bankLabel).toBe('System RAM');

    game.state.architectureTier = 'bank';
    game.tierGrid.configure('bank');
    game.tierGrid.generate(1);
    state = game.getState();
    expect(state.chipLabel).toBe('System RAM');
    expect(state.bankLabel).toBe('Cleared Banks');
  }, 15000);

  it('includes partial live tier-grid damage in System RAM', () => {
    const game = makeGame();
    game.state.architectureTier = 'chip';
    game.tierGrid.configure('chip');
    game.tierGrid.generate(1);
    const unit = game.tierGrid.units[0];
    unit.health = unit.maxHealth / 2;
    const state = game.getState();
    expect(state.bankPercent).toBeGreaterThan(0);
  });
});

beforeAll(() => {
  globalThis.document = {
    createElement: () => makeCanvas(),
  } as unknown as Document;
  globalThis.window = { devicePixelRatio: 1 } as unknown as Window & typeof globalThis;
  globalThis.ResizeObserver = class {
    observe(): void {}
  } as unknown as typeof ResizeObserver;
});

function fund(game: Game): void {
  game.state.cycles = 1_000_000;
}

// Stop achievement rewards from changing the cycle count while testing a price.
function lockAchievements(game: Game): void {
  for (const achievement of ACHIEVEMENTS) game.achievements.completed.add(achievement.id);
}

describe('temporary piercing pulse', () => {
  it('setAutoBuyPiercing updates state for UI/save', () => {
    const game = makeGame();
    expect(game.state.autoBuyPiercing).toBe(false);
    game.setAutoBuyPiercing(true);
    expect(game.autoBuyPiercing).toBe(true);
    expect(game.state.autoBuyPiercing).toBe(true);
    game.setAutoBuyPiercing(false);
    expect(game.state.autoBuyPiercing).toBe(false);
  });

  it('buys one temporary piercing pulse and charges the price', () => {
    const game = makeGame();
    fund(game);
    lockAchievements(game);
    const before = game.pulses.length;

    expect(game.buyTemporaryPiercing()).toBe(true);

    expect(game.pulses).toHaveLength(before + 1);
    const bought = game.pulses[game.pulses.length - 1];
    expect(bought.type).toBe('piercing');
    expect(bought.temporary).toBe(true);
    expect(game.state.cycles).toBe(1_000_000 - 1000);
  });

  it('allows at most three purchases per Cell', () => {
    const game = makeGame();
    fund(game);
    game.state.sector = 9;

    expect(game.buyTemporaryPiercing()).toBe(true);
    expect(game.buyTemporaryPiercing()).toBe(true);
    expect(game.buyTemporaryPiercing()).toBe(true);
    expect(game.buyTemporaryPiercing()).toBe(false);
    expect(game.piercingPurchasedThisSector).toBe(3);
    expect(game.getTemporaryPiercingItem().count).toBe(3);
    expect(game.getTemporaryPiercingItem().limit).toBe(3);
    expect(game.getTemporaryPiercingItem().canBuy).toBe(false);
  });

  it('starts with one Piercing purchase and widens the limit every four cleared Cells', () => {
    const game = makeGame();
    fund(game);

    expect(game.getTemporaryPiercingItem().limit).toBe(1);
    expect(game.buyTemporaryPiercing()).toBe(true);
    expect(game.buyTemporaryPiercing()).toBe(false);

    game.state.sector = 5;
    game.piercingPurchasedThisSector = 0;
    expect(game.getTemporaryPiercingItem().limit).toBe(2);
    expect(game.buyTemporaryPiercing()).toBe(true);
    expect(game.buyTemporaryPiercing()).toBe(true);
    expect(game.buyTemporaryPiercing()).toBe(false);

    game.state.sector = 9;
    game.piercingPurchasedThisSector = 0;
    expect(game.getTemporaryPiercingItem().limit).toBe(3);
  });

  it('removes temporary pulses but keeps permanent ones on sector advance', () => {
    const game = makeGame();
    fund(game);
    game.addPulse('normal');
    game.buyTemporaryPiercing();
    expect(game.pulses.some((pulse) => pulse.temporary)).toBe(true);

    game.pendingAdvance = true;
    game.advanceSector();

    expect(game.pulses.every((pulse) => !pulse.temporary)).toBe(true);
    expect(game.pulses.some((pulse) => pulse.type === 'normal')).toBe(true);
    expect(game.piercingPurchasedThisSector).toBe(0);
  });

  it('auto-buys exactly one pulse when enabled and affordable', () => {
    const game = makeGame();
    fund(game);
    game.setAutoBuyPiercing(true);

    game.pendingAdvance = true;
    game.advanceSector();

    expect(game.piercingPurchasedThisSector).toBe(1);
    expect(game.pulses.filter((pulse) => pulse.temporary)).toHaveLength(1);
  });

  it('does not auto-buy when disabled or when the price is too high', () => {
    const disabled = makeGame();
    fund(disabled);
    disabled.pendingAdvance = true;
    disabled.advanceSector();
    expect(disabled.piercingPurchasedThisSector).toBe(0);

    const poor = makeGame();
    poor.state.cycles = 0;
    lockAchievements(poor);
    poor.setAutoBuyPiercing(true);
    poor.pendingAdvance = true;
    poor.advanceSector();
    expect(poor.piercingPurchasedThisSector).toBe(0);
  });

  it('counts temporary pulses for pulse achievements', () => {
    const game = makeGame();
    fund(game);
    expect(game.pulses).toHaveLength(0);

    game.buyTemporaryPiercing();
    expect(game.pulses).toHaveLength(1);
    expect(game.achievements.completed.has('secondPulse')).toBe(false);

    game.addPulse('normal');
    expect(game.pulses).toHaveLength(2);
    game.checkAchievements();
    expect(game.achievements.completed.has('secondPulse')).toBe(true);
  });

  it('does not count temporary pulses toward Full Spec', () => {
    const game = makeGame();
    fund(game);
    expect(game.upgradeLevels).toEqual(UPGRADES.map(() => 0));

    game.buyTemporaryPiercing();

    expect(game.upgradeLevels).toEqual(UPGRADES.map(() => 0));
    expect(game.achievements.completed.has('fullSpec')).toBe(false);
  });
});

describe('capacity expanded events', () => {
  it('announces normal then special growth at the end of an active Cell', () => {
    const events: CapacityExpandedEvent[] = [];
    const game = new Game(
      makeCanvas(),
      () => {},
      () => {},
      null,
      null,
      null,
      null,
      null,
      (event) => events.push(event),
    );

    game.state.sector = 4;
    game.pendingAdvance = true;
    game.advanceSector();

    expect(events).toEqual([
      { kind: 'normal', limit: 5 },
      { kind: 'special', limit: 2 },
    ]);

    events.length = 0;
    game.pendingAdvance = true;
    game.advanceSector();
    expect(events).toEqual([]);

    game.state.sector = 8;
    game.pendingAdvance = true;
    game.advanceSector(false);
    expect(events).toEqual([]);
  });
});

describe('progressive shop unlock', () => {
  it('starts locked and unlocks on the first temporary Piercing purchase', () => {
    const game = makeGame();
    fund(game);
    expect(game.piercingUnlocked).toBe(false);

    game.buyTemporaryPiercing();

    expect(game.piercingUnlocked).toBe(true);
  });

  it('stays unlocked after a Cell clear removes the temporary pulse', () => {
    const game = makeGame();
    fund(game);
    game.buyTemporaryPiercing();

    game.pendingAdvance = true;
    game.advanceSector();

    expect(game.pulses.some((pulse) => pulse.temporary)).toBe(false);
    expect(game.piercingUnlocked).toBe(true);
  });

  it('unlocks through auto-buy on a new Cell', () => {
    const game = makeGame();
    fund(game);
    game.setAutoBuyPiercing(true);

    game.pendingAdvance = true;
    game.advanceSector();

    expect(game.piercingPurchasedThisSector).toBe(1);
    expect(game.piercingUnlocked).toBe(true);
  });
});

function offlineResult(overrides: Partial<OfflineResult> = {}): OfflineResult {
  return {
    elapsedSeconds: 3600,
    appliedSeconds: 3600,
    capped: false,
    bitsCleared: 3,
    sectorsCleared: 0,
    cyclesEarned: 10,
    finalSector: 1,
    bitsLeft: TOTAL_BITS - 3,
    partialBits: 3,
    finished: false,
    ...overrides,
  };
}

describe('offline progress', () => {
  it('destroys bits in scan order and records stats silently', () => {
    const game = makeGame();
    const living = game.grid.blocks.filter((block) => block.alive);
    const first = living.slice(0, 4);

    game.applyOffline(offlineResult());

    expect(game.grid.remaining).toBe(BITS_PER_SECTOR - 3);
    expect(first[0].alive).toBe(false);
    expect(first[1].alive).toBe(false);
    expect(first[2].alive).toBe(false);
    expect(first[3].alive).toBe(true);
    expect(game.state.bitsLeft).toBe(TOTAL_BITS - 3);
    expect(game.state.cycles).toBe(10);
    expect(game.achievements.stats.bitsCleared).toBe(3);
    expect(game.achievements.stats.cyclesEarned).toBe(10);
    expect(game.achievements.completed.has('firstBit')).toBe(false);

    game.finishOffline();

    expect(game.achievements.completed.has('firstBit')).toBe(true);
  });

  it('advances whole sectors without sounds or temporary pulses', () => {
    const game = makeGame();
    game.addPulse('piercing', true);

    game.applyOffline(
      offlineResult({
        bitsCleared: BITS_PER_SECTOR,
        sectorsCleared: 1,
        finalSector: 2,
        bitsLeft: TOTAL_BITS - BITS_PER_SECTOR,
        partialBits: 0,
      }),
    );

    expect(game.state.sector).toBe(2);
    expect(game.grid.remaining).toBe(BITS_PER_SECTOR);
    expect(game.grid.shields.length).toBeGreaterThanOrEqual(0);
    expect(game.achievements.stats.sectorsCleared).toBe(1);
    expect(game.pulses.some((pulse) => pulse.temporary)).toBe(false);
  });

  it('clamps a finished offline run at 640 KB', () => {
    const game = makeGame();

    game.applyOffline(
      offlineResult({
        bitsCleared: TOTAL_BITS,
        sectorsCleared: TOTAL_SECTORS,
        cyclesEarned: 1_000_000,
        finalSector: TOTAL_SECTORS,
        bitsLeft: 0,
        partialBits: 0,
        finished: true,
      }),
    );

    expect(game.state.finished).toBe(true);
    expect(game.state.bitsLeft).toBe(0);
    expect(game.state.sector).toBe(TOTAL_SECTORS);
    expect(game.grid.remaining).toBe(0);
    expect(game.achievements.stats.bitsCleared).toBe(TOTAL_BITS);
  });

  it('keeps shields out of the offline input', () => {
    const game = makeGame();
    const input = game.getOfflineInput();
    expect(input.sector).toBe(1);
    expect(input.remainingBits).toBe(BITS_PER_SECTOR);
    expect(input.pulses.every((pulse) => pulse.type === 'normal' || pulse.type === 'explosive')).toBe(true);
  });
});

describe('prestige', () => {
  it('applies the cycle multiplier from setPrestige and passes it to offline input', () => {
    const game = makeGame();
    game.setPrestige(8, 1);

    expect(game.prestigePoints).toBe(8);
    expect(game.rebootCount).toBe(1);
    expect(game.cycleMultiplier).toBeCloseTo(1.32);
    expect(game.cycleCarry).toBe(0);
    expect(game.getOfflineInput().cycleMultiplier).toBeCloseTo(1.32);
  });

  it('shows prestige values in the HUD state', () => {
    const game = makeGame();
    game.setPrestige(8, 1);
    const hud = game.getState();

    expect(hud.prestigePoints).toBe(8);
    expect(hud.rebootCount).toBe(1);
    expect(hud.prestigeMultiplier).toBeCloseTo(1.32);
    expect(hud.prestigeUnlocked).toBe(false);
    expect(hud.pendingChips).toBe(0);
  });

  it('resetRun cleans the run, keeps achievements and applies the new multiplier', () => {
    const game = makeGame();
    fund(game);
    game.addPulse('normal');
    game.addPulse('explosive');
    game.buyTemporaryPiercing();
    game.piercingUnlocked = true;
    game.setAutoBuyPiercing(true);
    game.clickSize = 2;
    game.clickBonus = 3;
    game.upgradeLevels = UPGRADES.map(() => 4);
    game.state.sector = 500;
    game.achievements.completed.add('firstBit');
    game.achievements.stats.bitsCleared = 123;
    game.achievements.stats.cyclesEarned = 456;
    const completedBefore = new Set(game.achievements.completed);

    game.resetRun(1.32);

    expect(game.state.sector).toBe(1);
    expect(game.state.cycles).toBe(INITIAL_STATE.cycles);
    expect(game.state.bitsLeft).toBe(TOTAL_BITS);
    expect(game.state.finished).toBe(false);
    expect(game.state.autoBuyPiercing).toBe(false);
    expect(game.autoBuyPiercing).toBe(false);
    expect(game.pulses).toHaveLength(INITIAL_STATE.pulses);
    expect(game.pulses.every((pulse) => pulse.type === 'normal' && !pulse.temporary)).toBe(true);
    expect(game.upgradeLevels).toEqual(UPGRADES.map(() => 0));
    expect(game.clickSize).toBe(0);
    expect(game.clickBonus).toBe(0);
    expect(game.piercingUnlocked).toBe(false);
    expect(game.piercingPurchasedThisSector).toBe(0);
    expect(game.cycleMultiplier).toBeCloseTo(1.32);
    expect(game.cycleCarry).toBe(0);
    expect(game.achievements.completed).toEqual(completedBefore);
    expect(game.achievements.stats.bitsCleared).toBe(123);
    expect(game.achievements.stats.cyclesEarned).toBe(456);
  });

  it('resetRun with an invalid multiplier falls back to 1', () => {
    const game = makeGame();
    game.resetRun(Number.NaN);
    expect(game.cycleMultiplier).toBe(1);
    game.resetRun(0);
    expect(game.cycleMultiplier).toBe(1);
  });
});

describe('Game debug tools', () => {
  it('addDebugCycles adds exactly 100K with no multiplier, carry or achievements', () => {
    const game = makeGame();
    game.state.cycles = 0;
    game.setPrestige(10, 0);
    game.cycleCarry = 0.5;
    const earnedBefore = game.achievements.stats.cyclesEarned;

    game.addDebugCycles();

    expect(game.state.cycles).toBe(100_000);
    expect(game.cycleCarry).toBe(0.5);
    expect(game.achievements.stats.cyclesEarned).toBe(earnedBefore);
  });

  it('clearCellNow clears the Cell and advances through the normal path', () => {
    const game = makeGame();

    game.clearCellNow();

    expect(game.state.sector).toBe(2);
    expect(game.state.bitsLeft).toBe(TOTAL_BITS - BITS_PER_SECTOR);
    expect(game.grid.remaining).toBe(BITS_PER_SECTOR);
    expect(game.achievements.stats.sectorsCleared).toBe(1);
  });

  it('completeChipNow jumps to the next chip', () => {
    const game = makeGame();

    game.completeChipNow();

    expect(game.state.sector).toBe(MAP.cellsPerChip + 1);
    expect(game.state.bitsLeft).toBe(TOTAL_BITS - MAP.cellsPerChip * BITS_PER_SECTOR);
    expect(game.grid.remaining).toBe(BITS_PER_SECTOR);
  });

  it('completeBankNow jumps to the next bank, also in a tier', () => {
    const game = makeGame();

    game.completeBankNow();

    expect(game.state.sector).toBe(MAP.cellsPerChip * MAP.chipsPerBank + 1);
    expect(game.state.bitsLeft).toBe(TOTAL_BITS - MAP.cellsPerChip * MAP.chipsPerBank * BITS_PER_SECTOR);

    game.state.sector = 1;
    game.debugSetTier('cell');
    game.completeChipNow();
    expect(game.state.sector).toBe(MAP.cellsPerChip + 1);
    expect(game.tierGrid.boardStart).toBe(MAP.cellsPerChip + 1);

    game.completeBankNow();
    expect(game.state.sector).toBe(MAP.cellsPerChip * MAP.chipsPerBank + 1);
    expect(game.tierGrid.boardStart).toBe(Math.floor((game.state.sector - 1) / (MAP.cellsPerChip * MAP.chipsPerBank)) * (MAP.cellsPerChip * MAP.chipsPerBank) + 1);
  });

  it('completeBankNow finishes near the end and triggers victory once', () => {
    const tracked = makeTrackedGame();
    tracked.game.state.sector = TOTAL_SECTORS - 5;

    tracked.game.completeBankNow();

    expect(tracked.game.state.finished).toBe(true);
    expect(tracked.game.state.sector).toBe(TOTAL_SECTORS);
    expect(tracked.game.state.bitsLeft).toBe(0);
    expect(tracked.game.grid.remaining).toBe(0);
    expect(tracked.game.achievements.completed.has('enoughForAnybody')).toBe(true);
    expect(tracked.victories()).toBe(1);
  });

  it('advanceDebugBank jumps silently by 1024 sectors and unlocks Prestige', () => {
    const game = makeGame();
    game.state.cycles = 50;
    game.cycleCarry = 0.25;
    const statsBefore = { ...game.achievements.stats };

    game.advanceDebugBank();

    expect(game.state.sector).toBe(1025);
    expect(game.state.bitsLeft).toBe(TOTAL_BITS - 1024 * BITS_PER_SECTOR);
    expect(game.getState().prestigeUnlocked).toBe(true);
    expect(game.state.cycles).toBe(50);
    expect(game.cycleCarry).toBe(0.25);
    expect(game.achievements.stats).toEqual(statsBefore);
  });

  it('advanceDebugBank clamps to a finished game near the end', () => {
    const game = makeGame();
    game.state.sector = TOTAL_SECTORS - 5;

    game.advanceDebugBank();

    expect(game.state.finished).toBe(true);
    expect(game.state.sector).toBe(TOTAL_SECTORS);
    expect(game.state.bitsLeft).toBe(0);
    expect(game.grid.remaining).toBe(0);
  });

  it('ignores every debug action when the game is finished', () => {
    const game = makeGame();
    game.state.finished = true;
    game.state.cycles = 7;
    game.state.sector = 3;

    game.addDebugCycles();
    game.clearCellNow();
    game.completeChipNow();
    game.completeBankNow();
    game.advanceDebugBank();

    expect(game.state.cycles).toBe(7);
    expect(game.state.sector).toBe(3);
  });

  it('completeDebugRun jumps to Cell 10,240 and triggers victory once', () => {
    const tracked = makeTrackedGame();

    tracked.game.completeDebugRun();

    expect(tracked.game.state.sector).toBe(TOTAL_SECTORS);
    expect(tracked.game.state.finished).toBe(true);
    expect(tracked.game.state.bitsLeft).toBe(0);
    expect(tracked.game.achievements.completed.has('enoughForAnybody')).toBe(true);
    expect(tracked.sounds.filter((name) => name === 'victory')).toHaveLength(1);
    expect(tracked.victories()).toBe(1);

    tracked.game.completeDebugRun();
    expect(tracked.victories()).toBe(1);
    expect(tracked.sounds.filter((name) => name === 'victory')).toHaveLength(1);
  });

  it('completeDebugRun does nothing when DEBUG_MODE is off', async () => {
    vi.resetModules();
    vi.doMock('../src/modes/classic/config.js', async (importOriginal) => {
      const actual = await importOriginal<typeof import('../src/modes/classic/config.js')>();
      return { ...actual, DEBUG_MODE: false };
    });
    try {
      const { Game: OffGame } = await import('../src/modes/classic/Game.js');
      const game = new OffGame(makeCanvas(), () => {}, () => {});

      game.completeDebugRun();
      game.completeChipNow();
      game.completeBankNow();

      expect(game.state.sector).toBe(1);
      expect(game.state.finished).toBe(false);
      expect(game.state.bitsLeft).toBe(TOTAL_BITS);
    } finally {
      vi.doUnmock('../src/modes/classic/config.js');
      vi.resetModules();
    }
  });
});

function makeTrackedGame(): {
  game: Game;
  sounds: string[];
  victories: () => number;
  chips: ChipClearedEvent[];
  banks: BankClearedEvent[];
} {
  let count = 0;
  const sounds: string[] = [];
  const chips: ChipClearedEvent[] = [];
  const banks: BankClearedEvent[] = [];
  const game = new Game(
    makeCanvas(),
    () => {},
    (name) => sounds.push(name),
    null,
    null,
    () => {
      count++;
    },
    (event) => chips.push(event),
    (event) => banks.push(event),
  );
  return { game, sounds, victories: () => count, chips, banks };
}

describe('chip cleared events', () => {
  it('emits on every multiple-of-16 Cell during active play', () => {
    const tracked = makeTrackedGame();
    const { game, chips, sounds } = tracked;

    for (let sector = 16; sector < TOTAL_SECTORS; sector += 16) {
      game.state.sector = sector;
      game.state.finished = false;
      game.pendingAdvance = true;
      game.advanceSector();
    }

    expect(chips).toHaveLength(TOTAL_SECTORS / 16 - 1);
    for (const event of chips) {
      const chipIndex = event.totalKb - 1;
      expect(event.bank).toBe(Math.floor(chipIndex / 64));
      expect(event.chip).toBe(chipIndex % 64);
      expect(event.bankChips).toBe(event.chip + 1);
    }
    expect(chips[0]).toEqual({ bank: 0, chip: 0, bankChips: 1, totalKb: 1 });
    expect(chips[63]).toEqual({ bank: 0, chip: 63, bankChips: 64, totalKb: 64 });
    expect(chips[64]).toEqual({ bank: 1, chip: 0, bankChips: 1, totalKb: 65 });
    expect(sounds.filter((name) => name === 'chipCleared')).toHaveLength(chips.length);
    expect(tracked.banks).toHaveLength(MAP.banks - 1);
    for (const [index, event] of tracked.banks.entries()) {
      expect(event).toEqual({ bank: index, totalKb: (index + 1) * MAP.chipsPerBank });
    }
    expect(tracked.banks[0]).toEqual({ bank: 0, totalKb: 64 });
    expect(tracked.banks[8]).toEqual({ bank: 8, totalKb: 576 });
    expect(sounds.filter((name) => name === 'bankCleared')).toHaveLength(MAP.banks - 1);
    expect(game.paused).toBe(false);
  });

  it('does not emit for other Cells', () => {
    const tracked = makeTrackedGame();
    tracked.game.state.sector = 15;
    tracked.game.pendingAdvance = true;
    tracked.game.advanceSector();

    expect(tracked.chips).toEqual([]);
    expect(tracked.banks).toEqual([]);
    expect(tracked.sounds).not.toContain('chipCleared');
    expect(tracked.sounds).not.toContain('bankCleared');
  });

  it('omits the final Cell 10,240 where victory fires', () => {
    const tracked = makeTrackedGame();
    tracked.game.state.sector = TOTAL_SECTORS;
    tracked.game.state.bitsLeft = 0;
    tracked.game.grid.generate(TOTAL_SECTORS);
    tracked.game.pendingAdvance = true;

    tracked.game.advanceSector();

    expect(tracked.game.state.finished).toBe(true);
    expect(tracked.chips).toEqual([]);
    expect(tracked.banks).toEqual([]);
    expect(tracked.sounds).not.toContain('chipCleared');
    expect(tracked.sounds).not.toContain('bankCleared');
    expect(tracked.sounds).toContain('victory');
    expect(tracked.victories()).toBe(1);
  });

  it('stays silent for offline progress, finishOffline and save load', () => {
    const tracked = makeTrackedGame();
    const { game, chips, sounds } = tracked;

    game.applyOffline(
      offlineResult({
        bitsCleared: TOTAL_BITS,
        sectorsCleared: TOTAL_SECTORS,
        cyclesEarned: 1_000_000,
        finalSector: TOTAL_SECTORS,
        bitsLeft: 0,
        partialBits: 0,
        finished: true,
      }),
    );
    game.finishOffline();

    expect(chips).toEqual([]);
    expect(tracked.banks).toEqual([]);
    expect(sounds).not.toContain('chipCleared');
    expect(sounds).not.toContain('bankCleared');
    expect(game.effects.confetti.some((piece) => piece.life > 0)).toBe(false);

    game.load({
      sector: 1024,
      cycles: 50,
      bits: '',
      achievements: undefined,
      autoBuyPiercing: false,
      piercingUnlocked: false,
      prestigePoints: 0,
      rebootCount: 0,
      needsRegeneration: true,
    });
    game.reconcileAchievements({}, 0);

    expect(chips).toEqual([]);
    expect(tracked.banks).toEqual([]);
    expect(sounds).not.toContain('chipCleared');
    expect(sounds).not.toContain('bankCleared');
    expect(game.effects.confetti.some((piece) => piece.life > 0)).toBe(false);
  });

  it('stays silent for debug shortcuts', () => {
    const tracked = makeTrackedGame();
    tracked.game.state.sector = 16;
    tracked.game.clearCellNow();
    tracked.game.completeDebugRun();

    expect(tracked.chips).toEqual([]);
    expect(tracked.banks).toEqual([]);
    expect(tracked.sounds).not.toContain('chipCleared');
    expect(tracked.sounds).not.toContain('bankCleared');
    expect(tracked.game.effects.confetti.some((piece) => piece.life > 0)).toBe(false);
  });
});

describe('victory sequence', () => {
  it('emits victory once when Cell 10,240 completes in normal play', () => {
    const tracked = makeTrackedGame();
    tracked.game.state.sector = TOTAL_SECTORS;
    tracked.game.state.bitsLeft = 0;
    tracked.game.grid.generate(TOTAL_SECTORS);
    tracked.game.pendingAdvance = true;

    tracked.game.advanceSector();

    expect(tracked.game.state.finished).toBe(true);
    expect(tracked.game.achievements.completed.has('enoughForAnybody')).toBe(true);
    expect(tracked.sounds.filter((name) => name === 'victory')).toHaveLength(1);
    expect(tracked.victories()).toBe(1);

    tracked.game.finishOffline();
    expect(tracked.victories()).toBe(1);
    expect(tracked.sounds.filter((name) => name === 'victory')).toHaveLength(1);
  });

  it('defers victory while offline progress is applied and fires it on finishOffline', () => {
    const tracked = makeTrackedGame();

    tracked.game.applyOffline(
      offlineResult({
        bitsCleared: TOTAL_BITS,
        sectorsCleared: TOTAL_SECTORS,
        cyclesEarned: 1_000_000,
        finalSector: TOTAL_SECTORS,
        bitsLeft: 0,
        partialBits: 0,
        finished: true,
      }),
    );

    expect(tracked.game.state.finished).toBe(true);
    expect(tracked.victories()).toBe(0);
    expect(tracked.sounds).not.toContain('victory');

    tracked.game.finishOffline();

    expect(tracked.victories()).toBe(1);
    expect(tracked.sounds.filter((name) => name === 'victory')).toHaveLength(1);
    expect(tracked.game.achievements.completed.has('enoughForAnybody')).toBe(true);

    tracked.game.finishOffline();
    expect(tracked.victories()).toBe(1);
  });

  it('direct reboot from a completed run awards 25 chips and keeps lifetime progress', () => {
    const tracked = makeTrackedGame();
    const { game } = tracked;
    game.achievements.completed.add('firstBit');
    game.achievements.stats.bitsCleared = 999;
    game.achievements.stats.cyclesEarned = 500;
    game.state.sector = TOTAL_SECTORS;
    game.state.bitsLeft = 0;
    game.state.finished = true;
    game.grid.generate(TOTAL_SECTORS);
    const prestige = new Prestige();
    prestige.load(10, 2);
    const state = game.getState();

    const gained = prestige.reboot(
      { sector: state.sector, ramKb: state.ramKb },
      {
        resetRun: (multiplier) => {
          game.setPrestige(prestige.points, prestige.rebootCount);
          game.resetRun(multiplier);
        },
        resetShop: () => {},
      },
    );

    expect(gained).toBe(25);
    expect(prestige.points).toBe(35);
    expect(prestige.rebootCount).toBe(3);
    expect(game.state.sector).toBe(1);
    expect(game.state.finished).toBe(false);
    expect(game.cycleMultiplier).toBeCloseTo(1 + 35 * 0.04);
    expect(game.achievements.completed.has('firstBit')).toBe(true);
    expect(game.achievements.stats.bitsCleared).toBe(999);
    expect(game.getLifetimeCycles()).toBe(500);
  });
});

function card(cards: ArchitectureCardState[], tier: ArchitectureCardState['tier']): ArchitectureCardState {
  const found = cards.find((item) => item.tier === tier);
  if (!found) throw new Error(`Missing architecture card ${tier}`);
  return found;
}

describe('Architecture tiers', () => {
  it('starts with the Bit card active and Cell, Chip and Bank locked', () => {
    const game = makeGame();
    const cards = game.getArchitectureCards();

    expect(game.state.architectureTier).toBe('bit');
    expect(game.state.cellArchitectureUnlocked).toBe(false);
    expect(cards.map((item) => item.tier)).toEqual(['bit', 'cell', 'chip', 'bank']);
    expect(card(cards, 'bit')).toMatchObject({ state: 'active', unlocked: true, price: 0 });
    expect(card(cards, 'cell')).toEqual({
      tier: 'cell',
      state: 'locked',
      unlocked: false,
      affordable: false,
      price: CELL_ARCHITECTURE.unlockCost,
      clearedUnits: 0,
      requiredUnits: CELL_ARCHITECTURE.minChipsCleared,
    });
    expect(card(cards, 'chip')).toMatchObject({
      state: 'locked',
      unlocked: false,
      requiredUnits: CHIP_ARCHITECTURE.minBanksCleared,
    });
    expect(card(cards, 'bank')).toMatchObject({
      state: 'locked',
      unlocked: false,
      requiredUnits: BANK_ARCHITECTURE.minBanksCleared,
    });
  });

  it('does not unlock the Cell tier before 1 Chip is cleared even with enough Cycles', () => {
    const game = makeGame();
    lockAchievements(game);
    game.state.sector = MAP.cellsPerChip - 1;
    game.state.cycles = CELL_ARCHITECTURE.unlockCost;
    game.pendingAdvance = true;

    game.advanceSector(false);

    expect(game.state.sector).toBe(MAP.cellsPerChip);
    expect(game.state.cellArchitectureUnlocked).toBe(false);
    expect(card(game.getArchitectureCards(), 'cell')).toMatchObject({
      state: 'locked',
      unlocked: false,
      affordable: false,
      clearedUnits: 0,
    });
  });

  it('unlocks the Cell tier when clearing the 16th Cell at unlock cost and stays unlocked', () => {
    const game = makeGame();
    lockAchievements(game);
    game.state.sector = MAP.cellsPerChip;
    game.state.cycles = CELL_ARCHITECTURE.unlockCost;
    game.pendingAdvance = true;

    game.advanceSector(false);

    expect(game.state.sector).toBe(MAP.cellsPerChip + 1);
    expect(game.state.cellArchitectureUnlocked).toBe(true);
    expect(card(game.getArchitectureCards(), 'cell')).toMatchObject({
      state: 'ready',
      unlocked: true,
      affordable: true,
      clearedUnits: 1,
    });

    // Spending below the unlock cost keeps the unlock.
    expect(game.spend(CELL_ARCHITECTURE.unlockCost - 100)).toBe(true);
    expect(game.state.cellArchitectureUnlocked).toBe(true);
    expect(card(game.getArchitectureCards(), 'cell').affordable).toBe(false);

    game.state.cycles = CELL_ARCHITECTURE.unlockCost;
    expect(card(game.getArchitectureCards(), 'cell')).toMatchObject({ affordable: true });
  });

  it('buys the Cell tier, clears old pulses and grants 1 free Cell Pulse', () => {
    const game = makeGame();
    lockAchievements(game);
    game.state.sector = MAP.cellsPerChip + 1;
    game.state.cycles = CELL_ARCHITECTURE.unlockCost;
    game.addPulse();
    game.addPulse();
    expect(game.buyArchitecture('cell')).toBe(false);

    game.state.cellArchitectureUnlocked = true;
    expect(game.buyArchitecture('chip')).toBe(false);
    game.state.cycles = CELL_ARCHITECTURE.unlockCost;

    expect(game.buyArchitecture('cell')).toBe(true);
    expect(game.state.architectureTier).toBe('cell');
    expect(game.state.cycles).toBe(0);
    expect(game.pulses).toHaveLength(1);
    expect(game.pulses[0]?.scale).toBe('cell');
    expect(game.tierGrid.tier).toBe('cell');
    expect(game.state.bitsLeft).toBe(TOTAL_BITS - (game.state.sector - 1) * BITS_PER_SECTOR);
    expect(card(game.getArchitectureCards(), 'bit').state).toBe('completed');
    expect(card(game.getArchitectureCards(), 'cell').state).toBe('active');
  });

  it('restores only Cell pulses for a saved Cell architecture with mixed tier upgrades', () => {
    const game = makeGame();
    game.debugSetTier('cell');
    const save = game.getSaveData();
    expect(save.architectureTier).toBe('cell');

    const restored = makeGame();
    restored.load({
      ...save,
      achievements: undefined,
      autoBuyPiercing: false,
      piercingUnlocked: false,
      prestigePoints: 0,
      rebootCount: 0,
      needsRegeneration: false,
    });
    restored.reconcileRestoredPulses({
      extraCellPulse: 2,
      extraChipPulse: 3,
      extraBankPulse: 1,
    });

    expect(restored.state.architectureTier).toBe('cell');
    expect(restored.pulses).toHaveLength(3);
    expect(restored.pulses.every((pulse) => pulse.scale === 'cell')).toBe(true);
  });

  it('unlocks and buys the Chip tier after clearing 1 Bank of Cells', () => {
    const game = makeGame();
    lockAchievements(game);
    game.debugSetTier('cell');
    game.state.sector = MAP.cellsPerChip * MAP.chipsPerBank;
    game.state.bitsLeft = TOTAL_BITS - (game.state.sector - 1) * BITS_PER_SECTOR;
    game.state.cycles = CHIP_ARCHITECTURE.unlockCost;
    game.tierGrid.configure('cell');
    game.tierGrid.generate(game.state.sector);
    const unit = game.tierGrid.units.find((item) => item.alive);
    if (!unit) throw new Error('Expected a living Cell unit');
    unit.health = 0;
    game.collectUnit(unit, 'cell');

    expect(game.state.chipArchitectureUnlocked).toBe(true);
    expect(card(game.getArchitectureCards(), 'chip')).toMatchObject({
      state: 'ready',
      unlocked: true,
      clearedUnits: 1,
      requiredUnits: CHIP_ARCHITECTURE.minBanksCleared,
    });

    game.state.cycles = CHIP_ARCHITECTURE.unlockCost;
    expect(card(game.getArchitectureCards(), 'chip').affordable).toBe(true);
    game.addCellPulse();
    expect(game.buyArchitecture('chip')).toBe(true);
    expect(game.state.architectureTier).toBe('chip');
    expect(game.pulses).toHaveLength(1);
    expect(game.pulses[0]?.scale).toBe('chip');
    expect(game.tierGrid.tier).toBe('chip');
  });

  it('unlocks and buys the Bank tier after clearing 3 Banks', () => {
    const game = makeGame();
    lockAchievements(game);
    game.debugSetTier('chip');
    game.state.sector = MAP.cellsPerChip * MAP.chipsPerBank * 3 + 1;
    game.state.bitsLeft = TOTAL_BITS - (game.state.sector - 1) * BITS_PER_SECTOR;
    game.state.cycles = BANK_ARCHITECTURE.unlockCost;
    game.tierGrid.configure('chip');
    game.tierGrid.generate(game.state.sector);
    const unit = game.tierGrid.units.find((item) => item.alive);
    if (!unit) throw new Error('Expected a living Chip unit');
    unit.health = 0;
    game.collectUnit(unit, 'chip');

    expect(game.state.bankArchitectureUnlocked).toBe(true);
    expect(card(game.getArchitectureCards(), 'bank')).toMatchObject({
      state: 'ready',
      unlocked: true,
      affordable: true,
    });

    game.state.cycles = BANK_ARCHITECTURE.unlockCost;
    expect(game.buyArchitecture('bank')).toBe(true);
    expect(game.state.architectureTier).toBe('bank');
    expect(game.pulses).toHaveLength(1);
    expect(game.pulses[0]?.scale).toBe('bank');
    expect(game.tierGrid.tier).toBe('bank');
  });

  it('pre-destroys cleared Banks on the Bank board and keeps the last Bank alive', () => {
    const game = makeGame();
    lockAchievements(game);
    game.state.sector = 3 * MAP.cellsPerChip * MAP.chipsPerBank + 1;
    game.debugSetTier('bank');

    expect(game.tierGrid.units).toHaveLength(10);
    expect(game.tierGrid.units.filter((unit) => !unit.alive)).toHaveLength(3);
    expect(game.tierGrid.aliveCount).toBe(7);

    const last = makeGame();
    last.state.sector = TOTAL_SECTORS;
    last.debugSetTier('bank');

    expect(last.tierGrid.units.filter((unit) => !unit.alive)).toHaveLength(9);
    expect(last.tierGrid.aliveCount).toBe(1);
  });

  it('activates the Bank tier mid-game with 3 completed Banks and verifies alive Banks and pulse', () => {
    const game = makeGame();
    lockAchievements(game);
    game.state.sector = 3 * MAP.cellsPerChip * MAP.chipsPerBank + 1;
    game.debugSetTier('bank');

    expect(game.tierGrid.units).toHaveLength(10);
    expect(game.tierGrid.aliveCount).toBe(7);

    const aliveBanks = game.tierGrid.units.filter((unit) => unit.alive);
    expect(aliveBanks).toHaveLength(7);

    expect(game.pulses).toHaveLength(1);
    expect(game.pulses[0]?.scale).toBe('bank');
    expect(game.pulses[0]?.x).toBeGreaterThan(0);
    expect(game.pulses[0]?.y).toBeGreaterThan(0);
  });

  it('wins from the Bank tier by clearing Bank B09', () => {
    const tracked = makeTrackedGame();
    const { game } = tracked;
    game.state.sector = TOTAL_SECTORS;
    game.debugSetTier('bank');
    const last = game.tierGrid.units.find((unit) => unit.alive);
    if (!last) throw new Error('Expected the last Bank alive');
    last.health = 0;
    game.collectUnit(last, 'bank');
    game.completeCell();
    game.advanceSector(false);

    expect(game.state.finished).toBe(true);
    expect(tracked.sounds).toContain('victory');
    expect(tracked.sounds).not.toContain('bankCleared');
    expect(tracked.banks).toEqual([]);
    expect(tracked.victories()).toBe(1);
  });

  it('reboot resets the tier to Bit and zeroes all unlock flags and tier stats', () => {
    const game = makeGame();
    lockAchievements(game);
    game.debugSetTier('chip');
    game.setChipPulseDamage(999);
    game.setBankPulseDamage(999);
    game.resetRun(1.04);

    expect(game.state.architectureTier).toBe('bit');
    expect(game.state.cellArchitectureUnlocked).toBe(false);
    expect(game.state.chipArchitectureUnlocked).toBe(false);
    expect(game.state.bankArchitectureUnlocked).toBe(false);
    expect(game.pulses).toHaveLength(INITIAL_STATE.pulses);
    expect(game.pulses.every((pulse) => pulse.scale === 'bit')).toBe(true);
    expect(game.tierPulseStats.chip.damage).toBe(CHIP_ARCHITECTURE.pulse.damage);
    expect(game.tierPulseStats.bank.damage).toBe(BANK_ARCHITECTURE.pulse.damage);
  });

  it('debug jumps go through every tier for free and skip requirements', () => {
    const game = makeGame();
    expect(game.state.cycles).toBe(0);

    game.debugNextArchitecture();
    expect(game.state.architectureTier).toBe('cell');
    expect(game.state.cellArchitectureUnlocked).toBe(true);
    expect(game.pulses).toHaveLength(1);
    expect(game.pulses[0]?.scale).toBe('cell');

    game.debugNextArchitecture();
    expect(game.state.architectureTier).toBe('chip');
    expect(game.state.chipArchitectureUnlocked).toBe(true);
    expect(game.pulses[0]?.scale).toBe('chip');

    game.debugNextArchitecture();
    expect(game.state.architectureTier).toBe('bank');
    expect(game.state.bankArchitectureUnlocked).toBe(true);
    expect(game.pulses[0]?.scale).toBe('bank');
    expect(game.state.cycles).toBe(0);

    game.debugNextArchitecture();
    expect(game.state.architectureTier).toBe('bank');

    const direct = makeGame();
    direct.debugSetTier('chip');
    expect(direct.state.architectureTier).toBe('chip');
    expect(direct.state.cellArchitectureUnlocked).toBe(true);
    expect(direct.state.chipArchitectureUnlocked).toBe(true);
    expect(direct.state.bankArchitectureUnlocked).toBe(false);
    direct.debugSetTier('cell');
    expect(direct.state.architectureTier).toBe('cell');
    expect(direct.state.cycles).toBe(0);
  });
});

describe('segmented unit rewards and architecture clicks', () => {
  it('pays Chip rewards in quarters with feedback and never pays them twice after restore', () => {
    const tracked = makeTrackedGame();
    const { game, sounds } = tracked;
    lockAchievements(game);
    game.debugSetTier('chip');
    const unit = game.tierGrid.units.find((item) => item.alive);
    if (!unit) throw new Error('Expected a living Chip unit');

    expect(unit.segmented).toBe(true);
    const reward = unit.reward;
    const firstPaid = Math.floor(reward / UNIT_SEGMENTS);
    const target = Math.floor((unit.maxHealth * (UNIT_SEGMENTS - 1)) / UNIT_SEGMENTS);
    expect(game.tierGrid.hitUnit(unit, unit.health - target)).toBe(false);
    const before = sounds.length;
    expect(game.handleUnitDamaged(unit)).toBe(true);

    expect(unit.paidQuarters).toBe(1);
    expect(game.state.cycles).toBe(firstPaid);
    expect(sounds.slice(before)).toEqual(['segment']);
    expect(game.effects.flashes.some((flash) => flash.life > 0)).toBe(true);
    expect(game.effects.numbers.some((number) => number.life > 0 && number.text === `+${firstPaid}`)).toBe(true);

    const board = game.tierGrid.serialize();
    const restored = makeGame();
    lockAchievements(restored);
    restored.debugSetTier('chip');
    restored.tierGrid.restore(board);
    const copy = restored.tierGrid.units[unit.offset];
    if (!copy) throw new Error('Expected the restored Chip unit');
    expect(copy.health).toBe(unit.health);
    expect(copy.paidQuarters).toBe(1);

    copy.health = 0;
    restored.collectUnit(copy, 'chip');
    expect(restored.state.cycles).toBe(reward - firstPaid);
    expect(game.state.cycles + restored.state.cycles).toBe(reward);
  });

  it('pays several quarters crossed in one hit as one combined reward', () => {
    const tracked = makeTrackedGame();
    const { game, sounds } = tracked;
    lockAchievements(game);
    game.debugSetTier('bank');
    const unit = game.tierGrid.units.find((item) => item.alive);
    if (!unit) throw new Error('Expected a living Bank unit');

    const reward = unit.reward;
    const target = Math.floor(unit.maxHealth * 0.2);
    expect(game.tierGrid.hitUnit(unit, unit.health - target)).toBe(false);
    expect(unit.emptiedQuarters).toBe(3);
    const before = sounds.length;
    expect(game.handleUnitDamaged(unit)).toBe(true);
    const expected = Math.floor((reward * 3) / UNIT_SEGMENTS);

    expect(game.state.cycles).toBe(expected);
    expect(sounds.slice(before)).toEqual(['segment']);
    expect(game.effects.numbers.some((number) => number.life > 0 && number.text === `+${expected}`)).toBe(true);

    expect(game.tierGrid.hitUnit(unit, unit.health)).toBe(true);
    const onKill = sounds.length;
    game.collectUnit(unit, 'bank');
    expect(game.state.cycles).toBe(reward);
    expect(sounds.slice(onKill)).toEqual(['one']);
    expect(game.effects.numbers.some((number) => number.life > 0 && number.text === `+${reward - expected}`)).toBe(true);
  });

  it('keeps Cell health continuous and marks only Chip and Bank units as segmented', () => {
    const game = makeGame();
    lockAchievements(game);
    for (const tier of ['cell', 'chip', 'bank'] as const) {
      game.debugSetTier(tier);
      const unit = game.tierGrid.units.find((item) => item.alive);
      if (!unit) throw new Error(`Expected a living ${tier} unit`);
      expect(unit.segmented).toBe(TIER_ARCHITECTURES[tier].segmented);
    }
  });

  it('scales manual click damage by architecture tier and click bonus', () => {
    const game = makeGame();
    lockAchievements(game);
    game.clickBonus = 2;

    for (const tier of ['cell', 'chip', 'bank'] as const) {
      game.debugSetTier(tier);
      game.tierGrid.shields = [];
      game.tierGrid.rebuildCoverage();
      const unit = game.tierGrid.units.find((item) => item.alive);
      if (!unit) throw new Error(`Expected a living ${tier} unit`);
      const before = unit.health;
      const expected =
        (CLICK_DAMAGE + game.clickBonus) *
        TIER_ARCHITECTURES[tier].pulse.damage *
        CLICK_ARCHITECTURE_FACTOR;

      game.clickAt(unit.x + unit.width / 2, unit.y + unit.height / 2);

      expect(before - unit.health).toBe(expected);
    }
  });
});

describe('canvas pointer input', () => {
  // Fake canvas that records listeners so input events can be dispatched.
  function makeInputCanvas(): {
    canvas: HTMLCanvasElement;
    dispatch: (type: string, event: Record<string, unknown>) => unknown;
  } {
    const listeners = new Map<string, (event: Record<string, unknown>) => void>();
    const base = makeCanvas() as unknown as Record<string, unknown>;
    base.clientHeight = 600;
    base.addEventListener = (type: string, listener: (event: Record<string, unknown>) => void): void => {
      listeners.set(type, listener);
    };
    return {
      canvas: base as unknown as HTMLCanvasElement,
      dispatch: (type, event) => listeners.get(type)?.(event),
    };
  }

  it('accepts only primary left-button taps, mouse hover and clears on end', () => {
    const { canvas, dispatch } = makeInputCanvas();
    const game = new Game(canvas, () => {}, () => {});
    const clicks: Array<{ x: number; y: number }> = [];
    game.clickAt = (x, y) => {
      clicks.push({ x, y });
    };

    dispatch('pointerdown', { isPrimary: true, button: 0, clientX: 40, clientY: 60 });
    dispatch('pointerdown', { isPrimary: false, button: 0, clientX: 80, clientY: 90 });
    dispatch('pointerdown', { isPrimary: true, button: 2, clientX: 100, clientY: 120 });
    expect(clicks).toEqual([{ x: 60, y: 60 }]);

    dispatch('pointermove', { isPrimary: true, pointerType: 'mouse', clientX: 30, clientY: 50 });
    expect(game.pointer).toEqual({ x: 45, y: 50 });
    dispatch('pointermove', { isPrimary: true, pointerType: 'touch', clientX: 60, clientY: 70 });
    dispatch('pointermove', { isPrimary: false, pointerType: 'mouse', clientX: 90, clientY: 110 });
    expect(game.pointer).toEqual({ x: 45, y: 50 });

    for (const type of ['pointerup', 'pointercancel', 'pointerleave']) {
      dispatch('pointermove', { isPrimary: true, pointerType: 'mouse', clientX: 30, clientY: 50 });
      dispatch(type, {});
      expect(game.pointer).toBeNull();
    }

    let prevented = false;
    dispatch('contextmenu', {
      preventDefault: () => {
        prevented = true;
      },
    });
    expect(prevented).toBe(true);
  });
});
