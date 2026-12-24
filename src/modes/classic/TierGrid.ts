import {
  BITS_PER_SECTOR,
  CANVAS,
  COLORS,
  PIXEL,
  REWARD,
  SHIELD,
  TIER_ARCHITECTURES,
  TOTAL_SECTORS,
} from './config.js';
import type { Offset, TierArchitecture } from './config.js';
import { TierBlock } from './TierBlock.js';
import patterns from './data/patterns.json';
import cellPatterns from './data/cell-patterns.json';
import chipPatterns from './data/chip-patterns.json';
import bankPatterns from './data/bank-patterns.json';
import { rollHealth } from './Grid.js';
import { Shield, pinCenter, pinCount } from './Shield.js';
import type { KnockedPin, PinGeometry } from './Shield.js';
import { get2d, snap } from '../../shared/PixelArt.js';
import type {
  CellBoardSave,
  Rect,
  TierBoardSave,
  UnitSaveData,
  UnitShieldSaveData,
} from './types.js';

export type TierBoardTier = 'cell' | 'chip' | 'bank';

interface TierAsciiPattern {
  id: string;
  name: string;
  rows: readonly string[];
}

const TIER_PATTERNS: Record<TierBoardTier, readonly TierAsciiPattern[]> = {
  cell: cellPatterns,
  chip: chipPatterns,
  bank: bankPatterns,
};

const TIER_PATTERN_SIZE: Record<TierBoardTier, { columns: number; rows: number }> = {
  cell: { columns: 6, rows: 6 },
  chip: { columns: 12, rows: 8 },
  bank: { columns: 7, rows: 4 },
};

const TIER_PATTERN_HASH_COUNTS: Record<TierBoardTier, number> = {
  cell: 16,
  chip: 64,
  bank: 10,
};

export function validateTierPatterns(tier: TierBoardTier): boolean {
  const patternsForTier = TIER_PATTERNS[tier];
  const size = TIER_PATTERN_SIZE[tier];
  const expectedHashes = TIER_PATTERN_HASH_COUNTS[tier];
  return patternsForTier.length > 0 && patternsForTier.every((pattern) => {
    if (pattern.rows.length !== size.rows) return false;
    if (pattern.rows.some((row) => row.length !== size.columns)) return false;
    return pattern.rows.reduce((count, row) => count + [...row].filter((char) => char === '#').length, 0) === expectedHashes;
  });
}

function occupiedPatternPositions(rows: readonly string[]): Array<{ column: number; row: number }> {
  const positions: Array<{ column: number; row: number }> = [];
  for (let row = 0; row < rows.length; row += 1) {
    const line = rows[row] ?? '';
    for (let column = 0; column < line.length; column += 1) {
      if (line[column] === '#') positions.push({ column, row });
    }
  }
  return positions;
}

// What a hit on a unit Shield did: knocked a Pin off, or dropped the loose plate.
export type TierShieldHit =
  | { kind: 'pin'; shield: Shield; pin: KnockedPin }
  | { kind: 'drop'; shield: Shield };

function isInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value);
}

function isValidShield(data: unknown, config: TierArchitecture, tier: TierBoardTier): data is UnitShieldSaveData {
  const shield = config.shield;
  if (!shield) return false;
  if (!data || typeof data !== 'object') return false;
  const { c, r, w, h, pins, state } = data as Partial<Record<keyof UnitShieldSaveData, unknown>>;
  if (!isInteger(c) || !isInteger(r) || !isInteger(w) || !isInteger(h)) return false;
  if (w < shield.minWidthUnits || w > shield.maxWidthUnits) return false;
  if (h < shield.minHeightUnits || h > shield.maxHeightUnits) return false;
  if (c < 0 || r < 0) return false;
  const size = TIER_PATTERN_SIZE[tier];
  if (c + w > size.columns || r + h > size.rows) return false;
  if (state !== 'active' && state !== 'loose') return false;
  if (typeof pins !== 'string' || pins.length !== pinCount(w, h)) return false;
  if (!/^[01]+$/.test(pins)) return false;
  if (state === 'loose' && pins.includes('1')) return false;
  return true;
}

function shieldFrom(data: UnitShieldSaveData): Shield | null {
  if (!data || typeof data !== 'object') return null;
  return new Shield(data.c, data.r, data.w, data.h, data.pins, data.state);
}

function isValidUnitRecord(data: unknown, config: TierArchitecture): data is UnitSaveData {
  if (!data || typeof data !== 'object') return false;
  const { offset, activeBits, health, maxHealth, reward } = data as Partial<Record<keyof UnitSaveData, unknown>>;
  if (!isInteger(offset) || offset < 0 || offset >= config.unitsPerBoard) return false;
  const maxActiveBits = config.sectorsPerUnit * BITS_PER_SECTOR;
  if (!isInteger(activeBits) || activeBits < 0 || activeBits > maxActiveBits) return false;
  if (!isInteger(maxHealth) || maxHealth < 1) return false;
  if (!isInteger(health) || health < 0 || health > maxHealth) return false;
  if (!isInteger(reward) || reward < 0) return false;
  return true;
}

export function isValidTierBoard(data: unknown, tier: TierBoardTier): data is TierBoardSave {
  if (!data || typeof data !== 'object') return false;
  const config = TIER_ARCHITECTURES[tier];
  const { tier: boardTier, units, shields } = data as Partial<Record<keyof TierBoardSave, unknown>>;
  if (boardTier !== tier) return false;
  if (!Array.isArray(units) || units.length !== config.unitsPerBoard) return false;
  if (!Array.isArray(shields)) return false;
  if (!config.shield) {
    if (shields.length !== 0) return false;
  } else if (shields.length > config.shield.maxPerBoard) {
    return false;
  }
  const seen = new Set<number>();
  for (const unit of units) {
    if (!isValidUnitRecord(unit, config) || seen.has(unit.offset)) return false;
    seen.add(unit.offset);
  }
  if (seen.size !== config.unitsPerBoard) return false;
  for (const shield of shields) {
    if (!isValidShield(shield, config, tier)) return false;
  }
  const covering = shields as UnitShieldSaveData[];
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

// Format 13 cell boards use different field names.
export function isValidCellBoard(data: unknown): data is CellBoardSave {
  if (!data || typeof data !== 'object') return false;
  const { cells, shields } = data as Partial<Record<keyof CellBoardSave, unknown>>;
  const board: TierBoardSave = {
    tier: 'cell',
    units: (cells ?? []) as UnitSaveData[],
    shields: (shields ?? []) as UnitShieldSaveData[],
  };
  return Array.isArray(cells) && Array.isArray(shields) && isValidTierBoard(board, 'cell');
}

export function cellBoardToTierBoard(board: CellBoardSave): TierBoardSave {
  return { tier: 'cell', units: board.cells, shields: board.shields };
}

interface UnitStats {
  activeBits: number;
  health: number;
  maxHealth: number;
  reward: number;
  cleared: boolean;
}

// The active tier board: 4 x 4 Cells, 8 x 8 Chips or 5 x 2 Banks.
export class TierGrid {
  tier: TierBoardTier = 'cell';
  config: TierArchitecture = TIER_ARCHITECTURES.cell;
  columns = 4;
  rows = 4;
  gap = 12;
  tileWidth = 0;
  tileHeight = 0;
  cellWidth = 0;
  cellHeight = 0;
  width = 0;
  height = 0;
  left = 0;
  top = 0;
  boardStart = 1;

  cache = document.createElement('canvas');
  cacheScale = 1;
  dirty = true;
  lastPrefix = '';

  units: TierBlock[] = [];
  unitGrid = new Map<string, TierBlock>();
  shields: Shield[] = [];
  coverage = new Map<number, Shield>();
  pinGeometry: PinGeometry = {
    left: 0,
    top: 0,
    cellWidth: 0,
    cellHeight: 0,
    blockWidth: 0,
    blockHeight: 0,
  };

  constructor(tier: TierBoardTier = 'cell') {
    this.configure(tier);
    this.generate(1);
  }

  configure(tier: TierBoardTier): void {
    this.tier = tier;
    this.config = TIER_ARCHITECTURES[tier];
    this.columns = this.config.columns;
    this.rows = this.config.rows;
    this.gap = this.config.gap;
    const padding = this.config.padding;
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
    this.units = [];
    this.unitGrid.clear();
    this.shields = [];
    this.coverage.clear();
    this.dirty = true;
  }

  // Build the board for the tier from the progression sector.
  generate(sector: number, random: () => number = Math.random): void {
    if (!validateTierPatterns(this.tier)) throw new Error(`Invalid ${this.tier} pattern catalog`);
    const config = this.config;
    const progress = Math.max(1, Math.min(TOTAL_SECTORS, Math.floor(sector)));
    const perBoard = config.unitsPerBoard;
    const span = config.sectorsPerUnit;
    const boardSpan = perBoard * span;
    this.boardStart = Math.floor((progress - 1) / boardSpan) * boardSpan + 1;
    this.units = [];
    this.unitGrid.clear();
    const patternIndex = this.patternIndex(progress);
    const pattern = TIER_PATTERNS[this.tier][patternIndex]?.rows ?? [];
    const positions = occupiedPatternPositions(pattern);
    this.layoutPattern(pattern);

    for (let offset = 0; offset < positions.length; offset += 1) {
      const position = positions[offset];
      if (!position) continue;
      const { column, row } = position;
      const x = this.left + column * this.cellWidth;
      const y = this.top + row * this.cellHeight;
      const unitStart = this.boardStart + offset * span;
      const stats = this.computeUnit(unitStart, span, progress, random);
      const unit = new TierBlock(
        offset,
        unitStart,
        x,
        y,
        this.tileWidth,
        this.tileHeight,
        stats.activeBits,
        stats.maxHealth,
        stats.reward,
        [],
        config.segmented,
      );
      unit.health = stats.health;
      unit.syncPaidQuarters();
      if (stats.cleared) {
        unit.rewarded = true;
      }
      this.units.push(unit);
      this.unitGrid.set(`${column},${row}`, unit);
    }

    this.generateShields(random);
    this.dirty = true;
  }

  private patternIndex(sector: number): number {
    if (this.tier === 'bank') {
      return Math.floor((sector - 1) / 1024) % TIER_PATTERNS.bank.length;
    }
    if (this.tier === 'chip') {
      return Math.floor((sector - 1) / 1024) % TIER_PATTERNS.chip.length;
    }
    return Math.floor((sector - 1) / 16) % TIER_PATTERNS.cell.length;
  }

  private layoutPattern(pattern: readonly string[]): void {
    const size = pattern.length > 0
      ? { columns: Math.max(0, ...pattern.map((row) => row.length)), rows: pattern.length }
      : TIER_PATTERN_SIZE[this.tier];
    this.columns = size.columns;
    this.rows = size.rows;
    const availableWidth = CANVAS.width - 160;
    const availableHeight = CANVAS.height - 160;
    const rawWidth = (availableWidth - this.gap * (this.columns - 1)) / this.columns;
    const rawHeight = (availableHeight - this.gap * (this.rows - 1)) / this.rows;
    this.tileWidth = Math.max(PIXEL, Math.floor(rawWidth / PIXEL) * PIXEL);
    this.tileHeight = Math.max(PIXEL, Math.floor(rawHeight / PIXEL) * PIXEL);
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
  }

  private computeUnit(start: number, span: number, progress: number, random: () => number): UnitStats {
    const end = start + span - 1;
    if (end < progress) {
      // Whole unit already cleared: its real stats are not needed.
      return { activeBits: 0, health: 0, maxHealth: 1, reward: 0, cleared: true };
    }
    let activeBits = 0;
    let health = 0;
    let maxHealth = 0;
    let reward = 0;
    for (let sectorIndex = start; sectorIndex <= end; sectorIndex += 1) {
      const pattern = patterns[(sectorIndex - 1) % patterns.length];
      const patternRows = (pattern?.rows ?? []) as readonly string[];
      const clearedSector = sectorIndex < progress;
      for (let r = 0; r < patternRows.length; r += 1) {
        const line = patternRows[r] ?? '';
        for (let c = 0; c < line.length; c += 1) {
          if (line[c] !== '#') continue;
          const value = random() < 0.5 ? 0 : 1;
          const hp = rollHealth(sectorIndex, random);
          maxHealth += hp;
          if (clearedSector) continue;
          activeBits += 1;
          health += hp;
          reward += (value === 1 ? REWARD.one : REWARD.zero) * hp;
        }
      }
    }
    return {
      activeBits,
      health,
      maxHealth: Math.max(1, maxHealth),
      reward,
      cleared: health === 0,
    };
  }

  generateShields(random: () => number = Math.random): void {
    this.shields = [];
    const shield = this.config.shield;
    if (shield) {
      for (let index = 0; index < shield.maxPerBoard; index += 1) {
        if (random() >= shield.baseChance) continue;
        const placed = this.placeShield(random);
        if (placed) this.shields.push(placed);
      }
    }
    this.rebuildCoverage();
  }

  placeShield(random: () => number): Shield | null {
    const shield = this.config.shield;
    if (!shield) return null;
    for (let attempt = 0; attempt < shield.placementAttempts; attempt += 1) {
      const width =
        shield.minWidthUnits + Math.floor(random() * (shield.maxWidthUnits - shield.minWidthUnits + 1));
      const height =
        shield.minHeightUnits + Math.floor(random() * (shield.maxHeightUnits - shield.minHeightUnits + 1));
      const maxColumn = this.columns - width;
      const maxRow = this.rows - height;
      if (maxColumn < 0 || maxRow < 0) continue;
      const column = Math.floor(random() * (maxColumn + 1));
      const row = Math.floor(random() * (maxRow + 1));
      if (this.canPlaceShield(column, row, width, height)) {
        return new Shield(column, row, width, height);
      }
    }
    for (let row = 0; row < this.rows; row += 1) {
      for (let column = 0; column < this.columns; column += 1) {
        if (!this.unitGrid.get(`${column},${row}`)) continue;
        if (this.canPlaceShield(column, row, 1, 1)) return new Shield(column, row, 1, 1);
      }
    }
    return null;
  }

  canPlaceShield(column: number, row: number, width: number, height: number): boolean {
    if (column < 0 || row < 0 || column + width > this.columns || row + height > this.rows) return false;
    if (this.overlapsShield(column, row, width, height)) return false;
    for (let r = row; r < row + height; r += 1) {
      for (let c = column; c < column + width; c += 1) {
        const unit = this.unitGrid.get(`${c},${r}`);
        if (!unit || !unit.alive) return false;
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
  hitShield(shield: Shield, px: number, py: number): TierShieldHit | null {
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
    for (const unit of this.units) if (unit.alive) count += 1;
    return count;
  }

  get cleared(): boolean {
    return this.aliveCount === 0;
  }

  unitAt(px: number, py: number): TierBlock | null {
    const column = Math.floor((px - this.left) / this.cellWidth);
    const row = Math.floor((py - this.top) / this.cellHeight);
    if (column < 0 || column >= this.columns || row < 0 || row >= this.rows) return null;
    const unit = this.unitGrid.get(`${column},${row}`);
    return unit && unit.alive && unit.contains(px, py) ? unit : null;
  }

  unitsInArea(px: number, py: number, pattern: readonly Offset[]): TierBlock[] {
    const column = Math.floor((px - this.left) / this.cellWidth);
    const row = Math.floor((py - this.top) / this.cellHeight);
    if (column < 0 || column >= this.columns || row < 0 || row >= this.rows) return [];
    const found: TierBlock[] = [];
    for (const [dx, dy] of pattern) {
      const c = column + dx;
      const r = row + dy;
      if (c < 0 || c >= this.columns || r < 0 || r >= this.rows) continue;
      if (this.isCovered(c, r)) continue;
      const unit = this.unitGrid.get(`${c},${r}`);
      if (unit && unit.alive) found.push(unit);
    }
    return found;
  }

  touches(unit: TierBlock, cx: number, cy: number, radius: number): boolean {
    const dx = cx - Math.max(unit.x, Math.min(cx, unit.x + unit.width));
    const dy = cy - Math.max(unit.y, Math.min(cy, unit.y + unit.height));
    return dx * dx + dy * dy < radius * radius;
  }

  // The living unit that touches a circle, or null. Nearby tiles only.
  findCollision(
    cx: number,
    cy: number,
    radius: number,
    skip: readonly TierBlock[] | null = null,
  ): TierBlock | null {
    const firstColumn = Math.max(0, Math.floor((cx - radius - this.left) / this.cellWidth));
    const lastColumn = Math.min(this.columns - 1, Math.floor((cx + radius - this.left) / this.cellWidth));
    const firstRow = Math.max(0, Math.floor((cy - radius - this.top) / this.cellHeight));
    const lastRow = Math.min(this.rows - 1, Math.floor((cy + radius - this.top) / this.cellHeight));

    let closest: TierBlock | null = null;
    let closestDistance = radius * radius;
    for (let row = firstRow; row <= lastRow; row += 1) {
      for (let column = firstColumn; column <= lastColumn; column += 1) {
        if (this.isCovered(column, row)) continue;
        const unit = this.unitGrid.get(`${column},${row}`);
        if (!unit || !unit.alive || (skip !== null && skip.includes(unit))) continue;
        const dx = cx - Math.max(unit.x, Math.min(cx, unit.x + unit.width));
        const dy = cy - Math.max(unit.y, Math.min(cy, unit.y + unit.height));
        const distance = dx * dx + dy * dy;
        if (distance < closestDistance) {
          closest = unit;
          closestDistance = distance;
        }
      }
    }
    return closest;
  }

  // Damage a unit. Returns true if it was destroyed.
  hitUnit(unit: TierBlock, amount: number): boolean {
    const destroyed = unit.damage(amount);
    this.dirty = true;
    return destroyed;
  }

  serialize(): TierBoardSave {
    return {
      tier: this.tier,
      units: this.units.map((unit) => unit.serialize()),
      shields: this.shields.filter((shield) => shield.covering).map((shield) => shield.serialize()),
    };
  }

  restore(board: TierBoardSave): void {
    if (!isValidTierBoard(board, this.tier)) return;
    for (const data of board.units) {
      const unit = this.units[data.offset];
      if (!unit) continue;
      unit.activeBits = data.activeBits;
      unit.maxHealth = data.maxHealth;
      unit.health = data.health;
      unit.reward = data.reward;
      unit.rewarded = data.health <= 0;
      unit.syncPaidQuarters();
    }
    this.shields = board.shields
      .map((data) => shieldFrom(data))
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

  redrawCache(prefix: string): void {
    const ctx = get2d(this.cache);
    ctx.setTransform(this.cacheScale, 0, 0, this.cacheScale, 0, 0);
    ctx.clearRect(0, 0, CANVAS.width, CANVAS.height);
    for (const unit of this.units) unit.draw(ctx, prefix);
    this.drawShields(ctx);
    this.dirty = false;
  }

  draw(ctx: CanvasRenderingContext2D, highlighted: readonly Rect[]): void {
    const prefix = this.config.prefix;
    if (prefix !== this.lastPrefix) {
      this.lastPrefix = prefix;
      this.dirty = true;
    }
    if (this.dirty) this.redrawCache(prefix);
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
