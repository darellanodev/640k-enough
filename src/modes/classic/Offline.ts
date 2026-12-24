import {
  BITS_PER_SECTOR,
  OFFLINE,
  PROTECTED,
  PULSE,
  REWARD,
  SHIELD,
  TIER_ARCHITECTURES,
  TOTAL_BITS,
  TOTAL_SECTORS,
} from './config.js';
import type { ArchitectureTier } from './config.js';

// Estimates progress made while the page was closed.
// It is pure and deterministic: no canvas, no timers, no random numbers.

type TierBoardTier = Exclude<ArchitectureTier, 'bit'>;

export interface OfflinePulse {
  type: 'normal' | 'explosive';
  speed: number;
  damage: number;
  radius: number;
  tier?: ArchitectureTier;
}

export interface OfflineInput {
  sector: number;
  remainingBits: number;
  bitsLeft: number;
  pulses: OfflinePulse[];
  cycleMultiplier?: number;
  tier?: ArchitectureTier;
}

export interface OfflineResult {
  elapsedSeconds: number;
  appliedSeconds: number;
  capped: boolean;
  bitsCleared: number;
  sectorsCleared: number;
  cyclesEarned: number;
  finalSector: number;
  bitsLeft: number;
  partialBits: number;
  finished: boolean;
}

const AVERAGE_PINS = 11;
const AVERAGE_REWARD = (REWARD.zero + REWARD.one) / 2;

export function calculateOffline(elapsedSeconds: number, input: OfflineInput): OfflineResult | null {
  if (!Number.isFinite(elapsedSeconds) || elapsedSeconds < OFFLINE.minSeconds) return null;
  if (input.bitsLeft <= 0 || input.bitsLeft > TOTAL_BITS) return null;

  const tier = input.tier ?? 'bit';
  const pulses = input.pulses.filter(
    (pulse) => (pulse.type === 'normal' || pulse.type === 'explosive') && (pulse.tier ?? 'bit') === tier,
  );
  if (pulses.length === 0) return null;

  const baseRadius = tier === 'bit' ? PULSE.radius : TIER_ARCHITECTURES[tier].pulse.radius;
  const damagePerSecond = totalDamagePerSecond(pulses, baseRadius);
  if (damagePerSecond <= 0) return null;

  const averageDamage = meanDamage(pulses, baseRadius);
  const maxSeconds = OFFLINE.maxHours * 3600;
  const capped = elapsedSeconds >= maxSeconds;
  const appliedSeconds = Math.min(elapsedSeconds, maxSeconds);
  const multiplier =
    typeof input.cycleMultiplier === 'number' && Number.isFinite(input.cycleMultiplier) && input.cycleMultiplier > 0
      ? input.cycleMultiplier
      : 1;

  const budget = appliedSeconds * OFFLINE.efficiency * damagePerSecond;

  if (tier !== 'bit') {
    return calculateTierOffline({
      tier,
      input,
      elapsedSeconds,
      appliedSeconds,
      capped,
      budget,
      averageDamage,
      multiplier,
    });
  }

  let remainingBudget = budget;
  const startSector = clampSector(input.sector);
  let sector = startSector;
  let sectorBits = Math.min(input.bitsLeft, BITS_PER_SECTOR, Math.max(0, input.remainingBits));
  let bitsLeft = input.bitsLeft;
  let bitsCleared = 0;
  let sectorsCleared = 0;
  let cyclesEarned = 0;
  let partialBits = 0;

  while (remainingBudget > 0 && sector <= TOTAL_SECTORS && bitsLeft > 0) {
    const available = Math.min(sectorBits, bitsLeft);
    const extraHp = sectorExtraHp(sector);
    const hpPerBit = 1 + extraHp + shieldHp(sector, averageDamage) / BITS_PER_SECTOR;
    const fullCost = available * hpPerBit;

    if (remainingBudget >= fullCost) {
      remainingBudget -= fullCost;
      bitsCleared += available;
      bitsLeft -= available;
      cyclesEarned += sectorCycles(sector, available);
      if (sectorBits >= BITS_PER_SECTOR) {
        sectorsCleared++;
        sector++;
        sectorBits = BITS_PER_SECTOR;
      } else {
        // A partly cleared current sector counts as one finished Cell.
        sectorsCleared++;
        sector++;
        sectorBits = BITS_PER_SECTOR;
      }
      continue;
    }

    partialBits = Math.min(available, Math.floor(remainingBudget / hpPerBit));
    remainingBudget = 0;
    if (partialBits > 0) {
      bitsCleared += partialBits;
      bitsLeft -= partialBits;
      cyclesEarned += sectorCycles(sector, partialBits);
    }
    break;
  }

  const finalSector = Math.min(sector, TOTAL_SECTORS);
  const finished = bitsLeft <= 0;

  return {
    elapsedSeconds,
    appliedSeconds,
    capped,
    bitsCleared,
    sectorsCleared,
    cyclesEarned: Math.floor(cyclesEarned * multiplier),
    finalSector: finished ? TOTAL_SECTORS : finalSector,
    bitsLeft: Math.max(0, bitsLeft),
    partialBits,
    finished,
  };
}

interface TierOfflineParams {
  tier: TierBoardTier;
  input: OfflineInput;
  elapsedSeconds: number;
  appliedSeconds: number;
  capped: boolean;
  budget: number;
  averageDamage: number;
  multiplier: number;
}

function calculateTierOffline({
  tier,
  input,
  elapsedSeconds,
  appliedSeconds,
  capped,
  budget,
  averageDamage,
  multiplier,
}: TierOfflineParams): OfflineResult {
  const config = TIER_ARCHITECTURES[tier];
  const span = config.sectorsPerUnit;
  const boardSpan = span * config.unitsPerBoard;
  const boardBits = boardSpan * BITS_PER_SECTOR;
  const shieldPerBit = config.shield
    ? (config.shield.baseChance * config.shield.maxPerBoard * AVERAGE_PINS * averageDamage) / boardBits
    : 0;

  let remainingBudget = budget;
  const startSector = clampSector(input.sector);
  let sector = startSector;
  let partialUnitStart: number | null = null;
  let bitsLeft = input.bitsLeft;
  let bitsCleared = 0;
  let sectorsCleared = 0;
  let cyclesEarned = 0;
  let partialBits = 0;

  while (remainingBudget > 0 && sector <= TOTAL_SECTORS && bitsLeft > 0) {
    const unitStart = Math.floor((sector - 1) / span) * span + 1;
    const unitEnd = Math.min(TOTAL_SECTORS, unitStart + span - 1);
    const remainingSectors = unitEnd - sector + 1;
    const unitBits = remainingSectors * BITS_PER_SECTOR;
    const unitExtra = averageExtraHp(sector, unitEnd);
    const hpPerBit = 1 + unitExtra + shieldPerBit;
    const fullCost = unitBits * hpPerBit;

    if (remainingBudget >= fullCost) {
      remainingBudget -= fullCost;
      bitsCleared += unitBits;
      bitsLeft -= unitBits;
      sectorsCleared += remainingSectors;
      cyclesEarned += tierBitsCycles(unitBits, unitExtra);
      sector = unitEnd + 1;
      continue;
    }

    const fraction = Math.min(1, remainingBudget / Math.max(1, fullCost));
    const partialCleared = Math.floor(unitBits * fraction);
    bitsCleared += partialCleared;
    bitsLeft -= partialCleared;
    cyclesEarned += Math.floor(unitBits * fraction * AVERAGE_REWARD * (1 + unitExtra));
    partialBits = Math.floor(remainingBudget);
    partialUnitStart = unitStart;
    remainingBudget = 0;
    break;
  }

  const finished = bitsLeft <= 0;
  const finalSector = finished
    ? TOTAL_SECTORS
    : Math.min(TOTAL_SECTORS, partialUnitStart ?? sector);

  return {
    elapsedSeconds,
    appliedSeconds,
    capped,
    bitsCleared,
    sectorsCleared,
    cyclesEarned: Math.floor(cyclesEarned * multiplier),
    finalSector,
    bitsLeft: Math.max(0, bitsLeft),
    partialBits,
    finished,
  };
}

function averageExtraHp(fromSector: number, toSector: number): number {
  let total = 0;
  let count = 0;
  for (let sector = fromSector; sector <= toSector; sector += 1) {
    total += sectorExtraHp(sector);
    count += 1;
  }
  return count > 0 ? total / count : 0;
}

function tierBitsCycles(bits: number, extraHp: number): number {
  return Math.floor(bits * AVERAGE_REWARD * (1 + extraHp));
}

// Seconds since the page was last seen. A missing or bad mark means zero.
export function offlineElapsedSeconds(lastSeenAt: number | null, now = Date.now()): number {
  if (lastSeenAt === null || !Number.isFinite(lastSeenAt) || !Number.isFinite(now)) return 0;
  return Math.max(0, (now - lastSeenAt) / 1000);
}

export function formatDuration(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  if (hours > 0) return `${hours}h ${minutes}m`;
  if (minutes > 0) return `${minutes}m`;
  return `${total}s`;
}

function clampSector(sector: number): number {
  if (!Number.isFinite(sector)) return 1;
  return Math.min(TOTAL_SECTORS, Math.max(1, Math.floor(sector)));
}

function sectorChance(sector: number): number {
  if (sector < PROTECTED.firstSector) return 0;
  return Math.min(
    PROTECTED.maxChance,
    PROTECTED.baseChance + (sector - PROTECTED.firstSector) * PROTECTED.chancePerSector,
  );
}

function sectorTierHp(sector: number): number {
  let hp = 1;
  for (const [first, tierHp] of PROTECTED.healthTiers) {
    if (sector >= first) hp = tierHp;
  }
  return hp;
}

function sectorExtraHp(sector: number): number {
  return sectorChance(sector) * (sectorTierHp(sector) - 1);
}

function shieldHp(sector: number, averageDamage: number): number {
  const chance = sector === SHIELD.firstSector && SHIELD.guaranteedFirst ? 1 : SHIELD.baseChance;
  return AVERAGE_PINS * chance * averageDamage;
}

function sectorCycles(sector: number, bits: number): number {
  return Math.floor(bits * AVERAGE_REWARD * (1 + sectorExtraHp(sector)));
}

function pulseHitRate(pulse: OfflinePulse, baseRadius: number): number {
  const sizeFactor = 1 + ((pulse.radius - baseRadius) / baseRadius) * OFFLINE.sizeWeight;
  return (pulse.speed / OFFLINE.hitSpacing) * Math.max(0, sizeFactor);
}

function totalDamagePerSecond(pulses: OfflinePulse[], baseRadius: number): number {
  let total = 0;
  for (const pulse of pulses) {
    const blast = pulse.type === 'explosive' ? OFFLINE.blastFactor : 1;
    total += pulseHitRate(pulse, baseRadius) * pulse.damage * blast;
  }
  return total;
}

function meanDamage(pulses: OfflinePulse[], baseRadius: number): number {
  let weighted = 0;
  let weight = 0;
  for (const pulse of pulses) {
    const rate = pulseHitRate(pulse, baseRadius);
    weighted += rate * pulse.damage;
    weight += rate;
  }
  if (weight <= 0) return 0;
  return weighted / weight;
}
