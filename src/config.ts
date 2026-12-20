// All game constants live here. Change balance values in this file only.

// Memory: 640 KB of conventional RAM, measured in bits.
export const TOTAL_BITS = 640 * 1024 * 8; // 5,242,880
export const BITS_PER_SECTOR = 512; // 64 bytes
export const TOTAL_SECTORS = TOTAL_BITS / BITS_PER_SECTOR; // 10,240

// Size of one "art pixel" in canvas units. Everything is drawn on this grid,
// so the game looks like a 480 x 300 screen.
export const PIXEL = 2;

// Logical canvas size. CSS scales it to fit the window.
export const CANVAS = {
  width: 960,
  height: 600,
};

// 32 columns x 24 rows = 768 visual cells. Each pattern activates 512 of them.
export const GRID = {
  columns: 32,
  rows: 24,
  blockWidth: 26,
  blockHeight: 18,
  gap: 2,
  top: 24,
};

// Soft dark palette: no pure white and no pure black.
export const COLORS = {
  background: '#0D1117',
  backgroundDot: '#161B22',
  zeroBlock: '#1E293B',
  zeroLight: '#2C3A52',
  zeroShade: '#131C2B',
  zeroText: '#64748B',
  oneBlock: '#10B981',
  oneLight: '#4FD1A5',
  oneShade: '#0A7F5A',
  oneText: '#052E22',
  pulse: '#F2CC60',
  pulseLight: '#FCEBB6',
  pulseShade: '#B98A2E',
  explosive: '#EF8A6F',
  explosiveLight: '#FBD0C3',
  explosiveShade: '#A8503C',
  piercing: '#9D9BF0',
  piercingLight: '#DAD9FB',
  piercingShade: '#605DB4',
  // Cell Pulses: a larger, heavier pulse for the Chip View.
  cellPulse: '#5CC8DA',
  cellPulseLight: '#B7EEF5',
  cellPulseShade: '#2C7E91',
  // Chip and Bank Pulses: one distinct color per higher tier.
  chipPulse: '#A78BFA',
  chipPulseLight: '#DDD6FE',
  chipPulseShade: '#6D4FC4',
  bankPulse: '#F472B6',
  bankPulseLight: '#FBCFE8',
  bankPulseShade: '#9D3C6E',
  // Protected bits: a steel frame and one pip per hit left.
  armor: '#8B9BB4',
  armorLight: '#B4C0D4',
  armorShade: '#56647C',
  armorPip: '#CBD5E1',
  // Shields: a semi-transparent plate held by Pins.
  shieldPlate: '#A9B7CC',
  shieldPlateLight: '#C9D3E2',
  shieldPlateShade: '#6B7A93',
  shieldPin: '#D7DEE9',
  shieldPinShade: '#7C8AA3',
  // Memory map: completed, active and empty Cells.
  mapDone: '#10B981',
  mapPartial: '#F2CC60',
  mapEmpty: '#161B22',
  mapHere: '#5CC8DA',
  mapLine: '#2B3544',
  mapHole: '#0D1117', // Empty pattern holes: not a bit, not a destroyed bit
  border: '#2B3544', // Frame drawn inside the game canvas
  hover: '#06B6D4',
  number: '#7DD3E0',
};

export const PULSE = {
  radius: 6,
  maxRadius: 12,
  speed: 420, // pixels per second
  damage: 1,
  // Start angle, measured from straight up (degrees). Never close to 0,
  // so a pulse does not travel up and down the same column.
  minStartAngle: 20,
  maxStartAngle: 55,
  // Safety net: after this many seconds without breaking a bit, the next wall
  // bounce turns a little, so a pulse cannot repeat one path forever.
  stuckSeconds: 20,
  stuckTurn: 0.08, // radians
};

export const CLICK_DAMAGE = 1;

export const BLOCK_HEALTH = 1;

// Protected memory: some bits take several hits. They pay more cycles
// (reward x health). Special pulses are slowed down by them: a blast only
// goes off when its first bit breaks, and a piercing pulse hits each bit once per pass.
export const PROTECTED = {
  firstSector: 3, // Sectors 1 and 2 have no protected bits
  baseChance: 0.1, // Chance for a bit to be protected in the first sector with protection
  chancePerSector: 0.02, // Added for every sector after that
  maxChance: 0.6,
  // [first sector, health]. The last row that matches the sector is used.
  healthTiers: [
    [3, 2],
    [10, 3],
    [25, 4],
    [50, 5],
    [100, 6],
  ],
};
// The biggest health a bit can have. Pips and the save format depend on it (max 35).
export const MAX_BLOCK_HEALTH = 6;

// Shields: a steel plate over a rectangle of bits. Each hit knocks off one
// Pin; when none remain the plate is loose, and the next hit drops it.
export const SHIELD = {
  firstSector: 1,
  guaranteedFirst: true,
  baseChance: 0.7, // Chance of one Shield per sector after the guaranteed first
  maxPerSector: 1,
  minWidth: 3,
  maxWidth: 5,
  minHeight: 3,
  maxHeight: 4,
  margin: 1, // Free cells between a Shield and the grid edge
  placementAttempts: 30,
  plateInset: 2,
  plateAlpha: 0.55,
  pinSize: 4,
  fallGravity: 900,
  pinFadeSeconds: 0.8,
  plateFadeSeconds: 1.2,
  maxFallingPins: 32,
  maxFallingPlates: 4,
};

// Memory architecture scales: Bit (32x24 Bits), Cell (4x4 Cells),
// Chip (8x8 Chips) and Bank (5x2 Banks). All four are playable.
export type ArchitectureTier = 'bit' | 'cell' | 'chip' | 'bank';

export interface TierPulseConfig {
  speed: number;
  damage: number;
  radius: number;
  maxRadius: number;
}

export interface TierShieldConfig {
  baseChance: number;
  maxPerBoard: number;
  minWidthUnits: number;
  maxWidthUnits: number;
  minHeightUnits: number;
  maxHeightUnits: number;
  placementAttempts: number;
}

export interface TierArchitecture {
  tier: 'cell' | 'chip' | 'bank';
  prefix: string;
  unlockCost: number;
  minChipsCleared?: number;
  minBanksCleared?: number;
  cellsPerChip?: number;
  columns: number;
  rows: number;
  unitsPerBoard: number;
  childUnits: number;
  sectorsPerUnit: number;
  gap: number;
  padding: number;
  pulse: TierPulseConfig;
  damagePerLevel: number;
  speedPerLevel: number;
  radiusPerLevel: number;
  shield: TierShieldConfig | null;
  segmented: boolean;
}

// Chip and Bank units show their health as separate quarters with micro-rewards.
export const UNIT_SEGMENTS = 4;

// Cell-scale shields: plates over whole Cells of the current 4 x 4 Chip.
export const CELL_SHIELD: TierShieldConfig = {
  baseChance: 0.7,
  maxPerBoard: 1,
  minWidthUnits: 1,
  maxWidthUnits: 2,
  minHeightUnits: 1,
  maxHeightUnits: 2,
  placementAttempts: 30,
};

// Chip-scale shields: plates over whole Chips of the current 8 x 8 Bank.
export const CHIP_SHIELD: TierShieldConfig = {
  baseChance: 0.7,
  maxPerBoard: 1,
  minWidthUnits: 1,
  maxWidthUnits: 2,
  minHeightUnits: 1,
  maxHeightUnits: 2,
  placementAttempts: 30,
};

export const CELL_ARCHITECTURE = {
  tier: 'cell' as const,
  prefix: 'CELL',
  minChipsCleared: 1,
  unlockCost: 15000,
  columns: 4,
  rows: 4,
  cellsPerChip: 16,
  unitsPerBoard: 16,
  childUnits: 1,
  sectorsPerUnit: 1,
  gap: 12,
  padding: 24,
  pulse: {
    speed: 360, // pixels per second
    damage: 250,
    radius: 14,
    maxRadius: 26,
  },
  damagePerLevel: 50,
  speedPerLevel: 0.1,
  radiusPerLevel: 2,
  shield: CELL_SHIELD,
  segmented: false,
} satisfies TierArchitecture;

export const CHIP_ARCHITECTURE = {
  tier: 'chip' as const,
  prefix: 'C',
  minBanksCleared: 1,
  unlockCost: 700_000,
  columns: 8,
  rows: 8,
  unitsPerBoard: 64,
  childUnits: 16,
  sectorsPerUnit: 16,
  gap: 8,
  padding: 16,
  pulse: {
    speed: 340,
    damage: 450,
    radius: 16,
    maxRadius: 30,
  },
  damagePerLevel: 250,
  speedPerLevel: 0.1,
  radiusPerLevel: 2,
  shield: CHIP_SHIELD,
  segmented: true,
} satisfies TierArchitecture;

export const BANK_ARCHITECTURE = {
  tier: 'bank' as const,
  prefix: 'B',
  minBanksCleared: 3,
  unlockCost: 4_000_000,
  columns: 5,
  rows: 2,
  unitsPerBoard: 10,
  childUnits: 64,
  sectorsPerUnit: 1024,
  gap: 12,
  padding: 24,
  pulse: {
    speed: 320,
    damage: 5_000,
    radius: 18,
    maxRadius: 34,
  },
  damagePerLevel: 9_000,
  speedPerLevel: 0.1,
  radiusPerLevel: 2,
  shield: null,
  segmented: true,
} satisfies TierArchitecture;

export const TIER_ARCHITECTURES: Record<'cell' | 'chip' | 'bank', TierArchitecture> = {
  cell: CELL_ARCHITECTURE,
  chip: CHIP_ARCHITECTURE,
  bank: BANK_ARCHITECTURE,
};

// Currency (CPU Cycles) given when a bit is destroyed.
export const REWARD = {
  zero: 1,
  one: 3,
};

export const INITIAL_STATE = {
  cycles: 0,
  pulses: 0,
};

// Small help cards shown once, when each mechanic first matters.
// Their display text lives in src/i18n.ts.
export type TipId = 'bits' | 'shield' | 'protected' | 'map';

// Longest frame we simulate, in seconds. Avoids big jumps after a pause.
export const MAX_DELTA_TIME = 0.05;

export type UpgradeId =
  | 'extraPulse'
  | 'normalPulseDamage'
  | 'normalPulseSpeed'
  | 'normalPulseSize'
  | 'explosivePulse'
  | 'explosivePulseDamage'
  | 'explosivePulseSpeed'
  | 'explosivePulseSize'
  | 'piercingPulseDamage'
  | 'piercingPulseSpeed'
  | 'piercingPulseSize'
  | 'extraCellPulse'
  | 'cellPulseDamage'
  | 'cellPulseSpeed'
  | 'cellPulseSize'
  | 'extraChipPulse'
  | 'chipPulseDamage'
  | 'chipPulseSpeed'
  | 'chipPulseSize'
  | 'extraBankPulse'
  | 'bankPulseDamage'
  | 'bankPulseSpeed'
  | 'bankPulseSize'
  | 'clickSize'
  | 'clickBonus';

export type UpgradeGroup =
  | 'general'
  | 'normal'
  | 'blast'
  | 'piercing'
  | 'cellPulse'
  | 'chipPulse'
  | 'bankPulse';

export interface Upgrade {
  id: UpgradeId;
  group: UpgradeGroup;
  basePrice: number;
  growth: number;
  maxLevel: number;
}

// The order here is the order shown in the Shop. Reorder with care.
export const UPGRADES: readonly Upgrade[] = [
  { id: 'extraPulse', group: 'general', basePrice: 20, growth: 1.22, maxLevel: 49 },
  { id: 'explosivePulse', group: 'general', basePrice: 600, growth: 3.2, maxLevel: 5 },
  { id: 'clickSize', group: 'general', basePrice: 100, growth: 3.5, maxLevel: 4 },
  { id: 'clickBonus', group: 'general', basePrice: 60, growth: 1.55, maxLevel: 20 },
  { id: 'normalPulseDamage', group: 'normal', basePrice: 120, growth: 2, maxLevel: Infinity },
  { id: 'normalPulseSpeed', group: 'normal', basePrice: 80, growth: 1.9, maxLevel: 15 },
  { id: 'normalPulseSize', group: 'normal', basePrice: 150, growth: 4.3, maxLevel: 6 },
  { id: 'explosivePulseDamage', group: 'blast', basePrice: 180, growth: 2.1, maxLevel: Infinity },
  { id: 'explosivePulseSpeed', group: 'blast', basePrice: 120, growth: 1.95, maxLevel: 15 },
  { id: 'explosivePulseSize', group: 'blast', basePrice: 200, growth: 4.6, maxLevel: 6 },
  { id: 'piercingPulseDamage', group: 'piercing', basePrice: 1200, growth: 2.4, maxLevel: 5 },
  { id: 'piercingPulseSpeed', group: 'piercing', basePrice: 140, growth: 1.95, maxLevel: 15 },
  { id: 'piercingPulseSize', group: 'piercing', basePrice: 220, growth: 5, maxLevel: 6 },
  { id: 'extraCellPulse', group: 'cellPulse', basePrice: 1500, growth: 2.2, maxLevel: 9 },
  { id: 'cellPulseDamage', group: 'cellPulse', basePrice: 600, growth: 2.1, maxLevel: Infinity },
  { id: 'cellPulseSpeed', group: 'cellPulse', basePrice: 500, growth: 1.95, maxLevel: 15 },
  { id: 'cellPulseSize', group: 'cellPulse', basePrice: 700, growth: 4.6, maxLevel: 6 },
  { id: 'extraChipPulse', group: 'chipPulse', basePrice: 200_000, growth: 2.0, maxLevel: 9 },
  { id: 'chipPulseDamage', group: 'chipPulse', basePrice: 150_000, growth: 2.1, maxLevel: Infinity },
  { id: 'chipPulseSpeed', group: 'chipPulse', basePrice: 120_000, growth: 1.95, maxLevel: 15 },
  { id: 'chipPulseSize', group: 'chipPulse', basePrice: 180_000, growth: 4.6, maxLevel: 6 },
  { id: 'extraBankPulse', group: 'bankPulse', basePrice: 750_000, growth: 1.8, maxLevel: 9 },
  { id: 'bankPulseDamage', group: 'bankPulse', basePrice: 1_800_000, growth: 2.1, maxLevel: Infinity },
  { id: 'bankPulseSpeed', group: 'bankPulse', basePrice: 1_300_000, growth: 1.95, maxLevel: 15 },
  { id: 'bankPulseSize', group: 'bankPulse', basePrice: 2_000_000, growth: 4.6, maxLevel: 6 },
];

export interface TemporaryUpgrade {
  id: 'piercingPulse';
  basePrice: number;
  growth: number;
  sectorLimit: number;
}

export const TEMPORARY_UPGRADES = {
  piercingPulse: {
    id: 'piercingPulse',
    basePrice: 1000,
    growth: 1.35,
    sectorLimit: 3,
  },
} as const satisfies Record<string, TemporaryUpgrade>;

export type TemporaryUpgradeId = keyof typeof TEMPORARY_UPGRADES;

export const SPEED_PER_LEVEL = 0.1;
export const DAMAGE_PER_LEVEL = 1;
export const RADIUS_PER_LEVEL = 1;
export const SIZE_DAMAGE_PER_LEVEL = 0.15;

// Dynamic pulse caps for the Bit tier. Each cleared Cell can widen these.
const BIT_PULSE_CAP_START: Partial<Record<UpgradeId, number>> = {
  extraPulse: 3,
  explosivePulse: 1,
};

const BIT_PULSE_CAP_STEP: Partial<Record<UpgradeId, number>> = {
  extraPulse: 2,
  explosivePulse: 4,
};

function clearedCellCount(cellsCleared: number): number {
  return Math.max(0, Math.floor(cellsCleared));
}

export function getBitPulseCap(id: UpgradeId, cellsCleared: number): number | null {
  const start = BIT_PULSE_CAP_START[id];
  const step = BIT_PULSE_CAP_STEP[id];
  if (start === undefined || step === undefined) return null;
  const upgrade = UPGRADES.find((item) => item.id === id);
  const maxLevel = upgrade?.maxLevel ?? start;
  return Math.min(maxLevel, start + Math.floor(clearedCellCount(cellsCleared) / step));
}

export function getNextBitPulseCapCell(id: UpgradeId, cellsCleared: number): number | null {
  const step = BIT_PULSE_CAP_STEP[id];
  if (step === undefined) return null;
  const cap = getBitPulseCap(id, cellsCleared);
  const upgrade = UPGRADES.find((item) => item.id === id);
  if (cap === null || !upgrade || cap >= upgrade.maxLevel) return null;
  return step * (Math.floor(clearedCellCount(cellsCleared) / step) + 1);
}

export function getTemporaryPiercingCap(cellsCleared: number): number {
  return Math.min(
    TEMPORARY_UPGRADES.piercingPulse.sectorLimit,
    1 + Math.floor(clearedCellCount(cellsCleared) / 4),
  );
}

// Tier clicks deal this fraction of the tier pulse's base damage per click point.
export const CLICK_ARCHITECTURE_FACTOR = 0.1;

export type AchievementCategoryId = 'memory' | 'shields' | 'pulses' | 'cycles';

export interface AchievementCategory {
  id: AchievementCategoryId;
}

// Achievements are grouped in the sidebar in this order.
// Group headings live in src/i18n.ts.
export const ACHIEVEMENT_CATEGORIES: readonly AchievementCategory[] = [
  { id: 'memory' },
  { id: 'shields' },
  { id: 'pulses' },
  { id: 'cycles' },
];

export type AchievementCondition =
  | 'bitsCleared'
  | 'sectorsCleared'
  | 'pinsKnocked'
  | 'platesBroken'
  | 'cyclesEarned'
  | 'pulses'
  | 'allUpgrades'
  | 'finished';

export type AchievementId =
  | 'firstBit'
  | 'firstByte'
  | 'cellCleared'
  | 'kilobyteClub'
  | 'memoryBank'
  | 'halfwayThere'
  | 'enoughForAnybody'
  | 'looseScrew'
  | 'unscrewed'
  | 'heavyDuty'
  | 'demolitionExpert'
  | 'secondPulse'
  | 'swarm'
  | 'overclocked'
  | 'fullSpec'
  | 'pocketChange'
  | 'processorPower'
  | 'megaHertz'
  | 'gigaHertz';

export interface AchievementDefinition {
  id: AchievementId;
  category: AchievementCategoryId;
  condition: AchievementCondition;
  threshold: number;
  reward: number;
}

// Each achievement unlocks once and pays its reward in CPU Cycles.
// condition is either a counter name, 'allUpgrades' or 'finished'.
// Display names and descriptions live in src/i18n.ts, keyed by id.
export const ACHIEVEMENTS: readonly AchievementDefinition[] = [
  { id: 'firstBit', category: 'memory', condition: 'bitsCleared', threshold: 1, reward: 25 },
  { id: 'firstByte', category: 'memory', condition: 'bitsCleared', threshold: 8, reward: 100 },
  { id: 'cellCleared', category: 'memory', condition: 'sectorsCleared', threshold: 1, reward: 500 },
  { id: 'kilobyteClub', category: 'memory', condition: 'sectorsCleared', threshold: 16, reward: 5000 },
  { id: 'memoryBank', category: 'memory', condition: 'sectorsCleared', threshold: 1024, reward: 100000 },
  { id: 'halfwayThere', category: 'memory', condition: 'sectorsCleared', threshold: 5120, reward: 500000 },
  { id: 'enoughForAnybody', category: 'memory', condition: 'finished', threshold: 1, reward: 5000000 },

  { id: 'looseScrew', category: 'shields', condition: 'pinsKnocked', threshold: 1, reward: 300 },
  { id: 'unscrewed', category: 'shields', condition: 'platesBroken', threshold: 1, reward: 1500 },
  { id: 'heavyDuty', category: 'shields', condition: 'platesBroken', threshold: 25, reward: 15000 },
  { id: 'demolitionExpert', category: 'shields', condition: 'platesBroken', threshold: 100, reward: 75000 },

  { id: 'secondPulse', category: 'pulses', condition: 'pulses', threshold: 2, reward: 250 },
  { id: 'swarm', category: 'pulses', condition: 'pulses', threshold: 10, reward: 2500 },
  { id: 'overclocked', category: 'pulses', condition: 'pulses', threshold: 50, reward: 25000 },
  { id: 'fullSpec', category: 'pulses', condition: 'allUpgrades', threshold: 1, reward: 10000 },

  { id: 'pocketChange', category: 'cycles', condition: 'cyclesEarned', threshold: 1000, reward: 200 },
  { id: 'processorPower', category: 'cycles', condition: 'cyclesEarned', threshold: 50000, reward: 5000 },
  { id: 'megaHertz', category: 'cycles', condition: 'cyclesEarned', threshold: 1000000, reward: 100000 },
  { id: 'gigaHertz', category: 'cycles', condition: 'cyclesEarned', threshold: 10000000, reward: 1000000 },
];

export const ACHIEVEMENT_SETTINGS = {
  toastMs: 4200,
  maxToasts: 3,
};

// The 640 KB memory map. System is 128 x 80 Cells, one pixel each.
export const MAP = {
  banks: 10,
  chipsPerBank: 64,
  cellsPerChip: 16,
  systemColumns: 128,
  systemRows: 80,
  bankColumns: 32,
  bankRows: 32,
  chipColumns: 4,
  chipRows: 4,
  cellColumns: 32,
  cellRows: 24,
};

// Prestige: restart the memory run for permanent BIOS Chips.
export const PRESTIGE = {
  unlockSector: 1024, // Complete Bank 00
  unlockRamKb: 64,
  bonusPerPoint: 0.04, // +4% CPU Cycles per BIOS Chip
};

// Debug tools for testing. Set DEBUG_MODE to false before release.
export const DEBUG_MODE = true;

export const DEBUG = {
  cycles: 100_000,
  sectors: 1_024,
  offlineSeconds: 600,
  prestigePoints: 10,
};

export const SAVE = {
  key: '640k-enough-save',
  format: 14, // Increase if the shape of the saved data changes.
  intervalMs: 5000,
};

// Offline progress. The model estimates clean-up speed from the permanent
// pulses, so it never simulates the grid.
export const OFFLINE = {
  minSeconds: 60,
  maxHours: 8,
  efficiency: 0.65,
  hitSpacing: 525,
  sizeWeight: 0.35,
  blastFactor: 1.35,
};

// Historical best progress. Kept apart from SAVE, so a new game keeps it.
export const RECORD = {
  key: '640k-enough-record',
};

// Player language choice. Kept apart from SOUND.settingsKey (which is
// rewritten on every mute toggle) and from SAVE, so it survives a reset.
export const LOCALE = {
  key: '640k-enough-locale',
};

// Title screen credits and links.
export const TITLE = {
  logo: '/logo_da_rounded_mini_64.png',
  github: 'https://github.com/darellanodev/640k-enough',
  creator: 'Darellanodev',
};

// First-run story. The portrait timings live in src/data/intro_avatar.json.
// The intro text lives in src/i18n.ts.
export const INTRO = {
  typeMs: 35, // Time between typed characters
  avatarSize: 128, // CSS pixels; the canvas stays 16 x 16
};

// Time to click "Reset game" a second time.
export const RESET_CONFIRM_MS = 3000;

// A [column, row] offset from the clicked cell.
export type Offset = readonly [number, number];

// Cells broken by one click or by a blast, as [column, row] offsets. One entry per Click Size level.
export const SQUARE: readonly Offset[] = [-1, 0, 1].flatMap((row) => [-1, 0, 1].map((column): Offset => [column, row]));
export const CLICK_PATTERNS: readonly (readonly Offset[])[] = [
  [[0, 0]], // 1 bit
  [[-1, 0], [0, 0], [1, 0]], // 3 bits
  [[0, -1], [-1, 0], [0, 0], [1, 0], [0, 1]], // 5 bits
  SQUARE, // 9 bits
  [...SQUARE, [-2, -1], [-2, 0], [-2, 1], [2, -1], [2, 0], [2, 1]], // 15 bits
];

export const CHIP_TOAST = {
  durationMs: 13500,
  // Toast layout in CSS pixels, used to launch confetti from its bottom and right edges.
  toastInsetPx: 15,
  toastWidthPx: 288,
  toastHeightPx: 120,
  maxConfetti: 96,
  confettiPerBurst: 48,
  confettiLife: 3.2, // seconds
  confettiSpeedMin: 60,
  confettiSpeedMax: 150,
  confettiAngleMin: 0.15, // radians, a fan into the board
  confettiAngleMax: 1.45,
  confettiGravity: 55,
  confettiSize: 16, // canvas units; keep it a multiple of PIXEL
  confettiColors: [
    COLORS.oneLight,
    COLORS.hover,
    COLORS.pulse,
    COLORS.pulseLight,
    COLORS.armorPip,
    COLORS.number,
  ],
};

// The Bank banner reuses one element and restarts this timer on each new Bank.
export const BANK_TOAST = {
  durationMs: 5000,
};

export const CAPACITY_TOAST = {
  durationMs: 5000,
};

// Visual effects. The limits keep the frame rate stable with many pulses.
export const EFFECTS = {
  maxParticles: 300,
  particlesPerBlock: 5,
  particleLife: 0.45, // seconds
  particleSpeed: 130, // pixels per second
  particleSize: 4, // canvas units; keep it a multiple of PIXEL
  gravity: 320,
  maxNumbers: 40,
  numberLife: 0.7,
  numberRise: 34, // pixels per second
  maxFlashes: 16,
  flashLife: 0.18, // seconds
};

// All sounds are made by code. Each note: frequency (Hz), start and length (seconds).
// minGap is the shortest time between two plays of the same sound.
// priority sounds play even when all voices are busy.
export interface SoundEffect {
  wave: OscillatorType;
  gain: number;
  minGap: number;
  priority?: boolean;
  // [frequency (Hz), start (s), length (s)]
  notes: readonly (readonly [number, number, number])[];
}

export const SOUND = {
  volume: 0.25, // Overall loudness, from 0 to 1
  maxVoices: 8, // Notes that can play at the same time
  settingsKey: '640k-enough-settings',
  // Short, low blips for the intro voice. Frequency and length vary per character.
  voice: {
    wave: 'square' as const,
    gain: 0.08,
    minGap: 0.02,
    minFrequency: 140,
    maxFrequency: 170,
    minDuration: 0.03,
    maxDuration: 0.04,
  },
  effects: {
    wall: { wave: 'triangle', gain: 0.15, minGap: 0.09, notes: [[196, 0, 0.04]] },
    zero: { wave: 'square', gain: 0.18, minGap: 0.05, notes: [[330, 0, 0.06]] },
    one: { wave: 'square', gain: 0.18, minGap: 0.05, notes: [[494, 0, 0.04], [659, 0.04, 0.06]] },
    armor: { wave: 'square', gain: 0.14, minGap: 0.06, notes: [[262, 0, 0.035]] },
    segment: { wave: 'triangle', gain: 0.16, minGap: 0.06, notes: [[659, 0, 0.035], [880, 0.035, 0.05]] },
    pin: { wave: 'square', gain: 0.16, minGap: 0.05, notes: [[392, 0, 0.035]] },
    plate: { wave: 'sawtooth', gain: 0.28, minGap: 0.2, notes: [[147, 0, 0.16], [98, 0.04, 0.18]] },
    blast: { wave: 'sawtooth', gain: 0.25, minGap: 0.12, notes: [[110, 0, 0.12], [73, 0.03, 0.14]] },
    buy: { wave: 'square', gain: 0.3, minGap: 0.05, priority: true, notes: [[523, 0, 0.07], [659, 0.07, 0.07], [784, 0.14, 0.12]] },
    achievement: { wave: 'triangle', gain: 0.35, minGap: 0.2, priority: true, notes: [[523, 0, 0.08], [659, 0.08, 0.08], [784, 0.16, 0.08], [1047, 0.24, 0.2]] },
    sector: { wave: 'triangle', gain: 0.6, minGap: 0.5, priority: true, notes: [[392, 0, 0.1], [523, 0.1, 0.1], [659, 0.2, 0.1], [784, 0.3, 0.25]] },
    chipCleared: { wave: 'triangle', gain: 0.34, minGap: 0.1, notes: [[659, 0, 0.07], [880, 0.07, 0.07], [1047, 0.14, 0.18]] },
    bankCleared: { wave: 'triangle', gain: 0.32, minGap: 0.25, priority: true, notes: [[523, 0, 0.09], [659, 0.09, 0.09], [784, 0.18, 0.09], [1047, 0.27, 0.32]] },
    victory: { wave: 'triangle', gain: 0.5, minGap: 1, priority: true, notes: [[523, 0, 0.12], [659, 0.12, 0.12], [784, 0.24, 0.12], [1047, 0.36, 0.2], [784, 0.6, 0.1], [1047, 0.72, 0.1], [1319, 0.84, 0.45]] },
  } satisfies Record<string, SoundEffect>,
};

export type SoundName = keyof typeof SOUND.effects;
