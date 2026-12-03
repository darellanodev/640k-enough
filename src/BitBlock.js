import { COLORS, PIXEL, REWARD, BLOCK_HEALTH } from './config.js';
import { drawGlyphs } from './PixelArt.js';

// One bit of memory: a rectangle that shows 0 or 1.
export class BitBlock {
  constructor(x, y, width, height, value) {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    this.value = value; // 0 or 1
    this.health = BLOCK_HEALTH;
  }

  get alive() {
    return this.health > 0;
  }

  get reward() {
    return this.value === 1 ? REWARD.one : REWARD.zero;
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
  draw(ctx) {
    const isOne = this.value === 1;
    const { x, y, width, height } = this;
    ctx.fillStyle = isOne ? COLORS.oneBlock : COLORS.zeroBlock;
    ctx.fillRect(x, y, width, height);
    ctx.fillStyle = isOne ? COLORS.oneLight : COLORS.zeroLight;
    ctx.fillRect(x, y, width, PIXEL);
    ctx.fillRect(x, y, PIXEL, height);
    ctx.fillStyle = isOne ? COLORS.oneShade : COLORS.zeroShade;
    ctx.fillRect(x + PIXEL, y + height - PIXEL, width - PIXEL, PIXEL);
    ctx.fillRect(x + width - PIXEL, y + PIXEL, PIXEL, height - PIXEL);
    ctx.fillStyle = isOne ? COLORS.oneText : COLORS.zeroText;
    drawGlyphs(ctx, String(this.value), x + width / 2, y + height / 2);
  }
}
