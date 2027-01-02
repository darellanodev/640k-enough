import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ExcavationGame } from '../../src/modes/excavation/ExcavationGame.js';
import { EXCAVATION_SAVE_KEY, readExcavationSave } from '../../src/modes/excavation/ExcavationSave.js';

const controls = vi.hoisted(() => ({
  newRun: (_mode: string) => {},
  finishIntro: () => {},
  classicWrite: vi.fn(),
}));

// Main's unrelated Classic UI/game and audio are faked. Excavation, its save
// reader/writer and the actual page-event registration in main are real.
vi.mock('../../src/modes/classic/UI.js', () => ({
  UI: class {
    constructor() {
      return new Proxy(this, { get: (_, name) => {
        if (name === 'bindTitleScreen') return (_resume: unknown, start: typeof controls.newRun) => { controls.newRun = start; };
        if (name === 'bindIntro') return (_pause: unknown, finish: typeof controls.finishIntro) => { controls.finishIntro = finish; };
        return () => {};
      } });
    }
  },
}));
vi.mock('../../src/modes/classic/Game.js', () => ({
  Game: class {
    state = { autoBuyPiercing: false };
    offlinePending = false;
    paused = true;
    getState() { return this.state; }
    getSaveData() { return {}; }
    getAchievementItems() { return []; }
    getArchitectureCards() { return []; }
    getTemporaryPiercingItem() { return null; }
    setPrestige() {}
    resetRun() {}
    resetAchievements() {}
    start() {}
  },
}));
vi.mock('../../src/modes/classic/Shop.js', () => ({ Shop: class { levels = {}; getItems() { return []; } reset() {} } }));
vi.mock('../../src/modes/classic/Prestige.js', () => ({ Prestige: class { points = 0; rebootCount = 0; load() {} } }));
vi.mock('../../src/modes/classic/Save.js', () => ({
  readLocale: () => 'en', readMuted: () => true, readSave: () => null, readRecord: () => null,
  writeSave: controls.classicWrite, updateBestRecord: () => null, deleteSave: () => {},
}));
vi.mock('../../src/modes/classic/Offline.js', () => ({}));
vi.mock('../../src/modes/classic/config.js', () => ({ SAVE: { intervalMs: 5000 }, DEBUG_MODE: false }));
vi.mock('../../src/shared/Sound.js', () => ({ Sound: class { muted = true; } }));

class FakeCanvas extends EventTarget {
  parentElement = null;
  width = 960;
  height = 600;
  getBoundingClientRect() { return { left: 0, top: 0, width: this.width, height: this.height }; }
}
class FakeDocument extends EventTarget {
  hidden = false;
  documentElement = { lang: 'en' };
  constructor(private canvas: FakeCanvas) { super(); }
  getElementById(id: string) { return id === 'game-canvas' ? this.canvas : null; }
}

let canvas: FakeCanvas;
let page: FakeDocument;
let browser: EventTarget;
let storage: Map<string, string>;

beforeEach(async () => {
  vi.resetModules();
  vi.useFakeTimers();
  controls.classicWrite.mockClear();
  canvas = new FakeCanvas();
  page = new FakeDocument(canvas);
  browser = new EventTarget();
  storage = new Map();
  vi.stubGlobal('HTMLCanvasElement', FakeCanvas);
  vi.stubGlobal('document', page);
  vi.stubGlobal('window', browser);
  vi.stubGlobal('requestAnimationFrame', () => 1);
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
    removeItem: (key: string) => storage.delete(key),
  });
  await import('../../src/main.js');
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function mineBit(offset = -4.5): void {
  // Click the solid bit just outside the starting room, before the autosave.
  for (const type of ['pointerdown', 'pointerup']) {
    canvas.dispatchEvent(Object.assign(new Event(type), {
      isPrimary: true, button: 0, clientX: 480 + offset * 9.6, clientY: 300,
    }));
  }
}

function dispatchExit(event: 'pagehide' | 'visibilitychange'): void {
  if (event === 'pagehide') browser.dispatchEvent(new Event(event));
  else {
    page.hidden = true;
    page.dispatchEvent(new Event(event));
  }
}

describe('Excavation page saves', () => {
  it.each(['pagehide', 'visibilitychange'] as const)('saves latest mined progress on %s', (event) => {
    controls.newRun('excavation');
    mineBit();
    expect(storage.has(EXCAVATION_SAVE_KEY)).toBe(false);
    dispatchExit(event);
    // The first mined bit earns 3 cycles plus the first achievement's 5.
    expect(readExcavationSave()).toMatchObject({ format: 4, cpuCycles: 8, progress: 49 / 5_242_880 });
    // A fresh game can resume the saved progress.
    const restored = new ExcavationGame(canvas as unknown as HTMLCanvasElement, () => {});
    expect(restored.getState()).toEqual({ cpuCycles: 8, excavatedCount: 49 });
    expect(controls.classicWrite).not.toHaveBeenCalled();
  });

  it('saves newer progress when pagehide follows a hidden save', () => {
    controls.newRun('excavation');
    mineBit();
    dispatchExit('visibilitychange');
    const hiddenSave = readExcavationSave();
    expect(hiddenSave?.progress).toBe(49 / 5_242_880);

    // Progress may still advance between visibilitychange and pagehide.
    mineBit(-5.5);
    dispatchExit('pagehide');
    const exitSave = readExcavationSave();
    expect(exitSave?.progress).toBe(50 / 5_242_880);
    expect(exitSave?.cpuCycles).toBeGreaterThan(hiddenSave!.cpuCycles);
  });

  it('does not write an Excavation save on the title screen or when the page becomes visible', () => {
    dispatchExit('pagehide');
    dispatchExit('visibilitychange');
    expect(storage.has(EXCAVATION_SAVE_KEY)).toBe(false);
    controls.newRun('excavation');
    mineBit();
    page.hidden = false;
    page.dispatchEvent(new Event('visibilitychange'));
    expect(storage.has(EXCAVATION_SAVE_KEY)).toBe(false);
  });

  it('retains Classic page saves without creating an Excavation save', () => {
    controls.newRun('classic');
    controls.finishIntro();
    controls.classicWrite.mockClear();
    dispatchExit('pagehide');
    dispatchExit('visibilitychange');
    expect(controls.classicWrite.mock.calls.map((call) => call[1])).toEqual([false, false]);
    expect(storage.has(EXCAVATION_SAVE_KEY)).toBe(false);
  });
});
