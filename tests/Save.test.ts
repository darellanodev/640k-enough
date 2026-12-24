import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { BITS_PER_SECTOR, RECORD, SAVE, TIER_ARCHITECTURES, TOTAL_BITS, UPGRADES } from '../src/modes/classic/config.js';
import { calculateOffline, offlineElapsedSeconds } from '../src/modes/classic/Offline.js';
import {
  readSave,
  readRecord,
  writeRecord,
  updateBestRecord,
  deleteSave,
  readLocale,
  writeLocale,
  writeSave,
} from '../src/modes/classic/Save.js';
import type { SaveData } from '../src/modes/classic/Save.js';
import type { TierBoardSave } from '../src/modes/classic/types.js';

// Loose on purpose: some tests remove fields to look like an old save.
function storedSave(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    sector: 1,
    cycles: 0,
    bits: '0'.repeat(BITS_PER_SECTOR),
    health: '1'.repeat(BITS_PER_SECTOR),
    maxHealth: '1'.repeat(BITS_PER_SECTOR),
    shields: [],
    levels: {},
    ...overrides,
  };
}

beforeAll(() => {
  const values = new Map<string, string>();
  globalThis.localStorage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      values.set(key, value);
    },
    removeItem: (key: string) => {
      values.delete(key);
    },
    clear: () => {
      values.clear();
    },
  } as unknown as Storage;
});

beforeEach(() => {
  localStorage.clear();
});

describe('save migration', () => {
  it('loads a format 5 save without regenerating the Cell', () => {
    localStorage.setItem(SAVE.key, JSON.stringify({ format: 5, ...storedSave() }));

    const save = readSave();
    expect(save?.format).toBe(5);
    expect(save?.introSeen).toBe(false);
    expect(save?.needsRegeneration).toBe(false);
  });

  it('keeps introSeen true from a format 6 save', () => {
    localStorage.setItem(SAVE.key, JSON.stringify({ format: 6, introSeen: true, ...storedSave() }));

    const save = readSave();
    expect(save?.format).toBe(6);
    expect(save?.introSeen).toBe(true);
    expect(save?.needsRegeneration).toBe(false);
  });

  it('loads a format 7 save and keeps closed tips', () => {
    localStorage.setItem(SAVE.key, JSON.stringify({ format: 7, tips: ['bits', 'shield'], ...storedSave() }));

    const save = readSave();
    expect(save?.format).toBe(7);
    expect(save?.tips).toEqual(['bits', 'shield']);
  });

  it('migrates format 7 global speed and damage to all pulse types and sets sizes to 0', () => {
    localStorage.setItem(
      SAVE.key,
      JSON.stringify({
        format: 7,
        ...storedSave({
          sector: 9,
          cycles: 1234,
          levels: {
            extraPulse: 2,
            pulseSpeed: 99,
            pulseDamage: 3,
            piercingPulse: 1,
            clickBonus: 4,
          },
        }),
      }),
    );

    const save = readSave();
    expect(save?.format).toBe(7);
    expect(save?.needsRegeneration).toBe(false);
    expect(save?.sector).toBe(9);
    expect(save?.cycles).toBe(1234 + 800);
    expect(save?.levels.extraPulse).toBe(2);
    expect(save?.levels.piercingPulse).toBeUndefined();
    expect(save?.levels.clickBonus).toBe(4);
    const speedMax = UPGRADES.find((upgrade) => upgrade.id === 'normalPulseSpeed')?.maxLevel ?? 0;
    expect(save?.levels.normalPulseSpeed).toBe(speedMax);
    expect(save?.levels.explosivePulseSpeed).toBe(speedMax);
    expect(save?.levels.piercingPulseSpeed).toBe(speedMax);
    expect(save?.levels.normalPulseDamage).toBe(3);
    expect(save?.levels.explosivePulseDamage).toBe(3);
    expect(save?.levels.piercingPulseDamage).toBe(3);
    expect(save?.levels.normalPulseSize).toBe(0);
    expect(save?.levels.explosivePulseSize).toBe(0);
    expect(save?.levels.piercingPulseSize).toBe(0);
    expect(save?.levels.pulseSpeed).toBeUndefined();
    expect(save?.levels.pulseDamage).toBeUndefined();
  });

  it('refunds removed piercing pulse levels and clamps piercing damage on migration', () => {
    localStorage.setItem(
      SAVE.key,
      JSON.stringify({
        format: 8,
        ...storedSave({
          cycles: 100,
          levels: {
            piercingPulse: 2,
            piercingPulseDamage: 7,
          },
        }),
      }),
    );

    const save = readSave();
    expect(save?.format).toBe(8);
    expect(save?.levels.piercingPulse).toBeUndefined();
    expect(save?.levels.piercingPulseDamage).toBe(5);
    expect(save?.cycles).toBe(100 + 2720 + 11337 + 24943);
    expect(save?.autoBuyPiercing).toBe(false);
  });

  it('loads a format 9 save and keeps auto-buy state', () => {
    localStorage.setItem(
      SAVE.key,
      JSON.stringify({
        format: 9,
        autoBuyPiercing: true,
        ...storedSave({
          levels: { piercingPulseDamage: 5 },
        }),
      }),
    );

    const save = readSave();
    expect(save?.format).toBe(9);
    expect(save?.autoBuyPiercing).toBe(true);
    expect(save?.levels.piercingPulseDamage).toBe(5);
  });

  it('keeps piercing unlocked from a format 10 save', () => {
    localStorage.setItem(
      SAVE.key,
      JSON.stringify({ format: 10, autoBuyPiercing: false, piercingUnlocked: true, ...storedSave() }),
    );

    const save = readSave();
    expect(save?.format).toBe(10);
    expect(save?.piercingUnlocked).toBe(true);
  });

  it('keeps piercing locked when a format 10 save says so', () => {
    localStorage.setItem(
      SAVE.key,
      JSON.stringify({ format: 10, autoBuyPiercing: false, piercingUnlocked: false, ...storedSave() }),
    );

    const save = readSave();
    expect(save?.format).toBe(10);
    expect(save?.piercingUnlocked).toBe(false);
  });

  it('unlocks piercing on format 9 saves with piercing levels', () => {
    localStorage.setItem(
      SAVE.key,
      JSON.stringify({
        format: 9,
        autoBuyPiercing: false,
        ...storedSave({ levels: { piercingPulseDamage: 5 } }),
      }),
    );

    const save = readSave();
    expect(save?.piercingUnlocked).toBe(true);
  });

  it('unlocks piercing on format 9 saves with auto-buy on', () => {
    localStorage.setItem(
      SAVE.key,
      JSON.stringify({ format: 9, autoBuyPiercing: true, ...storedSave({ levels: {} }) }),
    );

    const save = readSave();
    expect(save?.piercingUnlocked).toBe(true);
  });

  it('keeps piercing locked on format 9 saves without piercing progress', () => {
    localStorage.setItem(
      SAVE.key,
      JSON.stringify({ format: 9, autoBuyPiercing: false, ...storedSave({ levels: {} }) }),
    );

    const save = readSave();
    expect(save?.piercingUnlocked).toBe(false);
  });

  it('drops junk entries from stored tips', () => {
    localStorage.setItem(
      SAVE.key,
      JSON.stringify({
        format: SAVE.format,
        autoBuyPiercing: false,
        piercingUnlocked: false,
        prestigePoints: 0,
        rebootCount: 0,
        architectureTier: 'bit',
        cellArchitectureUnlocked: false,
        tips: ['bits', 42, null, 'map'],
        ...storedSave(),
      }),
    );

    const save = readSave();
    expect(save?.tips).toEqual(['bits', 'map']);
  });

  it('defaults tips to an empty list for older saves', () => {
    localStorage.setItem(SAVE.key, JSON.stringify({ format: 5, ...storedSave() }));

    const save = readSave();
    expect(save?.tips).toEqual([]);
  });

  it('accepts a format 1 save and marks it for regeneration', () => {
    localStorage.setItem(SAVE.key, JSON.stringify({ format: 1, ...storedSave() }));

    const save = readSave();
    expect(save?.format).toBe(1);
    expect(save?.needsRegeneration).toBe(true);
    expect(save?.tips).toEqual([]);
  });
});

describe('best record', () => {
  const record = { bestRamKb: 14.8, bestSector: 237, bestLocation: 'B00 › C14 › CELL 03' };

  it('returns null when nothing is stored', () => {
    expect(readRecord()).toBeNull();
  });

  it('returns null for damaged data', () => {
    localStorage.setItem(RECORD.key, JSON.stringify({ bestRamKb: 'high', bestSector: 1, bestLocation: 'x' }));
    expect(readRecord()).toBeNull();
  });

  it('round-trips a written record', () => {
    writeRecord(record);
    expect(readRecord()).toEqual(record);
  });

  it('survives deleteSave', () => {
    writeRecord(record);
    deleteSave();
    expect(readRecord()).toEqual(record);
  });

  it('only improves when the new progress is greater', () => {
    expect(updateBestRecord(null, record)).toEqual(record);
    expect(updateBestRecord(record, { ...record, bestRamKb: 20 })).toEqual({ ...record, bestRamKb: 20 });
    expect(updateBestRecord(record, { ...record, bestRamKb: 14.8 })).toBeNull();
    expect(updateBestRecord(record, { ...record, bestRamKb: 3 })).toBeNull();
  });

  it('round-trips optional structured location fields', () => {
    const structured = { ...record, bestBank: 0, bestChip: 14, bestCell: 3 };
    writeRecord(structured);
    expect(readRecord()).toEqual(structured);
  });

  it('rejects a record with a damaged structured field', () => {
    localStorage.setItem(
      RECORD.key,
      JSON.stringify({ ...record, bestCell: -1 }),
    );
    expect(readRecord()).toBeNull();
  });
});

describe('locale preference', () => {
  it('returns null when no locale is stored', () => {
    expect(readLocale()).toBeNull();
  });

  it('round-trips a supported locale', () => {
    writeLocale('es');
    expect(readLocale()).toBe('es');
    writeLocale('en');
    expect(readLocale()).toBe('en');
  });

  it('ignores an invalid stored value', () => {
    localStorage.setItem('640k-enough-locale', 'fr');
    expect(readLocale()).toBeNull();
  });
});

function saveData(overrides: Partial<SaveData> = {}): SaveData {
  return {
    sector: 1,
    cycles: 0,
    bits: '0'.repeat(BITS_PER_SECTOR),
    health: '1'.repeat(BITS_PER_SECTOR),
    maxHealth: '1'.repeat(BITS_PER_SECTOR),
    shields: [],
    achievements: {
      completed: [],
      stats: { bitsCleared: 0, sectorsCleared: 0, pinsKnocked: 0, platesBroken: 0, cyclesEarned: 0 },
    },
    autoBuyPiercing: false,
    piercingUnlocked: false,
    prestigePoints: 0,
    rebootCount: 0,
    architectureTier: 'bit',
    cellArchitectureUnlocked: false,
    chipArchitectureUnlocked: false,
    bankArchitectureUnlocked: false,
    levels: {},
    introSeen: false,
    tips: [],
    ...overrides,
  };
}

describe('prestige save', () => {
  it('loads zero chips and reboots from a format 11 save', () => {
    localStorage.setItem(
      SAVE.key,
      JSON.stringify({
        format: 11,
        autoBuyPiercing: false,
        piercingUnlocked: false,
        ...storedSave(),
      }),
    );

    const save = readSave();
    expect(save?.prestigePoints).toBe(0);
    expect(save?.rebootCount).toBe(0);
  });

  it('round-trips chips and reboots in the current save format and loads format 12', () => {
    localStorage.setItem(
      SAVE.key,
      JSON.stringify({
        format: 12,
        autoBuyPiercing: false,
        piercingUnlocked: false,
        prestigePoints: 5,
        rebootCount: 1,
        ...storedSave(),
      }),
    );

    const legacy = readSave();
    expect(legacy?.format).toBe(12);
    expect(legacy?.prestigePoints).toBe(5);
    expect(legacy?.rebootCount).toBe(1);
    expect(legacy?.architectureTier).toBe('bit');
    expect(legacy?.cellArchitectureUnlocked).toBe(false);

    writeSave(saveData({ prestigePoints: 8, rebootCount: 2 }));

    const save = readSave();
    expect(save?.format).toBe(SAVE.format);
    expect(save?.prestigePoints).toBe(8);
    expect(save?.rebootCount).toBe(2);
  });

  it('rejects a format 12 save with a negative chip count', () => {
    localStorage.setItem(
      SAVE.key,
      JSON.stringify({
        format: 12,
        autoBuyPiercing: false,
        piercingUnlocked: false,
        prestigePoints: -1,
        rebootCount: 0,
        ...storedSave(),
      }),
    );

    expect(readSave()).toBeNull();
  });

  it('rejects a format 12 save with a fractional reboot count', () => {
    localStorage.setItem(
      SAVE.key,
      JSON.stringify({
        format: 12,
        autoBuyPiercing: false,
        piercingUnlocked: false,
        prestigePoints: 8,
        rebootCount: 1.5,
        ...storedSave(),
      }),
    );

    expect(readSave()).toBeNull();
  });

  it('rejects a format 12 save without prestige fields', () => {
    localStorage.setItem(
      SAVE.key,
      JSON.stringify({
        format: 12,
        autoBuyPiercing: false,
        piercingUnlocked: false,
        ...storedSave(),
      }),
    );

    expect(readSave()).toBeNull();
  });
});

describe('architecture save', () => {
  function validBoard(tier: 'cell' | 'chip' | 'bank'): TierBoardSave {
    const count = TIER_ARCHITECTURES[tier].unitsPerBoard;
    return {
      tier,
      units: Array.from({ length: count }, (_, offset) => ({
        offset,
        activeBits: 0,
        health: 1,
        maxHealth: 1,
        reward: 0,
      })),
      shields: [],
    };
  }

  function rawSave(overrides: Record<string, unknown> = {}): Record<string, unknown> {
    return {
      format: 14,
      autoBuyPiercing: false,
      piercingUnlocked: false,
      prestigePoints: 0,
      rebootCount: 0,
      architectureTier: 'bit',
      cellArchitectureUnlocked: false,
      chipArchitectureUnlocked: false,
      bankArchitectureUnlocked: false,
      ...storedSave(),
      ...overrides,
    };
  }

  it('loads a format 13 save with the legacy cellBoard as a Cell tier save', () => {
    const board = validBoard('cell');
    localStorage.setItem(
      SAVE.key,
      JSON.stringify(
        rawSave({
          format: 13,
          architectureTier: 'cell',
          cellArchitectureUnlocked: true,
          cellBoard: { cells: board.units, shields: [] },
        }),
      ),
    );

    const save = readSave();
    expect(save?.format).toBe(13);
    expect(save?.architectureTier).toBe('cell');
    expect(save?.cellArchitectureUnlocked).toBe(true);
    expect(save?.chipArchitectureUnlocked).toBe(false);
    expect(save?.cellBoard?.cells).toHaveLength(16);
    expect(save?.tierBoard).toBeUndefined();
  });

  it('round-trips Cell, Chip and Bank boards in format 14', () => {
    expect(SAVE.format).toBe(14);
    for (const tier of ['cell', 'chip', 'bank'] as const) {
      const board = validBoard(tier);
      writeSave(
        saveData({
          architectureTier: tier,
          cellArchitectureUnlocked: true,
          chipArchitectureUnlocked: tier !== 'cell',
          bankArchitectureUnlocked: tier === 'bank',
          tierBoard: board,
        }),
      );

      const save = readSave();
      expect(save?.format).toBe(14);
      expect(save?.architectureTier).toBe(tier);
      expect(save?.tierBoard).toEqual(board);
      expect(save?.cellArchitectureUnlocked).toBe(true);
      expect(save?.chipArchitectureUnlocked).toBe(tier !== 'cell');
      expect(save?.bankArchitectureUnlocked).toBe(tier === 'bank');
    }

    writeSave(saveData());
    const bit = readSave();
    expect(bit?.architectureTier).toBe('bit');
    expect(bit?.tierBoard).toBeUndefined();
  });

  it('rejects a format 14 save with an invalid tier board', () => {
    const cellBoard = validBoard('cell');
    const badCases: Record<string, unknown>[] = [
      { architectureTier: 'chip', tierBoard: cellBoard },
      { architectureTier: 'bank', tierBoard: { ...validBoard('bank'), shields: [{ c: 0, r: 0, w: 1, h: 1, pins: '0', state: 'active' }] } },
      { architectureTier: 'chip', tierBoard: { ...validBoard('chip'), units: validBoard('chip').units.slice(1) } },
      { architectureTier: 'bit', tierBoard: cellBoard },
      { architectureTier: 'ram' },
    ];
    for (const overrides of badCases) {
      localStorage.setItem(SAVE.key, JSON.stringify(rawSave(overrides)));
      expect(readSave()).toBeNull();
    }
  });

  it('rejects a format 13 save in the Cell tier without a cellBoard', () => {
    localStorage.setItem(
      SAVE.key,
      JSON.stringify(
        rawSave({
          format: 13,
          architectureTier: 'cell',
          cellArchitectureUnlocked: true,
        }),
      ),
    );

    expect(readSave()).toBeNull();
  });
});

describe('offline timestamp', () => {
  it('reads a format 11 timestamp', () => {
    const lastSeenAt = 1_700_000_000_000;
    localStorage.setItem(
      SAVE.key,
      JSON.stringify({ format: 11, lastSeenAt, autoBuyPiercing: false, piercingUnlocked: false, ...storedSave() }),
    );

    const save = readSave();
    expect(save?.format).toBe(11);
    expect(save?.lastSeenAt).toBe(lastSeenAt);
  });

  it('gives no offline time to old formats', () => {
    localStorage.setItem(
      SAVE.key,
      JSON.stringify({
        format: 10,
        lastSeenAt: 1_700_000_000_000,
        autoBuyPiercing: false,
        piercingUnlocked: false,
        ...storedSave(),
      }),
    );

    expect(readSave()?.lastSeenAt).toBeNull();
  });

  it('normalizes a missing or bad timestamp to null', () => {
    localStorage.setItem(
      SAVE.key,
      JSON.stringify({
        format: 11,
        lastSeenAt: 'yesterday',
        autoBuyPiercing: false,
        piercingUnlocked: false,
        ...storedSave(),
      }),
    );
    expect(readSave()?.lastSeenAt).toBeNull();
  });

  it('keeps the previous timestamp on a hidden save', () => {
    const originalDocument = globalThis.document;
    globalThis.document = { visibilityState: 'visible' } as unknown as Document;
    writeSave(saveData());
    const visible = readSave()?.lastSeenAt;
    expect(visible).not.toBeNull();

    globalThis.document = { visibilityState: 'hidden' } as unknown as Document;
    writeSave(saveData());
    expect(readSave()?.lastSeenAt).toBe(visible);

    globalThis.document = originalDocument;
  });

  it('marks the hide moment when the caller asks for it', () => {
    const originalDocument = globalThis.document;
    globalThis.document = { visibilityState: 'hidden' } as unknown as Document;
    const before = Date.now();
    writeSave(saveData(), true);
    const marked = readSave()?.lastSeenAt;
    expect(marked).not.toBeNull();
    expect(marked).toBeGreaterThanOrEqual(before);
    globalThis.document = originalDocument;
  });

  it('turns a save from 90 seconds ago into an offline result', () => {
    const originalDocument = globalThis.document;
    globalThis.document = { visibilityState: 'visible' } as unknown as Document;
    writeSave(saveData());

    const stored = JSON.parse(localStorage.getItem(SAVE.key) ?? '{}') as Record<string, unknown>;
    stored.lastSeenAt = Date.now() - 90_000;
    localStorage.setItem(SAVE.key, JSON.stringify(stored));

    const loaded = readSave();
    expect(loaded).not.toBeNull();
    if (!loaded) return;

    const elapsed = offlineElapsedSeconds(loaded.lastSeenAt);
    const result = calculateOffline(elapsed, {
      sector: loaded.sector,
      remainingBits: loaded.bits.split('').filter((bit) => bit !== '.').length,
      bitsLeft: TOTAL_BITS,
      pulses: [{ type: 'normal', speed: 420, damage: 1, radius: 6 }],
    });
    expect(elapsed).toBeGreaterThanOrEqual(90);
    expect(result).not.toBeNull();
    expect(result && (result.bitsCleared > 0 || result.cyclesEarned > 0)).toBe(true);

    globalThis.document = originalDocument;
  });

  it('does not grant the same period again after saving a fresh mark', () => {
    const originalDocument = globalThis.document;
    globalThis.document = { visibilityState: 'visible' } as unknown as Document;
    try {
      writeSave(saveData());
      const stored = JSON.parse(localStorage.getItem(SAVE.key) ?? '{}') as Record<string, unknown>;
      stored.lastSeenAt = Date.now() - 90_000;
      localStorage.setItem(SAVE.key, JSON.stringify(stored));

      const loaded = readSave();
      expect(loaded).not.toBeNull();
      if (!loaded) return;

      writeSave(saveData({ cycles: 31 }), true);
      const reloaded = readSave();
      expect(reloaded).not.toBeNull();
      if (!reloaded) return;

      const elapsed = offlineElapsedSeconds(reloaded.lastSeenAt);
      expect(elapsed).toBeLessThan(1);
      const result = calculateOffline(elapsed, {
        sector: reloaded.sector,
        remainingBits: reloaded.bits.split('').filter((bit) => bit !== '.').length,
        bitsLeft: TOTAL_BITS,
        pulses: [{ type: 'normal', speed: 420, damage: 1, radius: 6 }],
      });
      expect(result).toBeNull();
    } finally {
      globalThis.document = originalDocument;
    }
  });

  it('persists a fresh mark when the summary is pending at unload', () => {
    const originalDocument = globalThis.document;
    globalThis.document = { visibilityState: 'visible' } as unknown as Document;
    try {
      writeSave(saveData());
      const stored = JSON.parse(localStorage.getItem(SAVE.key) ?? '{}') as Record<string, unknown>;
      stored.lastSeenAt = Date.now() - 90_000;
      localStorage.setItem(SAVE.key, JSON.stringify(stored));

      const pending = readSave();
      expect(pending).not.toBeNull();
      if (!pending) return;

      globalThis.document = { visibilityState: 'hidden' } as unknown as Document;
      writeSave(saveData(), true);

      const reloaded = readSave();
      expect(reloaded).not.toBeNull();
      if (!reloaded) return;

      const elapsed = offlineElapsedSeconds(reloaded.lastSeenAt);
      expect(elapsed).toBeLessThan(1);
      const result = calculateOffline(elapsed, {
        sector: reloaded.sector,
        remainingBits: reloaded.bits.split('').filter((bit) => bit !== '.').length,
        bitsLeft: TOTAL_BITS,
        pulses: [{ type: 'normal', speed: 420, damage: 1, radius: 6 }],
      });
      expect(result).toBeNull();
    } finally {
      globalThis.document = originalDocument;
    }
  });
});
