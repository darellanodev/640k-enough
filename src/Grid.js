import { BitBlock } from './BitBlock.js';
import { CANVAS, GRID, COLORS, PIXEL, BLOCK_HEALTH } from './config.js';
import { snap } from './PixelArt.js';

// The 512 blocks of the current sector.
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

    this.blocks = [];
    this.remaining = 0;
    this.generate();
  }

  // Fill the sector with new random bits.
  generate() {
    this.blocks = [];
    for (let row = 0; row < GRID.rows; row++) {
      for (let column = 0; column < GRID.columns; column++) {
        const x = this.left + column * this.cellWidth;
        const y = this.top + row * this.cellHeight;
        const value = Math.random() < 0.5 ? 0 : 1;
        this.blocks.push(new BitBlock(x, y, GRID.blockWidth, GRID.blockHeight, value));
      }
    }
    this.remaining = this.blocks.length;
    this.dirty = true;
  }

  // One character per bit: '0', '1', or '.' if destroyed.
  serialize() {
    return this.blocks.map((block) => (block.alive ? String(block.value) : '.')).join('');
  }

  restore(bits) {
    this.blocks.forEach((block, index) => {
      const destroyed = bits[index] === '.';
      block.value = bits[index] === '1' ? 1 : 0;
      block.health = destroyed ? 0 : BLOCK_HEALTH;
    });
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
    const block = this.blocks[row * GRID.columns + column];
    return block.alive && block.contains(px, py) ? block : null;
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
      const block = this.blocks[r * GRID.columns + c];
      if (block.alive) found.push(block);
    }
    return found;
  }

  // The living block that touches a circle, or null.
  // Only the nearby cells are checked, so this stays fast with many pulses.
  findCollision(cx, cy, radius) {
    const firstColumn = Math.max(0, Math.floor((cx - radius - this.left) / this.cellWidth));
    const lastColumn = Math.min(GRID.columns - 1, Math.floor((cx + radius - this.left) / this.cellWidth));
    const firstRow = Math.max(0, Math.floor((cy - radius - this.top) / this.cellHeight));
    const lastRow = Math.min(GRID.rows - 1, Math.floor((cy + radius - this.top) / this.cellHeight));

    let closest = null;
    let closestDistance = radius * radius;

    for (let row = firstRow; row <= lastRow; row++) {
      for (let column = firstColumn; column <= lastColumn; column++) {
        const block = this.blocks[row * GRID.columns + column];
        if (!block.alive) continue;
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
  hit(block, amount) {
    const destroyed = block.damage(amount);
    if (destroyed) {
      this.remaining--;
      this.dirty = true;
    }
    return destroyed;
  }

  // Match the hidden canvas to the screen resolution, so text stays sharp.
  setScale(scale) {
    this.cacheScale = scale;
    this.cache.width = Math.round(CANVAS.width * scale);
    this.cache.height = Math.round(CANVAS.height * scale);
    this.dirty = true;
  }

  redrawCache() {
    const ctx = this.cache.getContext('2d');
    ctx.setTransform(this.cacheScale, 0, 0, this.cacheScale, 0, 0);
    ctx.clearRect(0, 0, CANVAS.width, CANVAS.height);
    for (const block of this.blocks) {
      if (block.alive) block.draw(ctx);
    }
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
