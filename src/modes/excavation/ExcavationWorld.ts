export const EXCAVATION_WORLD = {
  width: 2560,
  height: 2048,
  cellCount: 2560 * 2048,
  centerX: 1280,
  centerY: 1024,
  roomWidth: 18,
  roomHeight: 14,
} as const;

export type ExcavationWorld = Uint8Array;

export function createExcavationWorld(): ExcavationWorld {
  const world = new Uint8Array(EXCAVATION_WORLD.cellCount);
  for (let y = 0; y < EXCAVATION_WORLD.height; y++) {
    for (let x = 0; x < EXCAVATION_WORLD.width; x++) {
      const index = y * EXCAVATION_WORLD.width + x;
      const hash = (x * 374761393 + y * 668265263) ^ (x * y * 1447);
      world[index] = (hash & 1) === 0 ? 1 : 2;
    }
  }
  excavateStartingRoom(world);
  return world;
}

export function excavateStartingRoom(world: ExcavationWorld): void {
  const left = EXCAVATION_WORLD.centerX - Math.floor(EXCAVATION_WORLD.roomWidth / 2);
  const top = EXCAVATION_WORLD.centerY - Math.floor(EXCAVATION_WORLD.roomHeight / 2);
  for (let y = top; y < top + EXCAVATION_WORLD.roomHeight; y++) {
    for (let x = left; x < left + EXCAVATION_WORLD.roomWidth; x++) {
      world[y * EXCAVATION_WORLD.width + x] = 0;
    }
  }
}

export function countExcavated(world: ExcavationWorld): number {
  let count = 0;
  for (let i = 0; i < world.length; i++) {
    if (world[i] === 0) count++;
  }
  return count;
}

export function isExcavated(world: ExcavationWorld, x: number, y: number): boolean {
  if (x < 0 || y < 0 || x >= EXCAVATION_WORLD.width || y >= EXCAVATION_WORLD.height) return false;
  return world[y * EXCAVATION_WORLD.width + x] === 0;
}

export function isInTwoCellContour(world: ExcavationWorld, x: number, y: number): boolean {
  if (x < 0 || y < 0 || x >= EXCAVATION_WORLD.width || y >= EXCAVATION_WORLD.height) return false;
  if (world[y * EXCAVATION_WORLD.width + x] === 0) return true;
  const minX = Math.max(0, x - 2);
  const maxX = Math.min(EXCAVATION_WORLD.width - 1, x + 2);
  const minY = Math.max(0, y - 2);
  const maxY = Math.min(EXCAVATION_WORLD.height - 1, y + 2);
  for (let py = minY; py <= maxY; py++) {
    for (let px = minX; px <= maxX; px++) {
      if (world[py * EXCAVATION_WORLD.width + px] === 0) return true;
    }
  }
  return false;
}

export function excavateWorldCell(world: ExcavationWorld, index: number): number {
  if (index < 0 || index >= world.length) return 0;
  const value = world[index];
  if (value === 0) return 0;
  world[index] = 0;
  return value;
}

export function excavationCycleReward(worldValue: number): number {
  if (worldValue === 1) return 1;
  if (worldValue === 2) return 3;
  return 0;
}
