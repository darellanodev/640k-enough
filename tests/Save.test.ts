import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { BITS_PER_SECTOR, RECORD, SAVE } from '../src/config.js';
import {
  readSave,
  readRecord,
  writeRecord,
  updateBestRecord,
  deleteSave,
  readLocale,
  writeLocale,
} from '../src/Save.js';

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
    localStorage.setItem(SAVE.key, JSON.stringify({ format: SAVE.format, tips: ['bits', 'shield'], ...storedSave() }));

    const save = readSave();
    expect(save?.format).toBe(SAVE.format);
    expect(save?.tips).toEqual(['bits', 'shield']);
  });

  it('drops junk entries from stored tips', () => {
    localStorage.setItem(SAVE.key, JSON.stringify({ format: SAVE.format, tips: ['bits', 42, null, 'map'], ...storedSave() }));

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
