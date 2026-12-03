// All game constants live here. Change balance values in this file only.

// Memory: 640 KB of conventional RAM, measured in bits.
export const TOTAL_BITS = 640 * 1024 * 8; // 5,242,880
export const BITS_PER_SECTOR = 512; // 64 bytes
export const TOTAL_SECTORS = TOTAL_BITS / BITS_PER_SECTOR; // 10,240

// Logical canvas size. CSS scales it to fit the window.
export const CANVAS = {
  width: 960,
  height: 600,
};

// 32 columns x 16 rows = 512 bits. Blocks are wider than tall.
export const GRID = {
  columns: 32,
  rows: 16,
  blockWidth: 27,
  blockHeight: 18,
  gap: 2,
  top: 24,
};

export const COLORS = {
  background: '#0D1117',
  zeroBlock: '#1E293B',
  zeroText: '#64748B',
  oneBlock: '#10B981',
  oneText: '#052E22',
  ball: '#E6EDF3',
  hover: '#06B6D4',
  number: '#67E8F9',
};

export const BALL = {
  radius: 6,
  speed: 420, // pixels per second
  damage: 1,
  // Random change of direction (radians) on each wall bounce.
  // It stops the ball from repeating the same path forever.
  wallJitter: 0.06,
  // Smallest share of the speed on each axis, to avoid flat paths.
  minAxisRatio: 0.25,
};

export const CLICK_DAMAGE = 1;

export const BLOCK_HEALTH = 1;

// Currency (CPU Cycles) given when a bit is destroyed.
export const REWARD = {
  zero: 1,
  one: 3,
};

export const INITIAL_STATE = {
  cycles: 0,
  balls: 1,
};

// Longest frame we simulate, in seconds. Avoids big jumps after a pause.
export const MAX_DELTA_TIME = 0.05;

// Items in the shop. Price = basePrice * growth ^ level.
export const UPGRADES = [
  { id: 'extraBall', name: 'Extra Ball', description: 'One more ball on screen.', basePrice: 50, growth: 1.6, maxLevel: 49 },
  { id: 'ballSpeed', name: 'Ball Speed', description: 'All balls move 10% faster.', basePrice: 80, growth: 1.5, maxLevel: 10 },
  { id: 'clickSize', name: 'Click Size', description: 'One click breaks more bits.', basePrice: 100, growth: 3, maxLevel: 4 },
  { id: 'clickBonus', name: 'Click Bonus', description: '+1 cycle for each clicked bit.', basePrice: 60, growth: 1.7, maxLevel: 10 },
];

// Speed added per Ball Speed level (0.1 = 10% of the starting speed).
export const SPEED_PER_LEVEL = 0.1;

export const SAVE = {
  key: '640k-enough-save',
  format: 1, // Increase if the shape of the saved data changes.
  intervalMs: 5000,
};

// Time to click "Reset game" a second time.
export const RESET_CONFIRM_MS = 3000;

// Cells broken by one click, as [column, row] offsets. One entry per Click Size level.
const SQUARE = [-1, 0, 1].flatMap((row) => [-1, 0, 1].map((column) => [column, row]));
export const CLICK_PATTERNS = [
  [[0, 0]], // 1 bit
  [[-1, 0], [0, 0], [1, 0]], // 3 bits
  [[0, -1], [-1, 0], [0, 0], [1, 0], [0, 1]], // 5 bits
  SQUARE, // 9 bits
  [...SQUARE, [-2, -1], [-2, 0], [-2, 1], [2, -1], [2, 0], [2, 1]], // 15 bits
];

// Visual effects. The limits keep the frame rate stable with many balls.
export const EFFECTS = {
  maxParticles: 300,
  particlesPerBlock: 5,
  particleLife: 0.45, // seconds
  particleSpeed: 130, // pixels per second
  particleSize: 4,
  gravity: 320,
  maxNumbers: 40,
  numberLife: 0.7,
  numberRise: 34, // pixels per second
};
