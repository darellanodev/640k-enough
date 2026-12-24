import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { Shield, isValidShieldData, pinCount, pinOffsets } from '../src/modes/classic/Shield.js';
import type { KnockedPin, ShieldData } from '../src/modes/classic/Shield.js';
import { Grid } from '../src/modes/classic/Grid.js';
import { Pulse } from '../src/modes/classic/Pulse.js';
import type { PulseEvents } from '../src/modes/classic/Pulse.js';
import { readSave, writeSave } from '../src/modes/classic/Save.js';
import type { SaveData } from '../src/modes/classic/Save.js';
import { BitBlock } from '../src/modes/classic/BitBlock.js';
import { BITS_PER_SECTOR, GRID, SAVE, SHIELD } from '../src/modes/classic/config.js';

const geometry = {
  left: 0,
  top: 0,
  cellWidth: GRID.blockWidth + GRID.gap,
  cellHeight: GRID.blockHeight + GRID.gap,
  blockWidth: GRID.blockWidth,
  blockHeight: GRID.blockHeight,
};

function makeGrid(): Grid {
  const grid = new Grid();
  grid.shields = [];
  grid.rebuildCoverage();
  return grid;
}

// A grid with a bit in every cell, so these tests do not depend on the shape of
// the first pattern in patterns.json.
function makeFullGrid(): Grid {
  const grid = makeGrid();
  for (let row = 0; row < GRID.rows; row++) {
    for (let column = 0; column < GRID.columns; column++) {
      const index = row * GRID.columns + column;
      if (grid.cells[index]) continue;
      const x = grid.left + column * grid.cellWidth;
      const y = grid.top + row * grid.cellHeight;
      const block = new BitBlock(x, y, GRID.blockWidth, GRID.blockHeight, 1);
      grid.cells[index] = block;
      grid.blocks.push(block);
    }
  }
  grid.remaining = grid.blocks.length;
  return grid;
}

function blockAtCell(grid: Grid, column: number, row: number): BitBlock | null {
  return grid.cells[row * GRID.columns + column];
}

// Same as blockAtCell, for cells that must have a bit.
function mustBlockAtCell(grid: Grid, column: number, row: number): BitBlock {
  const block = blockAtCell(grid, column, row);
  if (!block) throw new Error(`No bit at column ${column}, row ${row}`);
  return block;
}

function placeShieldAt(grid: Grid, column: number, row: number, width: number, height: number): Shield {
  const shield = new Shield(column, row, width, height);
  grid.shields = [shield];
  grid.rebuildCoverage();
  return shield;
}

function pinsOn(width: number, height: number): string {
  return '1'.repeat(pinCount(width, height));
}

function shieldData(overrides: Partial<ShieldData> = {}): ShieldData {
  return {
    c: 1,
    r: 1,
    w: 5,
    h: 3,
    pins: pinsOn(5, 3),
    state: 'active',
    ...overrides,
  };
}

// Loose on purpose: some tests remove fields to look like an old save.
function saveData(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    cycles: 0,
    sector: 1,
    bits: '0'.repeat(BITS_PER_SECTOR),
    health: '1'.repeat(BITS_PER_SECTOR),
    maxHealth: '1'.repeat(BITS_PER_SECTOR),
    autoBuyPiercing: false,
    piercingUnlocked: false,
    architectureTier: 'bit',
    cellArchitectureUnlocked: false,
    prestigePoints: 0,
    rebootCount: 0,
    levels: {},
    ...overrides,
  };
}

beforeAll(() => {
  globalThis.document = {
    createElement: () => ({ width: 0, height: 0, getContext: () => null }),
  } as unknown as Document;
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

describe('Shield pins', () => {
  it('puts one Pin on each perimeter cell with shared corners', () => {
    const offsets = pinOffsets(5, 3);
    expect(offsets).toHaveLength(12);
    expect(pinCount(5, 3)).toBe(12);
    expect(new Set(offsets.map((offset) => `${offset.column},${offset.row}`)).size).toBe(12);
    expect(offsets).toContainEqual({ column: 0, row: 0 });
    expect(offsets).toContainEqual({ column: 4, row: 2 });
    expect(offsets).not.toContainEqual({ column: 2, row: 1 });
  });

  it('knocks exactly the nearest remaining Pin on a hit', () => {
    const shield = new Shield(1, 1, 5, 3);
    const first = shield.knockNearestPin(13, 9, geometry);
    expect(first?.index).toBe(0);
    expect(shield.pinsLeft).toBe(11);
    expect(shield.pins.filter(Boolean)).toHaveLength(11);

    const second = shield.knockNearestPin(13, 9, geometry);
    expect(second?.index).toBe(11);
    expect(shield.pinsLeft).toBe(10);
  });

  it('turns loose when the last Pin is knocked', () => {
    const shield = new Shield(1, 1, 3, 3);
    let result: KnockedPin | null = null;
    while (shield.pinsLeft > 0) {
      const index = shield.pins.findIndex(Boolean);
      const center = {
        x: geometry.left + (shield.column + shield.offsets[index].column) * geometry.cellWidth + geometry.blockWidth / 2,
        y: geometry.top + (shield.row + shield.offsets[index].row) * geometry.cellHeight + geometry.blockHeight / 2,
      };
      result = shield.knockNearestPin(center.x, center.y, geometry);
    }
    expect(shield.pinsLeft).toBe(0);
    expect(shield.state).toBe('loose');
    expect(result?.last).toBe(true);
  });

  it('bounces a pulse off the last Pin instead of passing through', () => {
    const shield = new Shield(1, 1, 3, 3);
    while (shield.pinsLeft > 1) {
      const index = shield.pins.findIndex(Boolean);
      const center = {
        x: geometry.left + (shield.column + shield.offsets[index].column) * geometry.cellWidth + geometry.blockWidth / 2,
        y: geometry.top + (shield.row + shield.offsets[index].row) * geometry.cellHeight + geometry.blockHeight / 2,
      };
      shield.knockNearestPin(center.x, center.y, geometry);
    }

    let pinsKnocked = 0;
    // A tiny stand-in for Grid with only what the pulse calls in this test.
    const grid = {
      findShieldCollision: () => shield,
      hitShield: (hitShield: Shield, x: number, y: number) => ({ kind: 'pin', shield: hitShield, pin: hitShield.knockNearestPin(x, y, geometry) }),
      findCollision: () => null,
      touches: () => false,
    } as unknown as Grid;
    const pulse = new Pulse('normal');
    pulse.x = 100;
    pulse.y = 100;
    pulse.vx = 100;
    pulse.vy = 0;
    pulse.speed = 100;
    pulse.update(1 / 60, grid, { shieldPin: () => { pinsKnocked++; } } as unknown as PulseEvents);

    expect(pinsKnocked).toBe(1);
    expect(shield.state).toBe('loose');
    expect(pulse.vx).toBe(-100);
  });
});

describe('Shield coverage', () => {
  it('hides covered bits from clicks, blasts and pulse collisions', () => {
    const grid = makeFullGrid();
    const shield = placeShieldAt(grid, 1, 4, 5, 3);

    const block = mustBlockAtCell(grid, 1, 4);
    const pinsBefore = shield.pinsLeft;
    expect(block).not.toBeNull();
    expect(grid.isCovered(1, 4)).toBe(true);
    expect(grid.blocksInArea(block.x + 2, block.y + 2, [[0, 0]])).toEqual([]);
    expect(shield.pinsLeft).toBe(pinsBefore);
    expect(grid.findCollision(block.x + 2, block.y + 2, 4)).toBe(null);
    expect(grid.shieldAt(block.x + 2, block.y + 2)).toBe(shield);
  });

  it('removes one Pin on a click and leaves the covered bit untouched', () => {
    const grid = makeFullGrid();
    const shield = placeShieldAt(grid, 1, 4, 5, 3);

    const block = mustBlockAtCell(grid, 1, 4);
    const result = grid.hitShield(shield, block.x + 2, block.y + 2);

    expect(result?.kind).toBe('pin');
    expect(shield.pinsLeft).toBe(11);
    expect(block.alive).toBe(true);
    expect(block.health).toBe(block.maxHealth);
    expect(grid.isCovered(1, 4)).toBe(true);
  });

  it('starts falling on the next hit and exposes the bits at once', () => {
    const grid = makeFullGrid();
    const shield = new Shield(1, 4, 5, 3, '0'.repeat(12), 'loose');
    grid.shields = [shield];
    grid.rebuildCoverage();

    const block = mustBlockAtCell(grid, 1, 4);
    expect(grid.findShieldCollision(block.x + 2, block.y + 2, 4)).toBe(shield);
    const result = grid.hitShield(shield, block.x + 2, block.y + 2);

    expect(result?.kind).toBe('drop');
    expect(shield.state).toBe('dropping');
    expect(grid.isCovered(1, 4)).toBe(false);
    expect(grid.findShieldCollision(block.x + 2, block.y + 2, 4)).toBe(null);
    expect(grid.blocksInArea(block.x + 2, block.y + 2, [[0, 0]])).toEqual([block]);
    expect(grid.findCollision(block.x + 2, block.y + 2, 4)).toBe(block);
  });

  it('does not knock Pins when the plate is already loose', () => {
    const grid = makeGrid();
    const shield = new Shield(1, 4, 5, 3, '0'.repeat(12), 'loose');
    grid.shields = [shield];
    grid.rebuildCoverage();

    grid.hitShield(shield, 10, 10);
    expect(shield.pinsLeft).toBe(0);
    expect(shield.state).toBe('dropping');
  });
});
describe('Shield generation', () => {
  it('always places one plate in the first sector when a valid area exists', () => {
    const grid = makeGrid();
    grid.generate(SHIELD.firstSector, () => 0.2);
    expect(grid.shields).toHaveLength(1);
    expect(grid.shields[0].state).toBe('active');
  });

  it('places a plate later only on the chance roll', () => {
    const grid = makeGrid();
    grid.generate(SHIELD.firstSector + 1, () => 0.2);
    expect(grid.shields).toHaveLength(1);

    grid.generate(SHIELD.firstSector + 1, () => 0.99);
    expect(grid.shields).toHaveLength(0);
  });

  it('never places a shield over a hole', () => {
    const grid = makeGrid();
    grid.generate(SHIELD.firstSector, () => 0.2);
    const shield = grid.shields[0];
    expect(shield).toBeTruthy();
    for (let row = shield.row; row < shield.row + shield.height; row += 1) {
      for (let column = shield.column; column < shield.column + shield.width; column += 1) {
        expect(blockAtCell(grid, column, row)).not.toBeNull();
      }
    }
  });
});

describe('Shield save data', () => {
  it('accepts a valid plate and rejects bad Pins or size', () => {
    expect(isValidShieldData(shieldData())).toBe(true);
    expect(isValidShieldData(shieldData({ pins: '1' }))).toBe(false);
    expect(isValidShieldData(shieldData({ w: 2 }))).toBe(false);
    expect(isValidShieldData(shieldData({ state: 'loose' }))).toBe(false);
    expect(isValidShieldData(shieldData({ state: 'loose', pins: '0'.repeat(12) }))).toBe(true);
  });

  it('round-trips active and loose plates in the current format', () => {
    const loose = shieldData({ state: 'loose', pins: '0'.repeat(12) });
    writeSave(saveData({ shields: [shieldData(), loose] }) as unknown as SaveData);

    const save = readSave();
    expect(save?.format).toBe(SAVE.format);
    expect(save?.needsRegeneration).toBe(false);
    expect(save?.shields).toHaveLength(2);
    expect(save?.shields?.[0]).toMatchObject({ state: 'active', pins: pinsOn(5, 3) });
    expect(save?.shields?.[1]).toMatchObject({ state: 'loose', pins: '0'.repeat(12) });
  });

  it('loads formats 1 to 4 and marks them for regeneration', () => {
    for (const format of [1, 2, 3, 4]) {
      const data = saveData();
      if (format === 1) {
        delete data.health;
        delete data.maxHealth;
      }
      if (format === 4) data.shields = [shieldData()];
      localStorage.setItem(SAVE.key, JSON.stringify({ format, ...data }));
      const save = readSave();
      expect(save).not.toBe(null);
      expect(save?.format).toBe(format);
      expect(save?.needsRegeneration).toBe(true);
    }
  });

  it('rejects saves with a bad shield', () => {
    localStorage.setItem(SAVE.key, JSON.stringify({
      format: 5,
      ...saveData({ shields: [shieldData({ pins: 'bad' })] }),
    }));
    expect(readSave()).toBe(null);
  });
});
