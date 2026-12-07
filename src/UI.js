import {
  RESET_CONFIRM_MS,
  ACHIEVEMENT_CATEGORIES,
  ACHIEVEMENT_SETTINGS,
  MAP,
  TOTAL_SECTORS,
} from './config.js';
import {
  MemoryMap,
  cellsInBank,
  cellsInChip,
  toBankChipCell,
  toGlobalIndex,
} from './MemoryMap.js';

const format = new Intl.NumberFormat('en-US');
const pad2 = (value) => String(value).padStart(2, '0');

// Everything that changes the HTML interface. No canvas drawing here.
export class UI {
  constructor() {
    this.cellProgress = document.getElementById('cell-progress');
    this.cellProgressFill = document.getElementById('cell-progress-fill');
    this.locationPath = document.getElementById('location-path');
    this.locationIndex = document.getElementById('location-index');
    this.ramCleared = document.getElementById('ram-cleared');
    this.cycles = document.getElementById('cycles');
    this.locationButton = document.getElementById('location-button');
    this.memoryMapDialog = document.getElementById('memory-map');
    this.mapBreadcrumbs = document.getElementById('map-breadcrumbs');
    this.mapStats = document.getElementById('map-stats');
    this.mapViewport = document.getElementById('map-viewport');
    this.mapClose = document.getElementById('map-close');
    this.memoryMap = new MemoryMap();
    this.mapData = null;
    this.getMapData = null;
    this.shopList = document.getElementById('shop-list');
    this.version = document.getElementById('version');
    this.achievementList = document.getElementById('achievement-list');
    this.toastContainer = document.getElementById('toast-container');
    this.achievementRows = new Map();
    this.visibleToasts = [];
    this.toastQueue = [];
    this.tabs = [...document.querySelectorAll('[role="tab"]')];
    this.bindTabs();
  }

  bindTabs() {
    const select = (tab, focus = false) => {
      for (const item of this.tabs) {
        const selected = item === tab;
        item.setAttribute('aria-selected', String(selected));
        item.tabIndex = selected ? 0 : -1;
        document.getElementById(item.getAttribute('aria-controls')).hidden = !selected;
      }
      if (focus) tab.focus();
    };

    for (const tab of this.tabs) {
      tab.addEventListener('click', () => select(tab));
      tab.addEventListener('keydown', (event) => {
        const index = this.tabs.indexOf(tab);
        let next = null;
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
  bindSound(muted, onToggle) {
    const button = document.getElementById('sound-button');
    const show = (isMuted) => {
      button.textContent = isMuted ? 'Sound: Off' : 'Sound: On';
      button.setAttribute('aria-pressed', String(!isMuted));
    };
    show(muted);
    button.addEventListener('click', () => show(onToggle()));
  }

  // The first click asks for confirmation, the second one resets.
  bindReset(onReset) {
    const button = document.getElementById('reset-button');
    const label = button.textContent;
    let timer = null;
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
  bindMemoryMap(getData, onOpen, onClose) {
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

  openMemoryMap() {
    this.mapData = this.getMapData?.();
    if (!this.mapData) return;
    this.memoryMap.reset(this.mapData.currentIndex);
    this.memoryMapDialog.showModal();
    this.onMapOpen?.();
    this.renderMap();
  }

  renderMap() {
    if (!this.mapData) return;
    const destroyed = this.mapData.currentBits.filter((bit) => bit === -1).length;
    const cellNumber = format.format(this.mapData.currentIndex + 1);
    this.mapStats.textContent = `${destroyed} / 512 bits cleared in this Cell · Cell ${cellNumber} of ${format.format(TOTAL_SECTORS)}`;
    this.renderBreadcrumbs();
    this.mapViewport.replaceChildren();

    if (this.memoryMap.level === 'system') this.renderSystem();
    else if (this.memoryMap.level === 'banks') this.renderBanks();
    else if (this.memoryMap.level === 'chips') this.renderChips();
    else this.renderCells();
  }

  renderSystem() {
    const canvas = document.createElement('canvas');
    canvas.width = MAP.systemColumns;
    canvas.height = MAP.systemRows;
    canvas.className = 'map-system';
    canvas.setAttribute('aria-label', 'System view: 10,240 Cells');
    this.memoryMap.drawSystem(canvas.getContext('2d'), this.mapData);
    canvas.addEventListener('click', () => {
      this.memoryMap.zoomIn();
      this.renderMap();
    });
    this.mapViewport.append(canvas);
  }

  renderBanks() {
    const activeBank = toBankChipCell(this.mapData.currentIndex).bank;
    const grid = document.createElement('div');
    grid.className = 'map-grid map-banks';
    for (let bank = 0; bank < MAP.banks; bank += 1) {
      const card = this.createMapCard({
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

  renderChips() {
    const active = toBankChipCell(this.mapData.currentIndex);
    const grid = document.createElement('div');
    grid.className = 'map-grid map-chips';
    for (let chip = 0; chip < MAP.chipsPerBank; chip += 1) {
      const card = this.createMapCard({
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

  renderCells() {
    const grid = document.createElement('div');
    grid.className = 'map-grid map-cells';
    for (let cell = 0; cell < MAP.cellsPerChip; cell += 1) {
      const index = toGlobalIndex(this.memoryMap.bank, this.memoryMap.chip, cell);
      const active = index === this.mapData.currentIndex;
      const card = document.createElement('div');
      card.className = 'map-card';
      const canvas = document.createElement('canvas');
      canvas.width = MAP.cellColumns;
      canvas.height = MAP.cellRows;
      canvas.className = 'map-mini';
      canvas.setAttribute('aria-hidden', 'true');
      const ctx = canvas.getContext('2d');
      if (active) {
        this.memoryMap.drawBits(ctx, this.mapData.currentBits);
      } else {
        const status = this.mapData.finished || index < this.mapData.currentIndex ? 'done' : 'empty';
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

  createMapCard({ label, columns, indices, active, onActivate }) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'map-card';
    const canvas = document.createElement('canvas');
    canvas.width = columns;
    canvas.height = Math.ceil(indices.length / columns);
    canvas.className = 'map-mini';
    canvas.setAttribute('aria-hidden', 'true');
    this.memoryMap.drawCells(canvas.getContext('2d'), indices, this.mapData, columns);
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

  renderBreadcrumbs() {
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
    const nodes = [];
    parts.forEach((part, index) => {
      if (index > 0) nodes.push(createText('span', '›', 'map-crumb-sep'));
      nodes.push(part);
    });
    this.mapBreadcrumbs.replaceChildren(...nodes);
  }

  crumb(label, onClick) {
    const item = document.createElement(onClick ? 'button' : 'span');
    if (onClick) item.type = 'button';
    item.className = 'map-crumb';
    item.textContent = label;
    if (onClick) item.addEventListener('click', onClick);
    return item;
  }

  setVersion(version) {
    this.version.textContent = `v${version}`;
  }

  update(state) {
    this.cellProgress.textContent = state.cellProgress;
    this.cellProgressFill.style.width = `${state.cellPercent}%`;
    this.locationPath.textContent = state.locationPath;
    this.locationIndex.textContent = state.locationIndex;
    this.ramCleared.textContent = state.ramCleared;
    this.cycles.textContent = format.format(state.cycles);
  }

  // Create the buttons once. onBuy(id) is called on click.
  createShop(items, onBuy) {
    this.shopButtons = new Map();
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
  updateShop(items) {
    for (const item of items) {
      const { button, level, price } = this.shopButtons.get(item.id);
      button.disabled = !item.affordable;
      level.textContent = `Lv ${item.level}`;
      price.textContent = item.maxed ? 'MAX' : format.format(item.price);
    }
  }

  createAchievements(items) {
    this.achievementList.replaceChildren();
    this.achievementRows.clear();
    for (const category of ACHIEVEMENT_CATEGORIES) {
      const group = items.filter((item) => item.category === category.id);
      if (group.length === 0) continue;
      const heading = document.createElement('li');
      heading.className = 'achievement-group';
      heading.textContent = category.label;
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

  updateAchievements(items) {
    for (const item of items) {
      const view = this.achievementRows.get(item.id);
      if (!view) continue;
      view.row.classList.toggle('unlocked', item.unlocked);
      view.state.textContent = item.unlocked ? 'Unlocked' : 'Locked';
      view.reward.textContent = item.unlocked ? `+${format.format(item.reward)}` : format.format(item.reward);
    }
  }

  showAchievement(achievement) {
    this.toastQueue.push(achievement);
    this.drainToasts();
  }

  drainToasts() {
    while (this.visibleToasts.length < ACHIEVEMENT_SETTINGS.maxToasts && this.toastQueue.length > 0) {
      const achievement = this.toastQueue.shift();
      const toast = document.createElement('div');
      toast.className = 'toast';
      toast.setAttribute('role', 'status');
      toast.append(
        createText('p', 'Achievement unlocked', 'toast-kicker'),
        createText('p', achievement.name, 'toast-name'),
        createText('p', `+${format.format(achievement.reward)} cycles`, 'toast-reward'),
      );
      this.toastContainer.append(toast);
      this.visibleToasts.push(toast);
      window.setTimeout(() => this.dismissToast(toast), ACHIEVEMENT_SETTINGS.toastMs);
    }
  }

  dismissToast(toast) {
    if (toast.dataset.closing) return;
    toast.dataset.closing = 'true';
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
}

function createText(tag, text, className) {
  const element = document.createElement(tag);
  element.textContent = text;
  if (className) element.className = className;
  return element;
}
