import { BITS_PER_SECTOR, LOCALE, RECORD, SAVE, SOUND, TOTAL_SECTORS, UPGRADES } from './config.js';
import type { ArchitectureTier } from './config.js';
import { isValidShieldData } from './Shield.js';
import type { ShieldData } from './Shield.js';
import { isValidCellBoard, isValidTierBoard } from './TierGrid.js';
import type { CellBoardSave, TierBoardSave } from './types.js';
import type { AchievementData, StatKey } from './Achievements.js';
import type { GridSave } from './Grid.js';
import type { LevelMap } from './Shop.js';
import type { Locale } from '../../shared/i18n.js';

// Reads and writes the saved game in localStorage.
// Storage can be blocked or full, so every access is protected.

// What Game gives to be saved.
export interface GameSave extends GridSave {
  sector: number;
  cycles: number;
  achievements: AchievementData;
  autoBuyPiercing: boolean;
  piercingUnlocked: boolean;
  prestigePoints: number;
  rebootCount: number;
  architectureTier: ArchitectureTier;
  cellArchitectureUnlocked: boolean;
  chipArchitectureUnlocked: boolean;
  bankArchitectureUnlocked: boolean;
  cellBoard?: CellBoardSave;
  tierBoard?: TierBoardSave;
}

// What is written: the game, the shop levels, the intro flag and closed tips.
export type SaveData = GameSave & { levels: LevelMap; introSeen: boolean; tips: string[] };

// What localStorage holds after the checks in isValid(). Old formats lack some fields.
interface StoredSave {
  format: number;
  sector: number;
  cycles: number;
  bits: string;
  health?: string;
  maxHealth?: string;
  shields?: ShieldData[];
  achievements?: unknown;
  introSeen?: boolean;
  tips?: string[];
  autoBuyPiercing?: boolean;
  piercingUnlocked?: boolean;
  lastSeenAt?: number | null;
  prestigePoints?: number;
  rebootCount?: number;
  architectureTier?: ArchitectureTier;
  cellArchitectureUnlocked?: boolean;
  chipArchitectureUnlocked?: boolean;
  bankArchitectureUnlocked?: boolean;
  cellBoard?: CellBoardSave;
  tierBoard?: TierBoardSave;
  levels: Record<string, number>;
}

// What readSave() returns, ready for Game.load() and Shop.load().
export interface LoadedSave extends Omit<StoredSave, 'achievements' | 'autoBuyPiercing' | 'piercingUnlocked' | 'lastSeenAt'> {
  needsRegeneration: boolean;
  achievements: AchievementData | undefined;
  autoBuyPiercing: boolean;
  piercingUnlocked: boolean;
  lastSeenAt: number | null;
  prestigePoints: number;
  rebootCount: number;
}

// The last moment the page was visible. Hidden autosaves keep this value,
// so leaving the page does not erase the offline time.
let lastVisibleAt: number | null = null;

// markSeen refreshes the timestamp. Hidden autosaves pass false so they keep
// the moment the tab was hidden and the offline time is not lost.
export function writeSave(data: SaveData, markSeen = isDocumentVisible()): void {
  try {
    if (markSeen) lastVisibleAt = Date.now();
    localStorage.setItem(SAVE.key, JSON.stringify({ format: SAVE.format, lastSeenAt: lastVisibleAt, ...data }));
  } catch {
    // The game still works without saving.
  }
}

// The last moment the player was present. Used to measure offline time.
export function getLastSeenAt(): number | null {
  return lastVisibleAt;
}

function isDocumentVisible(): boolean {
  return typeof document === 'undefined' || document.visibilityState === 'visible';
}

// Returns the saved game, or null if there is none or it is damaged.
export function readSave(): LoadedSave | null {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(SAVE.key) ?? 'null');
    if (!isValid(data)) return null;
    const upgraded = upgradeOldNames(data);
    const migrated = migrateTemporaryPiercing(upgraded);
    const lastSeenAt = readLastSeenAt(migrated);
    if (lastSeenAt !== null) lastVisibleAt = lastSeenAt;
    return {
      ...migrated,
      // Format 5 is the last change to the Cell grid. Format 6 only adds introSeen.
      needsRegeneration: migrated.format < 5,
      achievements: normalizeAchievements(migrated.achievements),
      introSeen: migrated.introSeen === true,
      tips: Array.isArray(migrated.tips) ? migrated.tips.filter((tip): tip is string => typeof tip === 'string') : [],
      autoBuyPiercing: migrated.autoBuyPiercing === true,
      piercingUnlocked: derivePiercingUnlocked(migrated),
      lastSeenAt,
      prestigePoints: derivePrestigePoints(migrated),
      rebootCount: deriveRebootCount(migrated),
      architectureTier: deriveArchitectureTier(migrated),
      cellArchitectureUnlocked: migrated.format >= 13 && migrated.cellArchitectureUnlocked === true,
      chipArchitectureUnlocked: migrated.format >= 14 && migrated.chipArchitectureUnlocked === true,
      bankArchitectureUnlocked: migrated.format >= 14 && migrated.bankArchitectureUnlocked === true,
      cellBoard: migrated.format >= 13 ? migrated.cellBoard : undefined,
      tierBoard: migrated.format >= 14 ? migrated.tierBoard : undefined,
    };
  } catch {
    return null;
  }
}

export function deleteSave(): void {
  try {
    localStorage.removeItem(SAVE.key);
  } catch {
    // Nothing to delete if storage is blocked.
  }
}

// Settings are kept apart, so "Reset game" does not change them.
export function readMuted(): boolean {
  try {
    const settings: { muted?: unknown } | null = JSON.parse(localStorage.getItem(SOUND.settingsKey) ?? 'null');
    return settings?.muted === true;
  } catch {
    return false;
  }
}

export function writeMuted(muted: boolean): void {
  try {
    localStorage.setItem(SOUND.settingsKey, JSON.stringify({ muted }));
  } catch {
    // The choice lasts until the page closes.
  }
}

// The chosen language lives in its own key. Invalid values are ignored.
export function readLocale(): Locale | null {
  try {
    const value = localStorage.getItem(LOCALE.key);
    return value === 'en' || value === 'es' ? value : null;
  } catch {
    return null;
  }
}

export function writeLocale(locale: Locale): void {
  try {
    localStorage.setItem(LOCALE.key, locale);
  } catch {
    // The choice lasts until the page closes.
  }
}

// The best progress ever reached. It lives in its own key, so it survives
// "New game" and "Reset game".
export interface BestRecord {
  bestRamKb: number;
  bestSector: number;
  bestLocation: string;
  bestBank?: number;
  bestChip?: number;
  bestCell?: number;
}

export function readRecord(): BestRecord | null {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(RECORD.key) ?? 'null');
    return isValidRecord(data) ? data : null;
  } catch {
    return null;
  }
}

export function writeRecord(record: BestRecord): void {
  try {
    localStorage.setItem(RECORD.key, JSON.stringify(record));
  } catch {
    // The record lasts until the page closes.
  }
}

// Returns the improved record to store, or null when nothing got better.
export function updateBestRecord(current: BestRecord | null, next: BestRecord): BestRecord | null {
  if (current && next.bestRamKb <= current.bestRamKb) return null;
  return next;
}

function isValidRecord(data: unknown): data is BestRecord {
  if (!data || typeof data !== 'object') return false;
  const saved = data as Record<string, unknown>;
  const optionalCount = (value: unknown): boolean => value === undefined || isCount(value);
  return (
    typeof saved.bestRamKb === 'number' &&
    Number.isFinite(saved.bestRamKb) &&
    saved.bestRamKb >= 0 &&
    isCount(saved.bestSector) &&
    saved.bestSector >= 1 &&
    typeof saved.bestLocation === 'string' &&
    optionalCount(saved.bestBank) &&
    optionalCount(saved.bestChip) &&
    optionalCount(saved.bestCell)
  );
}

function clampLevel(id: string, value: number): number {
  const upgrade = UPGRADES.find((item) => item.id === id);
  if (!upgrade) return value;
  return Math.min(value, upgrade.maxLevel);
}

function geometricSum(basePrice: number, growth: number, fromLevel: number, count: number): number {
  let total = 0;
  for (let level = fromLevel; level < fromLevel + count; level++) {
    total += Math.floor(basePrice * growth ** level);
  }
  return total;
}

function migratePulseUpgrades(levels: Record<string, number>): Record<string, number> {
  const next = { ...levels };
  const oldSpeed = next.pulseSpeed;
  const oldDamage = next.pulseDamage;
  delete next.pulseSpeed;
  delete next.pulseDamage;

  if (oldSpeed !== undefined) {
    for (const id of ['normalPulseSpeed', 'explosivePulseSpeed', 'piercingPulseSpeed']) {
      if (next[id] === undefined) next[id] = clampLevel(id, oldSpeed);
    }
  }
  if (oldDamage !== undefined) {
    for (const id of ['normalPulseDamage', 'explosivePulseDamage', 'piercingPulseDamage']) {
      if (next[id] === undefined) next[id] = clampLevel(id, oldDamage);
    }
  }
  for (const id of ['normalPulseSize', 'explosivePulseSize', 'piercingPulseSize']) {
    if (next[id] === undefined) next[id] = 0;
  }
  return next;
}

// Saves made before 0.4.2 called pulses "balls". Older saves also stored global pulse upgrades.
function upgradeOldNames(data: StoredSave): StoredSave {
  const { extraBall, ballSpeed, ...levels } = data.levels;
  if (extraBall !== undefined) levels.extraPulse = extraBall;
  if (ballSpeed !== undefined) levels.pulseSpeed = ballSpeed;
  return { ...data, levels: migratePulseUpgrades(levels) };
}

function migrateTemporaryPiercing(data: StoredSave): StoredSave {
  const levels = { ...data.levels };
  let cycles = data.cycles;
  if (data.format < 9) {
    const oldPiercing = levels.piercingPulse;
    if (typeof oldPiercing === 'number' && oldPiercing > 0) {
      cycles += geometricSum(800, 2.4, 0, oldPiercing);
    }
    delete levels.piercingPulse;

    const piercingDamage = levels.piercingPulseDamage;
    if (typeof piercingDamage === 'number' && piercingDamage > 5) {
      cycles += geometricSum(220, 2.2, 5, piercingDamage - 5);
      levels.piercingPulseDamage = 5;
    }
  }
  return {
    ...data,
    cycles,
    levels,
    autoBuyPiercing: data.autoBuyPiercing === true,
  };
}

function deriveArchitectureTier(data: StoredSave): ArchitectureTier {
  if (data.format < 13) return 'bit';
  if (data.format < 14) return data.architectureTier === 'cell' ? 'cell' : 'bit';
  const tier = data.architectureTier;
  return tier === 'cell' || tier === 'chip' || tier === 'bank' ? tier : 'bit';
}

function derivePrestigePoints(data: StoredSave): number {  return data.format >= 12 && typeof data.prestigePoints === 'number'
    ? data.prestigePoints
    : 0;
}

function deriveRebootCount(data: StoredSave): number {
  return data.format >= 12 && typeof data.rebootCount === 'number'
    ? data.rebootCount
    : 0;
}

function derivePiercingUnlocked(data: StoredSave): boolean {
  if (data.format >= 10) return data.piercingUnlocked === true;
  const levels = data.levels;
  return (
    (levels.piercingPulseDamage ?? 0) > 0 ||
    (levels.piercingPulseSpeed ?? 0) > 0 ||
    (levels.piercingPulseSize ?? 0) > 0 ||
    data.autoBuyPiercing === true
  );
}

// Formats before 11 have no timestamp. A bad value never gives offline time.
function readLastSeenAt(data: StoredSave): number | null {
  if (data.format < 11) return null;
  const value = data.lastSeenAt;
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : null;
}

function isCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

function isValidArchitecture(data: Record<string, unknown>, format: number): boolean {
  if (format < 13) return true;
  if (format === 13) {
    return (
      (data.architectureTier === 'bit' || data.architectureTier === 'cell') &&
      typeof data.cellArchitectureUnlocked === 'boolean' &&
      (data.cellBoard === undefined || isValidCellBoard(data.cellBoard)) &&
      (data.architectureTier !== 'cell' || isValidCellBoard(data.cellBoard))
    );
  }
  const tier = data.architectureTier;
  if (tier !== 'bit' && tier !== 'cell' && tier !== 'chip' && tier !== 'bank') return false;
  for (const key of ['cellArchitectureUnlocked', 'chipArchitectureUnlocked', 'bankArchitectureUnlocked']) {
    if (data[key] !== undefined && typeof data[key] !== 'boolean') return false;
  }
  if (tier === 'bit') return data.tierBoard === undefined;
  return isValidTierBoard(data.tierBoard, tier);
}

function isHealthString(text: unknown): text is string {
  return typeof text === 'string' && text.length === BITS_PER_SECTOR && /^[0-9a-z]+$/.test(text);
}

function isBitString(text: unknown): text is string {
  return typeof text === 'string' && text.length === BITS_PER_SECTOR && /^[01.]+$/.test(text);
}

// Bad achievement data never rejects the save. Unknown ids are removed later.
function normalizeAchievements(data: unknown): AchievementData | undefined {
  if (!data || typeof data !== 'object') return undefined;
  const saved = data as { completed?: unknown; stats?: unknown };
  const completed = Array.isArray(saved.completed)
    ? saved.completed.filter((id): id is string => typeof id === 'string')
    : [];
  const stats = (saved.stats && typeof saved.stats === 'object' ? saved.stats : {}) as Partial<Record<StatKey, unknown>>;
  const count = (value: unknown): number => (isCount(value) ? value : 0);
  return {
    completed,
    stats: {
      bitsCleared: count(stats.bitsCleared),
      sectorsCleared: count(stats.sectorsCleared),
      pinsKnocked: count(stats.pinsKnocked),
      platesBroken: count(stats.platesBroken),
      cyclesEarned: count(stats.cyclesEarned),
    },
  };
}

function isValid(data: unknown): data is StoredSave {
  if (!data || typeof data !== 'object') return false;
  const saved = data as Record<string, unknown>;
  const format = saved.format;
  if (typeof format !== 'number' || ![1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14].includes(format)) return false;

  const shieldsValid =
    format < 4 ||
    (Array.isArray(saved.shields) && saved.shields.every((shield) => isValidShieldData(shield)));
  const hasHealth = format >= 2 ? (isHealthString(saved.health) && isHealthString(saved.maxHealth)) : true;
  const autoBuyValid = format < 9 || typeof saved.autoBuyPiercing === 'boolean';
  const piercingValid = format < 10 || typeof saved.piercingUnlocked === 'boolean';
  const prestigeValid =
    format < 12 || (isCount(saved.prestigePoints) && isCount(saved.rebootCount));
  const architectureValid = isValidArchitecture(saved, format);
  const levels = saved.levels;
  return (
    shieldsValid &&
    isCount(saved.cycles) &&
    isCount(saved.sector) &&
    saved.sector >= 1 &&
    saved.sector <= TOTAL_SECTORS &&
    isBitString(saved.bits) &&
    hasHealth &&
    autoBuyValid &&
    piercingValid &&
    prestigeValid &&
    architectureValid &&
    typeof levels === 'object' &&
    levels !== null &&
    Object.values(levels).every(isCount)
  );
}
