import { COLORS, PIXEL } from './config.js';
import { drawGlyphs, snap } from './PixelArt.js';
import type { CellSaveData } from './types.js';

// One Cell of the 4 x 4 Chip board. Its health and reward are the real sums
// of the 512 bits of its sector index.
export class CellBlock {
  offset: number;
  sector: number;
  x: number;
  y: number;
  width: number;
  height: number;
  activeBits: number;
  maxHealth: number;
  health: number;
  reward: number;
  pattern: readonly string[];
  rewarded = false;

  constructor(
    offset: number,
    sector: number,
    x: number,
    y: number,
    width: number,
    height: number,
    activeBits: number,
    maxHealth: number,
    reward: number,
    pattern: readonly string[],
  ) {
    this.offset = offset;
    this.sector = sector;
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    this.activeBits = activeBits;
    this.maxHealth = maxHealth;
    this.health = maxHealth;
    this.reward = reward;
    this.pattern = pattern;
  }

  get alive(): boolean {
    return this.health > 0;
  }

  // Returns true only when this hit destroys the Cell.
  damage(amount: number): boolean {
    if (!this.alive) return false;
    this.health = Math.max(0, this.health - amount);
    return this.health === 0;
  }

  contains(px: number, py: number): boolean {
    return px >= this.x && px < this.x + this.width && py >= this.y && py < this.y + this.height;
  }

  serialize(): CellSaveData {
    return {
      offset: this.offset,
      activeBits: this.activeBits,
      health: this.health,
      maxHealth: this.maxHealth,
      reward: this.reward,
    };
  }

  draw(ctx: CanvasRenderingContext2D, prefix: string): void {
    const x = snap(this.x);
    const y = snap(this.y);
    const { width, height } = this;
    const code = `${prefix} ${this.offset < 10 ? '0' : ''}${this.offset}`;

    if (!this.alive) {
      ctx.fillStyle = COLORS.backgroundDot;
      ctx.fillRect(x, y, width, height);
      this.drawFrame(ctx, x, y, COLORS.border, COLORS.border);
      ctx.fillStyle = COLORS.zeroText;
      drawGlyphs(ctx, code, x + width / 2, y + PIXEL * 7);
      return;
    }

    const ratio = Math.max(0, Math.min(1, this.health / this.maxHealth));
    const stateColor = ratio > 0.5 ? COLORS.oneBlock : ratio > 0.25 ? COLORS.pulse : COLORS.explosive;
    ctx.fillStyle = COLORS.zeroBlock;
    ctx.fillRect(x, y, width, height);
    this.drawFrame(ctx, x, y, COLORS.zeroLight, COLORS.zeroShade);

    ctx.fillStyle = COLORS.number;
    drawGlyphs(ctx, code, x + width / 2, y + PIXEL * 8);

    this.drawPattern(ctx, x, y, stateColor);

    const inset = PIXEL * 6;
    const barX = snap(x + inset);
    const barW = width - inset * 2;
    const barY = snap(y + height - PIXEL * 8);
    const barH = PIXEL * 3;
    ctx.fillStyle = COLORS.zeroShade;
    ctx.fillRect(barX, barY, barW, barH);
    ctx.fillStyle = stateColor;
    ctx.fillRect(barX, barY, snap(barW * ratio), barH);
    ctx.fillStyle = COLORS.border;
    ctx.fillRect(barX, barY, barW, PIXEL);
    ctx.fillRect(barX, barY + barH - PIXEL, barW, PIXEL);
  }

  private drawFrame(ctx: CanvasRenderingContext2D, x: number, y: number, light: string, shade: string): void {
    const { width, height } = this;
    ctx.fillStyle = light;
    ctx.fillRect(x, y, width, PIXEL);
    ctx.fillRect(x, y, PIXEL, height);
    ctx.fillStyle = shade;
    ctx.fillRect(x + PIXEL, y + height - PIXEL, width - PIXEL, PIXEL);
    ctx.fillRect(x + width - PIXEL, y + PIXEL, PIXEL, height - PIXEL);
  }

  private drawPattern(ctx: CanvasRenderingContext2D, x: number, y: number, color: string): void {
    const rows = this.pattern;
    if (rows.length === 0) return;
    const artW = 32 * PIXEL;
    const artH = rows.length * PIXEL;
    const startX = snap(x + (this.width - artW) / 2);
    const startY = snap(y + (this.height - artH) / 2 + PIXEL);
    ctx.fillStyle = color;
    for (let r = 0; r < rows.length; r += 1) {
      const line = rows[r];
      for (let c = 0; c < line.length && c < 32; c += 1) {
        if (line[c] === '#') ctx.fillRect(startX + c * PIXEL, startY + r * PIXEL, PIXEL, PIXEL);
      }
    }
  }
}
