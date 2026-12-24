import { describe, expect, it } from 'vitest';
import { calculateOffline, formatDuration, offlineElapsedSeconds } from '../src/modes/classic/Offline.js';
import type { OfflineInput, OfflinePulse } from '../src/modes/classic/Offline.js';
import {
  BITS_PER_SECTOR,
  CELL_ARCHITECTURE,
  CHIP_ARCHITECTURE,
  OFFLINE,
  TIER_ARCHITECTURES,
  TOTAL_BITS,
  TOTAL_SECTORS,
} from '../src/modes/classic/config.js';

const normalPulse: OfflinePulse = { type: 'normal', speed: 420, damage: 1, radius: 6 };

function tierPulse(tier: 'cell' | 'chip' | 'bank', overrides: Partial<OfflinePulse> = {}): OfflinePulse {
  const config = TIER_ARCHITECTURES[tier];
  return {
    type: 'normal',
    speed: config.pulse.speed,
    damage: config.pulse.damage,
    radius: config.pulse.radius,
    tier,
    ...overrides,
  };
}

function tierInput(
  tier: 'cell' | 'chip' | 'bank',
  overrides: Partial<OfflineInput> = {},
): OfflineInput {
  return input({
    tier,
    remainingBits: 0,
    pulses: [tierPulse(tier)],
    ...overrides,
  });
}

function input(overrides: Partial<OfflineInput> = {}): OfflineInput {
  return {
    sector: 1,
    remainingBits: BITS_PER_SECTOR,
    bitsLeft: TOTAL_BITS,
    pulses: [normalPulse],
    ...overrides,
  };
}

describe('calculateOffline', () => {
  it('returns null below the minimum absence', () => {
    expect(calculateOffline(OFFLINE.minSeconds - 1, input())).toBeNull();
  });

  it('returns null without permanent pulses or with a finished run', () => {
    expect(calculateOffline(3600, input({ pulses: [] }))).toBeNull();
    expect(calculateOffline(3600, input({ bitsLeft: 0 }))).toBeNull();
  });

  it('calibrates a base pulse against active play', () => {
    const short = calculateOffline(60, input());
    expect(short).not.toBeNull();
    if (!short) return;

    expect(short.bitsCleared).toBeGreaterThanOrEqual(30);
    expect(short.bitsCleared).toBeLessThanOrEqual(35);
    expect(short.cyclesEarned).toBeGreaterThanOrEqual(60);
    expect(short.cyclesEarned).toBeLessThanOrEqual(65);

    const long = calculateOffline(600, input());
    expect(long).not.toBeNull();
    if (!long) return;

    expect(long.bitsCleared).toBeGreaterThanOrEqual(300);
    expect(long.bitsCleared).toBeLessThanOrEqual(320);
    expect(long.bitsCleared).toBeLessThan(BITS_PER_SECTOR);
    expect(long.sectorsCleared).toBe(0);
    expect(long.finalSector).toBe(1);
    expect(long.bitsLeft).toBe(TOTAL_BITS - long.bitsCleared);
  });

  it('clears bits and sectors within the normal range', () => {
    const result = calculateOffline(3600, input());
    expect(result).not.toBeNull();
    if (!result) return;

    expect(result.appliedSeconds).toBe(3600);
    expect(result.capped).toBe(false);
    expect(result.sectorsCleared).toBeGreaterThan(0);
    expect(result.bitsCleared).toBeGreaterThanOrEqual(result.sectorsCleared * BITS_PER_SECTOR);
    expect(result.bitsLeft).toBe(TOTAL_BITS - result.bitsCleared);
    expect(result.finalSector).toBe(1 + result.sectorsCleared);
    expect(result.finished).toBe(false);
  });

  it('caps the applied time at the maximum hours', () => {
    const capped = calculateOffline(OFFLINE.maxHours * 3600 + 3600, input());
    const exact = calculateOffline(OFFLINE.maxHours * 3600, input());
    expect(capped).not.toBeNull();
    expect(exact).not.toBeNull();
    if (!capped || !exact) return;

    expect(capped.capped).toBe(true);
    expect(capped.appliedSeconds).toBe(OFFLINE.maxHours * 3600);
    expect(capped.bitsCleared).toBe(exact.bitsCleared);
    expect(capped.cyclesEarned).toBe(exact.cyclesEarned);
  });

  it('never passes the 640 KB end of the game', () => {
    const pulses: OfflinePulse[] = Array.from({ length: 32 }, () => ({
      type: 'normal',
      speed: 100_000,
      damage: 100_000,
      radius: 12,
    }));
    const result = calculateOffline(OFFLINE.maxHours * 3600, input({ pulses }));
    expect(result).not.toBeNull();
    if (!result) return;

    expect(result.finished).toBe(true);
    expect(result.bitsLeft).toBe(0);
    expect(result.finalSector).toBe(TOTAL_SECTORS);
    expect(result.bitsCleared).toBeLessThanOrEqual(TOTAL_BITS);
    expect(result.cyclesEarned).toBeGreaterThan(0);
  });

  it('multiplies earned cycles with the prestige multiplier, bits unchanged', () => {
    const base = calculateOffline(3600, input());
    const boosted = calculateOffline(3600, input({ cycleMultiplier: 2 }));
    expect(base).not.toBeNull();
    expect(boosted).not.toBeNull();
    if (!base || !boosted) return;

    expect(boosted.cyclesEarned).toBe(Math.floor(base.cyclesEarned * 2));
    expect(boosted.bitsCleared).toBe(base.bitsCleared);
    expect(boosted.sectorsCleared).toBe(base.sectorsCleared);
    expect(boosted.finalSector).toBe(base.finalSector);
  });

  it('treats absent or invalid multipliers as 1', () => {
    const base = calculateOffline(3600, input());
    expect(base).not.toBeNull();
    if (!base) return;

    for (const cycleMultiplier of [undefined, 0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
      const result = calculateOffline(3600, input({ cycleMultiplier }));
      expect(result).not.toBeNull();
      if (!result) continue;
      expect(result.cyclesEarned).toBe(base.cyclesEarned);
    }
  });

  it('charges only the health left in the current sector', () => {
    const sector = 100;
    const remainingBits = 100;
    const bitsLeft = TOTAL_BITS - (sector - 1) * BITS_PER_SECTOR - (BITS_PER_SECTOR - remainingBits);
    const weakPulse: OfflinePulse = { type: 'normal', speed: 420, damage: 0.05, radius: 6 };
    const result = calculateOffline(600, input({ sector, remainingBits, bitsLeft, pulses: [weakPulse] }));
    expect(result).not.toBeNull();
    if (!result) return;

    expect(result.bitsCleared).toBeGreaterThan(0);
    expect(result.bitsCleared).toBeLessThan(remainingBits);
    expect(result.sectorsCleared).toBe(0);
    expect(result.finalSector).toBe(sector);
  });
});

describe('tier offline progress', () => {
  it('ignores pulses that do not match the active tier', () => {
    expect(calculateOffline(3600, input({ tier: 'cell' }))).toBeNull();
    expect(calculateOffline(3600, input({ pulses: [tierPulse('cell')], tier: 'bit' }))).toBeNull();
    expect(calculateOffline(3600, tierInput('chip', { pulses: [tierPulse('chip', { tier: 'bank' })] }))).toBeNull();
  });

  it('clears Cells in the Cell tier and keeps bit calibration untouched', () => {
    const base = calculateOffline(3600, input());
    const cell = calculateOffline(3600, tierInput('cell'));
    expect(base).not.toBeNull();
    expect(cell).not.toBeNull();
    if (!base || !cell) return;

    expect(base.bitsCleared).toBeGreaterThan(0);
    expect(cell.bitsCleared).toBeGreaterThan(0);
    expect(cell.bitsLeft).toBe(TOTAL_BITS - cell.bitsCleared);
    expect(cell.sectorsCleared).toBeGreaterThan(0);
    expect(cell.finalSector).toBe(1 + cell.sectorsCleared);
  });

  it('clears full Chip units and Bank units in whole 16-Cell spans', () => {
    const chip = calculateOffline(3600, tierInput('chip'));
    expect(chip).not.toBeNull();
    if (chip) {
      expect(chip.bitsCleared).toBeGreaterThan(0);
      expect(chip.bitsLeft).toBe(TOTAL_BITS - chip.bitsCleared);
      expect(chip.sectorsCleared % CHIP_ARCHITECTURE.sectorsPerUnit).toBe(0);
      expect(chip.finalSector).toBe(1 + chip.sectorsCleared);
    }

    const bank = calculateOffline(3600, tierInput('bank'));
    expect(bank).not.toBeNull();
    if (bank) {
      expect(bank.bitsCleared).toBeGreaterThan(0);
      expect(bank.bitsLeft).toBe(TOTAL_BITS - bank.bitsCleared);
      expect(bank.finalSector).toBeGreaterThanOrEqual(1);
    }
  });

  it('reaches the 640 KB end in any tier without passing it', () => {
    for (const tier of ['cell', 'chip', 'bank'] as const) {
      const config = TIER_ARCHITECTURES[tier];
      const pulses = Array.from({ length: 32 }, () =>
        tierPulse(tier, { speed: 100_000, damage: 100_000, radius: config.pulse.radius }),
      );
      const result = calculateOffline(OFFLINE.maxHours * 3600, tierInput(tier, { pulses }));
      expect(result).not.toBeNull();
      if (!result) continue;

      expect(result.finished).toBe(true);
      expect(result.bitsLeft).toBe(0);
      expect(result.finalSector).toBe(TOTAL_SECTORS);
      expect(result.bitsCleared).toBeLessThanOrEqual(TOTAL_BITS);
    }
  });

  it('applies the prestige multiplier to tier cycles only', () => {
    const base = calculateOffline(3600, tierInput('cell'));
    const boosted = calculateOffline(3600, tierInput('cell', { cycleMultiplier: 2 }));
    expect(base).not.toBeNull();
    expect(boosted).not.toBeNull();
    if (!base || !boosted) return;

    expect(boosted.bitsCleared).toBe(base.bitsCleared);
    expect(boosted.sectorsCleared).toBe(base.sectorsCleared);
    expect(boosted.cyclesEarned).toBeGreaterThan(base.cyclesEarned);
  });

  it('charges only part of a unit with a weak pulse', () => {
    const weak = tierPulse('cell', {
      speed: 420,
      damage: CELL_ARCHITECTURE.pulse.damage / 1000,
      radius: 6,
    });
    const result = calculateOffline(600, tierInput('cell', { pulses: [weak] }));
    expect(result).not.toBeNull();
    if (!result) return;

    expect(result.bitsCleared).toBeGreaterThan(0);
    expect(result.bitsCleared).toBeLessThan(BITS_PER_SECTOR);
    expect(result.sectorsCleared).toBe(0);
    expect(result.finalSector).toBe(1);
    expect(result.bitsLeft).toBe(TOTAL_BITS - result.bitsCleared);
  });
});

describe('formatDuration', () => {
  it('formats seconds, minutes and hours', () => {
    expect(formatDuration(30)).toBe('30s');
    expect(formatDuration(45 * 60)).toBe('45m');
    expect(formatDuration(2 * 3600 + 15 * 60)).toBe('2h 15m');
  });
});

describe('offlineElapsedSeconds', () => {
  it('measures time since the saved mark', () => {
    const now = 1_700_000_100_000;
    expect(offlineElapsedSeconds(now - 90_000, now)).toBe(90);
    expect(offlineElapsedSeconds(now + 60_000, now)).toBe(0);
  });

  it('returns zero for old saves and bad marks', () => {
    expect(offlineElapsedSeconds(null)).toBe(0);
    expect(offlineElapsedSeconds(Number.NaN)).toBe(0);
    expect(offlineElapsedSeconds(Number.POSITIVE_INFINITY)).toBe(0);
  });

  it('turns a 90 second absence into a summary', () => {
    const elapsed = offlineElapsedSeconds(1_700_000_000_000, 1_700_000_090_000);
    const result = calculateOffline(elapsed, input());
    expect(elapsed).toBe(90);
    expect(result).not.toBeNull();
    expect(result && (result.bitsCleared > 0 || result.cyclesEarned > 0)).toBe(true);
  });
});
