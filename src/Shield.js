import { GRID, SHIELD } from './config.js';

// Perimeter pin cells, in clockwise order. Corners belong to the first side,
// so a width x height plate has 2w + 2h - 4 Pins.
export function pinOffsets(width, height) {
  const offsets = [];
  for (let column = 0; column < width; column += 1) {
    offsets.push({ column, row: 0 });
  }
  for (let row = 1; row < height - 1; row += 1) {
    offsets.push({ column: width - 1, row });
  }
  for (let column = width - 1; column >= 0; column -= 1) {
    offsets.push({ column, row: height - 1 });
  }
  for (let row = height - 2; row >= 1; row -= 1) {
    offsets.push({ column: 0, row });
  }
  return offsets;
}

export function pinCount(width, height) {
  return Math.max(0, 2 * width + 2 * height - 4);
}

export function pinCenter(shield, offset, geometry) {
  const { left, top, cellWidth, cellHeight, blockWidth, blockHeight } = geometry;
  return {
    x: left + (shield.column + offset.column) * cellWidth + blockWidth / 2,
    y: top + (shield.row + offset.row) * cellHeight + blockHeight / 2,
  };
}

export function isValidShieldData(data) {
  if (!data || typeof data !== 'object') return false;
  const { c, r, w, h, pins, state } = data;
  if (![c, r, w, h].every(Number.isInteger)) return false;
  if (w < SHIELD.minWidth || w > SHIELD.maxWidth) return false;
  if (h < SHIELD.minHeight || h > SHIELD.maxHeight) return false;
  if (c < SHIELD.margin || r < SHIELD.margin) return false;
  if (c + w > GRID.columns - SHIELD.margin) return false;
  if (r + h > GRID.rows - SHIELD.margin) return false;
  if (state !== 'active' && state !== 'loose') return false;
  if (typeof pins !== 'string' || pins.length !== pinCount(w, h)) return false;
  if (!/^[01]+$/.test(pins)) return false;
  if (state === 'loose' && pins.includes('1')) return false;
  return true;
}

export class Shield {
  constructor(column, row, width, height, pins = null, state = null) {
    this.column = column;
    this.row = row;
    this.width = width;
    this.height = height;
    this.offsets = pinOffsets(width, height);
    this.pins = this.offsets.map((_, index) => (pins ? pins[index] === '1' : true));
    this.state = state === 'loose' || this.pinsLeft === 0 ? 'loose' : 'active';
  }

  static from(data) {
    if (!isValidShieldData(data)) return null;
    return new Shield(data.c, data.r, data.w, data.h, data.pins, data.state);
  }

  get pinCount() {
    return this.pins.length;
  }

  get pinsLeft() {
    let left = 0;
    for (const present of this.pins) {
      if (present) left += 1;
    }
    return left;
  }

  get covering() {
    return this.state === 'active' || this.state === 'loose';
  }

  coversCell(column, row) {
    return (
      this.covering &&
      column >= this.column &&
      column < this.column + this.width &&
      row >= this.row &&
      row < this.row + this.height
    );
  }

  nearestPinIndex(px, py, geometry) {
    let best = -1;
    let bestDistance = Infinity;
    for (let index = 0; index < this.pins.length; index += 1) {
      if (!this.pins[index]) continue;
      const center = pinCenter(this, this.offsets[index], geometry);
      const dx = center.x - px;
      const dy = center.y - py;
      const distance = dx * dx + dy * dy;
      if (distance < bestDistance) {
        bestDistance = distance;
        best = index;
      }
    }
    return best;
  }

  knockNearestPin(px, py, geometry) {
    if (this.state !== 'active') return null;
    const index = this.nearestPinIndex(px, py, geometry);
    if (index < 0) return null;
    const center = pinCenter(this, this.offsets[index], geometry);
    this.pins[index] = false;
    const last = this.pinsLeft === 0;
    if (last) this.state = 'loose';
    return { index, x: center.x, y: center.y, last };
  }

  drop() {
    if (this.state !== 'loose') return false;
    this.state = 'dropping';
    return true;
  }

  serialize() {
    return {
      c: this.column,
      r: this.row,
      w: this.width,
      h: this.height,
      pins: this.pins.map((present) => (present ? '1' : '0')).join(''),
      state: this.state === 'loose' ? 'loose' : 'active',
    };
  }
}
