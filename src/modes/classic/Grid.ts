import { BitBlock } from './BitBlock.js';
import { Shield, pinCenter } from './Shield.js';
import type { KnockedPin, PinGeometry, ShieldData } from './Shield.js';
import patterns from './data/patterns.json';
import { CANVAS, GRID, COLORS, PIXEL, BLOCK_HEALTH, MAX_BLOCK_HEALTH, PROTECTED, SHIELD } from './config.js';
import type { Offset } from './config.js';
import { get2d, snap } from '../../shared/PixelArt.js';
import type { BitValue, Rect } from './types.js';

// What a hit on a Shield did: knocked a Pin off, or dropped the loose plate.
export type ShieldHit =
  | { kind: 'pin'; shield: Shield; pin: KnockedPin }
  | { kind: 'drop'; shield: Shield };

// The saved form of the current Cell (save format 5).
export interface GridSave {
  bits: string;
  health: string;
  maxHealth: string;
  shields: ShieldData[];
}

// Health of a new bit. Deeper sectors have more and tougher protected bits.
export function rollHealth(sector: number, random: () => number = Math.random): number {
  if (sector < PROTECTED.firstSector) return BLOCK_HEALTH;
  const chance = Math.min(PROTECTED.maxChance, PROTECTED.baseChance + (sector - PROTECTED.firstSector) * PROTECTED.chancePerSector);
  if (random() >= chance) return BLOCK_HEALTH;

  let health = BLOCK_HEALTH;
  for (const [firstSector, tierHealth] of PROTECTED.healthTiers) {
    if (sector >= firstSector) health = tierHealth;
  }
  return health;
}

// One base-36 digit per bit, for the save. Dead bits are saved as '0'.
function readDigit(text: string | undefined, index: number, fallback: number): number {
  const digit = text?.[index];
  if (digit === undefined) return fallback; // parseInt would read "undefined" as a number in base 36
  const value = parseInt(digit, 36);
  return Number.isNaN(value) ? fallback : value;
}

// The 512 active blocks of the current sector, placed by a visual pattern.
export class Grid {
  cellWidth = GRID.blockWidth + GRID.gap;
  cellHeight = GRID.blockHeight + GRID.gap;
  width = GRID.columns * this.cellWidth - GRID.gap;
  height = GRID.rows * this.cellHeight - GRID.gap;
  left = snap((CANVAS.width - this.width) / 2);
  top = GRID.top;

  // Blocks are drawn on a hidden canvas and only redrawn after a change.
  cache = document.createElement('canvas');
  cacheScale = 1;
  dirty = true;

  patternIndex = 0;
  blocks: BitBlock[] = [];
  // One entry per pattern position, row by row. null is an empty hole.
  cells: (BitBlock | null)[] = Array.from({ length: GRID.columns * GRID.rows }, () => null);
  remaining = 0;
  shields: Shield[] = [];
  // Which Shield covers each cell (key: row * columns + column).
  coverage = new Map<number, Shield>();
  pinGeometry: PinGeometry = {
    left: this.left,
    top: this.top,
    cellWidth: this.cellWidth,
    cellHeight: this.cellHeight,
    blockWidth: GRID.blockWidth,
    blockHeight: GRID.blockHeight,
  };

  constructor() {
    this.generate(1);
  }

  // Fill the sector with new random bits and maybe one Shield.
  generate(sector: number, random: () => number = Math.random): void {
    this.patternIndex = (sector - 1) % patterns.length;
    const pattern = patterns[this.patternIndex];
    const rows = pattern?.rows ?? [];
    this.blocks = [];
    this.cells = Array.from({ length: GRID.columns * GRID.rows }, () => null);

    for (let row = 0; row < GRID.rows; row++) {
      const line = rows[row] ?? '';
      for (let column = 0; column < GRID.columns; column++) {
        if (line[column] !== '#') continue;
        const x = this.left + column * this.cellWidth;
        const y = this.top + row * this.cellHeight;
        const value: BitValue = random() < 0.5 ? 0 : 1;
        const block = new BitBlock(x, y, GRID.blockWidth, GRID.blockHeight, value, rollHealth(sector, random));
        this.blocks.push(block);
        this.cells[row * GRID.columns + column] = block;
      }
    }
    this.remaining = this.blocks.length;
    this.generateShields(sector, random);
    this.dirty = true;
  }

  generateShields(sector: number, random: () => number): void {
    this.shields = [];
    if (sector < SHIELD.firstSector) {
      this.rebuildCoverage();
      return;
    }

    const forced = sector === SHIELD.firstSector && SHIELD.guaranteedFirst;
    const count = forced || random() < SHIELD.baseChance ? SHIELD.maxPerSector : 0;
    for (let index = 0; index < count; index += 1) {
      const shield = this.placeShield(random);
      if (shield) this.shields.push(shield);
    }
    this.rebuildCoverage();
  }

  placeShield(random: () => number): Shield | null {
    for (let attempt = 0; attempt < SHIELD.placementAttempts; attempt += 1) {
      const width = SHIELD.minWidth + Math.floor(random() * (SHIELD.maxWidth - SHIELD.minWidth + 1));
      const height = SHIELD.minHeight + Math.floor(random() * (SHIELD.maxHeight - SHIELD.minHeight + 1));
      const maxColumn = GRID.columns - SHIELD.margin - width;
      const maxRow = GRID.rows - SHIELD.margin - height;
      const minColumn = SHIELD.margin;
      const minRow = SHIELD.margin;
      if (maxColumn < minColumn || maxRow < minRow) continue;
      const column = minColumn + Math.floor(random() * (maxColumn - minColumn + 1));
      const row = minRow + Math.floor(random() * (maxRow - minRow + 1));
      if (this.canPlaceShield(column, row, width, height)) {
        return new Shield(column, row, width, height);
      }
    }
    return null;
  }

  canPlaceShield(column: number, row: number, width: number, height: number): boolean {
    if (this.overlapsShield(column, row, width, height)) return false;
    for (let r = row; r < row + height; r += 1) {
      for (let c = column; c < column + width; c += 1) {
        const block = this.cells[r * GRID.columns + c];
        if (!block || !block.alive) return false;
        if (this.isCovered(c, r)) return false;
      }
    }
    return true;
  }

  overlapsShield(column: number, row: number, width: number, height: number): boolean {
    return this.shields.some((shield) => (
      column < shield.column + shield.width &&
      column + width > shield.column &&
      row < shield.row + shield.height &&
      row + height > shield.row
    ));
  }

  rebuildCoverage(): void {
    this.coverage.clear();
    for (const shield of this.shields) {
      if (!shield.covering) continue;
      for (let row = shield.row; row < shield.row + shield.height; row += 1) {
        for (let column = shield.column; column < shield.column + shield.width; column += 1) {
          this.coverage.set(row * GRID.columns + column, shield);
        }
      }
    }
  }

  isCovered(column: number, row: number): boolean {
    return this.coverage.has(row * GRID.columns + column);
  }

  shieldAt(px: number, py: number): Shield | null {
    const column = Math.floor((px - this.left) / this.cellWidth);
    const row = Math.floor((py - this.top) / this.cellHeight);
    if (column < 0 || column >= GRID.columns || row < 0 || row >= GRID.rows) return null;
    return this.coverage.get(row * GRID.columns + column) ?? null;
  }

  shieldRect(shield: Shield): Rect {
    return {
      x: this.left + shield.column * this.cellWidth,
      y: this.top + shield.row * this.cellHeight,
      width: shield.width * this.cellWidth - GRID.gap,
      height: shield.height * this.cellHeight - GRID.gap,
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
  hitShield(shield: Shield, px: number, py: number): ShieldHit | null {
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

  // Three strings with one character per active bit, in pattern scan order:
  // bits ('0', '1' or '.' if destroyed), health and maxHealth (base 36, '0' if destroyed).
  serialize(): GridSave {
    let bits = '';
    let health = '';
    let maxHealth = '';
    for (const block of this.blocks) {
      bits += block.alive ? String(block.value) : '.';
      health += block.alive ? block.health.toString(36) : '0';
      maxHealth += block.alive ? block.maxHealth.toString(36) : '0';
    }
    return {
      bits,
      health,
      maxHealth,
      shields: this.shields.filter((shield) => shield.covering).map((shield) => shield.serialize()),
    };
  }

  // Restores active bits in pattern scan order (format 5). The pattern comes from the sector.
  restore(bits: string, health: string | undefined, maxHealth: string | undefined, shields: ShieldData[] | null | undefined = null): void {
    this.blocks.forEach((block, index) => {
      const destroyed = bits[index] === '.';
      block.value = bits[index] === '1' ? 1 : 0;
      block.maxHealth = Math.min(MAX_BLOCK_HEALTH, Math.max(BLOCK_HEALTH, readDigit(maxHealth, index, BLOCK_HEALTH)));
      const left = Math.min(block.maxHealth, Math.max(1, readDigit(health, index, block.maxHealth)));
      block.health = destroyed ? 0 : left;
    });
    this.shields = Array.isArray(shields) ? shields.map((data) => Shield.from(data)).filter((shield): shield is Shield => shield !== null) : [];
    this.rebuildCoverage();
    this.remaining = this.blocks.filter((block) => block.alive).length;
    this.dirty = true;
  }

  // Destroys the first living blocks in scan order. Offline progress does not
  // simulate pulses, so it also drops the shields of the cells it touches.
  forceClear(count: number): number {
    const target = Math.max(0, Math.floor(count));
    let destroyed = 0;
    this.shields = [];
    this.rebuildCoverage();
    for (const block of this.blocks) {
      if (destroyed >= target) break;
      if (!block.alive) continue;
      if (this.hit(block, block.health)) destroyed++;
    }
    this.dirty = true;
    return destroyed;
  }

  get cleared(): boolean {
    return this.remaining === 0;
  }

  // The living block under a point, or null.
  blockAt(px: number, py: number): BitBlock | null {
    const column = Math.floor((px - this.left) / this.cellWidth);
    const row = Math.floor((py - this.top) / this.cellHeight);
    if (column < 0 || column >= GRID.columns || row < 0 || row >= GRID.rows) return null;
    const block = this.cells[row * GRID.columns + column];
    return block && block.alive && block.contains(px, py) ? block : null;
  }

  // Living blocks around the cell under a point, following a click pattern.
  blocksInArea(px: number, py: number, pattern: readonly Offset[]): BitBlock[] {
    const column = Math.floor((px - this.left) / this.cellWidth);
    const row = Math.floor((py - this.top) / this.cellHeight);
    if (column < 0 || column >= GRID.columns || row < 0 || row >= GRID.rows) return [];

    const found: BitBlock[] = [];
    for (const [dx, dy] of pattern) {
      const c = column + dx;
      const r = row + dy;
      if (c < 0 || c >= GRID.columns || r < 0 || r >= GRID.rows) continue;
      if (this.isCovered(c, r)) continue;
      const block = this.cells[r * GRID.columns + c];
      if (block && block.alive) found.push(block);
    }
    return found;
  }

  // True if a circle touches a block. Same test as findCollision.
  touches(block: BitBlock, cx: number, cy: number, radius: number): boolean {
    const dx = cx - Math.max(block.x, Math.min(cx, block.x + block.width));
    const dy = cy - Math.max(block.y, Math.min(cy, block.y + block.height));
    return dx * dx + dy * dy < radius * radius;
  }

  // The living block that touches a circle, or null. Blocks in `skip` are ignored.
  // Only the nearby cells are checked, so this stays fast with many pulses.
  findCollision(cx: number, cy: number, radius: number, skip: readonly BitBlock[] | null = null): BitBlock | null {
    const firstColumn = Math.max(0, Math.floor((cx - radius - this.left) / this.cellWidth));
    const lastColumn = Math.min(GRID.columns - 1, Math.floor((cx + radius - this.left) / this.cellWidth));
    const firstRow = Math.max(0, Math.floor((cy - radius - this.top) / this.cellHeight));
    const lastRow = Math.min(GRID.rows - 1, Math.floor((cy + radius - this.top) / this.cellHeight));

    let closest: BitBlock | null = null;
    let closestDistance = radius * radius;

    for (let row = firstRow; row <= lastRow; row++) {
      for (let column = firstColumn; column <= lastColumn; column++) {
        if (this.isCovered(column, row)) continue;
        const block = this.cells[row * GRID.columns + column];
        if (!block || !block.alive || (skip !== null && skip.includes(block))) continue;
        const dx = cx - Math.max(block.x, Math.min(cx, block.x + block.width));
        const dy = cy - Math.max(block.y, Math.min(cy, block.y + block.height));
        const distance = dx * dx + dy * dy;
        if (distance < closestDistance) {
          closest = block;
          closestDistance = distance;
        }
      }
    }
    return closest;
  }

  // Damage a block. Returns true if it was destroyed.
  // A damaged block is drawn again too, because its pips change.
  hit(block: BitBlock, amount: number): boolean {
    const destroyed = block.damage(amount);
    if (destroyed) this.remaining--;
    this.dirty = true;
    return destroyed;
  }

  // Match the hidden canvas to the screen resolution, so text stays sharp.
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
    for (const block of this.blocks) {
      if (block.alive) block.draw(ctx);
      else block.drawEmpty(ctx);
    }
    this.drawShields(ctx);
    this.dirty = false;
  }

  // highlighted: the blocks the next click would hit.
  draw(ctx: CanvasRenderingContext2D, highlighted: readonly Rect[]): void {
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
