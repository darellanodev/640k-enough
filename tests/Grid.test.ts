import { beforeAll, describe, expect, it } from 'vitest';
import { Grid } from '../src/modes/classic/Grid.js';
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
  imageSmoothingEnabled = true;
  calls: FillCall[] = [];

  fillRect(x: number, y: number, width: number, height: number): void {
    this.calls.push({ x, y, width, height, color: this.fillStyle, alpha: this.globalAlpha });
  }

  clearRect(): void {}
  setTransform(): void {}
  drawImage(): void {}
}

const cacheContext = new FakeContext();
const mainContext = new FakeContext();

function asContext(fake: FakeContext): CanvasRenderingContext2D {
  return fake as unknown as CanvasRenderingContext2D;
}

// Only the hidden grid cache canvas is faked; drawing calls are recorded.
function makeCanvas(): HTMLCanvasElement {
  return {
    width: 0,
    height: 0,
    getContext: () => asContext(cacheContext),
  } as unknown as HTMLCanvasElement;
}

beforeAll(() => {
  globalThis.document = { createElement: () => makeCanvas() } as unknown as Document;
});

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

describe('Grid destroyed Bit outline', () => {
  it('draws an outline for a destroyed bit and leaves pattern holes empty', () => {
    const grid = new Grid();
    grid.generate(1, () => 0.5);
    const target = grid.blocks[0];
    if (!target) throw new Error('Expected an active bit');
    expect(grid.cells.some((cell) => cell === null)).toBe(true);
    expect(grid.hit(target, target.health)).toBe(true);

    cacheContext.calls = [];
    grid.draw(asContext(mainContext), []);

    const outlines = cacheContext.calls.filter(
      (call) => call.color === COLORS.border && call.alpha === 0.35,
    );
    expect(outlines).toEqual(outlineFor(target.x, target.y, target.width, target.height));
    expect(grid.remaining).toBe(grid.blocks.length - 1);
  });
});
