import { beforeAll, describe, expect, it } from 'vitest';
import { TIER_ARCHITECTURES } from '../src/config.js';
import { TierGrid, cellBoardToTierBoard, isValidCellBoard, isValidTierBoard } from '../src/TierGrid.js';
import type { TierBoardSave } from '../src/types.js';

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

// Only the canvas cache needs createElement; drawing itself is not under test.
function makeCanvas(): HTMLCanvasElement {
  return { width: 0, height: 0, getContext: () => fakeContext() } as unknown as HTMLCanvasElement;
}

beforeAll(() => {
  globalThis.document = { createElement: () => makeCanvas() } as unknown as Document;
});

// Deterministic random sequence, so health sums can be compared across tiers.
function seeded(seed = 1): () => number {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

function validBoard(tier: 'cell' | 'chip' | 'bank', units = TIER_ARCHITECTURES[tier].unitsPerBoard): TierBoardSave {
  return {
    tier,
    units: Array.from({ length: units }, (_, offset) => ({
      offset,
      activeBits: 0,
      health: 1,
      maxHealth: 1,
      reward: 0,
    })),
    shields: [],
  };
}

describe('TierGrid', () => {
  it('builds the expected board size and units for each tier', () => {
    for (const tier of ['cell', 'chip', 'bank'] as const) {
      const config = TIER_ARCHITECTURES[tier];
      const grid = new TierGrid(tier);
      expect(config.columns * config.rows).toBe(config.unitsPerBoard);
      expect(grid.units).toHaveLength(config.unitsPerBoard);
      expect(new Set(grid.units.map((unit) => unit.offset)).size).toBe(config.unitsPerBoard);
      expect(grid.units.every((unit) => unit.pattern.length > 0)).toBe(tier === 'cell');
    }
    expect(new TierGrid('cell').units).toHaveLength(16);
    expect(new TierGrid('chip').units).toHaveLength(64);
    expect(new TierGrid('bank').units).toHaveLength(10);
  });

  it('keeps health equivalent across tiers (Chip = 16 Cells, Bank = 64 Chips)', () => {
    const cell = new TierGrid('cell');
    cell.generate(1, seeded(7));
    const chip = new TierGrid('chip');
    chip.generate(1, seeded(7));
    const cellHealth = cell.units.reduce((total, unit) => total + unit.maxHealth, 0);
    expect(chip.units[0]?.maxHealth).toBe(cellHealth);

    const bank = new TierGrid('bank');
    bank.generate(1, seeded(7));
    const chipHealth = chip.units.reduce((total, unit) => total + unit.maxHealth, 0);
    expect(bank.units[0]?.maxHealth).toBe(chipHealth);
  });

  it('marks units before the current sector as cleared and keeps the active unit alive', () => {
    const cell = new TierGrid('cell');
    cell.generate(10);
    expect(cell.units.filter((unit) => !unit.alive)).toHaveLength(9);
    expect(cell.units.filter((unit) => unit.rewarded)).toHaveLength(9);
    expect(cell.units.find((unit) => unit.alive)?.sector).toBe(10);

    const chip = new TierGrid('chip');
    chip.generate(33);
    expect(chip.units.filter((unit) => !unit.alive)).toHaveLength(2);
    expect(chip.aliveCount).toBe(62);

    const bank = new TierGrid('bank');
    bank.generate(3 * 1024 + 1);
    expect(bank.units.filter((unit) => !unit.alive)).toHaveLength(3);
    expect(bank.aliveCount).toBe(7);
  });

  it('assigns remaining health instead of maxHealth to partially cleared units', () => {
    const fullChip = new TierGrid('chip');
    fullChip.generate(1, seeded(7));
    const partialChip = new TierGrid('chip');
    partialChip.generate(9, seeded(7));

    const chipUnit = partialChip.units[0];
    if (!chipUnit) throw new Error('Expected a Chip unit');
    expect(chipUnit.alive).toBe(true);
    expect(chipUnit.maxHealth).toBe(fullChip.units[0]?.maxHealth);
    expect(chipUnit.health).toBeGreaterThan(0);
    expect(chipUnit.health).toBeLessThan(chipUnit.maxHealth);

    const bank = new TierGrid('bank');
    bank.generate(3 * 1024 + 513, seeded(11));
    const partialBank = bank.units[3];
    if (!partialBank) throw new Error('Expected a Bank unit');
    expect(partialBank.alive).toBe(true);
    expect(partialBank.health).toBeGreaterThan(0);
    expect(partialBank.health).toBeLessThan(partialBank.maxHealth);
  });

  it('places shields where the tier config has them and none in the Bank tier', () => {
    const chip = new TierGrid('chip');
    chip.generate(1, () => 0);
    expect(chip.shields).toHaveLength(1);

    const cell = new TierGrid('cell');
    cell.generate(1, () => 0);
    expect(cell.shields).toHaveLength(1);

    const bank = new TierGrid('bank');
    bank.generate(1, () => 0);
    expect(bank.shields).toHaveLength(0);
    expect(bank.serialize().shields).toEqual([]);
  });

  it('damages and destroys units and reports when the board is cleared', () => {
    const grid = new TierGrid('cell');
    grid.generate(1);
    const unit = grid.units[0];
    if (!unit) throw new Error('Expected a Cell unit');

    expect(grid.hitUnit(unit, 1)).toBe(false);
    expect(grid.hitUnit(unit, unit.health + 100)).toBe(true);
    expect(unit.alive).toBe(false);
    expect(grid.aliveCount).toBe(15);
  });

  it('round-trips Cell, Chip and Bank boards and rejects damaged ones', () => {
    for (const tier of ['cell', 'chip', 'bank'] as const) {
      const grid = new TierGrid(tier);
      grid.generate(1, () => 0.99);
      const unit = grid.units[0];
      if (!unit) throw new Error('Expected a unit');
      unit.health = Math.max(1, unit.maxHealth - 1);
      const saved = grid.serialize();
      expect(isValidTierBoard(saved, tier)).toBe(true);

      const restored = new TierGrid(tier);
      restored.generate(1, () => 0.99);
      restored.restore(saved);
      expect(restored.units[0]?.health).toBe(unit.health);
      expect(restored.units[0]?.maxHealth).toBe(unit.maxHealth);
      expect(restored.shields).toHaveLength(grid.shields.length);

      expect(isValidTierBoard(saved, tier === 'cell' ? 'chip' : 'cell')).toBe(false);
      expect(isValidTierBoard({ ...saved, units: saved.units.slice(1) }, tier)).toBe(false);
      expect(isValidTierBoard({ ...saved, tier: 'other' }, tier)).toBe(false);
      if (tier === 'bank') {
        expect(isValidTierBoard({ ...saved, shields: [{ c: 0, r: 0, w: 1, h: 1, pins: '0', state: 'active' }] }, tier)).toBe(false);
      }
    }
  });

  it('converts legacy format 13 Cell boards into tier boards', () => {
    const board = validBoard('cell');
    const legacy = { cells: board.units, shields: board.shields };
    expect(isValidCellBoard(legacy)).toBe(true);
    expect(isValidCellBoard({ cells: board.units.slice(1), shields: [] })).toBe(false);
    expect(cellBoardToTierBoard(legacy)).toEqual({ tier: 'cell', units: board.units, shields: board.shields });
  });
});
