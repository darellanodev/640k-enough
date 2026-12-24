import {
  ACHIEVEMENT_CATEGORIES,
  ACHIEVEMENT_SETTINGS,
  BANK_TOAST,
  CAPACITY_TOAST,
  CHIP_TOAST,
  DEBUG_MODE,
  MAP,
  PRESTIGE,
  RESET_CONFIRM_MS,
  TITLE,
  TOTAL_BITS,
  TOTAL_SECTORS,
} from './config.js';
import authorLogoUrl from '../../assets/logo_da_rounded_mini_64.png';
import {
  MemoryMap,
  cellsInBank,
  cellsInChip,
  toBankChipCell,
  toGlobalIndex,
} from './MemoryMap.js';
import type { AchievementItem } from './Achievements.js';
import type { AchievementDefinition, ArchitectureTier, TipId, UpgradeId } from './config.js';
import type { ShopItem } from './Shop.js';
import type { BestRecord } from './Save.js';
import type {
  ArchitectureCardState,
  BankClearedEvent,
  CapacityExpandedEvent,
  ChipClearedEvent,
  HudState,
  MapData,
  PulseType,
  TemporaryPiercingItem,
  VictorySummary,
} from './types.js';
import { createPulseSprite, createTierPulseSprite, get2d } from '../../shared/PixelArt.js';
import { Intro } from './Intro.js';
import { formatDuration } from './Offline.js';
import type { OfflineResult } from './Offline.js';
import { messages, interpolate, formatNumber } from '../../shared/i18n.js';
import type { Locale } from '../../shared/i18n.js';
import type { PrestigePreview } from './Prestige.js';

const pad2 = (value: number): string => String(value).padStart(2, '0');

// The cycle bonus of a multiplier, as a signed whole percent like "+32%".
const formatBonus = (multiplier: number): string => `+${Math.round((multiplier - 1) * 100)}%`;

// Read a dotted key from a messages object. Returns null when the path is missing.
function lookup(source: unknown, path: string): string | null {
  let current: unknown = source;
  for (const part of path.split('.')) {
    if (typeof current !== 'object' || current === null) return null;
    current = (current as Record<string, unknown>)[part];
  }
  return typeof current === 'string' ? current : null;
}

// Find an element that index.html must have. Fail loudly if it is missing.
function byId<T extends HTMLElement = HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Missing #${id} in index.html`);
  return element as T;
}

interface ShopRow {
  button: HTMLButtonElement;
  name: HTMLElement;
  description: HTMLElement;
  level: HTMLElement;
  price: HTMLElement;
}

type ShopSection =
  | 'permanent'
  | 'temporary'
  | 'cellPulses'
  | 'chipPulses'
  | 'bankPulses'
  | 'manualClick';

// Only the three main pulse purchases carry a pulse icon.
const PULSE_ICON_TYPE: Partial<Record<UpgradeId, PulseType>> = {
  extraPulse: 'normal',
  explosivePulse: 'explosive',
};

// The first purchase of each tier shows that tier's pulse sprite.
const TIER_PULSE_ICON: Partial<Record<UpgradeId, 'cell' | 'chip' | 'bank'>> = {
  extraCellPulse: 'cell',
  extraChipPulse: 'chip',
  extraBankPulse: 'bank',
};

interface ArchitectureRow {
  card: HTMLElement;
  name: HTMLElement;
  state: HTMLElement;
  description: HTMLElement;
  requirement: HTMLElement;
  cost: HTMLElement;
  button: HTMLButtonElement | null;
}

function visibleShopKey(items: ShopItem[]): string {
  return items.map((item) => item.id).join(',');
}

interface AchievementRow {
  row: HTMLElement;
  state: HTMLElement;
  reward: HTMLElement;
}

interface MapCardOptions {
  label: string;
  columns: number;
  indices: readonly number[];
  active: boolean;
  onActivate: () => void;
}

// Everything that changes the HTML interface. No canvas drawing here.
export class UI {
  chipProgressLabel = byId('chip-progress-label');
  chipProgress = byId('chip-progress');
  chipProgressFill = byId('chip-progress-fill');
  bankProgressLabel = byId('bank-progress-label');
  bankProgress = byId('bank-progress');
  bankProgressFill = byId('bank-progress-fill');
  locationPath = byId('location-path');
  locationIndex = byId('location-index');
  ramCleared = byId('ram-cleared');
  cycles = byId('cycles');
  locationButton = byId<HTMLButtonElement>('location-button');
  memoryMapDialog = byId<HTMLDialogElement>('memory-map');
  mapBreadcrumbs = byId('map-breadcrumbs');
  mapStats = byId('map-stats');
  mapViewport = byId('map-viewport');
  mapClose = byId<HTMLButtonElement>('map-close');
  memoryMap = new MemoryMap();
  mapData: MapData | null = null;
  getMapData: (() => MapData) | null = null;
  onMapOpen: (() => void) | null = null;
  onMapClose: (() => void) | null = null;
  introDialog = byId<HTMLDialogElement>('intro');
  introStart = byId<HTMLButtonElement>('intro-start');
  introAvatar = byId<HTMLCanvasElement>('intro-avatar');
  introText = byId('intro-text');
  intro: Intro | null = null;
  introFirstRun = true;
  introAccepted = false;
  onIntroOpen: (() => void) | null = null;
  onIntroStart: (() => void) | null = null;
  onIntroClose: (() => void) | null = null;
  helpDialog: HTMLDialogElement | null = null;
  helpButton: HTMLButtonElement | null = null;
  helpClose: HTMLButtonElement | null = null;
  onHelpOpen: (() => void) | null = null;
  onHelpClose: (() => void) | null = null;
  debugBanner: HTMLElement | null = null;
  titleScreenDialog = byId<HTMLDialogElement>('title-screen');
  titleContinue = byId<HTMLButtonElement>('title-continue');
  titleNew = byId<HTMLButtonElement>('title-new');
  titleModeCards = Array.from(document.querySelectorAll<HTMLButtonElement>('.title-mode-card'));
  titleRecordRam = byId('title-record-ram');
  titleRecordLocation = byId('title-record-location');
  titleLogo = byId<HTMLImageElement>('title-logo');
  titleGithub = byId<HTMLAnchorElement>('title-github');
  titleCreator = byId('title-creator');
  titleMode: 'classic' | 'excavation' = 'classic';
  titleSaves: Record<'classic' | 'excavation', boolean> = { classic: false, excavation: false };
  onTitleContinue: ((mode: 'classic' | 'excavation') => void) | null = null;
  onTitleNew: ((mode: 'classic' | 'excavation') => void) | null = null;
  offlineDialog = byId<HTMLDialogElement>('offline');
  offlineElapsed = byId('offline-elapsed');
  offlineBits = byId('offline-bits');
  offlineSectors = byId('offline-sectors');
  offlineCycles = byId('offline-cycles');
  offlineCollect = byId<HTMLButtonElement>('offline-collect');
  onOfflineCollect: (() => void) | null = null;
  rebootDialog = byId<HTMLDialogElement>('reboot-dialog');
  rebootEarn = byId('reboot-earn');
  rebootTotal = byId('reboot-total');
  rebootMultiplier = byId('reboot-multiplier');
  rebootCancel = byId<HTMLButtonElement>('reboot-cancel');
  rebootConfirm = byId<HTMLButtonElement>('reboot-confirm');
  rebootConfirmed = false;
  onPrestigeRequest: (() => void) | null = null;
  onPrestigeConfirm: (() => void) | null = null;
  onPrestigeCancel: (() => void) | null = null;
  prestigeLockedBlock = byId('prestige-locked-block');
  prestigeProgressText = byId('prestige-progress-text');
  prestigeProgressFill = byId('prestige-progress-fill');
  prestigeValues = byId('prestige-values');
  prestigePending = byId('prestige-pending');
  prestigeChips = byId('prestige-chips');
  prestigeReboots = byId('prestige-reboots');
  prestigeMultiplier = byId('prestige-multiplier');
  rebootButton = byId<HTMLButtonElement>('reboot-button');
  victoryDialog = byId<HTMLDialogElement>('victory');
  victoryAvatar = byId<HTMLCanvasElement>('victory-avatar');
  victoryText = byId('victory-text');
  victoryCells = byId('victory-cells');
  victoryChips = byId('victory-chips');
  victoryReboots = byId('victory-reboots');
  victoryCycles = byId('victory-cycles');
  victoryReboot = byId<HTMLButtonElement>('victory-reboot');
  victoryTitle = byId<HTMLButtonElement>('victory-title');
  victory: Intro | null = null;
  victorySummary: VictorySummary | null = null;
  onVictoryReboot: (() => void) | null = null;
  onVictoryTitle: (() => void) | null = null;
  // Debug section fields stay null when DEBUG_MODE is off.
  debugTitle: HTMLElement | null = null;
  debugCyclesButton: HTMLButtonElement | null = null;
  debugClearCellButton: HTMLButtonElement | null = null;
  debugCompleteChipButton: HTMLButtonElement | null = null;
  debugCompleteBankButton: HTMLButtonElement | null = null;
  debugBankButton: HTMLButtonElement | null = null;
  debugOfflineButton: HTMLButtonElement | null = null;
  debugChipsButton: HTMLButtonElement | null = null;
  debugCompleteButton: HTMLButtonElement | null = null;
  debugNextTierButton: HTMLButtonElement | null = null;
  debugToCellButton: HTMLButtonElement | null = null;
  debugToChipButton: HTMLButtonElement | null = null;
  debugToBankButton: HTMLButtonElement | null = null;
  onDebugCycles: (() => void) | null = null;
  onDebugClearCell: (() => void) | null = null;
  onDebugCompleteChip: (() => void) | null = null;
  onDebugCompleteBank: (() => void) | null = null;
  onDebugAdvanceBank: (() => void) | null = null;
  onDebugOffline: (() => void) | null = null;
  onDebugPrestigePoints: (() => void) | null = null;
  onDebugComplete: (() => void) | null = null;
  onDebugNextTier: (() => void) | null = null;
  onDebugToCell: (() => void) | null = null;
  onDebugToChip: (() => void) | null = null;
  onDebugToBank: (() => void) | null = null;
  lastPrestigeState: HudState | null = null;
  lastPrestigePreview: PrestigePreview | null = null;
  architectureList = byId('architecture-list');
  architectureRows = new Map<ArchitectureTier, ArchitectureRow>();
  onBuyArchitecture: ((tier: 'cell' | 'chip' | 'bank') => void) | null = null;
  lastArchitectureCards: ArchitectureCardState[] = [];
  temporariesSection = byId('temporaries-section');
  shopList = byId('shop-list');
  shopManualList = byId('shop-manual-list');
  piercingShopList = byId('piercing-shop-list');
  shopButtons = new Map<UpgradeId, ShopRow>();
  temporaryButton = byId<HTMLButtonElement>('buy-temporary-piercing');
  temporaryName = byId('temporary-piercing-name');
  temporaryDescription = byId('temporary-piercing-description');
  temporaryPrice = byId('temporary-piercing-price');
  temporaryCount = byId('temporary-piercing-count');
  autoBuyPiercing = byId<HTMLInputElement>('autobuy-piercing');
  version = byId('version');
  titleBadge = byId('title-badge');
  appVersion = '';
  achievementList = byId('achievement-list');
  toastContainer = byId('toast-container');
  achievementRows = new Map<string, AchievementRow>();
  visibleToasts: HTMLElement[] = [];
  toastQueue: AchievementDefinition[] = [];
  chipToast = byId('chip-toast');
  chipToastHeader = byId('chip-toast-header');
  chipToastTitle = byId('chip-toast-title');
  chipToastProgress = byId('chip-toast-progress');
  chipToastProgressFill = byId('chip-toast-progress-fill');
  chipToastChips = byId('chip-toast-chips');
  chipToastPercent = byId('chip-toast-percent');
  chipToastBits = byId('chip-toast-bits');
  chipToastNext = byId('chip-toast-next');
  activeChipToast: ChipClearedEvent | null = null;
  chipToastTimer: ReturnType<typeof setTimeout> | null = null;
  bankToast = byId('bank-toast');
  bankToastText = byId('bank-toast-text');
  activeBankToast: BankClearedEvent | null = null;
  bankToastTimer: ReturnType<typeof setTimeout> | null = null;
  capacityToast = byId('capacity-toast');
  capacityToastText = byId('capacity-toast-text');
  activeCapacityToast: CapacityExpandedEvent | null = null;
  capacityToastQueue: CapacityExpandedEvent[] = [];
  capacityToastTimer: ReturnType<typeof setTimeout> | null = null;
  tipContainer = byId('tip-container');
  tipQueue: TipId[] = [];
  visibleTip: HTMLElement | null = null;
  activeTipId: TipId | null = null;
  tipCloseTimer: ReturnType<typeof setTimeout> | null = null;
  onTipClosed: ((id: TipId) => void) | null = null;
  tabs = [...document.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
  langButtons: HTMLButtonElement[] = [];
  muted = false;
  soundShow: ((isMuted: boolean) => void) | null = null;
  lastShopItems: ShopItem[] = [];
  shopOnBuy: ((id: UpgradeId) => void) | null = null;
  shopVisibleKey = '';
  lastAchievementItems: AchievementItem[] = [];
  lastRecord: BestRecord | null = null;
  tipTextEl: HTMLElement | null = null;
  tipLabelEl: HTMLElement | null = null;
  tipCloseEl: HTMLButtonElement | null = null;

  constructor() {
    this.bindTabs();
    if (DEBUG_MODE) {
      this.createDebugTools();
      this.createDebugBanner();
    }
  }

  bindTabs(): void {
    const select = (tab: HTMLButtonElement, focus = false): void => {
      for (const item of this.tabs) {
        const selected = item === tab;
        item.setAttribute('aria-selected', String(selected));
        item.tabIndex = selected ? 0 : -1;
        byId(item.getAttribute('aria-controls') ?? '').hidden = !selected;
      }
      if (focus) tab.focus();
    };

    for (const tab of this.tabs) {
      tab.addEventListener('click', () => select(tab));
      tab.addEventListener('keydown', (event) => {
        const index = this.tabs.indexOf(tab);
        let next: number | null = null;
        if (event.key === 'ArrowRight') next = (index + 1) % this.tabs.length;
        if (event.key === 'ArrowLeft') next = (index - 1 + this.tabs.length) % this.tabs.length;
        if (event.key === 'Home') next = 0;
        if (event.key === 'End') next = this.tabs.length - 1;
        if (next === null) return;
        event.preventDefault();
        select(this.tabs[next], true);
      });
    }
    if (this.tabs.length > 0) select(this.tabs[0]);
  }

  // Apply the active locale to every static text node marked with data-i18n.
  localizeStatic(): void {
    for (const el of document.querySelectorAll<HTMLElement>('[data-i18n]')) {
      const value = lookup(messages(), el.dataset.i18n ?? '');
      if (value !== null) el.textContent = interpolate(value, { version: this.appVersion });
    }
    for (const el of document.querySelectorAll<HTMLElement>('[data-i18n-aria]')) {
      const value = lookup(messages(), el.dataset.i18nAria ?? '');
      if (value !== null) el.setAttribute('aria-label', value);
    }
    for (const el of document.querySelectorAll<HTMLElement>('[data-i18n-alt]')) {
      const value = lookup(messages(), el.dataset.i18nAlt ?? '');
      if (value !== null) el.setAttribute('alt', value);
    }
  }

  // Wire the EN | ES buttons (top bar and title screen). onSelect gets a locale.
  bindLanguageSelector(onSelect: (locale: Locale) => void): void {
    this.langButtons = [...document.querySelectorAll<HTMLButtonElement>('[data-locale]')];
    for (const button of this.langButtons) {
      button.addEventListener('click', () => {
        const value = button.dataset.locale;
        if (value === 'en' || value === 'es') onSelect(value);
      });
    }
  }

  updateLanguageButtons(locale: Locale): void {
    for (const button of this.langButtons) {
      button.setAttribute('aria-pressed', String(button.dataset.locale === locale));
    }
  }

  // Re-render all localized UI for the given locale. Does not touch game state.
  applyLanguage(locale: Locale): void {
    document.documentElement.lang = locale;
    this.localizeStatic();
    this.updateLanguageButtons(locale);
    this.soundShow?.(this.muted);
    this.titleNew.textContent = messages().title.newGame;
    delete this.titleNew.dataset.confirm;
    this.titleNew.classList.remove('confirm');
    this.updateShopText(this.lastShopItems);
    this.updateShop(this.lastShopItems);
    this.renderArchitectureCards(this.lastArchitectureCards);
    this.createAchievements(this.lastAchievementItems);
    this.setTitleRecord(this.lastRecord);
    if (this.mapData && this.memoryMapDialog.open) this.renderMap();
    this.refreshTipText();
    // If the intro is open, restart it in the new language.
    if (this.introDialog.open && this.intro) {
      this.intro.setText(messages().intro.text);
      this.introText.textContent = '';
      this.intro.start();
    }
    if (this.victoryDialog.open && this.victory) {
      this.fillVictorySummary();
      this.victory.setText(messages().victory.text);
      this.victoryText.textContent = '';
      this.victory.start();
    }
    this.renderDebugTexts();
    this.renderDebugBannerText();
    if (this.lastPrestigeState) this.renderPrestige(this.lastPrestigeState);
    if (this.lastPrestigePreview && this.rebootDialog.open) this.fillRebootDialog(this.lastPrestigePreview);
    if (this.activeChipToast) this.renderChipToast(this.activeChipToast);
    if (this.activeBankToast) this.renderBankToast(this.activeBankToast);
    if (this.activeCapacityToast) this.renderCapacityToast(this.activeCapacityToast);
  }

  // Re-translate the tip currently on screen (if any) without closing it.
  refreshTipText(): void {
    if (this.tipTextEl && this.activeTipId) this.tipTextEl.textContent = messages().tips[this.activeTipId];
    if (this.tipLabelEl) this.tipLabelEl.textContent = messages().tips.label;
    if (this.tipCloseEl) {
      this.tipCloseEl.textContent = messages().tips.close;
      this.tipCloseEl.setAttribute('aria-label', messages().tips.closeAria);
    }
  }

  // onToggle() returns the new muted value.
  bindSound(muted: boolean, onToggle: () => boolean): void {
    const button = byId('sound-button');
    const show = (isMuted: boolean): void => {
      this.muted = isMuted;
      const unmutedIcon = button.querySelector<SVGElement>('.sound-icon-unmuted');
      const mutedIcon = button.querySelector<SVGElement>('.sound-icon-muted');
      if (unmutedIcon) unmutedIcon.toggleAttribute('hidden', isMuted);
      if (mutedIcon) mutedIcon.toggleAttribute('hidden', !isMuted);
      button.setAttribute('aria-label', isMuted ? messages().header.soundOffAria : messages().header.soundOnAria);
      button.setAttribute('aria-pressed', String(!isMuted));
    };
    this.soundShow = show;
    show(muted);
    button.addEventListener('click', () => show(onToggle()));
  }

  // The first click asks for confirmation, the second one resets.
  bindReset(onReset: () => void): void {
    const button = byId('reset-button');
    let timer: ReturnType<typeof setTimeout> | null = null;
    button.addEventListener('click', (event) => {
      if (timer === null) {
        button.textContent = messages().shop.resetConfirm;
        button.classList.add('confirm');
        timer = setTimeout(() => {
          timer = null;
          button.textContent = messages().shop.reset;
          button.classList.remove('confirm');
        }, RESET_CONFIRM_MS);
      } else if (event.detail < 2) {
        // A fast double click does not count as a confirmation.
        clearTimeout(timer);
        onReset();
      }
    });
  }

  // The LOCATION card opens a zoomable map of the whole 640 KB.
  bindMemoryMap(getData: () => MapData, onOpen: () => void, onClose: () => void): void {
    this.getMapData = getData;
    this.onMapOpen = onOpen;
    this.onMapClose = onClose;

    this.locationButton.addEventListener('click', () => this.openMemoryMap());
    this.mapClose.addEventListener('click', () => this.memoryMapDialog.close());
    this.memoryMapDialog.addEventListener('close', () => this.onMapClose?.());

    // Right-click is the opposite of a left-click: go one level up.
    this.mapViewport.addEventListener('contextmenu', (event) => {
      event.preventDefault();
      this.memoryMap.zoomOut();
      this.renderMap();
    });
  }

  openMemoryMap(): void {
    this.mapData = this.getMapData?.() ?? null;
    if (!this.mapData) return;
    this.memoryMap.reset(this.mapData.currentIndex);
    this.memoryMapDialog.showModal();
    this.raiseDebugBanner();
    this.onMapOpen?.();
    this.renderMap();
  }

  // The Help modal pauses play while it is open and resumes when it closes.
  bindHelp(onOpen: () => void, onClose: () => void): void {
    this.helpDialog = byId<HTMLDialogElement>('help');
    this.helpButton = byId<HTMLButtonElement>('help-button');
    this.helpClose = byId<HTMLButtonElement>('help-close');
    this.onHelpOpen = onOpen;
    this.onHelpClose = onClose;
    this.helpButton.addEventListener('click', () => this.openHelp());
    this.helpClose.addEventListener('click', () => this.closeHelp());
    this.helpDialog.addEventListener('close', () => this.onHelpClose?.());
  }

  openHelp(): void {
    if (!this.helpDialog || this.helpDialog.open) return;
    this.helpDialog.showModal();
    this.raiseDebugBanner();
    this.helpClose?.focus();
    this.onHelpOpen?.();
  }

  closeHelp(): void {
    if (this.helpDialog?.open) this.helpDialog.close();
  }

  // The intro uses its own canvas and animation frame. UI only owns the dialog.
  bindIntro(
    onOpen: () => void,
    onStart: () => void,
    onClose: () => void,
    onVoice: () => void,
  ): void {
    this.onIntroOpen = onOpen;
    this.onIntroStart = onStart;
    this.onIntroClose = onClose;
    this.intro = new Intro(this.introAvatar, {
      onText: (text) => {
        this.introText.textContent = text;
      },
      onVoice,
      reduceMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    });

    this.introStart.addEventListener('click', () => {
      this.introAccepted = true;
      this.introDialog.close();
    });
    this.introDialog.addEventListener('click', (event) => {
      if (event.target instanceof Element && event.target.closest('#intro-start')) return;
      this.intro?.complete();
    });
    this.introDialog.addEventListener('cancel', (event) => {
      // On the first run the intro must end through START SYSTEM.
      if (this.introFirstRun) event.preventDefault();
    });
    this.introDialog.addEventListener('close', () => {
      this.intro?.stop();
      const accepted = this.introAccepted;
      this.introAccepted = false;
      if (accepted) this.onIntroStart?.();
      else this.onIntroClose?.();
    });
  }

  openIntro(firstRun: boolean): void {
    if (this.introDialog.open) return;
    this.introFirstRun = firstRun;
    this.introAccepted = false;
    this.intro?.setText(messages().intro.text);
    this.introText.textContent = '';
    this.intro?.start();
    this.introDialog.showModal();
    this.raiseDebugBanner();
    this.introStart.focus();
    this.onIntroOpen?.();
  }

  // The title screen is the front door: resume a run or start a new one.
  bindTitleScreen(onContinue: (mode: 'classic' | 'excavation') => void, onNewGame: (mode: 'classic' | 'excavation') => void): void {
    this.onTitleContinue = onContinue;
    this.onTitleNew = onNewGame;

    this.titleLogo.src = authorLogoUrl;
    this.titleLogo.addEventListener('error', () => {
      this.titleLogo.hidden = true;
    });
    this.titleGithub.href = TITLE.github;
    this.titleCreator.textContent = TITLE.creator;

    for (const card of this.titleModeCards) {
      card.addEventListener('click', () => {
        const mode = card.dataset.mode;
        if (mode !== 'classic' && mode !== 'excavation') return;
        this.titleMode = mode;
        for (const other of this.titleModeCards) {
          const active = other === card;
          other.classList.toggle('active', active);
          other.setAttribute('aria-checked', active ? 'true' : 'false');
        }
        this.titleContinue.hidden = !this.titleSaves[mode];
        (this.titleSaves[mode] ? this.titleContinue : this.titleNew).focus();
      });
    }

    this.titleContinue.addEventListener('click', () => this.onTitleContinue?.(this.titleMode));

    // With a save in place, NEW GAME asks a second time before erasing it.
    let timer: ReturnType<typeof setTimeout> | null = null;
    const reset = (): void => {
      if (timer) clearTimeout(timer);
      timer = null;
      delete this.titleNew.dataset.confirm;
      this.titleNew.textContent = messages().title.newGame;
      this.titleNew.classList.remove('confirm');
    };
    this.titleNew.addEventListener('click', (event) => {
      if (this.titleNew.dataset.confirm !== 'true') {
        if (!this.titleSaves[this.titleMode]) {
          reset();
          this.onTitleNew?.(this.titleMode);
          return;
        }
        this.titleNew.dataset.confirm = 'true';
        this.titleNew.textContent = messages().title.newGameConfirm;
        this.titleNew.classList.add('confirm');
        timer = setTimeout(reset, RESET_CONFIRM_MS);
      } else if (event.detail < 2) {
        // A fast double click does not count as a confirmation.
        reset();
        this.onTitleNew?.(this.titleMode);
      }
    });

    this.titleScreenDialog.addEventListener('cancel', (event) => event.preventDefault());
  }

  openTitleScreen(hasSaves: boolean | Record<'classic' | 'excavation', boolean>, record: BestRecord | null): void {
    this.titleSaves = typeof hasSaves === 'boolean'
      ? { classic: hasSaves, excavation: false }
      : hasSaves;
    this.titleContinue.hidden = !this.titleSaves[this.titleMode];
    this.titleNew.textContent = messages().title.newGame;
    this.titleNew.classList.remove('confirm');
    delete this.titleNew.dataset.confirm;
    this.setTitleRecord(record);
    if (this.titleScreenDialog.open) return;
    this.titleScreenDialog.showModal();
    this.raiseDebugBanner();
    (this.titleSaves[this.titleMode] ? this.titleContinue : this.titleNew).focus();
  }

  closeTitleScreen(): void {
    if (this.titleScreenDialog.open) this.titleScreenDialog.close();
  }

  // The offline summary must be collected. Escape does not close it.
  bindOffline(onCollect: () => void): void {
    this.onOfflineCollect = onCollect;
    this.offlineCollect.addEventListener('click', () => this.offlineDialog.close());
    this.offlineDialog.addEventListener('cancel', (event) => event.preventDefault());
    this.offlineDialog.addEventListener('close', () => this.onOfflineCollect?.());
  }

  openOffline(result: OfflineResult): void {
    const text = messages().offline;
    const elapsed = formatDuration(result.appliedSeconds);
    this.offlineElapsed.textContent = result.capped ? `${elapsed} · ${text.maxReached}` : elapsed;
    this.offlineBits.textContent = formatNumber(result.bitsCleared);
    this.offlineSectors.textContent = formatNumber(result.sectorsCleared);
    this.offlineCycles.textContent = formatNumber(result.cyclesEarned);
    if (this.offlineDialog.open) return;
    this.offlineDialog.showModal();
    this.raiseDebugBanner();
    this.offlineCollect.focus();
  }

  closeOffline(): void {
    if (this.offlineDialog.open) this.offlineDialog.close();
  }

  // The victory modal reuses the intro portrait and voice on its own canvas.
  bindVictory(callbacks: {
    onReboot: () => void;
    onTitle: () => void;
    onVoice: () => void;
  }): void {
    this.onVictoryReboot = callbacks.onReboot;
    this.onVictoryTitle = callbacks.onTitle;
    this.victory = new Intro(this.victoryAvatar, {
      onText: (text) => {
        this.victoryText.textContent = text;
      },
      onVoice: callbacks.onVoice,
      reduceMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    });
    this.victoryReboot.addEventListener('click', () => {
      this.closeVictory();
      this.onVictoryReboot?.();
    });
    this.victoryTitle.addEventListener('click', () => {
      this.closeVictory();
      this.onVictoryTitle?.();
    });
    this.victoryDialog.addEventListener('click', (event) => {
      if (event.target instanceof Element && event.target.closest('#victory-reboot, #victory-title')) return;
      this.victory?.complete();
    });
    this.victoryDialog.addEventListener('cancel', (event) => event.preventDefault());
    this.victoryDialog.addEventListener('close', () => this.victory?.stop());
  }

  openVictory(summary: VictorySummary): void {
    this.victorySummary = summary;
    this.fillVictorySummary();
    this.victory?.setText(messages().victory.text);
    this.victoryText.textContent = '';
    if (!this.victoryDialog.open) this.victoryDialog.showModal();
    this.victory?.start();
    this.raiseDebugBanner();
    this.victoryReboot.focus();
  }

  fillVictorySummary(): void {
    const summary = this.victorySummary;
    if (!summary) return;
    const text = messages().victory;
    this.victoryCells.textContent = interpolate(text.cellsValue, {
      cleared: formatNumber(TOTAL_SECTORS),
      total: formatNumber(TOTAL_SECTORS),
    });
    const total = formatNumber(summary.chipsTotal);
    this.victoryChips.textContent = summary.chipsPending > 0
      ? `${total} ${interpolate(text.pendingNote, { pending: formatNumber(summary.chipsPending) })}`
      : total;
    this.victoryReboots.textContent = formatNumber(summary.reboots);
    this.victoryCycles.textContent = formatNumber(summary.cyclesEarned);
  }

  closeVictory(): void {
    if (this.victoryDialog.open) this.victoryDialog.close();
  }

  // The Reboot button asks main to open the confirmation dialog.
  // Confirm and Cancel (and Escape, which closes natively) resolve it.
  bindPrestige(callbacks: {
    onRequest: () => void;
    onConfirm: () => void;
    onCancel: () => void;
  }): void {
    this.onPrestigeRequest = callbacks.onRequest;
    this.onPrestigeConfirm = callbacks.onConfirm;
    this.onPrestigeCancel = callbacks.onCancel;
    this.rebootButton.addEventListener('click', () => this.onPrestigeRequest?.());
    this.rebootCancel.addEventListener('click', () => {
      this.rebootConfirmed = false;
      this.rebootDialog.close();
    });
    this.rebootConfirm.addEventListener('click', () => {
      this.rebootConfirmed = true;
      this.rebootDialog.close();
    });
    // Escape closes the dialog like a cancel. Do not prevent it.
    this.rebootDialog.addEventListener('close', () => {
      if (this.rebootConfirmed) this.onPrestigeConfirm?.();
      else this.onPrestigeCancel?.();
      this.rebootConfirmed = false;
    });
  }

  openRebootDialog(preview: PrestigePreview): void {
    this.lastPrestigePreview = preview;
    this.fillRebootDialog(preview);
    if (this.rebootDialog.open) return;
    this.rebootConfirmed = false;
    this.rebootDialog.showModal();
    this.raiseDebugBanner();
    this.rebootCancel.focus();
  }

  fillRebootDialog(preview: PrestigePreview): void {
    this.rebootEarn.textContent = formatNumber(preview.pendingChips);
    this.rebootTotal.textContent = formatNumber(preview.totalPoints);
    this.rebootMultiplier.textContent = formatBonus(preview.nextMultiplier);
  }

  closeRebootDialog(): void {
    if (this.rebootDialog.open) this.rebootDialog.close();
  }

  renderPrestige(state: HudState): void {
    const locked = !state.prestigeUnlocked;
    this.prestigeLockedBlock.hidden = !locked;
    this.prestigeValues.hidden = false;
    const percent = Math.min(100, Math.max(0, (state.ramKb / PRESTIGE.unlockRamKb) * 100));
    this.prestigeProgressFill.style.width = `${percent}%`;
    this.prestigeProgressText.textContent = interpolate(messages().prestige.progress, {
      ram: formatNumber(Math.floor(state.ramKb)),
      total: formatNumber(PRESTIGE.unlockRamKb),
    });
    this.prestigePending.textContent = formatNumber(state.pendingChips);
    this.prestigeChips.textContent = formatNumber(state.prestigePoints);
    this.prestigeReboots.textContent = formatNumber(state.rebootCount);
    this.prestigeMultiplier.textContent = formatBonus(state.prestigeMultiplier);
    this.rebootButton.disabled = locked;
  }

  // Create the Debug Tools section at the end of the System tab.
  // Only called when DEBUG_MODE is on, so nothing exists in the DOM when off.
  createDebugTools(): void {
    const panel = byId('system-panel');
    const section = document.createElement('section');
    section.id = 'debug-tools';
    section.className = 'debug-tools';
    const title = document.createElement('h3');
    title.id = 'debug-title';
    title.className = 'debug-title';
    this.debugTitle = title;
    section.append(title);
    const makeButton = (id: string): HTMLButtonElement => {
      const button = document.createElement('button');
      button.id = id;
      button.type = 'button';
      button.className = 'debug-button';
      section.append(button);
      return button;
    };
    this.debugCyclesButton = makeButton('debug-cycles');
    this.debugClearCellButton = makeButton('debug-clear-cell');
    this.debugCompleteChipButton = makeButton('debug-complete-chip');
    this.debugCompleteBankButton = makeButton('debug-complete-bank');
    this.debugBankButton = makeButton('debug-bank');
    this.debugOfflineButton = makeButton('debug-offline');
    this.debugChipsButton = makeButton('debug-chips');
    this.debugCompleteButton = makeButton('debug-complete');
    this.debugNextTierButton = makeButton('debug-next-tier');
    this.debugToCellButton = makeButton('debug-to-cell');
    this.debugToChipButton = makeButton('debug-to-chip');
    this.debugToBankButton = makeButton('debug-to-bank');
    panel.append(section);
    this.renderDebugTexts();
  }

  // One banner element for the whole session, only created while DEBUG_MODE is on.
  createDebugBanner(): void {
    const banner = document.createElement('div');
    banner.id = 'debug-banner';
    banner.className = 'debug-banner';
    banner.setAttribute('role', 'note');
    banner.setAttribute('popover', 'manual');
    this.debugBanner = banner;
    document.body.append(banner);
    document.body.classList.toggle('debug-mode', true);
    this.renderDebugBannerText();
    this.raiseDebugBanner();
  }

  renderDebugBannerText(): void {
    if (this.debugBanner) this.debugBanner.textContent = messages().debug.mode;
  }

  // Dialogs enter the browser top layer, so re-show the popover after them.
  raiseDebugBanner(): void {
    const banner = this.debugBanner;
    if (!banner || typeof banner.showPopover !== 'function') return;
    if (banner.matches(':popover-open')) banner.hidePopover();
    banner.showPopover();
  }

  renderDebugTexts(): void {
    if (!this.debugTitle) return;
    const text = messages().debug;
    this.debugTitle.textContent = text.title;
    if (this.debugCyclesButton) this.debugCyclesButton.textContent = text.cycles;
    if (this.debugClearCellButton) this.debugClearCellButton.textContent = text.clearCell;
    if (this.debugCompleteChipButton) this.debugCompleteChipButton.textContent = text.completeChip;
    if (this.debugCompleteBankButton) this.debugCompleteBankButton.textContent = text.completeBank;
    if (this.debugBankButton) this.debugBankButton.textContent = text.bank;
    if (this.debugOfflineButton) this.debugOfflineButton.textContent = text.offline;
    if (this.debugChipsButton) this.debugChipsButton.textContent = text.chips;
    if (this.debugCompleteButton) this.debugCompleteButton.textContent = text.complete;
    if (this.debugNextTierButton) this.debugNextTierButton.textContent = text.nextTier;
    if (this.debugToCellButton) this.debugToCellButton.textContent = text.toCell;
    if (this.debugToChipButton) this.debugToChipButton.textContent = text.toChip;
    if (this.debugToBankButton) this.debugToBankButton.textContent = text.toBank;
  }

  // Wire the Debug Tools buttons to main. No-op when the section does not exist.
  bindDebug(callbacks: {
    onCycles: () => void;
    onClearCell: () => void;
    onCompleteChip: () => void;
    onCompleteBank: () => void;
    onAdvanceBank: () => void;
    onOffline: () => void;
    onPrestigePoints: () => void;
    onComplete: () => void;
    onNextTier: () => void;
    onToCell: () => void;
    onToChip: () => void;
    onToBank: () => void;
  }): void {
    this.onDebugCycles = callbacks.onCycles;
    this.onDebugClearCell = callbacks.onClearCell;
    this.onDebugCompleteChip = callbacks.onCompleteChip;
    this.onDebugCompleteBank = callbacks.onCompleteBank;
    this.onDebugAdvanceBank = callbacks.onAdvanceBank;
    this.onDebugOffline = callbacks.onOffline;
    this.onDebugPrestigePoints = callbacks.onPrestigePoints;
    this.onDebugComplete = callbacks.onComplete;
    this.onDebugNextTier = callbacks.onNextTier;
    this.onDebugToCell = callbacks.onToCell;
    this.onDebugToChip = callbacks.onToChip;
    this.onDebugToBank = callbacks.onToBank;
    this.debugCyclesButton?.addEventListener('click', () => this.onDebugCycles?.());
    this.debugClearCellButton?.addEventListener('click', () => this.onDebugClearCell?.());
    this.debugCompleteChipButton?.addEventListener('click', () => this.onDebugCompleteChip?.());
    this.debugCompleteBankButton?.addEventListener('click', () => this.onDebugCompleteBank?.());
    this.debugBankButton?.addEventListener('click', () => this.onDebugAdvanceBank?.());
    this.debugOfflineButton?.addEventListener('click', () => this.onDebugOffline?.());
    this.debugChipsButton?.addEventListener('click', () => this.onDebugPrestigePoints?.());
    this.debugCompleteButton?.addEventListener('click', () => this.onDebugComplete?.());
    this.debugNextTierButton?.addEventListener('click', () => this.onDebugNextTier?.());
    this.debugToCellButton?.addEventListener('click', () => this.onDebugToCell?.());
    this.debugToChipButton?.addEventListener('click', () => this.onDebugToChip?.());
    this.debugToBankButton?.addEventListener('click', () => this.onDebugToBank?.());
  }

  setTitleRecord(record: BestRecord | null): void {
    this.lastRecord = record;
    const totalKb = TOTAL_BITS / 8192;
    const ramKb = record?.bestRamKb ?? 0;
    const percent = totalKb > 0 ? (ramKb / totalKb) * 100 : 0;
    this.titleRecordRam.textContent = interpolate(messages().title.recordRam, {
      ram: formatNumber(ramKb, 1),
      total: formatNumber(totalKb, 1),
      percent: formatNumber(percent, 1),
    });
    const bank = record?.bestBank;
    const chip = record?.bestChip;
    const cell = record?.bestCell;
    if (bank !== undefined && chip !== undefined && cell !== undefined) {
      this.titleRecordLocation.textContent = interpolate(messages().hud.shortPath, {
        bank: pad2(bank),
        chip: pad2(chip),
        cell: pad2(cell),
      });
    } else {
      this.titleRecordLocation.textContent = record?.bestLocation ?? messages().title.emptyLocation;
    }
  }

  renderMap(): void {
    const data = this.mapData;
    if (!data) return;
    const destroyed = data.currentBits.filter((bit) => bit === -1).length;
    this.mapStats.textContent = interpolate(messages().map.stats, {
      destroyed: formatNumber(destroyed),
      cell: formatNumber(data.currentIndex + 1),
      total: formatNumber(TOTAL_SECTORS),
    });
    this.renderBreadcrumbs();
    this.mapViewport.replaceChildren();

    if (this.memoryMap.level === 'system') this.renderSystem(data);
    else if (this.memoryMap.level === 'banks') this.renderBanks(data);
    else if (this.memoryMap.level === 'chips') this.renderChips(data);
    else this.renderCells(data);
  }

  renderSystem(data: MapData): void {
    const canvas = document.createElement('canvas');
    canvas.width = MAP.systemColumns;
    canvas.height = MAP.systemRows;
    canvas.className = 'map-system';
    canvas.setAttribute(
      'aria-label',
      interpolate(messages().map.systemAria, { total: formatNumber(TOTAL_SECTORS) }),
    );
    this.memoryMap.drawSystem(get2d(canvas), data);
    canvas.addEventListener('click', () => {
      this.memoryMap.zoomIn();
      this.renderMap();
    });
    this.mapViewport.append(canvas);
  }

  renderBanks(data: MapData): void {
    const activeBank = toBankChipCell(data.currentIndex).bank;
    const grid = document.createElement('div');
    grid.className = 'map-grid map-banks';
    for (let bank = 0; bank < MAP.banks; bank += 1) {
      const card = this.createMapCard(data, {
        label: interpolate(messages().map.bankLabel, { n: pad2(bank) }),
        columns: MAP.bankColumns,
        indices: cellsInBank(bank),
        active: bank === activeBank,
        onActivate: () => {
          this.memoryMap.enterBank(bank);
          this.renderMap();
        },
      });
      grid.append(card);
    }
    this.mapViewport.append(grid);
  }

  renderChips(data: MapData): void {
    const active = toBankChipCell(data.currentIndex);
    const grid = document.createElement('div');
    grid.className = 'map-grid map-chips';
    for (let chip = 0; chip < MAP.chipsPerBank; chip += 1) {
      const card = this.createMapCard(data, {
        label: interpolate(messages().map.chipLabel, { n: formatNumber(chip) }),
        columns: MAP.chipColumns,
        indices: cellsInChip(this.memoryMap.bank, chip),
        active: this.memoryMap.bank === active.bank && chip === active.chip,
        onActivate: () => {
          this.memoryMap.enterChip(chip);
          this.renderMap();
        },
      });
      grid.append(card);
    }
    this.mapViewport.append(grid);
  }

  renderCells(data: MapData): void {
    const grid = document.createElement('div');
    grid.className = 'map-grid map-cells';
    for (let cell = 0; cell < MAP.cellsPerChip; cell += 1) {
      const index = toGlobalIndex(this.memoryMap.bank, this.memoryMap.chip, cell);
      const active = index === data.currentIndex;
      const card = document.createElement('div');
      card.className = 'map-card';
      const canvas = document.createElement('canvas');
      canvas.width = MAP.cellColumns;
      canvas.height = MAP.cellRows;
      canvas.className = 'map-mini';
      canvas.setAttribute('aria-hidden', 'true');
      const ctx = get2d(canvas);
      if (active) {
        this.memoryMap.drawBits(ctx, data.currentBits);
      } else {
        const status = data.finished || index < data.currentIndex ? 'done' : 'empty';
        this.memoryMap.fill(ctx, MAP.cellColumns, MAP.cellRows, status);
      }
      const label = document.createElement('span');
      label.className = 'map-card-label';
      label.textContent = interpolate(messages().map.cellLabel, { n: pad2(cell) });
      card.append(canvas, label);

      if (active) {
        card.classList.add('map-here', 'actionable');
        card.tabIndex = 0;
        card.setAttribute('role', 'button');
        card.setAttribute('aria-label', messages().map.activeCellAria);
        const here = document.createElement('span');
        here.className = 'map-here-label';
        here.textContent = messages().map.youAreHere;
        card.append(here);
        const activate = () => this.memoryMapDialog.close();
        card.addEventListener('click', activate);
        card.addEventListener('keydown', (event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            activate();
          }
        });
      } else {
        card.setAttribute('aria-disabled', 'true');
      }
      grid.append(card);
    }
    this.mapViewport.append(grid);
  }

  createMapCard(data: MapData, { label, columns, indices, active, onActivate }: MapCardOptions): HTMLButtonElement {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'map-card';
    const canvas = document.createElement('canvas');
    canvas.width = columns;
    canvas.height = Math.ceil(indices.length / columns);
    canvas.className = 'map-mini';
    canvas.setAttribute('aria-hidden', 'true');
    this.memoryMap.drawCells(get2d(canvas), indices, data, columns);
    const name = document.createElement('span');
    name.className = 'map-card-label';
    name.textContent = label;
    card.append(canvas, name);
    if (active) {
      card.classList.add('map-here');
      const here = document.createElement('span');
      here.className = 'map-here-label';
      here.textContent = messages().map.youAreHere;
      card.append(here);
    }
    card.addEventListener('click', onActivate);
    return card;
  }

  renderBreadcrumbs(): void {
    const map = this.memoryMap;
    const parts = [this.crumb(messages().map.system, () => {
      map.level = 'system';
      this.renderMap();
    })];
    if (map.level !== 'system') {
      if (map.level === 'banks') {
        parts.push(this.crumb(messages().map.banks, null));
      } else {
        parts.push(this.crumb(interpolate(messages().map.bankLabel, { n: pad2(map.bank) }), () => {
          map.level = 'banks';
          this.renderMap();
        }));
        if (map.level === 'chips') {
          parts.push(this.crumb(messages().map.chips, null));
        } else {
          parts.push(this.crumb(interpolate(messages().map.chipLabel, { n: formatNumber(map.chip) }), () => {
            map.level = 'chips';
            this.renderMap();
          }));
          parts.push(this.crumb(messages().map.cells, null));
        }
      }
    }
    const nodes: HTMLElement[] = [];
    parts.forEach((part, index) => {
      if (index > 0) nodes.push(createText('span', '›', 'map-crumb-sep'));
      nodes.push(part);
    });
    this.mapBreadcrumbs.replaceChildren(...nodes);
  }

  crumb(label: string, onClick: (() => void) | null): HTMLElement {
    const item = onClick ? document.createElement('button') : document.createElement('span');
    if (item instanceof HTMLButtonElement) item.type = 'button';
    item.className = 'map-crumb';
    item.textContent = label;
    if (onClick) item.addEventListener('click', onClick);
    return item;
  }

  setVersion(version: string): void {
    this.appVersion = version;
    this.version.textContent = interpolate(messages().meta.version, { version });
    this.titleBadge.textContent = interpolate(messages().title.badge, { version });
  }

  update(state: HudState): void {
    this.chipProgressLabel.textContent = state.chipLabel;
    this.chipProgress.textContent = state.chipPercentText;
    this.chipProgressFill.style.width = `${state.chipPercent}%`;
    this.bankProgressLabel.textContent = state.bankLabel;
    this.bankProgress.textContent = state.bankPercentText;
    this.bankProgressFill.style.width = `${state.bankPercent}%`;
    this.locationPath.textContent = state.locationPath;
    this.locationIndex.textContent = state.locationIndex;
    this.ramCleared.textContent = state.ramCleared;
    this.cycles.textContent = formatNumber(state.cycles);
    this.lastPrestigeState = state;
    this.renderPrestige(state);
  }

  bindArchitecture(onBuy: (tier: 'cell' | 'chip' | 'bank') => void): void {
    this.onBuyArchitecture = onBuy;
  }

  updateArchitecture(cards: ArchitectureCardState[]): void {
    this.renderArchitectureCards(cards);
  }

  // Render the four tier cards: Bit, Cell, Chip and Bank.
  renderArchitectureCards(cards: ArchitectureCardState[]): void {
    this.lastArchitectureCards = cards;
    if (this.architectureRows.size === 0) this.createArchitectureRows(cards);
    const text = messages().architecture;
    for (const card of cards) {
      const row = this.architectureRows.get(card.tier);
      if (!row) continue;
      row.card.dataset.state = card.state;
      row.name.textContent = text.cards[card.tier].name;
      row.description.textContent = text.cards[card.tier].description;
      row.state.textContent = text.states[card.state];
      const showRequirement = card.tier !== 'bit' && card.state === 'locked';
      row.requirement.hidden = !showRequirement;
      if (showRequirement && card.tier !== 'bit') {
        row.requirement.textContent = interpolate(text.requirements[card.tier], {
          cleared: formatNumber(card.clearedUnits),
          required: formatNumber(card.requiredUnits),
        });
      }
      const showCost = card.tier !== 'bit' && (card.state === 'locked' || card.state === 'ready');
      row.cost.hidden = !showCost;
      if (showCost && card.tier !== 'bit') {
        row.cost.textContent = interpolate(text.cost, { price: formatNumber(card.price) });
      }
      if (row.button) {
        row.button.hidden = card.state !== 'ready';
        row.button.disabled = !card.affordable;
        row.button.textContent = text.buy;
      }
    }
  }

  private createArchitectureRows(cards: ArchitectureCardState[]): void {
    this.architectureList.replaceChildren();
    this.architectureRows.clear();
    for (const card of cards) {
      const article = document.createElement('article');
      article.className = 'architecture-card';
      article.dataset.tier = card.tier;
      const head = document.createElement('div');
      head.className = 'architecture-card-head';
      const name = createText('strong', '', 'architecture-card-name');
      const state = createText('span', '', 'architecture-card-state');
      head.append(name, state);
      const description = createText('p', '', 'architecture-card-description');
      const requirement = createText('p', '', 'architecture-card-requirement');
      const cost = createText('p', '', 'architecture-card-cost');
      article.append(head, description, requirement, cost);
      let button: HTMLButtonElement | null = null;
      if (card.tier !== 'bit') {
        const tier = card.tier;
        button = document.createElement('button');
        button.type = 'button';
        button.className = 'architecture-buy';
        button.hidden = true;
        button.addEventListener('click', () => this.onBuyArchitecture?.(tier));
        article.append(button);
      }
      this.architectureList.append(article);
      this.architectureRows.set(card.tier, {
        card: article,
        name,
        state,
        description,
        requirement,
        cost,
        button,
      });
    }
  }

  bindTemporaryPiercing(onBuy: () => void, onAutoBuy: (enabled: boolean) => void): void {
    if (!this.temporaryButton.dataset.pulseIcon) {
      this.temporaryButton.dataset.pulseIcon = 'yes';
      const icon = createPulseSprite('piercing');
      icon.className = 'pulse-icon';
      icon.setAttribute('aria-hidden', 'true');
      this.temporaryButton.prepend(icon);
    }
    this.temporaryButton.addEventListener('click', onBuy);
    this.autoBuyPiercing.addEventListener('change', () => onAutoBuy(this.autoBuyPiercing.checked));
  }

  updateTemporaryPiercing(item: TemporaryPiercingItem, autoBuy: boolean): void {
    this.temporaryName.textContent = item.name;
    this.temporaryDescription.textContent = item.description;
    this.temporaryPrice.textContent = formatNumber(item.price);
    this.temporaryCount.textContent = `${item.count}/${item.limit}`;
    this.temporaryButton.disabled = !item.canBuy;
    this.autoBuyPiercing.checked = autoBuy;
  }

  // Create the buttons once. onBuy(id) is called on click.
  // Layout: Permanent Pulses in shopList, Piercing subs inside the
  // Temporaries block, and Manual Click in its own list after it.
  createShop(items: ShopItem[], onBuy: (id: UpgradeId) => void): void {
    this.shopOnBuy = onBuy;
    this.shopVisibleKey = visibleShopKey(items);
    this.shopList.replaceChildren();
    this.shopManualList.replaceChildren();
    this.piercingShopList.replaceChildren();
    this.shopButtons.clear();

    const appendHeading = (list: HTMLElement, section: ShopSection): void => {
      const heading = document.createElement('li');
      heading.className = 'shop-section';
      heading.dataset.section = section;
      heading.textContent = messages().shop.sections[section];
      list.append(heading);
    };
    const appendRow = (list: HTMLElement, item: ShopItem, nested: boolean): void => {
      const button = document.createElement('button');
      button.type = 'button';
      const name = createText('strong', messages().upgrades[item.id].name);
      const description = createText('span', messages().upgrades[item.id].description);
      const level = createText('span', '', 'level');
      const price = createText('span', '', 'price');
      const iconType = PULSE_ICON_TYPE[item.id];
      const tierIcon = TIER_PULSE_ICON[item.id];
      // Two lines: name and price, then description and level.
      if (tierIcon || iconType) {
        button.className = 'has-pulse-icon';
        const icon = tierIcon ? createTierPulseSprite(tierIcon) : createPulseSprite(iconType ?? 'normal');
        icon.className = 'pulse-icon';
        icon.setAttribute('aria-hidden', 'true');
        button.prepend(icon);
      }
      button.append(name, price, description, level);
      button.addEventListener('click', () => onBuy(item.id));

      const row = document.createElement('li');
      if (nested) row.className = 'shop-sub-item';
      row.append(button);
      list.append(row);
      this.shopButtons.set(item.id, { button, name, description, level, price });
    };

    const tierGroup = items.find(
      (item) => item.group === 'cellPulse' || item.group === 'chipPulse' || item.group === 'bankPulse',
    )?.group;
    const inTier = tierGroup !== undefined;
    const section: ShopSection =
      tierGroup === 'cellPulse'
        ? 'cellPulses'
        : tierGroup === 'chipPulse'
          ? 'chipPulses'
          : tierGroup === 'bankPulse'
            ? 'bankPulses'
            : 'permanent';
    const extraId: UpgradeId | null =
      tierGroup === 'cellPulse'
        ? 'extraCellPulse'
        : tierGroup === 'chipPulse'
          ? 'extraChipPulse'
          : tierGroup === 'bankPulse'
            ? 'extraBankPulse'
            : null;
    this.temporariesSection.hidden = inTier;
    appendHeading(this.shopList, section);
    for (const item of items) {
      if (item.group === 'piercing' || item.id === 'clickSize' || item.id === 'clickBonus') continue;
      const nested = inTier
        ? item.id !== extraId
        : item.group === 'normal' || item.group === 'blast';
      appendRow(this.shopList, item, nested);
    }
    for (const item of items) {
      if (item.group !== 'piercing') continue;
      appendRow(this.piercingShopList, item, true);
    }
    appendHeading(this.shopManualList, 'manualClick');
    for (const item of items) {
      if (item.id !== 'clickSize' && item.id !== 'clickBonus') continue;
      appendRow(this.shopManualList, item, false);
    }
    this.updateShop(items);
  }

  // Only change text, so buttons are never replaced while the player clicks.
  // A newly unlocked group changes the visible set, so rebuild just then.
  updateShop(items: ShopItem[]): void {
    const visibleKey = visibleShopKey(items);
    if (this.shopOnBuy && visibleKey !== this.shopVisibleKey) {
      this.createShop(items, this.shopOnBuy);
      return;
    }
    this.shopVisibleKey = visibleKey;
    this.lastShopItems = items;
    this.updateShopText(items);
    for (const item of items) {
      const row = this.shopButtons.get(item.id);
      if (!row) continue;
      const { button, level, price } = row;
      button.disabled = !item.affordable;
      level.textContent =
        item.capBlocked && item.cap !== null
          ? interpolate(messages().shop.capBlocked, {
              level: item.level,
              cap: item.cap,
              cell: item.nextCapCell ?? 0,
            })
          : interpolate(messages().shop.level, { level: item.level });
      price.textContent = item.maxed ? messages().shop.max : formatNumber(item.price);
    }
  }

  // Refresh the localized shop name and description without recreating buttons.
  updateShopText(items: ShopItem[]): void {
    for (const list of [this.shopList, this.shopManualList]) {
      for (const heading of list.querySelectorAll<HTMLElement>('.shop-section')) {
        const section = heading.dataset.section as ShopSection | undefined;
        if (section) heading.textContent = messages().shop.sections[section];
      }
    }
    for (const item of items) {
      const row = this.shopButtons.get(item.id);
      if (!row) continue;
      row.name.textContent = messages().upgrades[item.id].name;
      row.description.textContent = messages().upgrades[item.id].description;
    }
  }

  createAchievements(items: AchievementItem[]): void {
    this.lastAchievementItems = items;
    this.achievementList.replaceChildren();
    this.achievementRows.clear();
    for (const category of ACHIEVEMENT_CATEGORIES) {
      const group = items.filter((item) => item.category === category.id);
      if (group.length === 0) continue;
      const heading = document.createElement('li');
      heading.className = 'achievement-group';
      heading.textContent = messages().achievements.categories[category.id];
      this.achievementList.append(heading);
      for (const item of group) {
        const text = messages().achievements.items[item.id];
        const row = document.createElement('li');
        row.className = 'achievement';
        row.dataset.id = item.id;
        const head = document.createElement('div');
        head.className = 'achievement-head';
        const name = createText('strong', text.name);
        const state = createText('span', '', 'achievement-status');
        head.append(name, state);
        const description = createText('p', text.description, 'achievement-description');
        const reward = createText('span', '', 'achievement-reward');
        row.append(head, description, reward);
        this.achievementList.append(row);
        this.achievementRows.set(item.id, { row, state, reward });
      }
    }
    this.updateAchievements(items);
  }

  updateAchievements(items: AchievementItem[]): void {
    this.lastAchievementItems = items;
    for (const item of items) {
      const view = this.achievementRows.get(item.id);
      if (!view) continue;
      view.row.classList.toggle('completed', item.completed);
      view.state.textContent = item.completed
        ? messages().achievements.unlocked
        : messages().achievements.locked;
      view.reward.textContent = interpolate(messages().achievements.reward, {
        reward: formatNumber(item.reward),
      });
    }
  }

  showAchievement(achievement: AchievementDefinition): void {
    this.toastQueue.push(achievement);
    this.drainToasts();
  }

  drainToasts(): void {
    while (this.visibleToasts.length < ACHIEVEMENT_SETTINGS.maxToasts && this.toastQueue.length > 0) {
      const achievement = this.toastQueue.shift();
      if (!achievement) return;
      const toast = document.createElement('div');
      toast.className = 'toast';
      toast.setAttribute('role', 'status');

      const kicker = createText('p', messages().achievements.toastKicker, 'toast-kicker');
      const name = createText('p', messages().achievements.items[achievement.id].name, 'toast-name');
      const reward = createText(
        'p',
        interpolate(messages().achievements.toastReward, { reward: formatNumber(achievement.reward) }),
        'toast-reward',
      );
      toast.append(kicker, name, reward);
      this.toastContainer.append(toast);
      this.visibleToasts.push(toast);
      globalThis.requestAnimationFrame(() => {
        toast.classList.add('toast-visible');
      });

      globalThis.setTimeout(() => {
        this.dismissToast(toast);
      }, ACHIEVEMENT_SETTINGS.toastMs);
    }
  }

  dismissToast(toast: HTMLElement): void {
    if (toast.dataset.closing) return;
    toast.dataset.closing = 'true';
    toast.classList.remove('toast-visible');
    toast.classList.add('toast-leaving');
    toast.addEventListener(
      'transitionend',
      () => {
        toast.remove();
        this.visibleToasts = this.visibleToasts.filter((item) => item !== toast);
        this.drainToasts();
      },
      { once: true },
    );
  }

  // One reusable card: a new Chip updates it in place and restarts its timer.
  showChipCleared(event: ChipClearedEvent): void {
    this.activeChipToast = event;
    this.renderChipToast(event);
    this.chipToast.classList.add('chip-toast-visible');
    if (this.chipToastTimer !== null) globalThis.clearTimeout(this.chipToastTimer);
    this.chipToastTimer = globalThis.setTimeout(() => {
      this.chipToast.classList.remove('chip-toast-visible');
      this.chipToastTimer = null;
      this.activeChipToast = null;
    }, CHIP_TOAST.durationMs);
  }

  renderChipToast(event: ChipClearedEvent): void {
    const text = messages().chipToast;
    const total = MAP.chipsPerBank;
    const percent = Math.round((event.bankChips / total) * 100);
    const lastChip = event.chip >= total - 1;
    const nextBank = lastChip ? event.bank + 1 : event.bank;
    const nextChip = lastChip ? 0 : event.chip + 1;

    this.chipToastHeader.textContent = text.header;
    this.chipToastTitle.textContent = interpolate(text.title, {
      bank: pad2(event.bank),
      chip: pad2(event.chip),
    });
    this.chipToastChips.textContent = interpolate(text.bankChips, {
      chips: event.bankChips,
      total,
    });
    this.chipToastPercent.textContent = `${percent}%`;
    this.chipToastProgressFill.style.width = `${percent}%`;
    this.chipToastProgress.setAttribute('aria-valuenow', String(event.bankChips));
    this.chipToastProgress.setAttribute('aria-valuemax', String(total));
    this.chipToastProgress.setAttribute('aria-label', text.progressAria);
    this.chipToastBits.textContent = text.bits;
    this.chipToastNext.textContent = interpolate(text.next, {
      bank: pad2(nextBank),
      chip: pad2(nextChip),
    });
  }

  // One reusable banner: a new Bank updates it in place and restarts its timer.
  showBankCleared(event: BankClearedEvent): void {
    this.activeBankToast = event;
    this.renderBankToast(event);
    this.bankToast.classList.add('bank-toast-visible');
    if (this.bankToastTimer !== null) globalThis.clearTimeout(this.bankToastTimer);
    this.bankToastTimer = globalThis.setTimeout(() => {
      this.bankToast.classList.remove('bank-toast-visible');
      this.bankToastTimer = null;
      this.activeBankToast = null;
    }, BANK_TOAST.durationMs);
  }

  renderBankToast(event: BankClearedEvent): void {
    this.bankToastText.textContent = interpolate(messages().bankToast.text, {
      bank: pad2(event.bank),
    });
  }

  showCapacityExpanded(event: CapacityExpandedEvent): void {
    this.capacityToastQueue.push(event);
    this.drainCapacityToasts();
  }

  private drainCapacityToasts(): void {
    if (this.capacityToastTimer !== null) return;
    const event = this.capacityToastQueue.shift();
    if (!event) return;
    this.activeCapacityToast = event;
    this.renderCapacityToast(event);
    this.capacityToast.classList.add('capacity-toast-visible');
    this.capacityToastTimer = globalThis.setTimeout(() => {
      this.capacityToast.classList.remove('capacity-toast-visible');
      this.capacityToastTimer = null;
      this.activeCapacityToast = null;
      this.drainCapacityToasts();
    }, CAPACITY_TOAST.durationMs);
  }

  private renderCapacityToast(event: CapacityExpandedEvent): void {
    this.capacityToastText.textContent = interpolate(messages().capacityToast[event.kind], {
      limit: event.limit,
    });
  }

  queueTip(id: TipId): void {
    if (this.activeTipId === id || this.tipQueue.includes(id)) return;
    this.tipQueue.push(id);
    this.drainTips();
  }

  drainTips(): void {
    if (this.visibleTip || this.tipQueue.length === 0) return;
    const id = this.tipQueue.shift();
    if (!id) return;

    const tip = document.createElement('div');
    tip.className = 'tip';
    tip.setAttribute('role', 'status');

    const header = document.createElement('div');
    header.className = 'tip-header';
    const label = createText('span', messages().tips.label, 'tip-label');
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'tip-close';
    close.textContent = messages().tips.close;
    close.setAttribute('aria-label', messages().tips.closeAria);
    close.addEventListener('click', () => this.dismissTip());
    header.append(label, close);

    const text = createText('p', messages().tips[id], 'tip-text');
    tip.append(header, text);
    this.tipContainer.append(tip);

    this.visibleTip = tip;
    this.activeTipId = id;
    this.tipLabelEl = label;
    this.tipCloseEl = close;
    this.tipTextEl = text;
    globalThis.requestAnimationFrame(() => {
      tip.classList.add('tip-visible');
    });
  }

  dismissTip(): void {
    const tip = this.visibleTip;
    const id = this.activeTipId;
    if (!tip || !id) return;

    let done = false;
    const finish = (): void => {
      if (done) return;
      done = true;
      tip.remove();
      this.visibleTip = null;
      this.activeTipId = null;
      this.onTipClosed?.(id);
      this.tipCloseTimer = globalThis.setTimeout(() => {
        this.drainTips();
      }, 300);
    };

    tip.classList.remove('tip-visible');
    tip.classList.add('tip-leaving');
    tip.addEventListener('transitionend', finish, { once: true });
    // Fallback in case the transition does not fire (reduced motion).
    globalThis.setTimeout(finish, 350);
  }
}

function createText(tag: keyof HTMLElementTagNameMap, text: string, className?: string): HTMLElement {
  const element = document.createElement(tag);
  element.textContent = text;
  if (className) element.className = className;
  return element;
}
