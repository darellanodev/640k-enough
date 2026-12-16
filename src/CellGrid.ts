import {
  BITS_PER_SECTOR,
  CANVAS,
  CELL_ARCHITECTURE,
  CELL_SHIELD,
  COLORS,
  PIXEL,
  REWARD,
  SHIELD,
  TOTAL_SECTORS,
} from './config.js';
import type { Offset } from './config.js';
import { CellBlock } from './CellBlock.js';
import patterns from './data/patterns.json';
import { rollHealth } from './Grid.js';
import { Shield, pinCenter, pinCount } from './Shield.js';
import type { KnockedPin, PinGeometry } from './Shield.js';
import { get2d, snap } from './PixelArt.js';
import type { CellBoardSave, CellSaveData, CellShieldSaveData, Rect } from './types.js';

// What a hit on a Cell Shield did: knocked a Pin off, or dropped the loose plate.
export type CellShieldHit =
  | { kind: 'pin'; shield: Shield; pin: KnockedPin }
  | { kind: 'drop'; shield: Shield };

function isInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value);
}

function isValidCellShield(data: unknown): data is CellShieldSaveData {
  if (!data || typeof data !== 'object') return false;
  const { c, r, w, h, pins, state } = data as Partial<Record<keyof CellShieldSaveData, unknown>>;
  if (!isInteger(c) || !isInteger(r) || !isInteger(w) || !isInteger(h)) return false;
  if (w < CELL_SHIELD.minWidthCells || w > CELL_SHIELD.maxWidthCells) return false;
  if (h < CELL_SHIELD.minHeightCells || h > CELL_SHIELD.maxHeightCells) return false;
  if (c < 0 || r < 0) return false;
  if (c + w > CELL_ARCHITECTURE.columns || r + h > CELL_ARCHITECTURE.rows) return false;
  if (state !== 'active' && state !== 'loose') return false;
  if (typeof pins !== 'string' || pins.length !== pinCount(w, h)) return false;
  if (!/^[01]+$/.test(pins)) return false;
  if (state === 'loose' && pins.includes('1')) return false;
  return true;
}

function cellShieldFrom(data: CellShieldSaveData): Shield | null {
  if (!isValidCellShield(data)) return null;
  return new Shield(data.c, data.r, data.w, data.h, data.pins, data.state);
}

function isValidCellRecord(data: unknown): data is CellSaveData {
  if (!data || typeof data !== 'object') return false;
  const { offset, activeBits, health, maxHealth, reward } = data as Partial<Record<keyof CellSaveData, unknown>>;
  if (!isInteger(offset) || offset < 0 || offset >= CELL_ARCHITECTURE.cellsPerChip) return false;
  if (!isInteger(activeBits) || activeBits < 0 || activeBits > BITS_PER_SECTOR) return false;
  if (!isInteger(maxHealth) || maxHealth < 1) return false;
  if (!isInteger(health) || health < 0 || health > maxHealth) return false;
  if (!isInteger(reward) || reward < 0) return false;
  return true;
}

export function isValidCellBoard(data: unknown): data is CellBoardSave {
  if (!data || typeof data !== 'object') return false;
  const { cells, shields } = data as Partial<Record<keyof CellBoardSave, unknown>>;
  if (!Array.isArray(cells) || cells.length !== CELL_ARCHITECTURE.cellsPerChip) return false;
  if (!Array.isArray(shields) || shields.length > CELL_SHIELD.maxPerChip) return false;
  const seen = new Set<number>();
  for (const cell of cells) {
    if (!isValidCellRecord(cell) || seen.has(cell.offset)) return false;
    seen.add(cell.offset);
  }
  if (seen.size !== CELL_ARCHITECTURE.cellsPerChip) return false;
  for (const shield of shields) {
    if (!isValidCellShield(shield)) return false;
  }
  const covering = shields as CellShieldSaveData[];
  for (let i = 0; i < covering.length; i += 1) {
    for (let j = i + 1; j < covering.length; j += 1) {
      const a = covering[i];
      const b = covering[j];
      const overlaps =
        a.c < b.c + b.w && a.c + a.w > b.c && a.r < b.r + b.h && a.r + a.h > b.r;
      if (overlaps) return false;
    }
  }
  return true;
}

// The 4 x 4 Chip board: 16 large Cells built from the real aggregates of
// their 512-bit sectors, plus whole-Cell shields with breakable Pins.
export class CellGrid {
  columns = CELL_ARCHITECTURE.columns;
  rows = CELL_ARCHITECTURE.rows;
  gap = CELL_ARCHITECTURE.gap;
  tileWidth = 0;
  tileHeight = 0;
  cellWidth = 0;
  cellHeight = 0;
  width = 0;
  height = 0;
  left = 0;
  top = 0;
  chipStart = 1;

  cache = document.createElement('canvas');
  cacheScale = 1;
  dirty = true;
  lastPrefix = '';

  cells: CellBlock[] = [];
  shields: Shield[] = [];
  coverage = new Map<number, Shield>();
  pinGeometry: PinGeometry;

  constructor() {
    const padding = CELL_ARCHITECTURE.padding;
    const rawWidth = (CANVAS.width - padding * 2 - this.gap * (this.columns - 1)) / this.columns;
    const rawHeight = (CANVAS.height - padding * 2 - this.gap * (this.rows - 1)) / this.rows;
    this.tileWidth = Math.floor(rawWidth / PIXEL) * PIXEL;
    this.tileHeight = Math.floor(rawHeight / PIXEL) * PIXEL;
    this.cellWidth = this.tileWidth + this.gap;
    this.cellHeight = this.tileHeight + this.gap;
    this.width = this.columns * this.tileWidth + this.gap * (this.columns - 1);
    this.height = this.rows * this.tileHeight + this.gap * (this.rows - 1);
    this.left = snap((CANVAS.width - this.width) / 2);
    this.top = snap((CANVAS.height - this.height) / 2);
    this.pinGeometry = {
      left: this.left,
      top: this.top,
      cellWidth: this.cellWidth,
      cellHeight: this.cellHeight,
      blockWidth: this.tileWidth,
      blockHeight: this.tileHeight,
    };
    this.generate(1);
  }

  // Build the current Chip from the progression sector (cleared Cells + 1).
  generate(sector: number, random: () => number = Math.random): void {
    const progress = Math.max(1, Math.min(TOTAL_SECTORS, Math.floor(sector)));
    const perChip = CELL_ARCHITECTURE.cellsPerChip;
    this.chipStart = Math.floor((progress - 1) / perChip) * perChip + 1;
    this.cells = [];

    for (let offset = 0; offset < perChip; offset += 1) {
      const column = offset % this.columns;
      const row = Math.floor(offset / this.columns);
      const x = this.left + column * this.cellWidth;
      const y = this.top + row * this.cellHeight;
      const sectorIndex = this.chipStart + offset;
      const pattern = patterns[(sectorIndex - 1) % patterns.length];
      const patternRows = (pattern?.rows ?? []) as readonly string[];

      let activeBits = 0;
      let maxHealth = 0;
      let reward = 0;
      for (let r = 0; r < patternRows.length; r += 1) {
        const line = patternRows[r] ?? '';
        for (let c = 0; c < line.length; c += 1) {
          if (line[c] !== '#') continue;
          activeBits += 1;
          const value = random() < 0.5 ? 0 : 1;
          const health = rollHealth(sectorIndex, random);
          maxHealth += health;
          reward += (value === 1 ? REWARD.one : REWARD.zero) * health;
        }
      }

      const cell = new CellBlock(
        offset,
        sectorIndex,
        x,
        y,
        this.tileWidth,
        this.tileHeight,
        activeBits,
        Math.max(1, maxHealth),
        reward,
        patternRows,
      );
      if (sectorIndex < progress) {
        // Already cleared before entering the Cell tier mid-Chip.
        cell.health = 0;
        cell.activeBits = 0;
        cell.reward = 0;
        cell.rewarded = true;
      }
      this.cells.push(cell);
    }

    this.generateShields(random);
    this.dirty = true;
  }

  generateShields(random: () => number = Math.random): void {
    this.shields = [];
    for (let index = 0; index < CELL_SHIELD.maxPerChip; index += 1) {
      if (random() >= CELL_SHIELD.baseChance) continue;
      const shield = this.placeShield(random);
      if (shield) this.shields.push(shield);
    }
    this.rebuildCoverage();
  }

  placeShield(random: () => number): Shield | null {
    for (let attempt = 0; attempt < CELL_SHIELD.placementAttempts; attempt += 1) {
      const width =
        CELL_SHIELD.minWidthCells +
        Math.floor(random() * (CELL_SHIELD.maxWidthCells - CELL_SHIELD.minWidthCells + 1));
      const height =
        CELL_SHIELD.minHeightCells +
        Math.floor(random() * (CELL_SHIELD.maxHeightCells - CELL_SHIELD.minHeightCells + 1));
      const maxColumn = this.columns - width;
      const maxRow = this.rows - height;
      if (maxColumn < 0 || maxRow < 0) continue;
      const column = Math.floor(random() * (maxColumn + 1));
      const row = Math.floor(random() * (maxRow + 1));
      if (this.canPlaceShield(column, row, width, height)) {
        return new Shield(column, row, width, height);
      }
    }
    return null;
  }

  canPlaceShield(column: number, row: number, width: number, height: number): boolean {
    if (column < 0 || row < 0 || column + width > this.columns || row + height > this.rows) return false;
    if (this.overlapsShield(column, row, width, height)) return false;
    for (let r = row; r < row + height; r += 1) {
      for (let c = column; c < column + width; c += 1) {
        const cell = this.cells[r * this.columns + c];
        if (!cell || !cell.alive) return false;
        if (this.isCovered(c, r)) return false;
      }
    }
    return true;
  }

  overlapsShield(column: number, row: number, width: number, height: number): boolean {
    return this.shields.some(
      (shield) =>
        column < shield.column + shield.width &&
        column + width > shield.column &&
        row < shield.row + shield.height &&
        row + height > shield.row,
    );
  }

  rebuildCoverage(): void {
    this.coverage.clear();
    for (const shield of this.shields) {
      if (!shield.covering) continue;
      for (let row = shield.row; row < shield.row + shield.height; row += 1) {
        for (let column = shield.column; column < shield.column + shield.width; column += 1) {
          this.coverage.set(row * this.columns + column, shield);
        }
      }
    }
  }

  isCovered(column: number, row: number): boolean {
    return this.coverage.has(row * this.columns + column);
  }

  shieldAt(px: number, py: number): Shield | null {
    const column = Math.floor((px - this.left) / this.cellWidth);
    const row = Math.floor((py - this.top) / this.cellHeight);
    if (column < 0 || column >= this.columns || row < 0 || row >= this.rows) return null;
    return this.coverage.get(row * this.columns + column) ?? null;
  }

  shieldRect(shield: Shield): Rect {
    return {
      x: this.left + shield.column * this.cellWidth,
      y: this.top + shield.row * this.cellHeight,
      width: shield.width * this.cellWidth - this.gap,
      height: shield.height * this.cellHeight - this.gap,
    };
  }

  findShieldCollision(cx: number, cy: number, radius: number): Shield | null {
    for (const shield of this.shields) {
      if (!shield.covering) continue;
      const rect = this.shieldRect(shield);
      const dx = cx - Math.max(rect.x, Math.min(cx, rect.x + rect.width));
      const dy = cy - Math.max(rect.y, Math.min(cy, rect.y + rect.height));
      if (dx * dx + dy * dy < radius * radius) return shield;
    }
    return null;
  }

  // A hit on a plate: knock one Pin, or drop the loose plate.
  hitShield(shield: Shield, px: number, py: number): CellShieldHit | null {
    if (shield.state === 'loose') {
      if (!shield.drop()) return null;
      this.rebuildCoverage();
      this.dirty = true;
      return { kind: 'drop', shield };
    }
    const pin = shield.knockNearestPin(px, py, this.pinGeometry);
    if (!pin) return null;
    this.dirty = true;
    return { kind: 'pin', shield, pin };
  }

  get aliveCount(): number {
    let count = 0;
    for (const cell of this.cells) if (cell.alive) count += 1;
    return count;
  }

  get cleared(): boolean {
    return this.aliveCount === 0;
  }

  cellAt(px: number, py: number): CellBlock | null {
    const column = Math.floor((px - this.left) / this.cellWidth);
    const row = Math.floor((py - this.top) / this.cellHeight);
    if (column < 0 || column >= this.columns || row < 0 || row >= this.rows) return null;
    const cell = this.cells[row * this.columns + column];
    return cell && cell.alive && cell.contains(px, py) ? cell : null;
  }

  cellsInArea(px: number, py: number, pattern: readonly Offset[]): CellBlock[] {
    const column = Math.floor((px - this.left) / this.cellWidth);
    const row = Math.floor((py - this.top) / this.cellHeight);
    if (column < 0 || column >= this.columns || row < 0 || row >= this.rows) return [];
    const found: CellBlock[] = [];
    for (const [dx, dy] of pattern) {
      const c = column + dx;
      const r = row + dy;
      if (c < 0 || c >= this.columns || r < 0 || r >= this.rows) continue;
      if (this.isCovered(c, r)) continue;
      const cell = this.cells[r * this.columns + c];
      if (cell && cell.alive) found.push(cell);
    }
    return found;
  }

  touches(cell: CellBlock, cx: number, cy: number, radius: number): boolean {
    const dx = cx - Math.max(cell.x, Math.min(cx, cell.x + cell.width));
    const dy = cy - Math.max(cell.y, Math.min(cy, cell.y + cell.height));
    return dx * dx + dy * dy < radius * radius;
  }

  // The living Cell that touches a circle, or null. Nearby tiles only.
  findCollision(
    cx: number,
    cy: number,
    radius: number,
    skip: readonly CellBlock[] | null = null,
  ): CellBlock | null {
    const firstColumn = Math.max(0, Math.floor((cx - radius - this.left) / this.cellWidth));
    const lastColumn = Math.min(this.columns - 1, Math.floor((cx + radius - this.left) / this.cellWidth));
    const firstRow = Math.max(0, Math.floor((cy - radius - this.top) / this.cellHeight));
    const lastRow = Math.min(this.rows - 1, Math.floor((cy + radius - this.top) / this.cellHeight));

    let closest: CellBlock | null = null;
    let closestDistance = radius * radius;
    for (let row = firstRow; row <= lastRow; row += 1) {
      for (let column = firstColumn; column <= lastColumn; column += 1) {
        if (this.isCovered(column, row)) continue;
        const cell = this.cells[row * this.columns + column];
        if (!cell || !cell.alive || (skip !== null && skip.includes(cell))) continue;
        const dx = cx - Math.max(cell.x, Math.min(cx, cell.x + cell.width));
        const dy = cy - Math.max(cell.y, Math.min(cy, cell.y + cell.height));
        const distance = dx * dx + dy * dy;
        if (distance < closestDistance) {
          closest = cell;
          closestDistance = distance;
        }
      }
    }
    return closest;
  }

  // Damage a Cell. Returns true if it was destroyed.
  hitCell(cell: CellBlock, amount: number): boolean {
    const destroyed = cell.damage(amount);
    this.dirty = true;
    return destroyed;
  }

  serialize(): CellBoardSave {
    return {
      cells: this.cells.map((cell) => cell.serialize()),
      shields: this.shields.filter((shield) => shield.covering).map((shield) => shield.serialize()),
    };
  }

  restore(board: CellBoardSave): void {
    if (!isValidCellBoard(board)) return;
    for (const data of board.cells) {
      const cell = this.cells[data.offset];
      if (!cell) continue;
      cell.activeBits = data.activeBits;
      cell.maxHealth = data.maxHealth;
      cell.health = data.health;
      cell.reward = data.reward;
      cell.rewarded = data.health <= 0;
    }
    this.shields = board.shields
      .map((data) => cellShieldFrom(data))
      .filter((shield): shield is Shield => shield !== null);
    this.rebuildCoverage();
    this.dirty = true;
  }

  setScale(scale: number): void {
    this.cacheScale = scale;
    this.cache.width = Math.round(CANVAS.width * scale);
    this.cache.height = Math.round(CANVAS.height * scale);
    this.dirty = true;
  }

  drawShields(ctx: CanvasRenderingContext2D): void {
    for (const shield of this.shields) {
      if (!shield.covering) continue;
      const rect = this.shieldRect(shield);
      ctx.globalAlpha = SHIELD.plateAlpha;
      ctx.fillStyle = COLORS.shieldPlate;
      ctx.fillRect(rect.x, rect.y, rect.width, rect.height);
      ctx.globalAlpha = Math.min(1, SHIELD.plateAlpha + 0.25);
      ctx.fillStyle = COLORS.shieldPlateLight;
      ctx.fillRect(rect.x, rect.y, rect.width, PIXEL);
      ctx.fillRect(rect.x, rect.y, PIXEL, rect.height);
      ctx.fillStyle = COLORS.shieldPlateShade;
      ctx.fillRect(rect.x, rect.y + rect.height - PIXEL, rect.width, PIXEL);
      ctx.fillRect(rect.x + rect.width - PIXEL, rect.y, PIXEL, rect.height);
      ctx.globalAlpha = 1;

      const size = SHIELD.pinSize;
      for (let index = 0; index < shield.pins.length; index += 1) {
        if (!shield.pins[index]) continue;
        const center = pinCenter(shield, shield.offsets[index], this.pinGeometry);
        const x = snap(center.x - size / 2);
        const y = snap(center.y - size / 2);
        ctx.fillStyle = COLORS.shieldPin;
        ctx.fillRect(x, y, size, size);
        ctx.fillStyle = COLORS.shieldPinShade;
        ctx.fillRect(x, y + size - PIXEL, size, PIXEL);
        ctx.fillRect(x + size - PIXEL, y, PIXEL, size);
      }
    }
    ctx.globalAlpha = 1;
  }

  redrawCache(): void {
    const ctx = get2d(this.cache);
    ctx.setTransform(this.cacheScale, 0, 0, this.cacheScale, 0, 0);
    ctx.clearRect(0, 0, CANVAS.width, CANVAS.height);
    for (const cell of this.cells) cell.draw(ctx, this.lastPrefix);
    this.drawShields(ctx);
    this.dirty = false;
  }

  draw(ctx: CanvasRenderingContext2D, highlighted: readonly Rect[], prefix: string): void {
    if (prefix !== this.lastPrefix) {
      this.lastPrefix = prefix;
      this.dirty = true;
    }
    if (this.dirty) this.redrawCache();
    ctx.drawImage(this.cache, 0, 0, CANVAS.width, CANVAS.height);

    ctx.fillStyle = COLORS.hover;
    for (const { x, y, width, height } of highlighted) {
      ctx.fillRect(x, y, width, PIXEL);
      ctx.fillRect(x, y + height - PIXEL, width, PIXEL);
      ctx.fillRect(x, y, PIXEL, height);
      ctx.fillRect(x + width - PIXEL, y, PIXEL, height);
    }
  }
}
