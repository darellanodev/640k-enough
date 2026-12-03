import { PIXEL, COLORS } from './config.js';

// Small pixel art helpers shared by the canvas classes.

// Each glyph is 3 x 5 art pixels, written row by row.
const GLYPHS = {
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
};

// Move a position to the nearest art pixel.
export function snap(value) {
  return Math.round(value / PIXEL) * PIXEL;
}

// Draw digits and "+" centered on a point, using the current fill color.
export function drawGlyphs(ctx, text, centerX, centerY) {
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

// The pulse is drawn once and then copied. 'h' = light, 's' = shade.
const PULSE_SHAPE = ['..xx..', '.hhxx.', 'xhxxxx', 'xxxxxs', '.xxss.', '..ss..'];

export function createPulseSprite() {
  const sprite = document.createElement('canvas');
  sprite.width = PULSE_SHAPE[0].length;
  sprite.height = PULSE_SHAPE.length;
  const ctx = sprite.getContext('2d');
  const colors = { x: COLORS.pulse, h: COLORS.pulseLight, s: COLORS.pulseShade };

  PULSE_SHAPE.forEach((row, y) => {
    [...row].forEach((code, x) => {
      if (code === '.') return;
      ctx.fillStyle = colors[code];
      ctx.fillRect(x, y, 1, 1);
    });
  });
  return sprite;
}
