import type { ArchitectureTier } from './config.js';

// Types shared by several modules. Types used by one module live in that module.

// The three kinds of pulse. See "Pulse types" in AGENTS.md.
export type PulseType = 'normal' | 'explosive' | 'piercing';

export type BitValue = 0 | 1;

export interface Point {
  x: number;
  y: number;
}

export interface Rect extends Point {
  width: number;
  height: number;
}

// One position of the active Cell in the memory map:
// -2 empty hole, -1 destroyed active bit, 0 or 1 live active bit.
export type MapBit = -2 | -1 | 0 | 1;

// Plain data the memory map needs. The UI never receives Grid or BitBlock objects.
export interface MapData {
  sector: number;
  currentIndex: number;
  finished: boolean;
  currentBits: MapBit[];
}

// Core numbers of a game in progress.
export interface GameState {
  bitsLeft: number;
  sector: number;
  cycles: number;
  finished: boolean;
  autoBuyPiercing: boolean;
  architectureTier: ArchitectureTier;
  cellArchitectureUnlocked: boolean;
}

// A temporary upgrade that lasts until the current Cell is cleared.
export interface TemporaryPiercingItem {
  name: string;
  description: string;
  price: number;
  count: number;
  limit: number;
  affordable: boolean;
  canBuy: boolean;
}

// What the Shop offer needs to show the architecture upgrade.
export interface ArchitectureOffer {
  visible: boolean;
  unlocked: boolean;
  affordable: boolean;
  price: number;
  chipsCleared: number;
  requiredChips: number;
  unlockCycles: number;
}

// Plain data shown in the victory modal after clearing 640 KB.
export interface VictorySummary {
  chipsTotal: number;
  chipsPending: number;
  reboots: number;
  cyclesEarned: number;
}

// Data sent when the last Cell of a Chip is cleared during active play.
export interface ChipClearedEvent {
  bank: number;
  chip: number;
  bankChips: number;
  totalKb: number;
}

// Saved state of one Cell of the 4 x 4 Chip board.
export interface CellSaveData {
  offset: number;
  activeBits: number;
  health: number;
  maxHealth: number;
  reward: number;
}

// Saved state of a Cell-scale Shield (coordinates in whole Cells).
export interface CellShieldSaveData {
  c: number;
  r: number;
  w: number;
  h: number;
  pins: string;
  state: 'active' | 'loose';
}

// Saved form of the current Chip board (save format 13).
export interface CellBoardSave {
  cells: CellSaveData[];
  shields: CellShieldSaveData[];
}

// What the HUD shows: the game state plus text ready to display.
export interface HudState extends GameState {
  chipPercentText: string;
  chipPercent: number;
  bankPercentText: string;
  bankPercent: number;
  locationPath: string;
  locationIndex: string;
  ramCleared: string;
  ramKb: number;
  bank: number;
  chip: number;
  cell: number;
  prestigePoints: number;
  rebootCount: number;
  prestigeMultiplier: number;
  pendingChips: number;
  prestigeUnlocked: boolean;
}
