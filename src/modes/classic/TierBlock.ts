import { COLORS, PIXEL, UNIT_SEGMENTS } from './config.js';
import { drawGlyphs, snap } from '../../shared/PixelArt.js';
import type { UnitSaveData } from './types.js';

// One unit of a tier board: a Cell (4 x 4), a Chip (8 x 8) or a Bank (5 x 2).
// Its health and reward are the real sums of the bits below it.
export class TierBlock {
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
  segmented: boolean;
  paidQuarters = 0;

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
    pattern: readonly string[] = [],
    segmented = false,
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
    this.segmented = segmented;
  }

  get alive(): boolean {
    return this.health > 0;
  }

  // Quarters already emptied, derived from current health so saves stay in sync.
  get emptiedQuarters(): number {
    if (!this.segmented || this.maxHealth <= 0) return 0;
    const emptied = Math.floor(((this.maxHealth - this.health) * UNIT_SEGMENTS) / this.maxHealth);
    return Math.max(0, Math.min(UNIT_SEGMENTS, emptied));
  }

  syncPaidQuarters(): void {
    this.paidQuarters = this.emptiedQuarters;
  }

  // Returns true only when this hit destroys the unit.
  damage(amount: number): boolean {
    if (!this.alive) return false;
    this.health = Math.max(0, this.health - amount);
    return this.health === 0;
  }

  contains(px: number, py: number): boolean {
    return px >= this.x && px < this.x + this.width && py >= this.y && py < this.y + this.height;
  }

  serialize(): UnitSaveData {
    return {
      offset: this.offset,
      activeBits: this.activeBits,
      health: this.health,
      maxHealth: this.maxHealth,
      reward: this.reward,
    };
  }

  private code(prefix: string): string {
    const number = this.offset < 10 ? `0${this.offset}` : `${this.offset}`;
    return prefix === 'CELL' ? `${prefix} ${number}` : `${prefix}${number}`;
  }

  draw(ctx: CanvasRenderingContext2D, prefix: string): void {
    const x = snap(this.x);
    const y = snap(this.y);
    const { width, height } = this;
    const code = this.code(prefix);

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

    if (this.pattern.length > 0) {
      this.drawPattern(ctx, x, y, stateColor);
    } else {
      this.drawUnitMark(ctx, x, y, width, height, stateColor);
    }

    const inset = PIXEL * 6;
    const barX = snap(x + inset);
    const barW = width - inset * 2;
    const barY = snap(y + height - PIXEL * 8);
    const barH = PIXEL * 3;
    if (this.segmented) {
      this.drawSegmentBar(ctx, barX, barY, barW, barH, ratio, stateColor);
      return;
    }
    ctx.fillStyle = COLORS.zeroShade;
    ctx.fillRect(barX, barY, barW, barH);
    ctx.fillStyle = stateColor;
    ctx.fillRect(barX, barY, snap(barW * ratio), barH);
    ctx.fillStyle = COLORS.border;
    ctx.fillRect(barX, barY, barW, PIXEL);
    ctx.fillRect(barX, barY + barH - PIXEL, barW, PIXEL);
  }

  private drawSegmentBar(
    ctx: CanvasRenderingContext2D,
    barX: number,
    barY: number,
    barW: number,
    barH: number,
    ratio: number,
    color: string,
  ): void {
    const gap = PIXEL;
    const usable = barW - gap * (UNIT_SEGMENTS - 1);
    const segW = Math.max(PIXEL, Math.floor(usable / UNIT_SEGMENTS / PIXEL) * PIXEL);
    const totalW = segW * UNIT_SEGMENTS + gap * (UNIT_SEGMENTS - 1);
    let x = snap(barX + (barW - totalW) / 2);
    for (let index = 0; index < UNIT_SEGMENTS; index += 1) {
      const fill = Math.max(0, Math.min(1, ratio * UNIT_SEGMENTS - index));
      ctx.fillStyle = COLORS.zeroShade;
      ctx.fillRect(x, barY, segW, barH);
      if (fill > 0) {
        ctx.fillStyle = color;
        ctx.fillRect(x, barY, snap(segW * fill), barH);
      }
      ctx.fillStyle = COLORS.border;
      ctx.fillRect(x, barY, segW, PIXEL);
      ctx.fillRect(x, barY + barH - PIXEL, segW, PIXEL);
      x += segW + gap;
    }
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

  // Simple pixel block for Chip and Bank units that have no bit pattern.
  private drawUnitMark(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    width: number,
    height: number,
    color: string,
  ): void {
    const insetX = snap(Math.max(PIXEL * 6, width * 0.22));
    const insetY = snap(PIXEL * 14);
    const markW = width - insetX * 2;
    const markH = Math.max(PIXEL * 4, snap(height - insetY - PIXEL * 12));
    if (markW <= 0 || markH <= 0) return;
    ctx.fillStyle = color;
    ctx.fillRect(snap(x + insetX), snap(y + insetY), PIXEL, markH);
    ctx.fillRect(snap(x + width - insetX - PIXEL), snap(y + insetY), PIXEL, markH);
    ctx.fillRect(snap(x + insetX), snap(y + insetY), markW, PIXEL);
    ctx.fillRect(snap(x + insetX), snap(y + insetY + markH - PIXEL), markW, PIXEL);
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
