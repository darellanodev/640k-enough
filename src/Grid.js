import { BitBlock } from './BitBlock.js';
import { Shield, pinCenter } from './Shield.js';
import patterns from './data/patterns.json';
import { CANVAS, GRID, COLORS, PIXEL, BLOCK_HEALTH, MAX_BLOCK_HEALTH, PROTECTED, SHIELD } from './config.js';
import { snap } from './PixelArt.js';

// Health of a new bit. Deeper sectors have more and tougher protected bits.
function rollHealth(sector, random = Math.random) {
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
function readDigit(text, index, fallback) {
  const digit = text?.[index];
  if (digit === undefined) return fallback; // parseInt would read "undefined" as a number in base 36
  const value = parseInt(digit, 36);
  return Number.isNaN(value) ? fallback : value;
}

// The 512 active blocks of the current sector, placed by a visual pattern.
export class Grid {
  constructor() {
    this.cellWidth = GRID.blockWidth + GRID.gap;
    this.cellHeight = GRID.blockHeight + GRID.gap;
    this.width = GRID.columns * this.cellWidth - GRID.gap;
    this.height = GRID.rows * this.cellHeight - GRID.gap;
    this.left = snap((CANVAS.width - this.width) / 2);
    this.top = GRID.top;

    // Blocks are drawn on a hidden canvas and only redrawn after a change.
    this.cache = document.createElement('canvas');
    this.cacheScale = 1;
    this.dirty = true;

    this.patternIndex = 0;
    this.blocks = [];
    this.cells = Array.from({ length: GRID.columns * GRID.rows }, () => null);
    this.remaining = 0;
    this.shields = [];
    this.coverage = new Map();
    this.pinGeometry = {
      left: this.left,
      top: this.top,
      cellWidth: this.cellWidth,
      cellHeight: this.cellHeight,
      blockWidth: GRID.blockWidth,
      blockHeight: GRID.blockHeight,
    };
    this.generate(1);
  }

  // Fill the sector with new random bits and maybe one Shield.
  generate(sector, random = Math.random) {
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
        const value = random() < 0.5 ? 0 : 1;
        const block = new BitBlock(x, y, GRID.blockWidth, GRID.blockHeight, value, rollHealth(sector, random));
        this.blocks.push(block);
        this.cells[row * GRID.columns + column] = block;
      }
    }
    this.remaining = this.blocks.length;
    this.generateShields(sector, random);
    this.dirty = true;
  }

  generateShields(sector, random) {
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

  placeShield(random) {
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

  canPlaceShield(column, row, width, height) {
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

  overlapsShield(column, row, width, height) {
    return this.shields.some((shield) => (
      column < shield.column + shield.width &&
      column + width > shield.column &&
      row < shield.row + shield.height &&
      row + height > shield.row
    ));
  }

  rebuildCoverage() {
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

  isCovered(column, row) {
    return this.coverage.has(row * GRID.columns + column);
  }

  shieldAt(px, py) {
    const column = Math.floor((px - this.left) / this.cellWidth);
    const row = Math.floor((py - this.top) / this.cellHeight);
    if (column < 0 || column >= GRID.columns || row < 0 || row >= GRID.rows) return null;
    return this.coverage.get(row * GRID.columns + column) ?? null;
  }

  shieldRect(shield) {
    return {
      x: this.left + shield.column * this.cellWidth,
      y: this.top + shield.row * this.cellHeight,
      width: shield.width * this.cellWidth - GRID.gap,
      height: shield.height * this.cellHeight - GRID.gap,
    };
  }

  findShieldCollision(cx, cy, radius) {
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
  hitShield(shield, px, py) {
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
  serialize() {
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
  restore(bits, health, maxHealth, shields = null) {
    this.blocks.forEach((block, index) => {
      const destroyed = bits[index] === '.';
      block.value = bits[index] === '1' ? 1 : 0;
      block.maxHealth = Math.min(MAX_BLOCK_HEALTH, Math.max(BLOCK_HEALTH, readDigit(maxHealth, index, BLOCK_HEALTH)));
      const left = Math.min(block.maxHealth, Math.max(1, readDigit(health, index, block.maxHealth)));
      block.health = destroyed ? 0 : left;
    });
    this.shields = Array.isArray(shields) ? shields.map((data) => Shield.from(data)).filter(Boolean) : [];
    this.rebuildCoverage();
    this.remaining = this.blocks.filter((block) => block.alive).length;
    this.dirty = true;
  }

  get cleared() {
    return this.remaining === 0;
  }

  // The living block under a point, or null.
  blockAt(px, py) {
    const column = Math.floor((px - this.left) / this.cellWidth);
    const row = Math.floor((py - this.top) / this.cellHeight);
    if (column < 0 || column >= GRID.columns || row < 0 || row >= GRID.rows) return null;
    const block = this.cells[row * GRID.columns + column];
    return block && block.alive && block.contains(px, py) ? block : null;
  }

  // Living blocks around the cell under a point, following a click pattern.
  blocksInArea(px, py, pattern) {
    const column = Math.floor((px - this.left) / this.cellWidth);
    const row = Math.floor((py - this.top) / this.cellHeight);
    if (column < 0 || column >= GRID.columns || row < 0 || row >= GRID.rows) return [];

    const found = [];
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
  touches(block, cx, cy, radius) {
    const dx = cx - Math.max(block.x, Math.min(cx, block.x + block.width));
    const dy = cy - Math.max(block.y, Math.min(cy, block.y + block.height));
    return dx * dx + dy * dy < radius * radius;
  }

  // The living block that touches a circle, or null. Blocks in `skip` are ignored.
  // Only the nearby cells are checked, so this stays fast with many pulses.
  findCollision(cx, cy, radius, skip = null) {
    const firstColumn = Math.max(0, Math.floor((cx - radius - this.left) / this.cellWidth));
    const lastColumn = Math.min(GRID.columns - 1, Math.floor((cx + radius - this.left) / this.cellWidth));
    const firstRow = Math.max(0, Math.floor((cy - radius - this.top) / this.cellHeight));
    const lastRow = Math.min(GRID.rows - 1, Math.floor((cy + radius - this.top) / this.cellHeight));

    let closest = null;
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
  hit(block, amount) {
    const destroyed = block.damage(amount);
    if (destroyed) this.remaining--;
    this.dirty = true;
    return destroyed;
  }

  // Match the hidden canvas to the screen resolution, so text stays sharp.
  setScale(scale) {
    this.cacheScale = scale;
    this.cache.width = Math.round(CANVAS.width * scale);
    this.cache.height = Math.round(CANVAS.height * scale);
    this.dirty = true;
  }

  drawShields(ctx) {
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

  redrawCache() {
    const ctx = this.cache.getContext('2d');
    ctx.setTransform(this.cacheScale, 0, 0, this.cacheScale, 0, 0);
    ctx.clearRect(0, 0, CANVAS.width, CANVAS.height);
    for (const block of this.blocks) {
      if (block.alive) block.draw(ctx);
    }
    this.drawShields(ctx);
    this.dirty = false;
  }

  // highlighted: the blocks the next click would hit.
  draw(ctx, highlighted) {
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
