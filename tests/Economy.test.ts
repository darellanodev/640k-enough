import { describe, it, expect, vi } from 'vitest';
import {
  ACHIEVEMENTS,
  CAPACITY_TOAST,
  TEMPORARY_UPGRADES,
  UPGRADES,
  getBitPulseCap,
  getNextBitPulseCapCell,
  getTemporaryPiercingCap,
} from '../src/modes/classic/config.js';
import type { Upgrade, UpgradeId } from '../src/modes/classic/config.js';
import { Shop } from '../src/modes/classic/Shop.js';
import type { ShopGame } from '../src/modes/classic/Shop.js';

function findUpgrade(id: UpgradeId): Upgrade {
  const upgrade = UPGRADES.find((entry) => entry.id === id);
  if (!upgrade) throw new Error(`The ${id} upgrade is missing from config.ts`);
  return upgrade;
}

// Mirrors Shop.getPrice(): floor(basePrice * growth ** level).
function priceAt(upgrade: Upgrade, level: number): number {
  return Math.floor(upgrade.basePrice * upgrade.growth ** level);
}

function costSum(upgrade: Upgrade): number {
  let total = 0;
  for (let level = 0; level < upgrade.maxLevel; level++) {
    total += priceAt(upgrade, level);
  }
  return total;
}

function achievementReward(id: string): number {
  const achievement = ACHIEVEMENTS.find((entry) => entry.id === id);
  if (!achievement) throw new Error(`The ${id} achievement is missing from config.ts`);
  return achievement.reward;
}

function makeShopGame(overrides: Partial<ShopGame> = {}): ShopGame {
  return {
    state: { cycles: 1_000_000, pulses: 1 },
    spend: vi.fn(() => true),
    addPulse: vi.fn(),
    setPulseSpeed: vi.fn(),
    setPulseDamage: vi.fn(),
    setPulseRadius: vi.fn(),
    setUpgradeLevels: vi.fn(),
    clickSize: 0,
    clickBonus: 0,
    piercingUnlocked: false,
    ...overrides,
  } as unknown as ShopGame;
}

describe('Economy opening', () => {
  it('funds the first level of every opening upgrade from the starting achievements', () => {
    const openingIds: UpgradeId[] = [
      'extraPulse',
      'normalPulseSpeed',
      'normalPulseDamage',
      'clickSize',
      'clickBonus',
    ];

    expect(openingIds.map((id) => findUpgrade(id).basePrice)).toEqual([20, 80, 120, 100, 60]);

    const firstLevelCost = openingIds.reduce((sum, id) => sum + findUpgrade(id).basePrice, 0);
    const startingRewards =
      achievementReward('firstBit') +
      achievementReward('firstByte') +
      achievementReward('cellCleared') +
      achievementReward('looseScrew');

    expect(firstLevelCost).toBeLessThanOrEqual(startingRewards);
  });
});

describe('Economy capped totals', () => {
  it('keeps every bit-tier finite-cap upgrade between 10M and 14M Cycles in total', () => {
    const total = UPGRADES.filter(
      (upgrade) =>
        upgrade.group !== 'cellPulse' &&
        upgrade.group !== 'chipPulse' &&
        upgrade.group !== 'bankPulse' &&
        Number.isFinite(upgrade.maxLevel),
    ).reduce((sum, upgrade) => sum + costSum(upgrade), 0);

    expect(total).toBeGreaterThanOrEqual(10_000_000);
    expect(total).toBeLessThanOrEqual(14_000_000);
  });

  it('staggers group totals from General to Piercing', () => {
    // Extra Pulse is excluded: it is a pulse-count upgrade, not a progression gate.
    const groupTotal = (group: Upgrade['group']): number =>
      UPGRADES.filter(
        (upgrade) =>
          upgrade.group === group &&
          upgrade.id !== 'extraPulse' &&
          Number.isFinite(upgrade.maxLevel),
      ).reduce((sum, upgrade) => sum + costSum(upgrade), 0);

    expect(groupTotal('general')).toBeLessThan(groupTotal('normal'));
    expect(groupTotal('normal')).toBeLessThan(groupTotal('blast'));
    expect(groupTotal('blast')).toBeLessThan(groupTotal('piercing'));
  });

  it('increases Speed and Size totals from Normal to Blast to Piercing', () => {
    expect(costSum(findUpgrade('normalPulseSpeed'))).toBeLessThan(
      costSum(findUpgrade('explosivePulseSpeed')),
    );
    expect(costSum(findUpgrade('explosivePulseSpeed'))).toBeLessThan(
      costSum(findUpgrade('piercingPulseSpeed')),
    );
    expect(costSum(findUpgrade('normalPulseSize'))).toBeLessThan(
      costSum(findUpgrade('explosivePulseSize')),
    );
    expect(costSum(findUpgrade('explosivePulseSize'))).toBeLessThan(
      costSum(findUpgrade('piercingPulseSize')),
    );
  });
});

describe('Economy Extra Pulse', () => {
  it('makes all 49 levels reachable within total run income', () => {
    const extraPulse = findUpgrade('extraPulse');

    expect(extraPulse.basePrice).toBe(20);
    expect(extraPulse.maxLevel).toBe(49);
    expect(extraPulse.growth).toBe(1.22);
    expect(costSum(extraPulse)).toBeLessThan(48_000_000);
  });

  it('starts with low early prices', () => {
    const extraPulse = findUpgrade('extraPulse');

    expect([priceAt(extraPulse, 0), priceAt(extraPulse, 1), priceAt(extraPulse, 2)]).toEqual([
      20, 24, 29,
    ]);
  });
});

describe('Economy level caps', () => {
  it('matches Speed, Click Bonus, Size, and Damage caps to mechanics', () => {
    expect(findUpgrade('normalPulseSpeed').maxLevel).toBe(15);
    expect(findUpgrade('explosivePulseSpeed').maxLevel).toBe(15);
    expect(findUpgrade('piercingPulseSpeed').maxLevel).toBe(15);
    expect(findUpgrade('clickBonus').maxLevel).toBe(20);
    expect(findUpgrade('normalPulseSize').maxLevel).toBe(6);
    expect(findUpgrade('explosivePulseSize').maxLevel).toBe(6);
    expect(findUpgrade('piercingPulseSize').maxLevel).toBe(6);
    expect(findUpgrade('explosivePulse').maxLevel).toBe(5);
    expect(findUpgrade('clickSize').maxLevel).toBe(4);

    const piercingDamage = findUpgrade('piercingPulseDamage');
    expect(piercingDamage.maxLevel).toBe(5);
    expect(piercingDamage.basePrice).toBe(1200);
    expect(piercingDamage.growth).toBe(2.4);

    expect(findUpgrade('normalPulseDamage').maxLevel).toBe(Infinity);
    expect(findUpgrade('explosivePulseDamage').maxLevel).toBe(Infinity);
  });
});

describe('Economy Temporary Piercing Pulse', () => {
  it('stays in the 800-1200 base price range with growth 1.35 and limit 3', () => {
    const temporary = TEMPORARY_UPGRADES.piercingPulse;

    expect(temporary.basePrice).toBeGreaterThanOrEqual(800);
    expect(temporary.basePrice).toBeLessThanOrEqual(1200);
    expect(temporary.growth).toBe(1.35);
    expect(temporary.sectorLimit).toBe(3);
  });
});

describe('Economy save loading', () => {
  it('clamps a saved level above the new cap and keeps one below a raised cap', () => {
    const shop = new Shop(makeShopGame());

    shop.load({ normalPulseSpeed: 99, clickBonus: 12 });

    expect(shop.levels.normalPulseSpeed).toBe(15);
    expect(shop.levels.clickBonus).toBe(12);
  });
});

describe('Dynamic Bit pulse caps', () => {
  it('widens extra pulses by one every two cleared Cells up to 49', () => {
    expect(getBitPulseCap('extraPulse', 0)).toBe(3);
    expect(getBitPulseCap('extraPulse', 1)).toBe(3);
    expect(getBitPulseCap('extraPulse', 2)).toBe(4);
    expect(getBitPulseCap('extraPulse', 91)).toBe(48);
    expect(getBitPulseCap('extraPulse', 92)).toBe(49);
    expect(getBitPulseCap('extraPulse', 10_240)).toBe(49);

    expect(getNextBitPulseCapCell('extraPulse', 0)).toBe(2);
    expect(getNextBitPulseCapCell('extraPulse', 1)).toBe(2);
    expect(getNextBitPulseCapCell('extraPulse', 2)).toBe(4);
    expect(getNextBitPulseCapCell('extraPulse', 90)).toBe(92);
    expect(getNextBitPulseCapCell('extraPulse', 92)).toBeNull();
  });

  it('widens blast pulses by one every four cleared Cells up to 5', () => {
    expect(getBitPulseCap('explosivePulse', 0)).toBe(1);
    expect(getBitPulseCap('explosivePulse', 3)).toBe(1);
    expect(getBitPulseCap('explosivePulse', 4)).toBe(2);
    expect(getBitPulseCap('explosivePulse', 12)).toBe(4);
    expect(getBitPulseCap('explosivePulse', 16)).toBe(5);
    expect(getBitPulseCap('explosivePulse', 10_240)).toBe(5);

    expect(getNextBitPulseCapCell('explosivePulse', 0)).toBe(4);
    expect(getNextBitPulseCapCell('explosivePulse', 3)).toBe(4);
    expect(getNextBitPulseCapCell('explosivePulse', 4)).toBe(8);
    expect(getNextBitPulseCapCell('explosivePulse', 12)).toBe(16);
    expect(getNextBitPulseCapCell('explosivePulse', 16)).toBeNull();
  });

  it('widens temporary piercing by one every four cleared Cells up to 3', () => {
    expect(getTemporaryPiercingCap(0)).toBe(1);
    expect(getTemporaryPiercingCap(3)).toBe(1);
    expect(getTemporaryPiercingCap(4)).toBe(2);
    expect(getTemporaryPiercingCap(7)).toBe(2);
    expect(getTemporaryPiercingCap(8)).toBe(3);
    expect(getTemporaryPiercingCap(10_240)).toBe(3);
  });

  it('clamps negative cells and skips uncapped upgrades', () => {
    expect(getBitPulseCap('extraPulse', -10)).toBe(3);
    expect(getBitPulseCap('explosivePulse', -10)).toBe(1);
    expect(getTemporaryPiercingCap(-10)).toBe(1);
    expect(getBitPulseCap('normalPulseSpeed', 4)).toBeNull();
    expect(getNextBitPulseCapCell('normalPulseSpeed', 4)).toBeNull();
  });

  it('exposes the five second capacity toast duration', () => {
    expect(CAPACITY_TOAST.durationMs).toBe(5000);
  });
});
