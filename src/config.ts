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

// Currency (CPU Cycles) given when a bit is destroyed.
export const REWARD = {
  zero: 1,
  one: 3,
};

export const INITIAL_STATE = {
  cycles: 0,
  pulses: 1,
};

// Small help cards shown once, when each mechanic first matters.
export const TIPS = {
  bits: "Click bits to break them manually. Green '1's give 3x more CPU Cycles than '0's.",
  shield: 'Steel Shields block pulses. Hit them to knock off all Pins, then hit once more to drop the plate.',
  protected: 'Bits with steel frames take multiple hits (one pip per hit) and pay multiplied rewards.',
  map: 'Click the LOCATION card in the top HUD to open the 640K RAM Map and inspect your progress.',
} as const;

export type TipId = keyof typeof TIPS;

// Longest frame we simulate, in seconds. Avoids big jumps after a pause.
export const MAX_DELTA_TIME = 0.05;

export type UpgradeId =
  | 'extraPulse'
  | 'pulseSpeed'
  | 'pulseDamage'
  | 'piercingPulse'
  | 'explosivePulse'
  | 'clickSize'
  | 'clickBonus';

export interface Upgrade {
  id: UpgradeId;
  name: string;
  description: string;
  basePrice: number;
  growth: number;
  maxLevel: number;
}

// Items in the shop. Price = basePrice * growth ^ level.
// Keep descriptions short: they share one line with the level.
export const UPGRADES: readonly Upgrade[] = [
  { id: 'extraPulse', name: 'Extra Pulse', description: 'One more pulse', basePrice: 50, growth: 1.6, maxLevel: 49 },
  { id: 'pulseSpeed', name: 'Pulse Speed', description: '+10% speed', basePrice: 80, growth: 1.5, maxLevel: 10 },
  { id: 'pulseDamage', name: 'Pulse Damage', description: '+1 damage', basePrice: 120, growth: 2, maxLevel: 9 },
  { id: 'piercingPulse', name: 'Piercing Pulse', description: 'Goes through bits', basePrice: 800, growth: 2.4, maxLevel: 5 },
  { id: 'explosivePulse', name: 'Blast Pulse', description: 'Breaks 3x3 bits', basePrice: 600, growth: 2.2, maxLevel: 5 },
  { id: 'clickSize', name: 'Click Size', description: 'Bigger click', basePrice: 100, growth: 3, maxLevel: 4 },
  { id: 'clickBonus', name: 'Click Bonus', description: '+1 per click bit', basePrice: 60, growth: 1.7, maxLevel: 10 },
];

// Speed added per Pulse Speed level (0.1 = 10% of the starting speed).
export const SPEED_PER_LEVEL = 0.1;

// Damage added to every pulse per Pulse Damage level.
export const DAMAGE_PER_LEVEL = 1;

export type AchievementCategoryId = 'memory' | 'shields' | 'pulses' | 'cycles';

export interface AchievementCategory {
  id: AchievementCategoryId;
  name: string;
}

// Achievements are grouped in the sidebar in this order.
export const ACHIEVEMENT_CATEGORIES: readonly AchievementCategory[] = [
  { id: 'memory', name: 'Memory Milestones' },
  { id: 'shields', name: 'Shields & Pins' },
  { id: 'pulses', name: 'Pulses & Upgrades' },
  { id: 'cycles', name: 'CPU Cycles' },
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

export interface AchievementDefinition {
  id: string;
  category: AchievementCategoryId;
  name: string;
  description: string;
  condition: AchievementCondition;
  threshold: number;
  reward: number;
}

// Each achievement unlocks once and pays its reward in CPU Cycles.
// condition is either a counter name, 'allUpgrades' or 'finished'.
export const ACHIEVEMENTS: readonly AchievementDefinition[] = [
  { id: 'firstBit', category: 'memory', name: 'First Bit', description: 'Destroy your first bit.', condition: 'bitsCleared', threshold: 1, reward: 25 },
  { id: 'firstByte', category: 'memory', name: 'First Byte', description: 'Destroy 8 bits in total.', condition: 'bitsCleared', threshold: 8, reward: 100 },
  { id: 'cellCleared', category: 'memory', name: 'Cell Cleared', description: 'Clear your first Cell (64 Bytes).', condition: 'sectorsCleared', threshold: 1, reward: 500 },
  { id: 'kilobyteClub', category: 'memory', name: 'Kilobyte Club', description: 'Clear your first Chip (1 KB).', condition: 'sectorsCleared', threshold: 16, reward: 5000 },
  { id: 'memoryBank', category: 'memory', name: 'Memory Bank', description: 'Clear your first Bank (64 KB).', condition: 'sectorsCleared', threshold: 1024, reward: 100000 },
  { id: 'halfwayThere', category: 'memory', name: 'Halfway There', description: 'Reach 320 KB of cleared memory.', condition: 'sectorsCleared', threshold: 5120, reward: 500000 },
  { id: 'enoughForAnybody', category: 'memory', name: 'Enough For Anybody', description: 'Clear the entire 640 KB System.', condition: 'finished', threshold: 1, reward: 5000000 },

  { id: 'looseScrew', category: 'shields', name: 'Loose Screw', description: 'Knock off your first Pin from a Shield.', condition: 'pinsKnocked', threshold: 1, reward: 300 },
  { id: 'unscrewed', category: 'shields', name: 'Unscrewed', description: 'Break your first full Shield plate.', condition: 'platesBroken', threshold: 1, reward: 1500 },
  { id: 'heavyDuty', category: 'shields', name: 'Heavy Duty', description: 'Break 25 Shield plates.', condition: 'platesBroken', threshold: 25, reward: 15000 },
  { id: 'demolitionExpert', category: 'shields', name: 'Demolition Expert', description: 'Break 100 Shield plates.', condition: 'platesBroken', threshold: 100, reward: 75000 },

  { id: 'secondPulse', category: 'pulses', name: 'Second Pulse', description: 'Buy your second pulse in the Shop.', condition: 'pulses', threshold: 2, reward: 250 },
  { id: 'swarm', category: 'pulses', name: 'Swarm', description: 'Have 10 pulses bouncing at the same time.', condition: 'pulses', threshold: 10, reward: 2500 },
  { id: 'overclocked', category: 'pulses', name: 'Overclocked', description: 'Have 50 pulses bouncing at the same time.', condition: 'pulses', threshold: 50, reward: 25000 },
  { id: 'fullSpec', category: 'pulses', name: 'Full Spec', description: 'Buy at least one of every upgrade.', condition: 'allUpgrades', threshold: 1, reward: 10000 },

  { id: 'pocketChange', category: 'cycles', name: 'Pocket Change', description: 'Earn 1,000 total CPU Cycles.', condition: 'cyclesEarned', threshold: 1000, reward: 200 },
  { id: 'processorPower', category: 'cycles', name: 'Processor Power', description: 'Earn 50,000 total CPU Cycles.', condition: 'cyclesEarned', threshold: 50000, reward: 5000 },
  { id: 'megaHertz', category: 'cycles', name: 'Mega Hertz', description: 'Earn 1,000,000 total CPU Cycles.', condition: 'cyclesEarned', threshold: 1000000, reward: 100000 },
  { id: 'gigaHertz', category: 'cycles', name: 'Giga Hertz', description: 'Earn 10,000,000 total CPU Cycles.', condition: 'cyclesEarned', threshold: 10000000, reward: 1000000 },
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

export const SAVE = {
  key: '640k-enough-save',
  format: 7, // Increase if the shape of the saved data changes.
  intervalMs: 5000,
};

// Historical best progress. Kept apart from SAVE, so a new game keeps it.
export const RECORD = {
  key: '640k-enough-record',
};

// Title screen credits and links.
export const TITLE = {
  logo: '/logo_da_rounded_mini_64.png',
  github: 'https://github.com/darellanodev/640k-enough',
  creator: 'Darellanodev',
};

// First-run story. The portrait timings live in src/data/intro_avatar.json.
export const INTRO = {
  text: "In 1981, 64 KB was standard, and 640 KB felt like magic. The rumor says: '640K ought to be enough for anybody.' Well, it wasn't. Prove them wrong and wipe every last bit of this 640 KB memory!",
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
    pin: { wave: 'square', gain: 0.16, minGap: 0.05, notes: [[392, 0, 0.035]] },
    plate: { wave: 'sawtooth', gain: 0.28, minGap: 0.2, notes: [[147, 0, 0.16], [98, 0.04, 0.18]] },
    blast: { wave: 'sawtooth', gain: 0.25, minGap: 0.12, notes: [[110, 0, 0.12], [73, 0.03, 0.14]] },
    buy: { wave: 'square', gain: 0.3, minGap: 0.05, priority: true, notes: [[523, 0, 0.07], [659, 0.07, 0.07], [784, 0.14, 0.12]] },
    achievement: { wave: 'triangle', gain: 0.35, minGap: 0.2, priority: true, notes: [[523, 0, 0.08], [659, 0.08, 0.08], [784, 0.16, 0.08], [1047, 0.24, 0.2]] },
    sector: { wave: 'triangle', gain: 0.6, minGap: 0.5, priority: true, notes: [[392, 0, 0.1], [523, 0.1, 0.1], [659, 0.2, 0.1], [784, 0.3, 0.25]] },
  } satisfies Record<string, SoundEffect>,
};

export type SoundName = keyof typeof SOUND.effects;
