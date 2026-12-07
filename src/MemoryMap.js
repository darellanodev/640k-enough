import { COLORS, MAP, TOTAL_SECTORS } from './config.js';

const CELLS_PER_CHIP = MAP.cellsPerChip;
const CHIPS_PER_BANK = MAP.chipsPerBank;
const CELLS_PER_BANK = CELLS_PER_CHIP * CHIPS_PER_BANK;

// Turn a global Cell index into its Bank, Chip and Cell parts.
export function toBankChipCell(index) {
  return {
    bank: Math.floor(index / CELLS_PER_BANK),
    chip: Math.floor((index % CELLS_PER_BANK) / CELLS_PER_CHIP),
    cell: index % CELLS_PER_CHIP,
  };
}

// Turn Bank, Chip and Cell parts back into a global Cell index.
export function toGlobalIndex(bank, chip, cell) {
  return bank * CELLS_PER_BANK + chip * CELLS_PER_CHIP + cell;
}

// A Cell is complete, the active one is partial, and later ones are empty.
export function cellStatus(index, currentIndex, finished) {
  if (finished || index < currentIndex) return 'done';
  if (index === currentIndex) return 'partial';
  return 'empty';
}

export function statusColor(status) {
  if (status === 'done') return COLORS.mapDone;
  if (status === 'partial') return COLORS.mapPartial;
  return COLORS.mapEmpty;
}

export function cellsInBank(bank) {
  const start = bank * CELLS_PER_BANK;
  return Array.from({ length: CELLS_PER_BANK }, (_, offset) => start + offset);
}

export function cellsInChip(bank, chip) {
  const start = toGlobalIndex(bank, chip, 0);
  return Array.from({ length: CELLS_PER_CHIP }, (_, offset) => start + offset);
}

// Which Cell sits under a System view pixel. Returns -1 outside the map.
export function systemCellAt(column, row, columns = MAP.systemColumns, rows = MAP.systemRows) {
  if (column < 0 || column >= columns || row < 0 || row >= rows) return -1;
  const index = row * columns + column;
  return index < TOTAL_SECTORS ? index : -1;
}

// Draws the map views on a canvas. It never touches the HTML interface.
export class MemoryMap {
  constructor() {
    this.level = 'system';
    this.bank = 0;
    this.chip = 0;
    this.currentIndex = 0;
  }

  reset(currentIndex = 0) {
    this.currentIndex = currentIndex;
    const { bank, chip } = toBankChipCell(currentIndex);
    this.bank = bank;
    this.chip = chip;
    this.level = 'system';
  }

  zoomIn() {
    if (this.level === 'system') this.level = 'banks';
    else if (this.level === 'banks') this.level = 'chips';
    else if (this.level === 'chips') this.level = 'cells';
  }

  zoomOut() {
    if (this.level === 'cells') this.level = 'chips';
    else if (this.level === 'chips') this.level = 'banks';
    else if (this.level === 'banks') this.level = 'system';
  }

  enterBank(bank) {
    this.bank = bank;
    this.level = 'chips';
  }

  enterChip(chip) {
    this.chip = chip;
    this.level = 'cells';
  }

  // Paint every Cell one pixel at a time.
  drawCells(ctx, indices, { currentIndex, finished }, columns) {
    ctx.imageSmoothingEnabled = false;
    const rows = Math.ceil(indices.length / columns);
    ctx.fillStyle = COLORS.mapEmpty;
    ctx.fillRect(0, 0, columns, rows);

    for (let offset = 0; offset < indices.length; offset += 1) {
      const index = indices[offset];
      const column = offset % columns;
      const row = Math.floor(offset / columns);
      ctx.fillStyle = statusColor(cellStatus(index, currentIndex, finished));
      ctx.fillRect(column, row, 1, 1);
    }

    const offset = indices.indexOf(currentIndex);
    if (offset >= 0) {
      const column = offset % columns;
      const row = Math.floor(offset / columns);
      ctx.fillStyle = COLORS.mapHere;
      ctx.fillRect(column, row, 1, 1);
    }
  }

  drawSystem(ctx, { currentIndex, finished }) {
    const columns = MAP.systemColumns;
    const rows = MAP.systemRows;
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = COLORS.mapEmpty;
    ctx.fillRect(0, 0, columns, rows);

    for (let index = 0; index < TOTAL_SECTORS; index += 1) {
      ctx.fillStyle = statusColor(cellStatus(index, currentIndex, finished));
      ctx.fillRect(index % columns, Math.floor(index / columns), 1, 1);
    }

    const column = currentIndex % columns;
    const row = Math.floor(currentIndex / columns);
    ctx.fillStyle = COLORS.mapHere;
    ctx.fillRect(column, row, 1, 1);
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      const x = column + dx;
      const y = row + dy;
      if (x >= 0 && x < columns && y >= 0 && y < rows) ctx.fillRect(x, y, 1, 1);
    }
  }

  // Fill a whole card with one status color.
  fill(ctx, columns, rows, status) {
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = statusColor(status);
    ctx.fillRect(0, 0, columns, rows);
  }

  // bits: 1/0 live active bit, -1 destroyed active bit, -2 empty hole.
  drawBits(ctx, bits, columns = MAP.cellColumns) {
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = COLORS.mapHole;
    ctx.fillRect(0, 0, columns, Math.ceil(bits.length / columns));

    for (let index = 0; index < bits.length; index += 1) {
      const bit = bits[index];
      if (bit === -2) continue;
      const column = index % columns;
      const row = Math.floor(index / columns);
      ctx.fillStyle = bit === -1 ? COLORS.mapEmpty : bit === 1 ? COLORS.oneBlock : COLORS.zeroBlock;
      ctx.fillRect(column, row, 1, 1);
    }
  }
}
