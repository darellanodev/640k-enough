import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  ACHIEVEMENTS,
  BANK_ARCHITECTURE,
  BITS_PER_SECTOR,
  BLOCK_HEALTH,
  CANVAS,
  CELL_ARCHITECTURE,
  CHIP_ARCHITECTURE,
  CLICK_ARCHITECTURE_FACTOR,
  CLICK_DAMAGE,
  CLICK_PATTERNS,
  DAMAGE_PER_LEVEL,
  GRID,
  INITIAL_STATE,
  MAP,
  MAX_DELTA_TIME,
  PIXEL,
  PRESTIGE,
  PROTECTED,
  PULSE,
  RADIUS_PER_LEVEL,
  REWARD,
  SHIELD,
  SPEED_PER_LEVEL,
  SQUARE,
  TIER_ARCHITECTURES,
  TOTAL_BITS,
  TOTAL_SECTORS,
  UPGRADES,
  SIZE_DAMAGE_PER_LEVEL,
  UNIT_SEGMENTS,
  getBitPulseCap,
} from '../src/config.ts';
import type { ArchitectureTier, Offset, Upgrade, UpgradeId } from '../src/config.ts';

interface PatternEntry {
  rows: string[];
}

const patternsPath = resolve(import.meta.dirname, '../src/data/patterns.json');
const patterns = JSON.parse(readFileSync(patternsPath, 'utf8')) as PatternEntry[];

// Deterministic PRNG (Mulberry32)
function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function snap(value: number): number {
  return Math.round(value / PIXEL) * PIXEL;
}

function rollHealth(sector: number, random: () => number): number {
  if (sector < PROTECTED.firstSector) return BLOCK_HEALTH;
  const chance = Math.min(
    PROTECTED.maxChance,
    PROTECTED.baseChance + (sector - PROTECTED.firstSector) * PROTECTED.chancePerSector,
  );
  if (random() >= chance) return BLOCK_HEALTH;
  let health = BLOCK_HEALTH;
  for (const [firstSector, tierHealth] of PROTECTED.healthTiers) {
    if (sector >= firstSector) health = tierHealth;
  }
  return health;
}

interface PinOffset {
  column: number;
  row: number;
}

function pinOffsets(width: number, height: number): PinOffset[] {
  if (width <= 1 && height <= 1) return [{ column: 0, row: 0 }];
  if (width === 1) return [{ column: 0, row: 0 }, { column: 0, row: height - 1 }];
  if (height === 1) return [{ column: 0, row: 0 }, { column: width - 1, row: 0 }];
  const offsets: PinOffset[] = [];
  for (let c = 0; c < width; c++) offsets.push({ column: c, row: 0 });
  for (let r = 1; r < height - 1; r++) offsets.push({ column: width - 1, row: r });
  for (let c = width - 1; c >= 0; c--) offsets.push({ column: c, row: height - 1 });
  for (let r = height - 2; r >= 1; r--) offsets.push({ column: 0, row: r });
  return offsets;
}

interface PinGeometry {
  left: number;
  top: number;
  cellWidth: number;
  cellHeight: number;
  blockWidth: number;
  blockHeight: number;
}

class SimShield {
  column: number;
  row: number;
  width: number;
  height: number;
  offsets: PinOffset[];
  pins: boolean[];
  state: 'active' | 'loose' | 'dropping' = 'active';

  constructor(column: number, row: number, width: number, height: number) {
    this.column = column;
    this.row = row;
    this.width = width;
    this.height = height;
    this.offsets = pinOffsets(width, height);
    this.pins = this.offsets.map(() => true);
  }

  get covering(): boolean {
    return this.state === 'active' || this.state === 'loose';
  }

  get pinsLeft(): number {
    let left = 0;
    for (const p of this.pins) if (p) left++;
    return left;
  }

  hit(px: number, py: number, geometry: PinGeometry): 'pin' | 'drop' | null {
    if (this.state === 'loose') {
      this.state = 'dropping';
      return 'drop';
    }
    if (this.state !== 'active') return null;
    let best = -1;
    let bestDist = Infinity;
    for (let i = 0; i < this.pins.length; i++) {
      if (!this.pins[i]) continue;
      const off = this.offsets[i];
      const cx = geometry.left + (this.column + off.column) * geometry.cellWidth + geometry.blockWidth / 2;
      const cy = geometry.top + (this.row + off.row) * geometry.cellHeight + geometry.blockHeight / 2;
      const dx = cx - px;
      const dy = cy - py;
      const d = dx * dx + dy * dy;
      if (d < bestDist) {
        bestDist = d;
        best = i;
      }
    }
    if (best < 0) return null;
    this.pins[best] = false;
    if (this.pinsLeft === 0) this.state = 'loose';
    return 'pin';
  }
}

class SimBitBlock {
  x: number;
  y: number;
  width: number;
  height: number;
  value: 0 | 1;
  maxHealth: number;
  health: number;

  constructor(x: number, y: number, width: number, height: number, value: 0 | 1, health: number) {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    this.value = value;
    this.maxHealth = health;
    this.health = health;
  }

  get alive(): boolean {
    return this.health > 0;
  }

  get reward(): number {
    return (this.value === 1 ? REWARD.one : REWARD.zero) * this.maxHealth;
  }
}

class SimGrid {
  cellWidth = GRID.blockWidth + GRID.gap;
  cellHeight = GRID.blockHeight + GRID.gap;
  width = GRID.columns * this.cellWidth - GRID.gap;
  height = GRID.rows * this.cellHeight - GRID.gap;
  left = snap((CANVAS.width - this.width) / 2);
  top = GRID.top;

  blocks: SimBitBlock[] = [];
  cells: (SimBitBlock | null)[] = [];
  remaining = 0;
  shields: SimShield[] = [];
  coverage = new Map<number, SimShield>();
  pinGeometry: PinGeometry = {
    left: this.left,
    top: this.top,
    cellWidth: this.cellWidth,
    cellHeight: this.cellHeight,
    blockWidth: GRID.blockWidth,
    blockHeight: GRID.blockHeight,
  };

  generate(sector: number, random: () => number): void {
    const patternIndex = (sector - 1) % patterns.length;
    const rows = patterns[patternIndex]?.rows ?? [];
    this.blocks = [];
    this.cells = new Array<SimBitBlock | null>(GRID.columns * GRID.rows).fill(null);

    for (let row = 0; row < GRID.rows; row++) {
      const line = rows[row] ?? '';
      for (let col = 0; col < GRID.columns; col++) {
        if (line[col] !== '#') continue;
        const x = this.left + col * this.cellWidth;
        const y = this.top + row * this.cellHeight;
        const value: 0 | 1 = random() < 0.5 ? 0 : 1;
        const block = new SimBitBlock(x, y, GRID.blockWidth, GRID.blockHeight, value, rollHealth(sector, random));
        this.blocks.push(block);
        this.cells[row * GRID.columns + col] = block;
      }
    }
    this.remaining = this.blocks.length;
    this.generateShields(sector, random);
  }

  generateShields(sector: number, random: () => number): void {
    this.shields = [];
    if (sector >= SHIELD.firstSector) {
      const guaranteed = sector === SHIELD.firstSector && SHIELD.guaranteedFirst;
      if (guaranteed || random() < SHIELD.baseChance) {
        const placed = this.placeShield(random);
        if (placed) this.shields.push(placed);
      }
    }
    this.rebuildCoverage();
  }

  placeShield(random: () => number): SimShield | null {
    for (let attempt = 0; attempt < SHIELD.placementAttempts; attempt++) {
      const w = SHIELD.minWidth + Math.floor(random() * (SHIELD.maxWidth - SHIELD.minWidth + 1));
      const h = SHIELD.minHeight + Math.floor(random() * (SHIELD.maxHeight - SHIELD.minHeight + 1));
      const minC = SHIELD.margin;
      const maxC = GRID.columns - SHIELD.margin - w;
      const minR = SHIELD.margin;
      const maxR = GRID.rows - SHIELD.margin - h;
      if (maxC < minC || maxR < minR) continue;
      const c = minC + Math.floor(random() * (maxC - minC + 1));
      const r = minR + Math.floor(random() * (maxR - minR + 1));
      let ok = true;
      for (let rr = r; rr < r + h && ok; rr++) {
        for (let cc = c; cc < c + w; cc++) {
          const b = this.cells[rr * GRID.columns + cc];
          if (!b || !b.alive) {
            ok = false;
            break;
          }
        }
      }
      if (ok) return new SimShield(c, r, w, h);
    }
    return null;
  }

  rebuildCoverage(): void {
    this.coverage.clear();
    for (const s of this.shields) {
      if (!s.covering) continue;
      for (let r = s.row; r < s.row + s.height; r++) {
        for (let c = s.column; c < s.column + s.width; c++) {
          this.coverage.set(r * GRID.columns + c, s);
        }
      }
    }
  }

  isCovered(col: number, row: number): boolean {
    return this.coverage.has(row * GRID.columns + col);
  }

  shieldRect(s: SimShield) {
    return {
      x: this.left + s.column * this.cellWidth,
      y: this.top + s.row * this.cellHeight,
      width: s.width * this.cellWidth - GRID.gap,
      height: s.height * this.cellHeight - GRID.gap,
    };
  }

  findShieldCollision(cx: number, cy: number, radius: number): SimShield | null {
    for (const s of this.shields) {
      if (!s.covering) continue;
      const rect = this.shieldRect(s);
      const dx = cx - Math.max(rect.x, Math.min(cx, rect.x + rect.width));
      const dy = cy - Math.max(rect.y, Math.min(cy, rect.y + rect.height));
      if (dx * dx + dy * dy < radius * radius) return s;
    }
    return null;
  }

  hitShield(s: SimShield, px: number, py: number): 'pin' | 'drop' | null {
    const res = s.hit(px, py, this.pinGeometry);
    if (res === 'drop') this.rebuildCoverage();
    return res;
  }

  hit(block: SimBitBlock, amount: number): boolean {
    if (!block.alive) return false;
    block.health -= amount;
    if (block.health > 0) return false;
    block.health = 0;
    this.remaining--;
    return true;
  }

  blocksInArea(px: number, py: number, pattern: readonly Offset[]): SimBitBlock[] {
    const col = Math.floor((px - this.left) / this.cellWidth);
    const row = Math.floor((py - this.top) / this.cellHeight);
    if (col < 0 || col >= GRID.columns || row < 0 || row >= GRID.rows) return [];
    const found: SimBitBlock[] = [];
    for (const [dx, dy] of pattern) {
      const c = col + dx;
      const r = row + dy;
      if (c < 0 || c >= GRID.columns || r < 0 || r >= GRID.rows) continue;
      if (this.isCovered(c, r)) continue;
      const b = this.cells[r * GRID.columns + c];
      if (b && b.alive) found.push(b);
    }
    return found;
  }

  findCollision(cx: number, cy: number, radius: number): SimBitBlock | null {
    const firstCol = Math.max(0, Math.floor((cx - radius - this.left) / this.cellWidth));
    const lastCol = Math.min(GRID.columns - 1, Math.floor((cx + radius - this.left) / this.cellWidth));
    const firstRow = Math.max(0, Math.floor((cy - radius - this.top) / this.cellHeight));
    const lastRow = Math.min(GRID.rows - 1, Math.floor((cy + radius - this.top) / this.cellHeight));
    let closest: SimBitBlock | null = null;
    let closestDist = radius * radius;
    for (let r = firstRow; r <= lastRow; r++) {
      for (let c = firstCol; c <= lastCol; c++) {
        if (this.isCovered(c, r)) continue;
        const b = this.cells[r * GRID.columns + c];
        if (!b || !b.alive) continue;
        const dx = cx - Math.max(b.x, Math.min(cx, b.x + b.width));
        const dy = cy - Math.max(b.y, Math.min(cy, b.y + b.height));
        const d = dx * dx + dy * dy;
        if (d < closestDist) {
          closestDist = d;
          closest = b;
        }
      }
    }
    return closest;
  }

  get cleared(): boolean {
    return this.remaining === 0;
  }
}

type TierBoardTier = 'cell' | 'chip' | 'bank';

class SimTierBlock {
  x: number;
  y: number;
  width: number;
  height: number;
  activeBits: number;
  health: number;
  maxHealth: number;
  reward: number;
  rewarded = false;
  paidQuarters = 0;

  constructor(
    x: number,
    y: number,
    width: number,
    height: number,
    activeBits: number,
    health: number,
    maxHealth: number,
    reward: number,
  ) {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    this.activeBits = activeBits;
    this.health = health;
    this.maxHealth = maxHealth;
    this.reward = reward;
  }

  get alive(): boolean {
    return this.health > 0;
  }

  get emptiedQuarters(): number {
    if (this.maxHealth <= 0) return UNIT_SEGMENTS;
    return Math.max(
      0,
      Math.min(UNIT_SEGMENTS, Math.floor(((this.maxHealth - this.health) * UNIT_SEGMENTS) / this.maxHealth)),
    );
  }
}

class SimTierGrid {
  tier: TierBoardTier = 'cell';
  config = TIER_ARCHITECTURES.cell;
  columns = 4;
  rows = 4;
  gap = 12;
  tileWidth = 0;
  tileHeight = 0;
  cellWidth = 0;
  cellHeight = 0;
  left = 0;
  top = 0;
  boardStart = 1;
  units: SimTierBlock[] = [];
  shields: SimShield[] = [];
  coverage = new Map<number, SimShield>();
  pinGeometry: PinGeometry = { left: 0, top: 0, cellWidth: 0, cellHeight: 0, blockWidth: 0, blockHeight: 0 };

  configure(tier: TierBoardTier): void {
    this.tier = tier;
    this.config = TIER_ARCHITECTURES[tier];
    this.columns = this.config.columns;
    this.rows = this.config.rows;
    this.gap = this.config.gap;
    const padding = this.config.padding;
    const rawW = (CANVAS.width - padding * 2 - this.gap * (this.columns - 1)) / this.columns;
    const rawH = (CANVAS.height - padding * 2 - this.gap * (this.rows - 1)) / this.rows;
    this.tileWidth = Math.floor(rawW / PIXEL) * PIXEL;
    this.tileHeight = Math.floor(rawH / PIXEL) * PIXEL;
    this.cellWidth = this.tileWidth + this.gap;
    this.cellHeight = this.tileHeight + this.gap;
    const w = this.columns * this.tileWidth + this.gap * (this.columns - 1);
    const h = this.rows * this.tileHeight + this.gap * (this.rows - 1);
    this.left = snap((CANVAS.width - w) / 2);
    this.top = snap((CANVAS.height - h) / 2);
    this.pinGeometry = {
      left: this.left,
      top: this.top,
      cellWidth: this.cellWidth,
      cellHeight: this.cellHeight,
      blockWidth: this.tileWidth,
      blockHeight: this.tileHeight,
    };
  }

  generate(sector: number, random: () => number): void {
    const config = this.config;
    const progress = Math.max(1, Math.min(TOTAL_SECTORS, Math.floor(sector)));
    const perBoard = config.unitsPerBoard;
    const span = config.sectorsPerUnit;
    const boardSpan = perBoard * span;
    this.boardStart = Math.floor((progress - 1) / boardSpan) * boardSpan + 1;
    this.units = [];

    for (let offset = 0; offset < perBoard; offset++) {
      const col = offset % this.columns;
      const row = Math.floor(offset / this.columns);
      const x = this.left + col * this.cellWidth;
      const y = this.top + row * this.cellHeight;
      const unitStart = this.boardStart + offset * span;
      const end = unitStart + span - 1;
      let activeBits = 0;
      let health = 0;
      let maxHealth = 0;
      let reward = 0;
      if (end >= progress) {
        for (let sIdx = unitStart; sIdx <= end; sIdx++) {
          const rows = patterns[(sIdx - 1) % patterns.length]?.rows ?? [];
          const clearedSector = sIdx < progress;
          for (let r = 0; r < rows.length; r++) {
            const line = rows[r] ?? '';
            for (let c = 0; c < line.length; c++) {
              if (line[c] !== '#') continue;
              const value = random() < 0.5 ? 0 : 1;
              const hp = rollHealth(sIdx, random);
              maxHealth += hp;
              if (clearedSector) continue;
              activeBits++;
              health += hp;
              reward += (value === 1 ? REWARD.one : REWARD.zero) * hp;
            }
          }
        }
      }
      const unit = new SimTierBlock(
        x,
        y,
        this.tileWidth,
        this.tileHeight,
        activeBits,
        health,
        Math.max(1, maxHealth),
        reward,
      );
      if (health === 0) unit.rewarded = true;
      this.units.push(unit);
    }

    this.shields = [];
    const sc = this.config.shield;
    if (sc) {
      for (let i = 0; i < sc.maxPerBoard; i++) {
        if (random() >= sc.baseChance) continue;
        const placed = this.placeShield(random);
        if (placed) this.shields.push(placed);
      }
    }
    this.rebuildCoverage();
  }

  placeShield(random: () => number): SimShield | null {
    const sc = this.config.shield;
    if (!sc) return null;
    for (let attempt = 0; attempt < sc.placementAttempts; attempt++) {
      const w = sc.minWidthUnits + Math.floor(random() * (sc.maxWidthUnits - sc.minWidthUnits + 1));
      const h = sc.minHeightUnits + Math.floor(random() * (sc.maxHeightUnits - sc.minHeightUnits + 1));
      const maxC = this.columns - w;
      const maxR = this.rows - h;
      if (maxC < 0 || maxR < 0) continue;
      const c = Math.floor(random() * (maxC + 1));
      const r = Math.floor(random() * (maxR + 1));
      let ok = true;
      for (let rr = r; rr < r + h && ok; rr++) {
        for (let cc = c; cc < c + w; cc++) {
          const u = this.units[rr * this.columns + cc];
          if (!u || !u.alive) {
            ok = false;
            break;
          }
        }
      }
      if (ok) return new SimShield(c, r, w, h);
    }
    return null;
  }

  rebuildCoverage(): void {
    this.coverage.clear();
    for (const s of this.shields) {
      if (!s.covering) continue;
      for (let r = s.row; r < s.row + s.height; r++) {
        for (let c = s.column; c < s.column + s.width; c++) {
          this.coverage.set(r * this.columns + c, s);
        }
      }
    }
  }

  isCovered(col: number, row: number): boolean {
    return this.coverage.has(row * this.columns + col);
  }

  shieldRect(s: SimShield) {
    return {
      x: this.left + s.column * this.cellWidth,
      y: this.top + s.row * this.cellHeight,
      width: s.width * this.cellWidth - this.gap,
      height: s.height * this.cellHeight - this.gap,
    };
  }

  findShieldCollision(cx: number, cy: number, radius: number): SimShield | null {
    for (const s of this.shields) {
      if (!s.covering) continue;
      const rect = this.shieldRect(s);
      const dx = cx - Math.max(rect.x, Math.min(cx, rect.x + rect.width));
      const dy = cy - Math.max(rect.y, Math.min(cy, rect.y + rect.height));
      if (dx * dx + dy * dy < radius * radius) return s;
    }
    return null;
  }

  hitShield(s: SimShield, px: number, py: number): 'pin' | 'drop' | null {
    const res = s.hit(px, py, this.pinGeometry);
    if (res === 'drop') this.rebuildCoverage();
    return res;
  }

  hitUnit(unit: SimTierBlock, amount: number): boolean {
    if (!unit.alive) return false;
    unit.health = Math.max(0, unit.health - amount);
    return !unit.alive;
  }

  unitsInArea(px: number, py: number, pattern: readonly Offset[]): SimTierBlock[] {
    const col = Math.floor((px - this.left) / this.cellWidth);
    const row = Math.floor((py - this.top) / this.cellHeight);
    if (col < 0 || col >= this.columns || row < 0 || row >= this.rows) return [];
    const found: SimTierBlock[] = [];
    for (const [dx, dy] of pattern) {
      const c = col + dx;
      const r = row + dy;
      if (c < 0 || c >= this.columns || r < 0 || r >= this.rows) continue;
      if (this.isCovered(c, r)) continue;
      const u = this.units[r * this.columns + c];
      if (u && u.alive) found.push(u);
    }
    return found;
  }

  findCollision(cx: number, cy: number, radius: number): SimTierBlock | null {
    const firstCol = Math.max(0, Math.floor((cx - radius - this.left) / this.cellWidth));
    const lastCol = Math.min(this.columns - 1, Math.floor((cx + radius - this.left) / this.cellWidth));
    const firstRow = Math.max(0, Math.floor((cy - radius - this.top) / this.cellHeight));
    const lastRow = Math.min(this.rows - 1, Math.floor((cy + radius - this.top) / this.cellHeight));
    let closest: SimTierBlock | null = null;
    let closestDist = radius * radius;
    for (let r = firstRow; r <= lastRow; r++) {
      for (let c = firstCol; c <= lastCol; c++) {
        if (this.isCovered(c, r)) continue;
        const u = this.units[r * this.columns + c];
        if (!u || !u.alive) continue;
        const dx = cx - Math.max(u.x, Math.min(cx, u.x + u.width));
        const dy = cy - Math.max(u.y, Math.min(cy, u.y + u.height));
        const d = dx * dx + dy * dy;
        if (d < closestDist) {
          closestDist = d;
          closest = u;
        }
      }
    }
    return closest;
  }

  get cleared(): boolean {
    for (const u of this.units) if (u.alive) return false;
    return true;
  }
}

class SimPulse {
  type: 'normal' | 'explosive';
  scale: ArchitectureTier;
  radius: number;
  speed: number;
  damage: number;
  remainingPower: number;
  shieldIgnore: SimShield | null = null;
  x = 0;
  y = 0;
  vx = 0;
  vy = 0;
  idleTime = 0;
  bouncedThisStep = false;

  constructor(type: 'normal' | 'explosive', scale: ArchitectureTier, random: () => number) {
    this.type = type;
    this.scale = scale;
    if (scale === 'bit') {
      this.radius = PULSE.radius;
      this.speed = PULSE.speed;
      this.damage = PULSE.damage;
    } else {
      const base = TIER_ARCHITECTURES[scale].pulse;
      this.radius = base.radius;
      this.speed = base.speed;
      this.damage = base.damage;
    }
    this.remainingPower = this.damage;
    this.reset(random);
  }

  reset(random: () => number): void {
    this.x = CANVAS.width * (0.25 + random() * 0.5);
    this.y = CANVAS.height - 60;
    const spread = PULSE.minStartAngle + random() * (PULSE.maxStartAngle - PULSE.minStartAngle);
    const side = random() < 0.5 ? -1 : 1;
    const angle = ((-90 + side * spread) * Math.PI) / 180;
    this.idleTime = 0;
    this.shieldIgnore = null;
    this.remainingPower = this.damage;
    this.vx = Math.cos(angle) * this.speed;
    this.vy = Math.sin(angle) * this.speed;
  }

  setSpeed(speed: number): void {
    const ratio = speed / this.speed;
    this.vx *= ratio;
    this.vy *= ratio;
    this.speed = speed;
  }

  setDamage(damage: number): void {
    this.damage = damage;
    this.remainingPower = damage;
  }

  setRadius(radius: number): void {
    const maxR = this.scale === 'bit' ? PULSE.maxRadius : TIER_ARCHITECTURES[this.scale].pulse.maxRadius;
    this.radius = Math.min(maxR, Math.max(1, radius));
    this.keepInside();
  }

  keepInside(): void {
    this.x = Math.min(CANVAS.width - this.radius, Math.max(this.radius, this.x));
    this.y = Math.min(CANVAS.height - this.radius, Math.max(this.radius, this.y));
  }

  unstick(): void {
    if (this.idleTime < PULSE.stuckSeconds) return;
    this.idleTime = 0;
    let angle = Math.atan2(Math.abs(this.vy), Math.abs(this.vx));
    angle += angle > Math.PI / 4 ? -PULSE.stuckTurn : PULSE.stuckTurn;
    this.vx = (Math.sign(this.vx) || 1) * Math.cos(angle) * this.speed;
    this.vy = (Math.sign(this.vy) || 1) * Math.sin(angle) * this.speed;
  }
}

type ProfileKind = 'greedy' | 'human';

interface TierTransition {
  tier: ArchitectureTier;
  enteredAtSec: number;
  leftAtSec: number;
  durationMin: number;
  sectorAtExit: number;
  kbAtExit: number;
  cyclesAtExit: number;
  pulsesAtExit: number;
}

interface RunResult {
  totalSec: number;
  transitions: TierTransition[];
}

class SimEngine {
  random: () => number;
  profile: ProfileKind;
  cycleMultiplier: number;
  completedAchievements: Set<string>;

  sector = 1;
  bitsLeft = TOTAL_BITS;
  cycles = INITIAL_STATE.cycles;
  finished = false;
  tier: ArchitectureTier = 'bit';
  cellUnlocked = false;
  chipUnlocked = false;
  bankUnlocked = false;
  pendingAdvance = false;
  cycleCarry = 0;

  grid = new SimGrid();
  tierGrid = new SimTierGrid();
  pulses: SimPulse[] = [];

  levels: Record<UpgradeId, number> = Object.fromEntries(UPGRADES.map((u) => [u.id, 0])) as Record<UpgradeId, number>;
  pulseStats = {
    normal: { speed: PULSE.speed, damage: PULSE.damage, radius: PULSE.radius },
    explosive: { speed: PULSE.speed, damage: PULSE.damage, radius: PULSE.radius },
  };
  tierPulseStats = {
    cell: { ...CELL_ARCHITECTURE.pulse },
    chip: { ...CHIP_ARCHITECTURE.pulse },
    bank: { ...BANK_ARCHITECTURE.pulse },
  };
  clickSize = 0;
  clickBonus = 0;

  stats = {
    bitsCleared: 0,
    sectorsCleared: 0,
    pinsKnocked: 0,
    platesBroken: 0,
    cyclesEarned: 0,
  };

  elapsedSec = 0;
  tierEnteredAtSec = 0;
  tierBurstRemainingSec = 0;
  nextShopCheckSec = 0;
  nextClickSec = 0;
  transitions: TierTransition[] = [];

  constructor(
    seed: number,
    profile: ProfileKind,
    cycleMultiplier = 1,
    completedAchievements = new Set<string>(),
  ) {
    this.random = createRng(seed);
    this.profile = profile;
    this.cycleMultiplier = cycleMultiplier;
    this.completedAchievements = completedAchievements;
    this.grid.generate(1, this.random);
    this.pulses = [new SimPulse('normal', 'bit', this.random)];
    this.nextShopCheckSec = profile === 'greedy' ? 0 : 22;
    this.nextClickSec = profile === 'human' ? 0.4 : Infinity;
  }

  get ramKb(): number {
    return (TOTAL_BITS - this.bitsLeft) / 8192;
  }

  collectBit(block: SimBitBlock, bonus = 0): void {
    const exact = (block.reward + bonus) * this.cycleMultiplier + this.cycleCarry;
    const credited = Math.floor(exact);
    this.cycleCarry = exact - credited;
    this.bitsLeft--;
    this.cycles += credited;
    this.stats.bitsCleared++;
    this.stats.cyclesEarned += credited;
    this.checkAchievements();
    this.checkArchitectureUnlocks();
  }

  collectUnit(unit: SimTierBlock, tier: TierBoardTier): void {
    if (unit.alive || unit.rewarded) return;
    unit.rewarded = true;
    const credited = TIER_ARCHITECTURES[tier].segmented ? this.payUnitQuarters(unit, tier) : this.payCycles(unit.reward);
    this.bitsLeft = Math.max(0, this.bitsLeft - unit.activeBits);
    this.stats.bitsCleared += unit.activeBits;
    const span = TIER_ARCHITECTURES[tier].sectorsPerUnit;
    this.stats.sectorsCleared += span;
    this.sector = Math.min(TOTAL_SECTORS, this.sector + span);
    this.checkAchievements();
    this.checkArchitectureUnlocks();
  }

  payCycles(baseReward: number): number {
    const exact = baseReward * this.cycleMultiplier + this.cycleCarry;
    const credited = Math.floor(exact);
    this.cycleCarry = exact - credited;
    this.cycles += credited;
    this.stats.cyclesEarned += credited;
    return credited;
  }

  payUnitQuarters(unit: SimTierBlock, tier: TierBoardTier): number {
    if (!TIER_ARCHITECTURES[tier].segmented) return 0;
    const emptied = unit.emptiedQuarters;
    if (emptied <= unit.paidQuarters) return 0;
    const before = Math.floor((unit.reward * unit.paidQuarters) / UNIT_SEGMENTS);
    const after = Math.floor((unit.reward * emptied) / UNIT_SEGMENTS);
    unit.paidQuarters = emptied;
    return this.payCycles(after - before);
  }

  checkAchievements(): void {
    for (const a of ACHIEVEMENTS) {
      if (this.completedAchievements.has(a.id)) continue;
      let met = false;
      if (a.condition === 'finished') met = this.finished;
      else if (a.condition === 'allUpgrades') met = UPGRADES.every((u) => this.levels[u.id] >= a.threshold);
      else if (a.condition === 'pulses') met = this.pulses.length >= a.threshold;
      else met = this.stats[a.condition] >= a.threshold;
      if (met) {
        this.completedAchievements.add(a.id);
        this.cycles += a.reward;
      }
    }
  }

  checkArchitectureUnlocks(): void {
    const clearedCells = this.finished ? TOTAL_SECTORS : this.sector - 1;
    const chipsCleared = Math.floor(clearedCells / MAP.cellsPerChip);
    const banksCleared = Math.floor(clearedCells / (MAP.cellsPerChip * MAP.chipsPerBank));
    if (
      this.tier === 'bit' &&
      !this.cellUnlocked &&
      chipsCleared >= CELL_ARCHITECTURE.minChipsCleared &&
      this.cycles >= CELL_ARCHITECTURE.unlockCost
    ) {
      this.cellUnlocked = true;
    }
    if (
      this.tier === 'cell' &&
      !this.chipUnlocked &&
      banksCleared >= CHIP_ARCHITECTURE.minBanksCleared &&
      this.cycles >= CHIP_ARCHITECTURE.unlockCost
    ) {
      this.chipUnlocked = true;
    }
    if (
      this.tier === 'chip' &&
      !this.bankUnlocked &&
      banksCleared >= BANK_ARCHITECTURE.minBanksCleared &&
      this.cycles >= BANK_ARCHITECTURE.unlockCost
    ) {
      this.bankUnlocked = true;
    }
  }

  stepPulse(pulse: SimPulse, deltaTime: number): void {
    pulse.idleTime += deltaTime;
    const distance = pulse.speed * deltaTime;
    const baseRadius = pulse.scale === 'bit' ? PULSE.radius : TIER_ARCHITECTURES[pulse.scale].pulse.radius;
    const baseStep = Math.max(1, baseRadius / 2);
    const stepSize = Math.max(1, Math.min(pulse.radius / 2, baseStep));
    const steps = Math.max(1, Math.ceil(distance / stepSize));
    const stepTime = deltaTime / steps;

    for (let i = 0; i < steps; i++) {
      pulse.bouncedThisStep = false;
      this.movePulseAxis(pulse, 'x', 'vx', stepTime);
      this.movePulseAxis(pulse, 'y', 'vy', stepTime);
      const board = this.tier === 'bit' ? this.grid : this.tierGrid;
      if (pulse.shieldIgnore && !board.findShieldCollision(pulse.x, pulse.y, pulse.radius)) {
        pulse.shieldIgnore = null;
      }
    }
    pulse.keepInside();
  }

  movePulseAxis(pulse: SimPulse, pos: 'x' | 'y', vel: 'vx' | 'vy', time: number): void {
    const prev = pulse[pos];
    pulse[pos] += pulse[vel] * time;

    const board = this.tier === 'bit' ? this.grid : this.tierGrid;
    const touching = board.findShieldCollision(pulse.x, pulse.y, pulse.radius);
    if (pulse.shieldIgnore && touching !== pulse.shieldIgnore) pulse.shieldIgnore = null;
    const shield = pulse.shieldIgnore ? null : touching;
    if (shield) {
      const res = board.hitShield(shield, pulse.x, pulse.y);
      if (res === 'pin') {
        this.stats.pinsKnocked++;
        this.checkAchievements();
        pulse.idleTime = 0;
        pulse[pos] = prev;
        pulse[vel] = -pulse[vel];
        pulse.shieldIgnore = shield;
        pulse.remainingPower = pulse.damage;
        return;
      }
      if (res === 'drop') {
        this.stats.platesBroken++;
        this.checkAchievements();
      }
    }

    if (pulse.scale !== 'bit') {
      if (!pulse.bouncedThisStep) {
        let bounced = false;
        for (let guard = 0; guard < 128; guard++) {
          const unit = this.tierGrid.findCollision(pulse.x, pulse.y, pulse.radius);
          if (!unit) break;
          pulse.idleTime = 0;
          const amount = Math.min(pulse.remainingPower, unit.health);
          const destroyed = this.tierGrid.hitUnit(unit, amount);
          pulse.remainingPower -= amount;
          if (destroyed) this.collectUnit(unit, pulse.scale as TierBoardTier);
          else this.payUnitQuarters(unit, pulse.scale as TierBoardTier);
          if (destroyed && pulse.remainingPower > 0) continue;
          pulse.remainingPower = pulse.damage;
          bounced = true;
          break;
        }
        if (bounced) {
          pulse[pos] = prev;
          pulse[vel] = -pulse[vel];
          pulse.bouncedThisStep = true;
          return;
        }
      }
    } else if (!pulse.bouncedThisStep) {
      let bounced = false;
      for (let guard = 0; guard < 128; guard++) {
        const block = this.grid.findCollision(pulse.x, pulse.y, pulse.radius);
        if (!block) break;
        pulse.idleTime = 0;
        const amount = Math.min(pulse.remainingPower, block.health);
        const destroyed = this.grid.hit(block, amount);
        pulse.remainingPower -= amount;
        if (destroyed) this.collectBit(block);
        if (pulse.type === 'explosive' && !block.alive) {
          const cx = block.x + block.width / 2;
          const cy = block.y + block.height / 2;
          for (const nb of this.grid.blocksInArea(cx, cy, SQUARE)) {
            if (this.grid.hit(nb, pulse.damage)) this.collectBit(nb);
          }
        }
        if (destroyed && pulse.remainingPower > 0) continue;
        pulse.remainingPower = pulse.damage;
        bounced = true;
        break;
      }
      if (bounced) {
        pulse[pos] = prev;
        pulse[vel] = -pulse[vel];
        pulse.bouncedThisStep = true;
        return;
      }
    }

    const limit = pos === 'x' ? CANVAS.width : CANVAS.height;
    if (pulse[pos] < pulse.radius) {
      pulse[pos] = 2 * pulse.radius - pulse[pos];
      pulse[vel] = Math.abs(pulse[vel]);
      pulse.remainingPower = pulse.damage;
      pulse.unstick();
    } else if (pulse[pos] > limit - pulse.radius) {
      pulse[pos] = 2 * (limit - pulse.radius) - pulse[pos];
      pulse[vel] = -Math.abs(pulse[vel]);
      pulse.remainingPower = pulse.damage;
      pulse.unstick();
    }
  }

  performHumanClick(): void {
    if (this.finished || this.pendingAdvance) return;
    if (this.tier === 'bit') {
      const activeShield = this.grid.shields.find((s) => s.covering);
      if (activeShield) {
        const px = this.grid.left + activeShield.column * this.grid.cellWidth + 4;
        const py = this.grid.top + activeShield.row * this.grid.cellHeight + 4;
        const res = this.grid.hitShield(activeShield, px, py);
        if (res === 'pin') {
          this.stats.pinsKnocked++;
          this.checkAchievements();
        } else if (res === 'drop') {
          this.stats.platesBroken++;
          this.checkAchievements();
        }
        return;
      }
      const target = this.grid.blocks.find((b) => b.alive);
      if (!target) return;
      const px = target.x + target.width / 2;
      const py = target.y + target.height / 2;
      for (const b of this.grid.blocksInArea(px, py, CLICK_PATTERNS[this.clickSize])) {
        if (this.grid.hit(b, CLICK_DAMAGE)) this.collectBit(b, this.clickBonus);
      }
      if (this.grid.cleared) this.pendingAdvance = true;
      return;
    }

    const activeShield = this.tierGrid.shields.find((s) => s.covering);
    if (activeShield) {
      const px = this.tierGrid.left + activeShield.column * this.tierGrid.cellWidth + 4;
      const py = this.tierGrid.top + activeShield.row * this.tierGrid.cellHeight + 4;
      const res = this.tierGrid.hitShield(activeShield, px, py);
      if (res === 'pin') {
        this.stats.pinsKnocked++;
        this.checkAchievements();
      } else if (res === 'drop') {
        this.stats.platesBroken++;
        this.checkAchievements();
      }
      return;
    }
    const target = this.tierGrid.units.find((u) => u.alive);
    if (!target) return;
    const px = target.x + target.width / 2;
    const py = target.y + target.height / 2;
    const damage =
      (CLICK_DAMAGE + this.clickBonus) *
      TIER_ARCHITECTURES[this.tier].pulse.damage *
      CLICK_ARCHITECTURE_FACTOR;
    for (const u of this.tierGrid.unitsInArea(px, py, CLICK_PATTERNS[this.clickSize])) {
      if (this.tierGrid.hitUnit(u, damage)) this.collectUnit(u, this.tier);
      else this.payUnitQuarters(u, this.tier);
    }
    if (this.tierGrid.cleared) this.pendingAdvance = true;
  }

  getPrice(u: Upgrade): number {
    return Math.floor(u.basePrice * u.growth ** this.levels[u.id]);
  }

  isUpgradeVisible(u: Upgrade): boolean {
    if (this.tier !== 'bit' && (u.id === 'extraPulse' || u.id === 'explosivePulse')) return false;
    if (u.group === 'normal') return this.tier === 'bit' && this.levels.extraPulse >= 1;
    if (u.group === 'blast') return this.tier === 'bit' && this.levels.explosivePulse >= 1;
    if (u.group === 'piercing') return false;
    if (u.group === 'cellPulse') return this.tier === 'cell';
    if (u.group === 'chipPulse') return this.tier === 'chip';
    if (u.group === 'bankPulse') return this.tier === 'bank';
    return true;
  }

  syncTierDamage(tier: TierBoardTier): void {
    const prefix = tier === 'cell' ? 'cellPulse' : tier === 'chip' ? 'chipPulse' : 'bankPulse';
    const damageId = `${prefix}Damage` as UpgradeId;
    const sizeId = `${prefix}Size` as UpgradeId;
    const config = TIER_ARCHITECTURES[tier];
    const damageLevel = this.levels[damageId];
    const sizeLevel = this.levels[sizeId];
    this.tierPulseStats[tier].damage =
      (config.pulse.damage + damageLevel * config.damagePerLevel) * (1 + sizeLevel * SIZE_DAMAGE_PER_LEVEL);
  }

  syncBitDamage(type: 'normal' | 'explosive'): void {
    const damageId = type === 'normal' ? 'normalPulseDamage' : 'explosivePulseDamage';
    const sizeId = type === 'normal' ? 'normalPulseSize' : 'explosivePulseSize';
    this.pulseStats[type].damage =
      (PULSE.damage + this.levels[damageId] * DAMAGE_PER_LEVEL) *
      (1 + this.levels[sizeId] * SIZE_DAMAGE_PER_LEVEL);
  }

  getCellsCleared(): number {
    return this.finished ? TOTAL_SECTORS : Math.max(0, this.sector - 1);
  }

  getUpgradeCap(id: UpgradeId): number | null {
    return this.tier === 'bit' ? getBitPulseCap(id, this.getCellsCleared()) : null;
  }

  buyUpgrade(id: UpgradeId): boolean {
    const u = UPGRADES.find((item) => item.id === id);
    if (!u || !this.isUpgradeVisible(u) || this.levels[id] >= u.maxLevel) return false;
    const cap = this.getUpgradeCap(id);
    if (cap !== null && this.levels[id] >= cap) return false;
    const price = this.getPrice(u);
    if (this.cycles < price) return false;
    this.cycles -= price;
    this.levels[id]++;
    const lvl = this.levels[id];
    if (id === 'extraPulse') {
      const p = new SimPulse('normal', 'bit', this.random);
      p.setSpeed(this.pulseStats.normal.speed);
      p.setDamage(this.pulseStats.normal.damage);
      p.setRadius(this.pulseStats.normal.radius);
      this.pulses.push(p);
    } else if (id === 'explosivePulse') {
      const p = new SimPulse('explosive', 'bit', this.random);
      p.setSpeed(this.pulseStats.explosive.speed);
      p.setDamage(this.pulseStats.explosive.damage);
      p.setRadius(this.pulseStats.explosive.radius);
      this.pulses.push(p);
    } else if (id === 'extraCellPulse' || id === 'extraChipPulse' || id === 'extraBankPulse') {
      const t: TierBoardTier = id === 'extraCellPulse' ? 'cell' : id === 'extraChipPulse' ? 'chip' : 'bank';
      const p = new SimPulse('normal', t, this.random);
      p.setSpeed(this.tierPulseStats[t].speed);
      p.setDamage(this.tierPulseStats[t].damage);
      p.setRadius(this.tierPulseStats[t].radius);
      this.pulses.push(p);
    } else if (id === 'clickSize') {
      this.clickSize = lvl;
    } else if (id === 'clickBonus') {
      this.clickBonus = lvl;
    } else if (id.startsWith('normalPulse')) {
      if (id.endsWith('Speed')) this.pulseStats.normal.speed = PULSE.speed * (1 + lvl * SPEED_PER_LEVEL);
      if (id.endsWith('Size')) this.pulseStats.normal.radius = Math.min(PULSE.maxRadius, PULSE.radius + lvl * RADIUS_PER_LEVEL);
      if (id.endsWith('Damage') || id.endsWith('Size')) this.syncBitDamage('normal');
      for (const p of this.pulses) {
        if (p.scale === 'bit' && p.type === 'normal') {
          p.setSpeed(this.pulseStats.normal.speed);
          p.setDamage(this.pulseStats.normal.damage);
          p.setRadius(this.pulseStats.normal.radius);
        }
      }
    } else if (id.startsWith('explosivePulse')) {
      if (id.endsWith('Speed')) this.pulseStats.explosive.speed = PULSE.speed * (1 + lvl * SPEED_PER_LEVEL);
      if (id.endsWith('Size')) this.pulseStats.explosive.radius = Math.min(PULSE.maxRadius, PULSE.radius + lvl * RADIUS_PER_LEVEL);
      if (id.endsWith('Damage') || id.endsWith('Size')) this.syncBitDamage('explosive');
      for (const p of this.pulses) {
        if (p.scale === 'bit' && p.type === 'explosive') {
          p.setSpeed(this.pulseStats.explosive.speed);
          p.setDamage(this.pulseStats.explosive.damage);
          p.setRadius(this.pulseStats.explosive.radius);
        }
      }
    } else if (u.group === 'cellPulse' || u.group === 'chipPulse' || u.group === 'bankPulse') {
      const t: TierBoardTier = u.group === 'cellPulse' ? 'cell' : u.group === 'chipPulse' ? 'chip' : 'bank';
      const cfg = TIER_ARCHITECTURES[t];
      if (id.endsWith('Speed')) this.tierPulseStats[t].speed = cfg.pulse.speed * (1 + lvl * cfg.speedPerLevel);
      if (id.endsWith('Size')) this.tierPulseStats[t].radius = Math.min(cfg.pulse.maxRadius, cfg.pulse.radius + lvl * cfg.radiusPerLevel);
      if (id.endsWith('Damage') || id.endsWith('Size')) this.syncTierDamage(t);
      for (const p of this.pulses) {
        if (p.scale === t) {
          p.setSpeed(this.tierPulseStats[t].speed);
          p.setDamage(this.tierPulseStats[t].damage);
          p.setRadius(this.tierPulseStats[t].radius);
        }
      }
    }
    this.checkAchievements();
    return true;
  }

  enterTier(next: TierBoardTier): void {
    this.transitions.push({
      tier: this.tier,
      enteredAtSec: this.tierEnteredAtSec,
      leftAtSec: this.elapsedSec,
      durationMin: (this.elapsedSec - this.tierEnteredAtSec) / 60,
      sectorAtExit: this.sector,
      kbAtExit: this.ramKb,
      cyclesAtExit: this.cycles,
      pulsesAtExit: this.pulses.length,
    });
    this.tier = next;
    this.tierEnteredAtSec = this.elapsedSec;
    this.tierBurstRemainingSec = this.profile === 'human' ? 12 : 0;
    this.pulses = [];
    this.tierPulseStats[next] = { ...TIER_ARCHITECTURES[next].pulse };
    this.tierGrid.configure(next);
    this.tierGrid.generate(this.sector, this.random);
    this.pendingAdvance = false;
    this.bitsLeft = Math.max(0, TOTAL_BITS - (this.sector - 1) * BITS_PER_SECTOR);
    const p = new SimPulse('normal', next, this.random);
    this.pulses.push(p);
    if (this.profile === 'human') {
      this.nextClickSec = this.elapsedSec + 0.65;
    }
  }

  // Estimate effective DPS for Greedy Tier-Up ΔDPS / price comparison
  estimateDps(): number {
    let total = 0;
    for (const p of this.pulses) {
      const blastMult = p.type === 'explosive' ? 1.85 : 1;
      const baseR = p.scale === 'bit' ? PULSE.radius : TIER_ARCHITECTURES[p.scale].pulse.radius;
      const sizeMult = 1 + ((p.radius - baseR) / baseR) * 0.25;
      total += p.damage * (p.speed / 400) * blastMult * sizeMult;
    }
    return total;
  }

  estimateUpgradeDeltaDps(id: UpgradeId): number {
    if (id === 'clickSize' || id === 'clickBonus') return 0;
    const baseR = this.tier === 'bit' ? PULSE.radius : TIER_ARCHITECTURES[this.tier].pulse.radius;
    if (id === 'extraPulse') {
      const s = this.pulseStats.normal;
      return s.damage * (s.speed / 400) * (1 + ((s.radius - baseR) / baseR) * 0.25);
    }
    if (id === 'explosivePulse') {
      const s = this.pulseStats.explosive;
      return s.damage * (s.speed / 400) * 1.85 * (1 + ((s.radius - baseR) / baseR) * 0.25);
    }
    if (id === 'extraCellPulse' || id === 'extraChipPulse' || id === 'extraBankPulse') {
      const t: TierBoardTier = id === 'extraCellPulse' ? 'cell' : id === 'extraChipPulse' ? 'chip' : 'bank';
      const s = this.tierPulseStats[t];
      return s.damage * (s.speed / 400) * (1 + ((s.radius - baseR) / baseR) * 0.25);
    }
    if (id.startsWith('normalPulse') || id.startsWith('explosivePulse')) {
      const pType = id.startsWith('normalPulse') ? 'normal' : 'explosive';
      const count = this.pulses.filter((p) => p.scale === 'bit' && p.type === pType).length;
      if (count === 0) return 0;
      const s = this.pulseStats[pType];
      const blastMult = pType === 'explosive' ? 1.85 : 1;
      const cur = count * s.damage * (s.speed / 400) * blastMult * (1 + ((s.radius - baseR) / baseR) * 0.25);
      if (id.endsWith('Damage')) return cur * (DAMAGE_PER_LEVEL / s.damage);
      if (id.endsWith('Speed')) return cur * ((PULSE.speed * SPEED_PER_LEVEL) / s.speed);
      if (id.endsWith('Size')) return cur * ((RADIUS_PER_LEVEL / baseR) * 0.25);
    }
    const u = UPGRADES.find((item) => item.id === id);
    if (u && (u.group === 'cellPulse' || u.group === 'chipPulse' || u.group === 'bankPulse')) {
      const t: TierBoardTier = u.group === 'cellPulse' ? 'cell' : u.group === 'chipPulse' ? 'chip' : 'bank';
      const cfg = TIER_ARCHITECTURES[t];
      const count = this.pulses.filter((p) => p.scale === t).length;
      if (count === 0) return 0;
      const s = this.tierPulseStats[t];
      const cur = count * s.damage * (s.speed / 400) * (1 + ((s.radius - baseR) / baseR) * 0.25);
      if (id.endsWith('Damage')) return cur * (cfg.damagePerLevel / s.damage);
      if (id.endsWith('Speed')) return cur * ((cfg.pulse.speed * cfg.speedPerLevel) / s.speed);
      if (id.endsWith('Size')) return cur * ((cfg.radiusPerLevel / baseR) * 0.25);
    }
    return 0;
  }

  tryArchitectureUpgrade(): boolean {
    if (this.tier === 'bit' && this.cellUnlocked && this.cycles >= CELL_ARCHITECTURE.unlockCost) {
      this.cycles -= CELL_ARCHITECTURE.unlockCost;
      this.enterTier('cell');
      return true;
    }
    if (this.tier === 'cell' && this.chipUnlocked && this.cycles >= CHIP_ARCHITECTURE.unlockCost) {
      this.cycles -= CHIP_ARCHITECTURE.unlockCost;
      this.enterTier('chip');
      return true;
    }
    if (this.tier === 'chip' && this.bankUnlocked && this.cycles >= BANK_ARCHITECTURE.unlockCost) {
      this.cycles -= BANK_ARCHITECTURE.unlockCost;
      this.enterTier('bank');
      return true;
    }
    return false;
  }

  evaluateShopGreedy(): void {
    if (this.tryArchitectureUpgrade()) return;

    const clearedCells = this.sector - 1;
    const chipsCleared = Math.floor(clearedCells / MAP.cellsPerChip);
    const banksCleared = Math.floor(clearedCells / (MAP.cellsPerChip * MAP.chipsPerBank));

    if (this.tier === 'bit' && chipsCleared >= CELL_ARCHITECTURE.minChipsCleared) return;
    if (this.tier === 'cell' && banksCleared >= CHIP_ARCHITECTURE.minBanksCleared) return;
    if (this.tier === 'chip' && banksCleared >= BANK_ARCHITECTURE.minBanksCleared) return;

    const currentDps = Math.max(1e-6, this.estimateDps());
    // Remaining expected cycles from remaining bits (~8 cycles/bit average)
    const remainingCyclesEstimate = this.bitsLeft * 8 * this.cycleMultiplier;

    let bought = true;
    while (bought) {
      bought = false;
      let bestId: UpgradeId | null = null;
      let bestRatio = 0;
      for (const u of UPGRADES) {
        if (!this.isUpgradeVisible(u) || this.levels[u.id] >= u.maxLevel) continue;
        const cap = this.getUpgradeCap(u.id);
        if (cap !== null && this.levels[u.id] >= cap) continue;
        const price = this.getPrice(u);
        if (this.cycles < price) continue;
        const delta = this.estimateUpgradeDeltaDps(u.id);
        if (delta <= 0) continue;
        if (this.tier === 'bank') {
          // Only buy in Bank if payback is positive before 640 KB
          const paybackShare = delta / (currentDps + delta);
          if (remainingCyclesEstimate * paybackShare <= price) continue;
        }
        const ratio = delta / price;
        if (ratio > bestRatio) {
          bestRatio = ratio;
          bestId = u.id;
        }
      }
      if (bestId) {
        this.buyUpgrade(bestId);
        bought = true;
      }
    }
  }

  evaluateShopHuman(): void {
    if (this.tryArchitectureUpgrade()) return;

    // Human comfort caps per tier before saving strictly for next architecture
    const tierTargets: Record<ArchitectureTier, Partial<Record<UpgradeId, number>>> = {
      bit: {
        extraPulse: 7,
        explosivePulse: 2,
        clickSize: 2,
        clickBonus: 2,
        normalPulseDamage: 2,
        normalPulseSpeed: 2,
        normalPulseSize: 1,
        explosivePulseDamage: 1,
        explosivePulseSpeed: 1,
      },
      cell: {
        extraCellPulse: 3,
        cellPulseDamage: 4,
        cellPulseSpeed: 3,
        cellPulseSize: 1,
      },
      chip: {
        extraChipPulse: 7,
        chipPulseDamage: 4,
        chipPulseSpeed: 3,
        chipPulseSize: 1,
      },
      bank: {
        extraBankPulse: 6,
        bankPulseDamage: 5,
        bankPulseSpeed: 4,
        bankPulseSize: 2,
      },
    };

    const targets = tierTargets[this.tier];
    // Pick up to 2 varied affordable upgrades per shop visit
    let purchasesThisVisit = 0;
    while (purchasesThisVisit < 2) {
      const candidates: { id: UpgradeId; score: number }[] = [];
      for (const [idStr, cap] of Object.entries(targets)) {
        const id = idStr as UpgradeId;
        const u = UPGRADES.find((item) => item.id === id);
        if (!u || !this.isUpgradeVisible(u)) continue;
        const dynamicCap = this.getUpgradeCap(id);
        const limit = Math.min(cap, u.maxLevel, dynamicCap ?? cap);
        if (this.levels[id] >= limit) continue;
        const price = this.getPrice(u);
        if (this.cycles < price) continue;
        if (this.tier === 'bank' && this.bitsLeft < TOTAL_BITS * 0.12) continue;
        // Prefer upgrades with lower completion ratio against target cap (varied buying)
        const progressRatio = this.levels[id] / cap;
        const score = (1 - progressRatio) / Math.max(1, Math.log10(price));
        candidates.push({ id, score });
      }
      if (candidates.length === 0) break;
      candidates.sort((a, b) => b.score - a.score);
      this.buyUpgrade(candidates[0].id);
      purchasesThisVisit++;
    }
  }

  run(stopAtKb = 640): RunResult {
    const dt = MAX_DELTA_TIME;
    const maxSec = 10 * 3600; // 10h safety guard

    while (!this.finished && this.elapsedSec < maxSec) {
      if (stopAtKb < 640 && this.ramKb >= stopAtKb) {
        break;
      }

      if (this.pendingAdvance) {
        this.pendingAdvance = false;
        if (this.tier !== 'bit') {
          if (this.sector >= TOTAL_SECTORS) {
            this.finished = true;
          } else {
            this.tierGrid.generate(this.sector, this.random);
            for (const p of this.pulses) p.reset(this.random);
          }
        } else {
          this.stats.sectorsCleared++;
          if (this.sector >= TOTAL_SECTORS) {
            this.finished = true;
          } else {
            this.sector++;
            this.grid.generate(this.sector, this.random);
            for (const p of this.pulses) p.reset(this.random);
          }
        }
        this.checkAchievements();
        this.checkArchitectureUnlocks();
      }

      if (this.finished) break;

      if (this.profile === 'human') {
        if (this.tier === 'bit' && this.elapsedSec <= 150 && this.elapsedSec >= this.nextClickSec) {
          this.performHumanClick();
          this.nextClickSec = this.elapsedSec + 0.4; // 2.5 clicks/s
        } else if (this.tier !== 'bit' && this.tierBurstRemainingSec > 0 && this.elapsedSec >= this.nextClickSec) {
          this.performHumanClick();
          this.nextClickSec = this.elapsedSec + 0.667; // 1.5 clicks/s
        }
        if (this.tierBurstRemainingSec > 0) {
          this.tierBurstRemainingSec = Math.max(0, this.tierBurstRemainingSec - dt);
        }
      }

      if (this.elapsedSec >= this.nextShopCheckSec) {
        if (this.profile === 'greedy') {
          this.evaluateShopGreedy();
          this.nextShopCheckSec = this.elapsedSec + dt;
        } else {
          this.evaluateShopHuman();
          this.nextShopCheckSec = this.elapsedSec + 22;
        }
      }

      for (const p of this.pulses) {
        this.stepPulse(p, dt);
      }

      const cleared = this.tier === 'bit' ? this.grid.cleared : this.tierGrid.cleared;
      if (cleared) this.pendingAdvance = true;

      this.elapsedSec += dt;
    }

    if (this.finished) {
      this.transitions.push({
        tier: this.tier,
        enteredAtSec: this.tierEnteredAtSec,
        leftAtSec: this.elapsedSec,
        durationMin: (this.elapsedSec - this.tierEnteredAtSec) / 60,
        sectorAtExit: this.sector,
        kbAtExit: this.ramKb,
        cyclesAtExit: this.cycles,
        pulsesAtExit: this.pulses.length,
      });
    }

    return { totalSec: this.elapsedSec, transitions: this.transitions };
  }
}

function mean(values: number[]): number {
  return values.reduce((a, b) => a + b, 0) / values.length;
}

function simulateZeroReboot(profile: ProfileKind, seeds: number[]) {
  const runs = seeds.map((seed) => new SimEngine(seed, profile, 1).run(640));
  const tiers: ArchitectureTier[] = ['bit', 'cell', 'chip', 'bank'];
  const tierSummary = tiers.map((tier) => {
    const items = runs.map((r) => r.transitions.find((t) => t.tier === tier)!).filter(Boolean);
    return {
      tier,
      durationMin: mean(items.map((i) => i.durationMin)),
      cumMin: mean(items.map((i) => i.leftAtSec / 60)),
      sectorAtExit: Math.round(mean(items.map((i) => i.sectorAtExit))),
      kbAtExit: mean(items.map((i) => i.kbAtExit)),
      pulsesAtExit: mean(items.map((i) => i.pulsesAtExit)),
    };
  });
  return {
    totalMin: mean(runs.map((r) => r.totalSec / 60)),
    tierSummary,
  };
}

function simulateOneReboot(profile: ProfileKind, rebootKb: number, seeds: number[]) {
  const chips = Math.floor(Math.sqrt(Math.floor(rebootKb)));
  const mult = 1 + chips * PRESTIGE.bonusPerPoint;
  const run1Times: number[] = [];
  const run2Times: number[] = [];
  const totalTimes: number[] = [];

  for (const seed of seeds) {
    const sharedAchievements = new Set<string>();
    const r1 = new SimEngine(seed, profile, 1, sharedAchievements).run(rebootKb);
    const r2 = new SimEngine(seed + 1000, profile, mult, sharedAchievements).run(640);
    run1Times.push(r1.totalSec / 60);
    run2Times.push(r2.totalSec / 60);
    totalTimes.push((r1.totalSec + r2.totalSec) / 60);
  }

  return {
    rebootKb,
    chips,
    mult,
    run1Min: mean(run1Times),
    run2Min: mean(run2Times),
    totalMin: mean(totalTimes),
  };
}

const SEEDS = [101, 202, 303];
const REBOOT_THRESHOLDS = [64, 128, 192, 256];

console.log('=== 640K Enough v0.35.0 Balance Simulation (3 seeds average) ===\n');

for (const profile of ['greedy', 'human'] as const) {
  const label = profile === 'greedy' ? 'Greedy Tier-Up Bot (0.05s)' : 'Realistic Human (22s + clicks)';
  console.log(`--- Profile: ${label} ---`);
  const zero = simulateZeroReboot(profile, SEEDS);
  console.log(`0-Reboot Total: ${zero.totalMin.toFixed(2)} min`);
  for (const t of zero.tierSummary) {
    console.log(
      `  ${t.tier.padEnd(4)} | span: ${t.durationMin.toFixed(2).padStart(6)} min | cum: ${t.cumMin.toFixed(2).padStart(6)} min | exit sector: ${String(t.sectorAtExit).padStart(5)} (${t.kbAtExit.toFixed(1)} KB)`,
    );
    if (profile === 'human' && (t.tier === 'chip' || t.tier === 'bank')) {
      console.log(`    Human pulses at tier exit: ${t.pulsesAtExit.toFixed(1)} (base included)`);
    }
  }

  console.log('  1-Reboot Comparison:');
  for (const kb of REBOOT_THRESHOLDS) {
    const res = simulateOneReboot(profile, kb, SEEDS);
    const diff = res.totalMin - zero.totalMin;
    const sign = diff >= 0 ? '+' : '';
    console.log(
      `    Reboot @ ${String(kb).padStart(3)} KB (${String(res.chips).padStart(2)} chips, ${res.mult.toFixed(2)}x): Run1 ${res.run1Min.toFixed(2)}m + Run2 ${res.run2Min.toFixed(2)}m = ${res.totalMin.toFixed(2)}m (${sign}${diff.toFixed(2)}m vs 0-Reboot)`,
    );
  }
  console.log('');
}
