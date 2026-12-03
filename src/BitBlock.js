import { COLORS, PIXEL, REWARD, BLOCK_HEALTH } from './config.js';
import { drawGlyphs } from './PixelArt.js';

// One bit of memory: a rectangle that shows 0 or 1.
export class BitBlock {
  constructor(x, y, width, height, value, health = BLOCK_HEALTH) {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    this.value = value; // 0 or 1
    this.maxHealth = health;
    this.health = health;
  }

  get alive() {
    return this.health > 0;
  }

  // Protected bits take several hits.
  get armored() {
    return this.maxHealth > 1;
  }

  // Tougher bits pay more.
  get reward() {
    return (this.value === 1 ? REWARD.one : REWARD.zero) * this.maxHealth;
  }

  // Returns true only when this hit destroys the block.
  damage(amount) {
    if (!this.alive) return false;
    this.health -= amount;
    return !this.alive;
  }

  contains(px, py) {
    return px >= this.x && px < this.x + this.width && py >= this.y && py < this.y + this.height;
  }

  // A raised pixel tile: light on top and left, shade on bottom and right.
  // Protected bits get a steel frame and one pip for each hit left.
  draw(ctx) {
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

  drawPips(ctx) {
    const step = PIXEL * 2;
    const total = this.health * step - PIXEL;
    const left = this.x + Math.round((this.width - total) / step) * PIXEL;
    ctx.fillStyle = COLORS.armorPip;
    for (let i = 0; i < this.health; i++) {
      ctx.fillRect(left + i * step, this.y + this.height - PIXEL * 4, PIXEL, PIXEL);
    }
  }
}
