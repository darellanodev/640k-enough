import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { BITS_PER_SECTOR, SAVE } from '../src/config.js';
import { readSave } from '../src/Save.js';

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
});
