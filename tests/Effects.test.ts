import { describe, expect, it } from 'vitest';
import { Effects } from '../src/shared/Effects.js';
import { CHIP_TOAST } from '../src/modes/classic/config.js';

function activeConfetti(effects: Effects): number {
  return effects.confetti.filter((piece) => piece.life > 0).length;
}

describe('pixel confetti burst', () => {
  it('spawns one fan burst from the toast origin', () => {
    const effects = new Effects();

    effects.burstConfetti(100, 100);

    expect(activeConfetti(effects)).toBe(CHIP_TOAST.confettiPerBurst);
    for (const piece of effects.confetti) {
      if (piece.life <= 0) continue;
      expect(piece.life).toBe(CHIP_TOAST.confettiLife);
      expect(piece.vx).toBeGreaterThanOrEqual(0);
      expect(piece.vy).toBeGreaterThanOrEqual(0);
      expect(piece.color).toBeGreaterThanOrEqual(0);
      expect(piece.color).toBeLessThan(CHIP_TOAST.confettiColors.length);
    }
  });

  it('spawns along the toast bottom and right edges', () => {
    const effects = new Effects();

    effects.burstConfetti(300, 200, 200, 100);

    for (let i = 0; i < CHIP_TOAST.confettiPerBurst; i++) {
      const piece = effects.confetti[i];
      if (i % 2 === 0) {
        expect(piece.x).toBeGreaterThanOrEqual(100);
        expect(piece.x).toBeLessThanOrEqual(300);
        expect(piece.y).toBeGreaterThanOrEqual(200);
        expect(piece.y).toBeLessThanOrEqual(208);
      } else {
        expect(piece.x).toBeGreaterThanOrEqual(300);
        expect(piece.x).toBeLessThanOrEqual(308);
        expect(piece.y).toBeGreaterThanOrEqual(100);
        expect(piece.y).toBeLessThanOrEqual(200);
      }
    }
  });

  it('applies gravity and cleans up expired pieces', () => {
    const effects = new Effects();
    effects.burstConfetti(100, 100);
    const first = effects.confetti[0];
    const beforeX = first.x;
    const beforeY = first.y;
    const beforeVy = first.vy;

    effects.update(0.1);

    expect(first.vy).toBeGreaterThan(beforeVy);
    expect(first.x).toBeGreaterThan(beforeX);
    expect(first.y).toBeGreaterThan(beforeY);

    effects.update(CHIP_TOAST.confettiLife + 0.1);

    expect(activeConfetti(effects)).toBe(0);
  });

  it('reuses its fixed pool without growing', () => {
    const effects = new Effects();

    effects.burstConfetti(100, 100);
    effects.burstConfetti(100, 100);
    effects.burstConfetti(100, 100);

    expect(effects.confetti).toHaveLength(CHIP_TOAST.maxConfetti);
    expect(activeConfetti(effects)).toBe(CHIP_TOAST.maxConfetti);
  });

  it('clears every piece when the run restarts', () => {
    const effects = new Effects();
    effects.burstConfetti(100, 100);

    effects.clear();

    expect(activeConfetti(effects)).toBe(0);
  });

  it('draws hard snapped squares using the configured palette', () => {
    const effects = new Effects();
    effects.burstConfetti(100, 100);
    const rects: number[][] = [];
    const colors: string[] = [];
    let fillStyle = '';
    const ctx = {
      get fillStyle(): string {
        return fillStyle;
      },
      set fillStyle(value: string) {
        fillStyle = value;
        colors.push(value);
      },
      fillRect: (...values: number[]) => {
        rects.push(values);
      },
      save: () => {},
      restore: () => {},
      translate: () => {},
      rotate: () => {},
      fillText: () => {},
      globalAlpha: 1,
    } as unknown as CanvasRenderingContext2D;

    effects.draw(ctx);

    expect(rects).toHaveLength(CHIP_TOAST.confettiPerBurst);
    for (const rect of rects) {
      expect(rect[2]).toBe(CHIP_TOAST.confettiSize);
      expect(rect[3]).toBe(CHIP_TOAST.confettiSize);
    }
    for (const color of CHIP_TOAST.confettiColors) {
      expect(colors).toContain(color);
    }
  });
});
