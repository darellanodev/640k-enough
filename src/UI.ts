import {
  RESET_CONFIRM_MS,
  ACHIEVEMENT_CATEGORIES,
  ACHIEVEMENT_SETTINGS,
  MAP,
  TOTAL_BITS,
  TOTAL_SECTORS,
  TITLE,
  TIPS,
} from './config.js';
import {
  MemoryMap,
  cellsInBank,
  cellsInChip,
  toBankChipCell,
  toGlobalIndex,
} from './MemoryMap.js';
import type { AchievementItem } from './Achievements.js';
import type { AchievementDefinition, TipId, UpgradeId } from './config.js';
import type { ShopItem } from './Shop.js';
import type { BestRecord } from './Save.js';
import type { HudState, MapData } from './types.js';
import { get2d } from './PixelArt.js';
import { Intro } from './Intro.js';

const format = new Intl.NumberFormat('en-US');
const pad2 = (value: number): string => String(value).padStart(2, '0');

// Find an element that index.html must have. Fail loudly if it is missing.
function byId<T extends HTMLElement = HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Missing #${id} in index.html`);
  return element as T;
}

interface ShopRow {
  button: HTMLButtonElement;
  level: HTMLElement;
  price: HTMLElement;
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
  chipProgress = byId('chip-progress');
  chipProgressFill = byId('chip-progress-fill');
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
  introButton = byId<HTMLButtonElement>('intro-button');
  introStart = byId<HTMLButtonElement>('intro-start');
  introAvatar = byId<HTMLCanvasElement>('intro-avatar');
  introText = byId('intro-text');
  intro: Intro | null = null;
  introFirstRun = true;
  introAccepted = false;
  onIntroOpen: (() => void) | null = null;
  onIntroStart: (() => void) | null = null;
  onIntroClose: (() => void) | null = null;
  titleScreenDialog = byId<HTMLDialogElement>('title-screen');
  titleContinue = byId<HTMLButtonElement>('title-continue');
  titleNew = byId<HTMLButtonElement>('title-new');
  titleRecordRam = byId('title-record-ram');
  titleRecordLocation = byId('title-record-location');
  titleLogo = byId<HTMLImageElement>('title-logo');
  titleGithub = byId<HTMLAnchorElement>('title-github');
  titleCreator = byId('title-creator');
  titleHasSave = false;
  onTitleContinue: (() => void) | null = null;
  onTitleNew: (() => void) | null = null;
  shopList = byId('shop-list');
  shopButtons = new Map<UpgradeId, ShopRow>();
  version = byId('version');
  achievementList = byId('achievement-list');
  toastContainer = byId('toast-container');
  achievementRows = new Map<string, AchievementRow>();
  visibleToasts: HTMLElement[] = [];
  toastQueue: AchievementDefinition[] = [];
  tipContainer = byId('tip-container');
  tipQueue: TipId[] = [];
  visibleTip: HTMLElement | null = null;
  activeTipId: TipId | null = null;
  tipCloseTimer: ReturnType<typeof setTimeout> | null = null;
  onTipClosed: ((id: TipId) => void) | null = null;
  tabs = [...document.querySelectorAll<HTMLButtonElement>('[role="tab"]')];

  constructor() {
    this.bindTabs();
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

  // onToggle() returns the new muted value.
  bindSound(muted: boolean, onToggle: () => boolean): void {
    const button = byId('sound-button');
    const show = (isMuted: boolean): void => {
      button.textContent = isMuted ? 'Sound: Off' : 'Sound: On';
      button.setAttribute('aria-pressed', String(!isMuted));
    };
    show(muted);
    button.addEventListener('click', () => show(onToggle()));
  }

  // The first click asks for confirmation, the second one resets.
  bindReset(onReset: () => void): void {
    const button = byId('reset-button');
    const label = button.textContent;
    let timer: ReturnType<typeof setTimeout> | null = null;
    button.addEventListener('click', (event) => {
      if (timer === null) {
        button.textContent = 'Click again to erase all';
        button.classList.add('confirm');
        timer = setTimeout(() => {
          timer = null;
          button.textContent = label;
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
    this.onMapOpen?.();
    this.renderMap();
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

    this.introButton.addEventListener('click', () => this.openIntro(false));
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
    this.introText.textContent = '';
    this.intro?.start();
    this.introDialog.showModal();
    this.introStart.focus();
    this.onIntroOpen?.();
  }

  // The title screen is the front door: resume a run or start a new one.
  bindTitleScreen(onContinue: () => void, onNewGame: () => void): void {
    this.onTitleContinue = onContinue;
    this.onTitleNew = onNewGame;

    this.titleLogo.src = TITLE.logo;
    this.titleLogo.addEventListener('error', () => {
      this.titleLogo.hidden = true;
    });
    this.titleGithub.href = TITLE.github;
    this.titleCreator.textContent = TITLE.creator;

    this.titleContinue.addEventListener('click', () => this.onTitleContinue?.());

    // With a save in place, NEW GAME asks a second time before erasing it.
    const label = this.titleNew.textContent;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const reset = (): void => {
      if (timer) clearTimeout(timer);
      timer = null;
      delete this.titleNew.dataset.confirm;
      this.titleNew.textContent = label;
      this.titleNew.classList.remove('confirm');
    };
    this.titleNew.addEventListener('click', (event) => {
      if (this.titleNew.dataset.confirm !== 'true') {
        if (!this.titleHasSave) {
          reset();
          this.onTitleNew?.();
          return;
        }
        this.titleNew.dataset.confirm = 'true';
        this.titleNew.textContent = 'Click again to erase all';
        this.titleNew.classList.add('confirm');
        timer = setTimeout(reset, RESET_CONFIRM_MS);
      } else if (event.detail < 2) {
        // A fast double click does not count as a confirmation.
        reset();
        this.onTitleNew?.();
      }
    });

    this.titleScreenDialog.addEventListener('cancel', (event) => event.preventDefault());
  }

  openTitleScreen(hasSave: boolean, record: BestRecord | null): void {
    this.titleHasSave = hasSave;
    this.titleContinue.hidden = !hasSave;
    this.titleNew.textContent = 'NEW GAME';
    this.titleNew.classList.remove('confirm');
    delete this.titleNew.dataset.confirm;
    this.setTitleRecord(record);
    if (this.titleScreenDialog.open) return;
    this.titleScreenDialog.showModal();
    (hasSave ? this.titleContinue : this.titleNew).focus();
  }

  closeTitleScreen(): void {
    if (this.titleScreenDialog.open) this.titleScreenDialog.close();
  }

  setTitleRecord(record: BestRecord | null): void {
    const totalKb = TOTAL_BITS / 8192;
    const ramKb = record?.bestRamKb ?? 0;
    const percent = totalKb > 0 ? (ramKb / totalKb) * 100 : 0;
    this.titleRecordRam.textContent = `${ramKb.toFixed(1)} / ${totalKb.toFixed(1)} KB (${percent.toFixed(1)}%)`;
    this.titleRecordLocation.textContent = record?.bestLocation ?? 'B00 › C00 › CELL 00';
  }

  renderMap(): void {
    const data = this.mapData;
    if (!data) return;
    const destroyed = data.currentBits.filter((bit) => bit === -1).length;
    const cellNumber = format.format(data.currentIndex + 1);
    this.mapStats.textContent = `${destroyed} / 512 bits cleared in this Cell · Cell ${cellNumber} of ${format.format(TOTAL_SECTORS)}`;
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
    canvas.setAttribute('aria-label', 'System view: 10,240 Cells');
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
        label: `Bank ${pad2(bank)}`,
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
        label: `Chip ${format.format(chip)}`,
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
      label.textContent = `Cell ${pad2(cell)}`;
      card.append(canvas, label);

      if (active) {
        card.classList.add('map-here', 'actionable');
        card.tabIndex = 0;
        card.setAttribute('role', 'button');
        card.setAttribute('aria-label', 'Active Cell. Return to play.');
        const here = document.createElement('span');
        here.className = 'map-here-label';
        here.textContent = 'YOU ARE HERE';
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
      here.textContent = 'YOU ARE HERE';
      card.append(here);
    }
    card.addEventListener('click', onActivate);
    return card;
  }

  renderBreadcrumbs(): void {
    const map = this.memoryMap;
    const parts = [this.crumb('System', () => {
      map.level = 'system';
      this.renderMap();
    })];
    if (map.level !== 'system') {
      if (map.level === 'banks') {
        parts.push(this.crumb('Banks', null));
      } else {
        parts.push(this.crumb(`Bank ${pad2(map.bank)}`, () => {
          map.level = 'banks';
          this.renderMap();
        }));
        if (map.level === 'chips') {
          parts.push(this.crumb('Chips', null));
        } else {
          parts.push(this.crumb(`Chip ${format.format(map.chip)}`, () => {
            map.level = 'chips';
            this.renderMap();
          }));
          parts.push(this.crumb('Cells', null));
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
    this.version.textContent = `v${version}`;
  }

  update(state: HudState): void {
    this.chipProgress.textContent = state.chipPercentText;
    this.chipProgressFill.style.width = `${state.chipPercent}%`;
    this.bankProgress.textContent = state.bankPercentText;
    this.bankProgressFill.style.width = `${state.bankPercent}%`;
    this.locationPath.textContent = state.locationPath;
    this.locationIndex.textContent = state.locationIndex;
    this.ramCleared.textContent = state.ramCleared;
    this.cycles.textContent = format.format(state.cycles);
  }

  // Create the buttons once. onBuy(id) is called on click.
  createShop(items: ShopItem[], onBuy: (id: UpgradeId) => void): void {
    for (const item of items) {
      const button = document.createElement('button');
      button.type = 'button';
      const level = createText('span', '', 'level');
      const price = createText('span', '', 'price');
      // Two lines: name and price, then description and level.
      button.append(createText('strong', item.name), price, createText('span', item.description), level);
      button.addEventListener('click', () => onBuy(item.id));

      const row = document.createElement('li');
      row.append(button);
      this.shopList.append(row);
      this.shopButtons.set(item.id, { button, level, price });
    }
  }

  // Only change text, so buttons are never replaced while the player clicks.
  updateShop(items: ShopItem[]): void {
    for (const item of items) {
      const row = this.shopButtons.get(item.id);
      if (!row) continue;
      const { button, level, price } = row;
      button.disabled = !item.affordable;
      level.textContent = `Lv ${item.level}`;
      price.textContent = item.maxed ? 'MAX' : format.format(item.price);
    }
  }

  createAchievements(items: AchievementItem[]): void {
    this.achievementList.replaceChildren();
    this.achievementRows.clear();
    for (const category of ACHIEVEMENT_CATEGORIES) {
      const group = items.filter((item) => item.category === category.id);
      if (group.length === 0) continue;
      const heading = document.createElement('li');
      heading.className = 'achievement-group';
      heading.textContent = category.name;
      this.achievementList.append(heading);
      for (const item of group) {
        const row = document.createElement('li');
        row.className = 'achievement';
        row.dataset.id = item.id;
        const name = createText('strong', item.name);
        const state = createText('span', '', 'achievement-state');
        const description = createText('span', item.description);
        const reward = createText('span', '', 'achievement-reward');
        row.append(name, state, description, reward);
        this.achievementList.append(row);
        this.achievementRows.set(item.id, { row, state, reward });
      }
    }
    this.updateAchievements(items);
  }

  updateAchievements(items: AchievementItem[]): void {
    for (const item of items) {
      const view = this.achievementRows.get(item.id);
      if (!view) continue;
      view.row.classList.toggle('completed', item.completed);
      view.state.textContent = item.completed ? 'Unlocked' : 'Locked';
      view.reward.textContent = item.completed ? `+${format.format(item.reward)}` : format.format(item.reward);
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

      const kicker = createText('p', 'Achievement unlocked', 'toast-kicker');
      const name = createText('p', achievement.name, 'toast-name');
      const reward = createText('p', `+${achievement.reward} CPU Cycles`, 'toast-reward');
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
    const label = createText('span', 'TIP', 'tip-label');
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'tip-close';
    close.textContent = 'Close';
    close.setAttribute('aria-label', 'Close tip');
    close.addEventListener('click', () => this.dismissTip());
    header.append(label, close);

    const text = createText('p', TIPS[id], 'tip-text');
    tip.append(header, text);
    this.tipContainer.append(tip);

    this.visibleTip = tip;
    this.activeTipId = id;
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
