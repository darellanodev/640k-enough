import { COLORS, PIXEL, REWARD, BLOCK_HEALTH } from './config.js';
import { drawGlyphs } from '../../shared/PixelArt.js';
import type { BitValue } from './types.js';

const EMPTY_OUTLINE_ALPHA = 0.35;

// One bit of memory: a rectangle that shows 0 or 1.
export class BitBlock {
  x: number;
  y: number;
  width: number;
  height: number;
  value: BitValue;
  maxHealth: number;
  health: number;

  constructor(x: number, y: number, width: number, height: number, value: BitValue, health = BLOCK_HEALTH) {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    this.value = value;
    this.maxHealth = health;
    this.health = health;
  }

  get alive(): boolean {
    return this.health > 0;
  }

  // Protected bits take several hits.
  get armored(): boolean {
    return this.maxHealth > 1;
  }

  // Tougher bits pay more.
  get reward(): number {
    return (this.value === 1 ? REWARD.one : REWARD.zero) * this.maxHealth;
  }

  // Returns true only when this hit destroys the block.
  damage(amount: number): boolean {
    if (!this.alive) return false;
    this.health -= amount;
    return !this.alive;
  }

  contains(px: number, py: number): boolean {
    return px >= this.x && px < this.x + this.width && py >= this.y && py < this.y + this.height;
  }

  // A raised pixel tile: light on top and left, shade on bottom and right.
  // Protected bits get a steel frame and one pip for each hit left.
  draw(ctx: CanvasRenderingContext2D): void {
    const isOne = this.value === 1;
    const steel = this.armored;
    const { x, y, width, height } = this;
    ctx.fillStyle = isOne ? COLORS.oneBlock : COLORS.zeroBlock;
    ctx.fillRect(x, y, width, height);
    ctx.fillStyle = steel ? COLORS.armorLight : isOne ? COLORS.oneLight : COLORS.zeroLight;
    ctx.fillRect(x, y, width, PIXEL);
    ctx.fillRect(x, y, PIXEL, height);
    ctx.fillStyle = steel ? COLORS.armorShade : isOne ? COLORS.oneShade : COLORS.zeroShade;
    ctx.fillRect(x + PIXEL, y + height - PIXEL, width - PIXEL, PIXEL);
    ctx.fillRect(x + width - PIXEL, y + PIXEL, PIXEL, height - PIXEL);
    ctx.fillStyle = isOne ? COLORS.oneText : COLORS.zeroText;
    // The digit moves up one art pixel to make room for the pips.
    drawGlyphs(ctx, String(this.value), x + width / 2, y + height / 2 - (steel ? PIXEL : 0));
    if (steel) this.drawPips(ctx);
  }

  // A destroyed bit keeps a faint inner outline so cleared memory stays visible.
  drawEmpty(ctx: CanvasRenderingContext2D): void {
    const { x, y, width, height } = this;
    const innerWidth = width - PIXEL * 2;
    const sideHeight = height - PIXEL * 4;
    const previousAlpha = ctx.globalAlpha;
    ctx.globalAlpha = EMPTY_OUTLINE_ALPHA;
    ctx.fillStyle = COLORS.border;
    ctx.fillRect(x + PIXEL, y + PIXEL, innerWidth, PIXEL);
    ctx.fillRect(x + PIXEL, y + height - PIXEL * 2, innerWidth, PIXEL);
    ctx.fillRect(x + PIXEL, y + PIXEL * 2, PIXEL, sideHeight);
    ctx.fillRect(x + width - PIXEL * 2, y + PIXEL * 2, PIXEL, sideHeight);
    ctx.globalAlpha = previousAlpha;
  }

  drawPips(ctx: CanvasRenderingContext2D): void {
    const step = PIXEL * 2;
    const total = this.health * step - PIXEL;
    const left = this.x + Math.round((this.width - total) / step) * PIXEL;
    ctx.fillStyle = COLORS.armorPip;
    for (let i = 0; i < this.health; i++) {
      ctx.fillRect(left + i * step, this.y + this.height - PIXEL * 4, PIXEL, PIXEL);
    }
  }
}
