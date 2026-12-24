import { describe, expect, it } from 'vitest';
import { BitBlock } from '../src/modes/classic/BitBlock.js';
import { COLORS, PIXEL } from '../src/modes/classic/config.js';

interface FillCall {
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
  alpha: number;
}

class FakeContext {
  globalAlpha = 1;
  fillStyle = '';
  calls: FillCall[] = [];

  fillRect(x: number, y: number, width: number, height: number): void {
    this.calls.push({ x, y, width, height, color: this.fillStyle, alpha: this.globalAlpha });
  }
}

// Only canvas drawing calls are faked; the test checks what the bit paints.
function asContext(fake: FakeContext): CanvasRenderingContext2D {
  return fake as unknown as CanvasRenderingContext2D;
}

function outlineFor(x: number, y: number, width: number, height: number): FillCall[] {
  const innerWidth = width - PIXEL * 2;
  const sideHeight = height - PIXEL * 4;
  return [
    { x: x + PIXEL, y: y + PIXEL, width: innerWidth, height: PIXEL, color: COLORS.border, alpha: 0.35 },
    { x: x + PIXEL, y: y + height - PIXEL * 2, width: innerWidth, height: PIXEL, color: COLORS.border, alpha: 0.35 },
    { x: x + PIXEL, y: y + PIXEL * 2, width: PIXEL, height: sideHeight, color: COLORS.border, alpha: 0.35 },
    { x: x + width - PIXEL * 2, y: y + PIXEL * 2, width: PIXEL, height: sideHeight, color: COLORS.border, alpha: 0.35 },
  ];
}

describe('BitBlock.drawEmpty', () => {
  it('draws only the faint inset border using the border token', () => {
    const ctx = new FakeContext();
    const block = new BitBlock(10, 20, 26, 18, 1);

    block.drawEmpty(asContext(ctx));

    expect(ctx.calls).toEqual(outlineFor(10, 20, 26, 18));
  });

  it('restores the canvas alpha before returning', () => {
    const ctx = new FakeContext();
    ctx.globalAlpha = 0.42;

    new BitBlock(10, 20, 26, 18, 0).drawEmpty(asContext(ctx));

    expect(ctx.globalAlpha).toBe(0.42);
  });

  it('draws the same outline for a destroyed protected bit', () => {
    const normal = new FakeContext();
    const protectedCtx = new FakeContext();
    const normalBlock = new BitBlock(10, 20, 26, 18, 1);
    const protectedBlock = new BitBlock(10, 20, 26, 18, 1, 3);
    normalBlock.damage(1);
    protectedBlock.damage(3);

    normalBlock.drawEmpty(asContext(normal));
    protectedBlock.drawEmpty(asContext(protectedCtx));

    expect(normalBlock.alive).toBe(false);
    expect(protectedBlock.alive).toBe(false);
    expect(protectedCtx.calls).toEqual(normal.calls);
  });
});
