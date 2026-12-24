import { describe, it, expect } from 'vitest';
import { Achievements } from '../src/modes/classic/Achievements.js';
import { ACHIEVEMENTS, ACHIEVEMENT_CATEGORIES, UPGRADES } from '../src/modes/classic/config.js';

const ids = (items: readonly { id: string }[]): string[] => items.map((item) => item.id);

describe('achievement definitions', () => {
  it('has 19 unique achievements in four categories', () => {
    expect(ACHIEVEMENTS).toHaveLength(19);
    expect(new Set(ids(ACHIEVEMENTS)).size).toBe(19);
    expect(ACHIEVEMENT_CATEGORIES.map((category) => category.id)).toEqual([
      'memory',
      'shields',
      'pulses',
      'cycles',
    ]);
    for (const achievement of ACHIEVEMENTS) {
      expect(ACHIEVEMENT_CATEGORIES.some((category) => category.id === achievement.category)).toBe(true);
      expect(achievement.reward).toBeGreaterThan(0);
    }
  });
});

describe('achievement checks', () => {
  it('unlocks an achievement only once', () => {
    const achievements = new Achievements();
    achievements.recordBits(1);
    expect(ids(achievements.check())).toContain('firstBit');
    expect(achievements.check()).toEqual([]);
  });

  it('unlocks several achievements in the same check', () => {
    const achievements = new Achievements();
    achievements.recordBits(8);
    achievements.recordSector(1);
    achievements.recordCycles(1000);

    expect(ids(achievements.check())).toEqual(
      expect.arrayContaining(['firstBit', 'firstByte', 'cellCleared', 'pocketChange']),
    );
  });

  it('checks upgrade levels and the finished state', () => {
    const achievements = new Achievements();
    const unlocked = achievements.check({
      upgradeLevels: UPGRADES.map(() => 1),
      finished: true,
    });

    expect(ids(unlocked)).toEqual(expect.arrayContaining(['fullSpec', 'enoughForAnybody']));
  });

  it('keeps Full Spec locked when a permanent upgrade has no level', () => {
    const achievements = new Achievements();
    const levels = UPGRADES.map(() => 1);
    levels[0] = 0;
    const unlocked = achievements.check({ upgradeLevels: levels, finished: false });

    expect(ids(unlocked)).not.toContain('fullSpec');
  });

  it('does not unlock before the threshold', () => {
    const achievements = new Achievements();
    achievements.recordBits(7);
    expect(ids(achievements.check())).not.toContain('firstByte');
  });
});

describe('achievement persistence', () => {
  it('filters unknown ids, collapses duplicates and fixes counters', () => {
    const achievements = new Achievements();
    achievements.load({
      completed: ['firstBit', 'unknown', 'firstBit'],
      stats: {
        bitsCleared: -1,
        sectorsCleared: 'bad',
        pinsKnocked: 2,
        platesBroken: 1.5,
        cyclesEarned: 100,
      },
    });

    expect([...achievements.completed]).toEqual(['firstBit']);
    expect(achievements.stats).toEqual({
      bitsCleared: 0,
      sectorsCleared: 0,
      pinsKnocked: 2,
      platesBroken: 0,
      cyclesEarned: 100,
    });
  });

  it('serializes completed achievements and counters', () => {
    const achievements = new Achievements();
    achievements.recordBits(1);
    achievements.check();

    const saved = achievements.serialize();
    expect(saved.completed).toEqual(['firstBit']);
    expect(saved.stats.bitsCleared).toBe(1);
  });
});

describe('legacy reconciliation', () => {
  it('rebuilds counters and unlocks old progress silently', () => {
    const achievements = new Achievements();
    achievements.reconstruct({
      bitsCleared: 8,
      sectorsCleared: 16,
      cyclesEarned: 50000,
    });

    const unlocked = achievements.reconcile({
      pulses: 0,
      upgradeLevels: [],
      finished: false,
    });

    expect(ids(unlocked)).toEqual(
      expect.arrayContaining([
        'firstBit',
        'firstByte',
        'cellCleared',
        'kilobyteClub',
        'pocketChange',
        'processorPower',
      ]),
    );
  });

  it('reports completed state in the sidebar items', () => {
    const achievements = new Achievements();
    achievements.recordPlate(1);
    achievements.check();

    const items = achievements.getItems();
    expect(items.find((item) => item.id === 'unscrewed')?.completed).toBe(true);
    expect(items.find((item) => item.id === 'looseScrew')?.completed).toBe(false);
  });
});
