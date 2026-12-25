import { createExcavationWorld, EXCAVATION_WORLD, type ExcavationWorld } from './ExcavationWorld.js';
import type { ExcavationPulseType, ExcavationUpgradeLevels } from './ExcavationShop.js';

import { readProgress, type ExcavationProgress } from './ExcavationAchievements.js';

export const EXCAVATION_SAVE_KEY = '640k-enough-excavation-save';

interface ExcavationSaveFormat2 {
  format: 2;
  progress: number;
  cpuCycles: number;
  map: string;
}

interface ExcavationSaveFormat3 {
  format: 3;
  progress: number;
  cpuCycles: number;
  map: string;
  pulseCount: number;
}

interface ExcavationSaveFormat4 {
  format: 4;
  progress: number;
  cpuCycles: number;
  map: string;
  pulseTypes: ExcavationPulseType[];
  upgrades: ExcavationUpgradeLevels;
  /** Missing in saves made before 1.4.0. */
  achievements?: ExcavationProgress;
}

export type ExcavationSaveData = ExcavationSaveFormat2 | ExcavationSaveFormat3 | ExcavationSaveFormat4;

interface LegacyExcavationSaveData {
  progress: number;
}

export function excavatedMask(world: ExcavationWorld): Uint8Array {
  const mask = new Uint8Array(Math.ceil(EXCAVATION_WORLD.cellCount / 8));
  for (let i = 0; i < world.length; i++) {
    if (world[i] === 0) mask[i >> 3] |= 1 << (i & 7);
  }
  return mask;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

function base64ToBytes(value: string): Uint8Array {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

export function serializeExcavatedMap(world: ExcavationWorld): string {
  return bytesToBase64(excavatedMask(world));
}

export function deserializeExcavatedMap(map: string): ExcavationWorld {
  const mask = base64ToBytes(map);
  const expectedLength = Math.ceil(EXCAVATION_WORLD.cellCount / 8);
  if (mask.length !== expectedLength) throw new Error('Invalid Excavation map length');
  const world = createExcavationWorld();
  for (let i = 0; i < world.length; i++) {
    if ((mask[i >> 3] & (1 << (i & 7))) !== 0) world[i] = 0;
    else if (world[i] === 0) world[i] = ((i & 1) === 0 ? 1 : 2);
  }
  return world;
}

function validNonNegative(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

function validPulseCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

function validPulseTypes(value: unknown): value is ExcavationPulseType[] {
  return Array.isArray(value) && value.every((type) => type === 'normal' || type === 'explosive' || type === 'piercing');
}

export function readExcavationSave(): ExcavationSaveData | null {
  try {
    const raw = localStorage.getItem(EXCAVATION_SAVE_KEY);
    if (!raw) return null;
    const data: unknown = JSON.parse(raw);
    if (typeof data !== 'object' || data === null) return null;
    const record = data as {
      format?: unknown;
      progress?: unknown;
      cpuCycles?: unknown;
      map?: unknown;
      pulseCount?: unknown;
      pulseTypes?: unknown;
      upgrades?: unknown;
      achievements?: unknown;
    } & LegacyExcavationSaveData;
    if (record.format === 4) {
      if (!validNonNegative(record.progress) || !validNonNegative(record.cpuCycles) || typeof record.map !== 'string' || !validPulseTypes(record.pulseTypes) || typeof record.upgrades !== 'object' || record.upgrades === null) return null;
      deserializeExcavatedMap(record.map);
      return { format: 4, progress: record.progress, cpuCycles: record.cpuCycles, map: record.map, pulseTypes: record.pulseTypes, upgrades: record.upgrades as ExcavationUpgradeLevels, achievements: readProgress(record.achievements) };
    }
    if (record.format === 3) {
      if (!validNonNegative(record.progress) || !validNonNegative(record.cpuCycles) || typeof record.map !== 'string' || !validPulseCount(record.pulseCount)) return null;
      deserializeExcavatedMap(record.map);
      return { format: 3, progress: record.progress, cpuCycles: record.cpuCycles, map: record.map, pulseCount: record.pulseCount };
    }
    if (record.format === 2) {
      if (!validNonNegative(record.progress) || !validNonNegative(record.cpuCycles) || typeof record.map !== 'string') return null;
      deserializeExcavatedMap(record.map);
      return { format: 2, progress: record.progress, cpuCycles: record.cpuCycles, map: record.map };
    }
    if (validNonNegative(record.progress)) return { format: 2, progress: record.progress, cpuCycles: 0, map: '' };
    return null;
  } catch {
    return null;
  }
}

export function writeExcavationSave(data: ExcavationSaveData | { progress: number }): void {
  try {
    const normalized: ExcavationSaveData = Object.prototype.hasOwnProperty.call(data, 'format')
      // The union is narrowed by the runtime shape check above.
      ? data as ExcavationSaveData
      : { format: 2, progress: (data as { progress: number }).progress, cpuCycles: 0, map: '' };
    localStorage.setItem(EXCAVATION_SAVE_KEY, JSON.stringify(normalized));
  } catch {
    // Storage may be unavailable; the in-memory run can continue.
  }
}

export function deleteExcavationSave(): void {
  try {
    localStorage.removeItem(EXCAVATION_SAVE_KEY);
  } catch {
    // Storage may be unavailable; the in-memory run can still restart.
  }
}
