import { SAVE, SOUND, TOTAL_SECTORS, BITS_PER_SECTOR } from './config.js';
import { isValidShieldData } from './Shield.js';

// Reads and writes the saved game in localStorage.
// Storage can be blocked or full, so every access is protected.

export function writeSave(data) {
  try {
    localStorage.setItem(SAVE.key, JSON.stringify({ format: SAVE.format, ...data }));
  } catch {
    // The game still works without saving.
  }
}

// Returns the saved game, or null if there is none or it is damaged.
export function readSave() {
  try {
    const data = JSON.parse(localStorage.getItem(SAVE.key));
    if (!isValid(data)) return null;
    const upgraded = upgradeOldNames(data);
    return {
      ...upgraded,
      needsRegeneration: upgraded.format < SAVE.format,
      achievements: normalizeAchievements(upgraded.achievements),
    };
  } catch {
    return null;
  }
}

export function deleteSave() {
  try {
    localStorage.removeItem(SAVE.key);
  } catch {
    // Nothing to delete if storage is blocked.
  }
}

// Settings are kept apart, so "Reset game" does not change them.
export function readMuted() {
  try {
    return JSON.parse(localStorage.getItem(SOUND.settingsKey))?.muted === true;
  } catch {
    return false;
  }
}

export function writeMuted(muted) {
  try {
    localStorage.setItem(SOUND.settingsKey, JSON.stringify({ muted }));
  } catch {
    // The choice lasts until the page closes.
  }
}

// Saves made before 0.4.2 called pulses "balls".
function upgradeOldNames(data) {
  const { extraBall, ballSpeed, ...levels } = data.levels;
  if (extraBall !== undefined) levels.extraPulse = extraBall;
  if (ballSpeed !== undefined) levels.pulseSpeed = ballSpeed;
  return { ...data, levels };
}

function isHealthString(text) {
  return typeof text === 'string' && text.length === BITS_PER_SECTOR && /^[0-9a-z]+$/.test(text);
}

function isBitString(text) {
  return typeof text === 'string' && text.length === BITS_PER_SECTOR && /^[01.]+$/.test(text);
}

// Bad achievement data never rejects the save. Unknown ids are removed later.
function normalizeAchievements(data) {
  if (!data || typeof data !== 'object') return undefined;
  const completed = Array.isArray(data.completed)
    ? data.completed.filter((id) => typeof id === 'string')
    : [];
  const stats = data.stats && typeof data.stats === 'object' ? data.stats : {};
  const count = (value) => (Number.isInteger(value) && value >= 0 ? value : 0);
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

function isValid(data) {
  const isCount = (value) => Number.isInteger(value) && value >= 0;
  const shieldsValid =
    data?.format < 4 ||
    (Array.isArray(data.shields) && data.shields.every((shield) => isValidShieldData(shield)));
  const hasHealth = data?.format >= 2 ? (isHealthString(data.health) && isHealthString(data.maxHealth)) : true;
  return (
    [1, 2, 3, 4, 5].includes(data?.format) &&
    shieldsValid &&
    isCount(data.cycles) &&
    isCount(data.sector) &&
    data.sector >= 1 &&
    data.sector <= TOTAL_SECTORS &&
    isBitString(data.bits) &&
    hasHealth &&
    typeof data.levels === 'object' &&
    data.levels !== null &&
    Object.values(data.levels).every(isCount)
  );
}
