import { Game } from './modes/classic/Game.js';
import { Shop } from './modes/classic/Shop.js';
import { Prestige } from './modes/classic/Prestige.js';
import { UI } from './modes/classic/UI.js';
import { Sound } from './shared/Sound.js';
import { readSave, writeSave, deleteSave, readMuted, writeMuted, readLocale, writeLocale, readRecord, writeRecord, updateBestRecord, getLastSeenAt } from './modes/classic/Save.js';
import type { BestRecord } from './modes/classic/Save.js';
import { calculateOffline, offlineElapsedSeconds } from './modes/classic/Offline.js';
import type { OfflineResult } from './modes/classic/Offline.js';
import { SAVE, DEBUG, DEBUG_MODE } from './modes/classic/config.js';
import { detectLocale, formatNumber, setLocale } from './shared/i18n.js';
import type { VictorySummary } from './modes/classic/types.js';
import { ExcavationGame } from './modes/excavation/ExcavationGame.js';
import { deleteExcavationSave, readExcavationSave } from './modes/excavation/ExcavationSave.js';

const canvas = document.getElementById('game-canvas');
if (!(canvas instanceof HTMLCanvasElement)) throw new Error('Missing #game-canvas in index.html');

const locale = readLocale() ?? detectLocale();
setLocale(locale);
document.documentElement.lang = locale;
const ui = new UI();
ui.localizeStatic();
let record: BestRecord | null = readRecord();
const titleSaves = (): Record<'classic' | 'excavation', boolean> => ({
  classic: readSave() !== null,
  excavation: readExcavationSave() !== null,
});
const excavation = new ExcavationGame(
  canvas,
  () => {
    ui.localizeStatic();
    ui.createShop(shop.getItems(), (id) => {
      if (shop.buy(id)) {
        sound.play('buy');
        refresh();
        save();
      }
    });
    ui.openTitleScreen(titleSaves(), record);
  },
  undefined,
  (state) => {
    const cycles = document.getElementById('cycles');
    if (cycles) cycles.textContent = formatNumber(state.cpuCycles);
    const chipLabel = document.getElementById('chip-progress-label');
    const chipProgress = document.getElementById('chip-progress');
    const chipFill = document.getElementById('chip-progress-fill');
    const bankLabel = document.getElementById('bank-progress-label');
    const bankProgress = document.getElementById('bank-progress');
    const bankFill = document.getElementById('bank-progress-fill');
    const percent = state.excavatedCount / 5_242_880 * 100;
    if (chipLabel) chipLabel.textContent = 'BITS EXCAVATED';
    if (chipProgress) chipProgress.textContent = `${formatNumber(state.excavatedCount)} / 5,242,880`;
    if (chipFill) chipFill.style.width = `${percent}%`;
    if (bankLabel) bankLabel.textContent = 'SYSTEM PROGRESS';
    if (bankProgress) bankProgress.textContent = `${formatNumber(percent, 2)}%`;
    if (bankFill) bankFill.style.width = `${percent}%`;
    const ramCleared = document.getElementById('ram-cleared');
    if (ramCleared) ramCleared.textContent = `${formatNumber(state.excavatedCount / 8192, 1)} / 640 KB`;
  },
);
const sound = new Sound(readMuted());
const saved = readSave();
const closedTips = new Set<string>(saved?.tips ?? []);
const game = new Game(
  canvas,
  refresh,
  (name) => sound.play(name),
  (achievement) => {
    sound.play('achievement');
    ui.showAchievement(achievement);
    ui.updateAchievements(game.getAchievementItems());
    refresh();
    save();
  },
  (id) => {
    if (closedTips.has(id)) return;
    ui.queueTip(id);
  },
  () => showVictory(),
  (chip) => ui.showChipCleared(chip),
  (bank) => ui.showBankCleared(bank),
  (capacity) => ui.showCapacityExpanded(capacity),
);
const shop = new Shop(game);
const prestige = new Prestige();
prestige.load(saved?.prestigePoints ?? 0, saved?.rebootCount ?? 0);
game.setPrestige(prestige.points, prestige.rebootCount);
let savingEnabled = true;
let introSeen = false;
let gameStarted = false;
let loopStarted = false;
// markSeen is passed through to Save.ts. Hidden autosaves keep the old mark.
function save(markSeen?: boolean) {
  // Never store a run before the player has chosen to start or resume one.
  if (!savingEnabled || !gameStarted) return;
  writeSave({ ...game.getSaveData(), prestigePoints: prestige.points, rebootCount: prestige.rebootCount, levels: shop.levels, introSeen, tips: [...closedTips] }, markSeen);
  saveRecord();
}

// Keep the historical best in its own key, untouched by a reset.
function saveRecord(): void {
  const state = game.getState();
  const improved = updateBestRecord(record, {
    bestRamKb: state.ramKb,
    bestSector: state.sector,
    bestLocation: state.locationPath,
    bestBank: state.bank,
    bestChip: state.chip,
    bestCell: state.cell,
  });
  if (!improved) return;
  record = improved;
  writeRecord(record);
  ui.setTitleRecord(record);
}

function startGame(): void {
  gameStarted = true;
  if (loopStarted) game.resume();
  else {
    loopStarted = true;
    game.start();
  }
}

function getVictorySummary(): VictorySummary {
  const state = game.getState();
  return {
    chipsTotal: prestige.points + state.pendingChips,
    chipsPending: state.pendingChips,
    reboots: prestige.rebootCount,
    cyclesEarned: game.getLifetimeCycles(),
  };
}

function showVictory(): void {
  game.pause();
  const summary = getVictorySummary();
  refresh();
  save(true);
  ui.openVictory(summary);
}

// Shared by the System tab confirmation and the direct victory modal reboot.
function performReboot(): void {
  const state = game.getState();
  prestige.reboot(
    { sector: state.sector, ramKb: state.ramKb },
    {
      resetRun: (multiplier) => {
        game.setPrestige(prestige.points, prestige.rebootCount);
        game.resetRun(multiplier);
      },
      resetShop: () => shop.reset(),
    },
  );
  refresh();
  save();
  startGame();
}

// Applies offline progress, saves a fresh mark and opens the summary.
function openOfflineSummary(offline: OfflineResult): void {
  gameStarted = true;
  game.applyOffline(offline);
  game.pause();
  save(true);
  refresh();
  ui.openOffline(offline);
}

// Applies offline progress and opens the summary. Returns true if it opened.
function showOfflineIfDue(): boolean {
  if (!gameStarted || game.offlinePending || game.state.finished) return false;
  const elapsed = offlineElapsedSeconds(getLastSeenAt());
  const offline = calculateOffline(elapsed, game.getOfflineInput());
  if (!offline || (offline.bitsCleared <= 0 && offline.cyclesEarned <= 0)) return false;
  openOfflineSummary(offline);
  return true;
}

// CONTINUE GAME: load the saved run and play it directly, with no intro.
function continueGame(): void {
  const current = readSave();
  if (!current) return;
  game.load(current);
  prestige.load(current.prestigePoints, current.rebootCount);
  game.setPrestige(prestige.points, prestige.rebootCount);
  shop.load(current.levels);
  game.reconcileRestoredPulses(current.levels);
  game.reconcileAchievements(shop.levels, shop.getTotalSpent());
  introSeen = current.introSeen === true;
  ui.createAchievements(game.getAchievementItems());
  refresh();
  ui.closeTitleScreen();

  if (game.state.finished) {
    gameStarted = true;
    game.pause();
    ui.openVictory(getVictorySummary());
    return;
  }

  const offline = calculateOffline(offlineElapsedSeconds(current.lastSeenAt), game.getOfflineInput());
  if (offline && (offline.bitsCleared > 0 || offline.cyclesEarned > 0)) {
    openOfflineSummary(offline);
    return;
  }

  startGame();
  save();
}

// NEW GAME: erase the saved run and open the System Intro first.
function newGame(): void {
  deleteSave();
  closedTips.clear();
  introSeen = false;
  prestige.load(0, 0);
  game.setPrestige(0, 0);
  game.piercingUnlocked = false;
  shop.reset();
  game.resetRun(1);
  game.resetAchievements();
  ui.createAchievements(game.getAchievementItems());
  refresh();
  ui.closeTitleScreen();
  ui.openIntro(true);
}

function refresh(state = game.getState()) {
  ui.update(state);
  ui.updateShop(shop.getItems());
  ui.updateArchitecture(game.getArchitectureCards());
  ui.updateTemporaryPiercing(game.getTemporaryPiercingItem(), game.state.autoBuyPiercing);
}

ui.setVersion(__APP_VERSION__);
ui.createShop(shop.getItems(), (id) => {
  if (shop.buy(id)) {
    sound.play('buy');
    refresh();
    save();
  }
});
ui.bindArchitecture((tier) => {
  if (game.buyArchitecture(tier)) {
    sound.play('buy');
    refresh();
    save();
  }
});
ui.bindTemporaryPiercing(
  () => {
    if (excavation.isRunning()) return;
    if (game.buyTemporaryPiercing()) {
      sound.play('buy');
      refresh();
      save();
    }
  },
  (enabled) => {
    if (excavation.isRunning()) return;
    game.setAutoBuyPiercing(enabled);
    refresh();
    save();
  },
);
ui.bindSound(sound.muted, () => {
  sound.muted = !sound.muted;
  writeMuted(sound.muted);
  return sound.muted;
});
ui.bindLanguageSelector((nextLocale) => {
  writeLocale(nextLocale);
  setLocale(nextLocale);
  document.documentElement.lang = nextLocale;
  ui.applyLanguage(nextLocale);
  ui.update(game.getState());
  refresh();
  // Classic just redrew the shared sidebar; Excavation takes it back.
  if (excavation.isRunning()) excavation.refreshInterface();
});
ui.updateLanguageButtons(locale);
// Audio can only start after the player does something.
// "true" runs this before the click reaches the game.
window.addEventListener('pointerdown', () => sound.unlock(), true);
window.addEventListener('keydown', () => sound.unlock(), true);
ui.bindReset(() => {
  savingEnabled = false; // Do not save again while the page reloads.
  deleteSave();
  location.reload();
});
ui.bindMemoryMap(
  () => game.getMemoryMapData(),
  () => game.pause(),
  () => game.resume(),
);
ui.bindIntro(
  () => {
    if (gameStarted) game.pause();
  },
  () => {
    introSeen = true;
    startGame();
    save();
  },
  () => {
    if (gameStarted) game.resume();
  },
  () => sound.playVoice(),
);
ui.bindHelp(
  () => {
    if (gameStarted) game.pause();
  },
  () => {
    if (gameStarted) game.resume();
  },
);
ui.bindTitleScreen(
  (mode) => {
    if (mode === 'classic') continueGame();
    else if (readExcavationSave()) {
      ui.closeTitleScreen();
      excavation.start();
    }
  },
  (mode) => {
    if (mode === 'classic') newGame();
    else {
      deleteExcavationSave();
      excavation.resetNewRun();
      ui.closeTitleScreen();
      excavation.start();
    }
  },
);
ui.bindPrestige({
  onRequest: () => {
    const state = game.getState();
    game.pause();
    ui.openRebootDialog(prestige.getPreview({ sector: state.sector, ramKb: state.ramKb }));
  },
  onConfirm: () => {
    ui.closeRebootDialog();
    performReboot();
  },
  onCancel: () => {
    if (gameStarted) game.resume();
  },
});
ui.bindVictory({
  onReboot: () => performReboot(),
  onTitle: () => {
    game.pause();
    save(true);
    ui.openTitleScreen(titleSaves(), record);
  },
  onVoice: () => sound.playVoice(),
});
ui.bindOffline(() => {
  game.finishOffline();
  if (game.state.finished) {
    refresh();
    save(true);
    return;
  }
  game.resume();
  startGame();
  refresh();
  save(true);
});
// Debug tools exist only when DEBUG_MODE is on.
if (DEBUG_MODE) {
  ui.bindDebug({
    onCycles: () => {
      game.addDebugCycles();
      refresh();
      save();
    },
    onClearCell: () => {
      game.clearCellNow();
      refresh();
      save();
    },
    onCompleteChip: () => {
      game.completeChipNow();
      refresh();
      save();
    },
    onCompleteBank: () => {
      game.completeBankNow();
      refresh();
      save();
    },
    onAdvanceBank: () => {
      game.advanceDebugBank();
      refresh();
      save();
    },
    onPrestigePoints: () => {
      prestige.addPoints(DEBUG.prestigePoints);
      game.setPrestige(prestige.points, prestige.rebootCount);
      refresh();
      save();
    },
    onOffline: () => {
      if (!gameStarted || game.offlinePending || game.state.finished) return;
      const offline = calculateOffline(DEBUG.offlineSeconds, game.getOfflineInput());
      if (!offline || (offline.bitsCleared <= 0 && offline.cyclesEarned <= 0)) return;
      openOfflineSummary(offline);
    },
    onComplete: () => {
      game.completeDebugRun();
      refresh();
      save();
    },
    onNextTier: () => {
      game.debugNextArchitecture();
      refresh();
      save();
    },
    onToCell: () => {
      game.debugSetTier('cell');
      refresh();
      save();
    },
    onToChip: () => {
      game.debugSetTier('chip');
      refresh();
      save();
    },
    onToBank: () => {
      game.debugSetTier('bank');
      refresh();
      save();
    },
  });
}
ui.onTipClosed = (id) => {
  closedTips.add(id);
  save();
};

// Start from a fresh run. The saved run is only loaded if the player continues.
ui.createAchievements(game.getAchievementItems());
refresh();

// The title screen is the front door for every launch.
ui.updateTemporaryPiercing(game.getTemporaryPiercingItem(), game.state.autoBuyPiercing);
ui.openTitleScreen(titleSaves(), record);

// Save often, and also when the player leaves or hides the page.
setInterval(() => save(), SAVE.intervalMs);
// While a summary is pending, the applied result must keep a fresh mark.
window.addEventListener('pagehide', () => {
  save(game.offlinePending);
  if (excavation.isRunning()) excavation.save();
});
window.addEventListener('beforeunload', () => save(false));
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    // Hidden saves keep the last visible timestamp used for offline time.
    save(false);
    if (excavation.isRunning()) excavation.save();
    return;
  }
  // Coming back to a running game shows the offline summary without a reload.
  if (!game.paused) showOfflineIfDue();
});

// Handy for testing in the browser console. Not included in production builds.
if (import.meta.env.DEV) window.game = game;
