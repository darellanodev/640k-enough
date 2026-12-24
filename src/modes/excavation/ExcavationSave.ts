export const EXCAVATION_SAVE_KEY = '640k-enough-excavation-save';

export interface ExcavationSaveData {
  progress: number;
}

export function readExcavationSave(): ExcavationSaveData | null {
  try {
    const raw = localStorage.getItem(EXCAVATION_SAVE_KEY);
    if (!raw) return null;
    const data: unknown = JSON.parse(raw);
    if (typeof data !== 'object' || data === null) return null;
    const progress = (data as { progress?: unknown }).progress;
    return typeof progress === 'number' && Number.isFinite(progress) ? { progress } : null;
  } catch {
    return null;
  }
}

export function writeExcavationSave(data: ExcavationSaveData): void {
  try {
    localStorage.setItem(EXCAVATION_SAVE_KEY, JSON.stringify(data));
  } catch {
    // Storage may be unavailable; the in-memory run can continue.
  }
}
