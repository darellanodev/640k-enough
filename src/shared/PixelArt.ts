import { PIXEL, COLORS } from './config.js';
import type { PulseType } from '../modes/classic/types.js';

// Small pixel art helpers shared by the canvas classes.

type ColorName = keyof typeof COLORS;

// Canvas 2D is always there in the browsers we support. Fail loudly if not.
export function get2d(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D is not available');
  return ctx;
}

// Each glyph is 3 x 5 art pixels, written row by row.
const GLYPHS: Record<string, string> = {
  0: '010101101101010',
  1: '010110010010111',
  2: '111001111100111',
  3: '111001111001111',
  4: '101101111001001',
  5: '111100111001111',
  6: '111100111101111',
  7: '111001001001001',
  8: '111101111101111',
  9: '111101111001111',
  '+': '000010111010000',
  // Letters used by the localized Cell code prefix (CELL / CELDA).
  C: '111100100100111',
  E: '111100110100111',
  L: '100100100100111',
  D: '110101101101110',
  A: '010101111101101',
  B: '111101111101111',
  ' ': '000000000000000',
};

// Move a position to the nearest art pixel.
export function snap(value: number): number {
  return Math.round(value / PIXEL) * PIXEL;
}

// Draw digits and "+" centered on a point, using the current fill color.
export function drawGlyphs(ctx: CanvasRenderingContext2D, text: string, centerX: number, centerY: number): void {
  const advance = 4 * PIXEL; // 3 pixels plus 1 of space
  let x = snap(centerX - (text.length * advance - PIXEL) / 2);
  const y = snap(centerY - (5 * PIXEL) / 2);

  for (const character of text) {
    const glyph = GLYPHS[character];
    for (let i = 0; i < glyph.length; i++) {
      if (glyph[i] === '1') ctx.fillRect(x + (i % 3) * PIXEL, y + Math.floor(i / 3) * PIXEL, PIXEL, PIXEL);
    }
    x += advance;
  }
}

// Draw one 3 x 5 glyph scaled to a pixel size, with its top-left corner at left, top.
export function drawScaledGlyph(ctx: CanvasRenderingContext2D, character: string, left: number, top: number, pixel: number): void {
  const glyph = GLYPHS[character];
  if (!glyph) return;
  for (let i = 0; i < glyph.length; i++) {
    if (glyph[i] === '1') ctx.fillRect(left + (i % 3) * pixel, top + Math.floor(i / 3) * pixel, pixel, pixel);
  }
}

// Each pulse type is drawn once and then copied. 'h' = light, 's' = shade.
const PULSE_SHAPES: Record<PulseType, string[]> = {
  normal: ['..xx..', '.hhxx.', 'xhxxxx', 'xxxxxs', '.xxss.', '..ss..'],
  explosive: ['..xx..', '.hxxx.', 'xxsshx', 'xxsshx', '.xxxs.', '..ss..'], // dark core
  piercing: ['..xx..', '.xhhx.', 'xhhhhx', 'xhhhhx', '.shhs.', '..ss..'], // bright core
};
const PULSE_COLORS: Record<PulseType, [ColorName, ColorName, ColorName]> = {
  normal: ['pulse', 'pulseLight', 'pulseShade'],
  explosive: ['explosive', 'explosiveLight', 'explosiveShade'],
  piercing: ['piercing', 'piercingLight', 'piercingShade'],
};

// A larger, heavier pulse used in the Cell tier.
const CELL_PULSE_SHAPE = [
  '..xxxxxx..',
  '.xhhhhxxx.',
  'xhhxxxxxxs',
  'xhxxxxxxxs',
  'xxxxxxxxxs',
  'xxxxxxxxss',
  '.xxxxxxss.',
  '..xxxxss..',
  '...xxss...',
  '....ss....',
];

export function createPulseSprite(type: PulseType): HTMLCanvasElement {
  const shape = PULSE_SHAPES[type];
  const [base, light, shade] = PULSE_COLORS[type].map((name) => COLORS[name]);
  const sprite = document.createElement('canvas');
  sprite.width = shape[0].length;
  sprite.height = shape.length;
  const ctx = get2d(sprite);
  const colors: Record<string, string> = { x: base, h: light, s: shade };

  shape.forEach((row, y) => {
    [...row].forEach((code, x) => {
      if (code === '.') return;
      ctx.fillStyle = colors[code];
      ctx.fillRect(x, y, 1, 1);
    });
  });
  return sprite;
}

const TIER_PULSE_SHAPES: Record<'cell' | 'chip' | 'bank', string[]> = {
  cell: CELL_PULSE_SHAPE,
  chip: [
    '..xxxxxx..',
    '.xhhhhxx..',
    'xhhxxxxxx.',
    'xhxxxxxxxs',
    'xxxxxxsxxs',
    'xxxxxxsxxs',
    'xxxxxxsxxs',
    '.xxxxxxxss',
    '..xxxxss..',
    '....ss....',
  ],
  bank: [
    '...xxxxxx...',
    '..xhhhhxx...',
    '.xhhxxxxxx..',
    'xhxxxxxxxss.',
    'xxxxxxxxxxxs',
    'xxxxxxxxxxxs',
    'xxxxxxxxxxss',
    '.xxxxxxxxss.',
    '..xxxxxxss..',
    '...xxxxss...',
    '....xxss....',
    '.....ss.....',
  ],
};
const TIER_PULSE_COLORS: Record<'cell' | 'chip' | 'bank', [ColorName, ColorName, ColorName]> = {
  cell: ['cellPulse', 'cellPulseLight', 'cellPulseShade'],
  chip: ['chipPulse', 'chipPulseLight', 'chipPulseShade'],
  bank: ['bankPulse', 'bankPulseLight', 'bankPulseShade'],
};

export function createTierPulseSprite(tier: 'cell' | 'chip' | 'bank'): HTMLCanvasElement {
  const shape = TIER_PULSE_SHAPES[tier];
  const [base, light, shade] = TIER_PULSE_COLORS[tier].map((name) => COLORS[name]);
  const sprite = document.createElement('canvas');
  sprite.width = shape[0].length;
  sprite.height = shape.length;
  const ctx = get2d(sprite);
  const colors: Record<string, string> = { x: base, h: light, s: shade };
  shape.forEach((row, y) => {
    [...row].forEach((code, x) => {
      if (code === '.') return;
      ctx.fillStyle = colors[code];
      ctx.fillRect(x, y, 1, 1);
    });
  });
  return sprite;
}

export function createCellPulseSprite(): HTMLCanvasElement {
  return createTierPulseSprite('cell');
}
