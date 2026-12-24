import { describe, it, expect } from 'vitest';
import { COLORS, MAP, TOTAL_SECTORS } from '../src/modes/classic/config.js';
import {
  cellStatus,
  cellsInBank,
  cellsInChip,
  MemoryMap,
  statusColor,
  systemCellAt,
  toBankChipCell,
  toGlobalIndex,
} from '../src/modes/classic/MemoryMap.js';

interface FillCall {
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
}

// Records every fillRect call, so the tests can check what was painted.
class FakeContext {
  imageSmoothingEnabled = true;
  fillStyle = '';
  calls: FillCall[] = [];

  fillRect(x: number, y: number, width: number, height: number): void {
    this.calls.push({ x, y, width, height, color: this.fillStyle });
  }
}

function asContext(fake: FakeContext): CanvasRenderingContext2D {
  return fake as unknown as CanvasRenderingContext2D;
}

describe('Memory map index conversion', () => {
  it('splits a global Cell into Bank, Chip and Cell', () => {
    expect(toBankChipCell(0)).toEqual({ bank: 0, chip: 0, cell: 0 });
    expect(toBankChipCell(15)).toEqual({ bank: 0, chip: 0, cell: 15 });
    expect(toBankChipCell(16)).toEqual({ bank: 0, chip: 1, cell: 0 });
    expect(toBankChipCell(1023)).toEqual({ bank: 0, chip: 63, cell: 15 });
    expect(toBankChipCell(1024)).toEqual({ bank: 1, chip: 0, cell: 0 });
    expect(toBankChipCell(10239)).toEqual({ bank: 9, chip: 63, cell: 15 });
  });

  it('builds the global Cell index back', () => {
    expect(toGlobalIndex(0, 0, 0)).toBe(0);
    expect(toGlobalIndex(0, 1, 0)).toBe(16);
    expect(toGlobalIndex(1, 0, 0)).toBe(1024);
    expect(toGlobalIndex(9, 63, 15)).toBe(10239);
    expect(toGlobalIndex(1, 2, 3)).toBe(1059);
  });
});

describe('Memory map Cell groups', () => {
  it('returns the 1,024 Cells of a Bank', () => {
    const first = cellsInBank(0);
    const last = cellsInBank(9);
    expect(first).toHaveLength(1024);
    expect(first[0]).toBe(0);
    expect(first[1023]).toBe(1023);
    expect(last[0]).toBe(9216);
    expect(last[1023]).toBe(10239);
  });

  it('returns the 16 Cells of a Chip', () => {
    expect(cellsInChip(0, 0)).toEqual(Array.from({ length: 16 }, (_, i) => i));
    expect(cellsInChip(1, 2)).toEqual(Array.from({ length: 16 }, (_, i) => 1056 + i));
  });
});

describe('Memory map Cell status', () => {
  it('marks Cells before the active one as done', () => {
    expect(cellStatus(0, 5, false)).toBe('done');
    expect(cellStatus(4, 5, false)).toBe('done');
  });

  it('marks the active Cell as partial and later Cells as empty', () => {
    expect(cellStatus(5, 5, false)).toBe('partial');
    expect(cellStatus(6, 5, false)).toBe('empty');
    expect(cellStatus(TOTAL_SECTORS - 1, 5, false)).toBe('empty');
  });

  it('marks every Cell as done when the System is complete', () => {
    expect(cellStatus(5, 5, true)).toBe('done');
    expect(cellStatus(TOTAL_SECTORS - 1, 5, true)).toBe('done');
  });

  it('maps status to a map color', () => {
    expect(statusColor('done')).toBe(COLORS.mapDone);
    expect(statusColor('partial')).toBe(COLORS.mapPartial);
    expect(statusColor('empty')).toBe(COLORS.mapEmpty);
  });
});

describe('Memory map System hit test', () => {
  it('finds the Cell under a System pixel', () => {
    expect(systemCellAt(0, 0)).toBe(0);
    expect(systemCellAt(127, 0)).toBe(127);
    expect(systemCellAt(0, 1)).toBe(128);
    expect(systemCellAt(127, 79)).toBe(TOTAL_SECTORS - 1);
  });

  it('returns -1 outside the System grid', () => {
    expect(systemCellAt(-1, 0)).toBe(-1);
    expect(systemCellAt(0, -1)).toBe(-1);
    expect(systemCellAt(MAP.systemColumns, 0)).toBe(-1);
    expect(systemCellAt(0, MAP.systemRows)).toBe(-1);
  });
});

describe('Memory map navigation', () => {
  it('starts at the System with the active Bank and Chip selected', () => {
    const map = new MemoryMap();
    map.reset(1025);
    expect(map.level).toBe('system');
    expect(map.bank).toBe(1);
    expect(map.chip).toBe(0);
    expect(map.currentIndex).toBe(1025);
  });

  it('zooms in and out through every level', () => {
    const map = new MemoryMap();
    map.reset(0);
    map.zoomIn();
    expect(map.level).toBe('banks');
    map.zoomIn();
    expect(map.level).toBe('chips');
    map.zoomIn();
    expect(map.level).toBe('cells');
    map.zoomIn();
    expect(map.level).toBe('cells');
    map.zoomOut();
    expect(map.level).toBe('chips');
    map.zoomOut();
    expect(map.level).toBe('banks');
    map.zoomOut();
    expect(map.level).toBe('system');
    map.zoomOut();
    expect(map.level).toBe('system');
  });

  it('enters a Bank and a Chip directly', () => {
    const map = new MemoryMap();
    map.enterBank(3);
    expect(map.level).toBe('chips');
    expect(map.bank).toBe(3);
    map.enterChip(7);
    expect(map.level).toBe('cells');
    expect(map.chip).toBe(7);
  });
});

describe('Memory map drawing', () => {
  it('draws the System with the active Cell highlighted', () => {
    const ctx = new FakeContext();
    const map = new MemoryMap();
    map.drawSystem(asContext(ctx), { currentIndex: 1, finished: false });

    expect(ctx.imageSmoothingEnabled).toBe(false);
    expect(ctx.calls).toHaveLength(1 + TOTAL_SECTORS + 4);
    expect(ctx.calls[0].color).toBe(COLORS.mapEmpty);
    expect(ctx.calls.some((call) => call.color === COLORS.mapDone)).toBe(true);
    expect(ctx.calls.some((call) => call.color === COLORS.mapPartial)).toBe(true);
    expect(ctx.calls.some((call) => call.color === COLORS.mapHere)).toBe(true);
  });

  it('draws Cells as one pixel each', () => {
    const ctx = new FakeContext();
    const map = new MemoryMap();
    map.drawCells(asContext(ctx), cellsInChip(0, 0), { currentIndex: 1, finished: false }, MAP.chipColumns);

    expect(ctx.calls).toHaveLength(1 + 16 + 1);
    expect(ctx.calls.at(-1)?.color).toBe(COLORS.mapHere);
    expect(ctx.calls.at(-1)).toMatchObject({ x: 1, y: 0, width: 1, height: 1 });
  });

  it('draws the active Cell bits and holes', () => {
    const ctx = new FakeContext();
    const map = new MemoryMap();
    map.drawBits(asContext(ctx), [1, 0, -1, -2]);

    expect(ctx.calls.map((call) => call.color)).toEqual([
      COLORS.mapHole,
      COLORS.oneBlock,
      COLORS.zeroBlock,
      COLORS.mapEmpty,
    ]);
  });

  it('fills a card with a status color', () => {
    const ctx = new FakeContext();
    const map = new MemoryMap();
    map.fill(asContext(ctx), MAP.cellColumns, MAP.cellRows, 'done');

    expect(ctx.calls).toEqual([
      { x: 0, y: 0, width: MAP.cellColumns, height: MAP.cellRows, color: COLORS.mapDone },
    ]);
  });
});
