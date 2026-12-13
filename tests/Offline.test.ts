import { describe, expect, it } from 'vitest';
import { calculateOffline, formatDuration } from '../src/Offline.js';
import type { OfflineInput, OfflinePulse } from '../src/Offline.js';
import { BITS_PER_SECTOR, OFFLINE, TOTAL_BITS, TOTAL_SECTORS } from '../src/config.js';

const normalPulse: OfflinePulse = { type: 'normal', speed: 420, damage: 1, radius: 6 };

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

  it('charges only the health left in the current sector', () => {
    const sector = 100;
    const remainingBits = 100;
    const bitsLeft = TOTAL_BITS - (sector - 1) * BITS_PER_SECTOR - (BITS_PER_SECTOR - remainingBits);
    const weakPulse: OfflinePulse = { type: 'normal', speed: 420, damage: 0.05, radius: 6 };
    const result = calculateOffline(OFFLINE.minSeconds, input({ sector, remainingBits, bitsLeft, pulses: [weakPulse] }));
    expect(result).not.toBeNull();
    if (!result) return;

    expect(result.bitsCleared).toBeGreaterThan(0);
    expect(result.bitsCleared).toBeLessThan(remainingBits);
    expect(result.sectorsCleared).toBe(0);
    expect(result.finalSector).toBe(sector);
  });
});

describe('formatDuration', () => {
  it('formats seconds, minutes and hours', () => {
    expect(formatDuration(30)).toBe('30s');
    expect(formatDuration(45 * 60)).toBe('45m');
    expect(formatDuration(2 * 3600 + 15 * 60)).toBe('2h 15m');
  });
});
