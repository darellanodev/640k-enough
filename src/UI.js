import {
  RESET_CONFIRM_MS,
  ACHIEVEMENT_CATEGORIES,
  ACHIEVEMENT_SETTINGS,
} from './config.js';

const format = new Intl.NumberFormat('en-US');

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

  // Build the grouped achievement list once.
  createAchievements(items) {
    this.achievementList.replaceChildren();
    this.achievementRows.clear();

    for (const category of ACHIEVEMENT_CATEGORIES) {
      const entries = items.filter((item) => item.category === category.id);
      if (entries.length === 0) continue;

      const group = document.createElement('section');
      const list = document.createElement('ul');
      list.className = 'achievement-list';
      group.append(createText('h3', category.name, 'achievement-category'), list);

      for (const item of entries) {
        const row = document.createElement('li');
        row.className = 'achievement';
        const head = document.createElement('div');
        head.className = 'achievement-head';
        head.append(
          createText('strong', item.name),
          createText('span', `+${format.format(item.reward)}`, 'achievement-reward'),
        );
        const status = createText('span', '', 'achievement-status');
        row.append(head, createText('p', item.description, 'achievement-description'), status);
        list.append(row);
        this.achievementRows.set(item.id, { row, status });
      }
      this.achievementList.append(group);
    }

    this.updateAchievements(items);
  }

  updateAchievements(items) {
    for (const item of items) {
      const entry = this.achievementRows.get(item.id);
      if (!entry) continue;
      entry.row.classList.toggle('completed', item.completed);
      entry.status.textContent = item.completed ? 'Completed' : 'Locked';
    }
  }

  showAchievementToast(achievement) {
    const message = `Achievement Unlocked: ${achievement.name} (+${format.format(achievement.reward)} CPU Cycles)`;
    if (this.visibleToasts.length >= ACHIEVEMENT_SETTINGS.maxToasts) {
      this.toastQueue.push(message);
      return;
    }
    this.createToast(message);
  }

  createToast(message) {
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    this.toastContainer.append(toast);
    this.visibleToasts.push(toast);

    toast.toastTimer = setTimeout(() => {
      toast.classList.add('toast-leaving');
      toast.removeTimer = setTimeout(() => this.dismissToast(toast), 250);
    }, Math.max(0, ACHIEVEMENT_SETTINGS.toastMs - 250));
  }

  dismissToast(toast) {
    clearTimeout(toast.toastTimer);
    clearTimeout(toast.removeTimer);
    toast.remove();
    this.visibleToasts = this.visibleToasts.filter((item) => item !== toast);
    if (this.toastQueue.length > 0) this.createToast(this.toastQueue.shift());
  }
}

function createText(tag, text, className = '') {
  const element = document.createElement(tag);
  element.textContent = text;
  element.className = className;
  return element;
}
