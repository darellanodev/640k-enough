import { GRID, SHIELD } from './config.js';
import type { Point } from './types.js';

// 'dropping' only exists while a plate falls; it is never saved.
export type ShieldState = 'active' | 'loose' | 'dropping';

// A Pin position, as cells from the plate's top-left corner.
export interface PinOffset {
  column: number;
  row: number;
}

// Where the Grid sits on the canvas. Needed to find the center of a Pin.
export interface PinGeometry {
  left: number;
  top: number;
  cellWidth: number;
  cellHeight: number;
  blockWidth: number;
  blockHeight: number;
}

// The saved form of a Shield (save format 4 and later).
export interface ShieldData {
  c: number;
  r: number;
  w: number;
  h: number;
  pins: string; // one '1' (present) or '0' (gone) per Pin
  state: 'active' | 'loose';
}

// What knocking off a Pin reports: which Pin, where it was, and if it was the last.
export interface KnockedPin extends Point {
  index: number;
  last: boolean;
}

// Perimeter pin cells, in clockwise order. Corners belong to the first side,
// so a width x height plate has 2w + 2h - 4 Pins.
export function pinOffsets(width: number, height: number): PinOffset[] {
  if (width <= 1 && height <= 1) return [{ column: 0, row: 0 }];
  if (width === 1) return [{ column: 0, row: 0 }, { column: 0, row: height - 1 }];
  if (height === 1) return [{ column: 0, row: 0 }, { column: width - 1, row: 0 }];
  const offsets: PinOffset[] = [];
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

export function pinCount(width: number, height: number): number {
  if (width <= 1 && height <= 1) return 1;
  return Math.max(0, 2 * width + 2 * height - 4);
}

export function pinCenter(shield: Shield, offset: PinOffset, geometry: PinGeometry): Point {
  const { left, top, cellWidth, cellHeight, blockWidth, blockHeight } = geometry;
  return {
    x: left + (shield.column + offset.column) * cellWidth + blockWidth / 2,
    y: top + (shield.row + offset.row) * cellHeight + blockHeight / 2,
  };
}

function isInteger(value: unknown): value is number {
  return Number.isInteger(value);
}

export function isValidShieldData(data: unknown): data is ShieldData {
  if (!data || typeof data !== 'object') return false;
  const { c, r, w, h, pins, state } = data as Partial<Record<keyof ShieldData, unknown>>;
  if (!isInteger(c) || !isInteger(r) || !isInteger(w) || !isInteger(h)) return false;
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
  column: number;
  row: number;
  width: number;
  height: number;
  offsets: PinOffset[];
  pins: boolean[]; // true while the Pin is still on the plate
  state: ShieldState;

  constructor(column: number, row: number, width: number, height: number, pins: string | null = null, state: ShieldState | null = null) {
    this.column = column;
    this.row = row;
    this.width = width;
    this.height = height;
    this.offsets = pinOffsets(width, height);
    this.pins = this.offsets.map((_, index) => (pins ? pins[index] === '1' : true));
    this.state = state === 'loose' || this.pinsLeft === 0 ? 'loose' : 'active';
  }

  static from(data: unknown): Shield | null {
    if (!isValidShieldData(data)) return null;
    return new Shield(data.c, data.r, data.w, data.h, data.pins, data.state);
  }

  get pinCount(): number {
    return this.pins.length;
  }

  get pinsLeft(): number {
    let left = 0;
    for (const present of this.pins) {
      if (present) left += 1;
    }
    return left;
  }

  get covering(): boolean {
    return this.state === 'active' || this.state === 'loose';
  }

  coversCell(column: number, row: number): boolean {
    return (
      this.covering &&
      column >= this.column &&
      column < this.column + this.width &&
      row >= this.row &&
      row < this.row + this.height
    );
  }

  nearestPinIndex(px: number, py: number, geometry: PinGeometry): number {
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

  knockNearestPin(px: number, py: number, geometry: PinGeometry): KnockedPin | null {
    if (this.state !== 'active') return null;
    const index = this.nearestPinIndex(px, py, geometry);
    if (index < 0) return null;
    const center = pinCenter(this, this.offsets[index], geometry);
    this.pins[index] = false;
    const last = this.pinsLeft === 0;
    if (last) this.state = 'loose';
    return { index, x: center.x, y: center.y, last };
  }

  drop(): boolean {
    if (this.state !== 'loose') return false;
    this.state = 'dropping';
    return true;
  }

  serialize(): ShieldData {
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
