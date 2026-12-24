import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

vi.mock('../src/modes/classic/config.js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/modes/classic/config.js')>();
  return { ...actual, DEBUG_MODE: true };
});

import indexHtml from '../index.html?raw';
import type { AchievementItem } from '../src/modes/classic/Achievements.js';
import type { ArchitectureCardState, HudState, MapData } from '../src/modes/classic/types.js';

class FakeClassList {
  private values = new Set<string>();
  toggle(name: string, force?: boolean): void {
    if (force === undefined) {
      if (this.values.has(name)) this.values.delete(name);
      else this.values.add(name);
      return;
    }
    if (force) this.values.add(name);
    else this.values.delete(name);
  }
  add(name: string): void {
    this.values.add(name);
  }
  remove(name: string): void {
    this.values.delete(name);
  }
  contains(name: string): boolean {
    return this.values.has(name);
  }
}

class FakeElement {
  id = '';
  textContent = '';
  hidden = false;
  type = '';
  checked = false;
  disabled = false;
  tabIndex = 0;
  className = '';
  title = '';
  width = 0;
  height = 0;
  // Fake canvas 2d context so PixelArt sprites can be created in tests.
  getContext(): { fillStyle: string; fillRect: () => void; clearRect: () => void } {
    return { fillStyle: '', fillRect: () => {}, clearRect: () => {} };
  }
  dataset: Record<string, string> = {};
  style: Record<string, string> = {};
  children: FakeElement[] = [];
  classList = new FakeClassList();
  tagName: string;
  private attrs = new Map<string, string>();
  private listeners = new Map<string, Array<(event?: unknown) => void>>();

  constructor(tag = '') {
    this.tagName = tag.toUpperCase();
  }

  setAttribute(name: string, value: string): void {
    this.attrs.set(name, value);
  }
  getAttribute(name: string): string | null {
    return this.attrs.get(name) ?? null;
  }
  addEventListener(type: string, handler: (event?: unknown) => void): void {
    const list = this.listeners.get(type) ?? [];
    list.push(handler);
    this.listeners.set(type, list);
  }
  dispatch(type: string, event: unknown = {}): void {
    for (const handler of this.listeners.get(type) ?? []) handler(event);
  }
  append(...nodes: FakeElement[]): void {
    this.children.push(...nodes);
  }
  prepend(...nodes: FakeElement[]): void {
    this.children.unshift(...nodes);
  }
  replaceChildren(...nodes: FakeElement[]): void {
    this.children = [...nodes];
  }
  querySelector(): null {
    return null;
  }
  querySelectorAll(): never[] {
    return [];
  }
  focused = false;
  focus(): void {
    this.focused = true;
  }
  open = false;
  showModal(): void {
    this.open = true;
  }
  close(): void {
    this.open = false;
    this.dispatch('close');
  }
}

function makeDocument() {
  const elements = new Map<string, FakeElement>();
  const byId = (id: string): FakeElement => {
    if (!elements.has(id)) {
      const el = new FakeElement();
      el.id = id;
      elements.set(id, el);
    }
    return elements.get(id)!;
  };

  for (const id of [
    'chip-progress', 'chip-progress-fill', 'bank-progress', 'bank-progress-fill',
    'location-path', 'location-index', 'ram-cleared', 'cycles',
    'map-open', 'map-dialog', 'map-close', 'map-title', 'map-breadcrumb', 'map-grid',
    'intro', 'intro-start', 'intro-avatar', 'intro-text',
    'help', 'help-button', 'help-close',
    'title-screen', 'title-continue', 'title-new', 'title-record-ram', 'title-record-location',
    'title-logo', 'title-github', 'title-creator',
    'shop-list', 'shop-manual-list', 'piercing-shop-list', 'buy-temporary-piercing', 'temporary-piercing-name', 'temporary-piercing-description',
    'temporary-piercing-price', 'temporary-piercing-count', 'autobuy-piercing', 'version',
    'achievement-list', 'toast-container', 'tip-container',
    'shop-tab', 'architecture-tab', 'achievements-tab', 'shop-panel', 'architecture-panel',
    'architecture-list', 'achievements-panel',
    'sound-button', 'sound-icon-muted', 'sound-icon-unmuted',
    'map-icon', 'reset-button', 'title-screen-continue', 'title-screen-new',
    'offline', 'offline-elapsed', 'offline-bits', 'offline-sectors', 'offline-cycles', 'offline-collect',
    'system-tab', 'system-panel', 'prestige-locked-block', 'prestige-locked', 'prestige-progress-text',
    'prestige-progress-fill', 'prestige-values', 'prestige-pending', 'prestige-chips', 'prestige-reboots',
    'prestige-multiplier', 'reboot-button', 'reboot-dialog', 'reboot-title', 'reboot-earn', 'reboot-total',
    'reboot-multiplier', 'reboot-cancel', 'reboot-confirm',
    'victory', 'victory-avatar', 'victory-text', 'victory-cells', 'victory-chips', 'victory-reboots',
    'victory-cycles', 'victory-reboot', 'victory-title',
    'bank-toast', 'bank-toast-text', 'capacity-toast', 'capacity-toast-text',
  ]) byId(id);

  byId('autobuy-piercing').tagName = 'INPUT';
  byId('buy-temporary-piercing').tagName = 'BUTTON';

  return {
    getElementById: (id: string) => byId(id),
    createElement: (tag: string) => new FakeElement(tag),
    createElementNS: (_ns: string, tag: string) => new FakeElement(tag),
    querySelectorAll: (selector: string) => {
      if (selector === '[role="tab"]') {
        return [byId('shop-tab'), byId('architecture-tab'), byId('achievements-tab'), byId('system-tab')];
      }
      return [];
    },
    activeElement: null as unknown,
    documentElement: new FakeElement('html'),
    body: new FakeElement('body'),
  };
}

describe('UI chip cleared toast', () => {
  beforeAll(() => {
    (globalThis as unknown as { document: unknown }).document = makeDocument();
  });

  afterEach(async () => {
    const { setLocale } = await import('../src/shared/i18n.js');
    setLocale('en');
    vi.useRealTimers();
  });

  it('renders the card, updates in place, restarts its timer and auto-hides', async () => {
    vi.useFakeTimers();
    try {
      const { setLocale } = await import('../src/shared/i18n.js');
      setLocale('en');
      const { UI } = await import('../src/modes/classic/UI.js');
      const ui = new UI() as unknown as {
        showChipCleared: (event: { bank: number; chip: number; bankChips: number; totalKb: number }) => void;
        applyLanguage: (locale: 'en' | 'es') => void;
        chipToast: FakeElement;
        chipToastHeader: FakeElement;
        chipToastTitle: FakeElement;
        chipToastProgress: FakeElement;
        chipToastProgressFill: FakeElement;
        chipToastChips: FakeElement;
        chipToastPercent: FakeElement;
        chipToastBits: FakeElement;
        chipToastNext: FakeElement;
      };

      ui.showChipCleared({ bank: 0, chip: 0, bankChips: 1, totalKb: 1 });

      expect(ui.chipToast.classList.contains('chip-toast-visible')).toBe(true);
      expect(ui.chipToastHeader.textContent).toBe('1 KB CLEARED');
      expect(ui.chipToastTitle.textContent).toBe('B00 › CHIP 00 VERIFIED');
      expect(ui.chipToastChips.textContent).toBe('1 / 64 CHIPS');
      expect(ui.chipToastPercent.textContent).toBe('2%');
      expect(ui.chipToastProgressFill.style.width).toBe('2%');
      expect(ui.chipToastProgress.getAttribute('aria-valuenow')).toBe('1');
      expect(ui.chipToastBits.textContent).toBe('8,192 BITS');
      expect(ui.chipToastNext.textContent).toBe('→ B00 › C01');

      vi.advanceTimersByTime(2000);
      ui.showChipCleared({ bank: 0, chip: 63, bankChips: 64, totalKb: 64 });

      expect(ui.chipToast.classList.contains('chip-toast-visible')).toBe(true);
      expect(ui.chipToastTitle.textContent).toBe('B00 › CHIP 63 VERIFIED');
      expect(ui.chipToastChips.textContent).toBe('64 / 64 CHIPS');
      expect(ui.chipToastPercent.textContent).toBe('100%');
      expect(ui.chipToastProgressFill.style.width).toBe('100%');
      expect(ui.chipToastNext.textContent).toBe('→ B01 › C00');
      expect(ui.chipToast.children).toHaveLength(0);

      vi.advanceTimersByTime(13499);
      expect(ui.chipToast.classList.contains('chip-toast-visible')).toBe(true);
      vi.advanceTimersByTime(1);
      expect(ui.chipToast.classList.contains('chip-toast-visible')).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it('refreshes a visible card when the language changes', async () => {
    vi.useFakeTimers();
    try {
      const { setLocale } = await import('../src/shared/i18n.js');
      setLocale('en');
      const { UI } = await import('../src/modes/classic/UI.js');
      const ui = new UI() as unknown as {
        showChipCleared: (event: { bank: number; chip: number; bankChips: number; totalKb: number }) => void;
        applyLanguage: (locale: 'en' | 'es') => void;
        chipToastHeader: FakeElement;
        chipToastTitle: FakeElement;
        chipToastBits: FakeElement;
      };

      ui.showChipCleared({ bank: 1, chip: 2, bankChips: 3, totalKb: 67 });
      setLocale('es');
      ui.applyLanguage('es');

      expect(ui.chipToastHeader.textContent).toBe('1 KB LIBERADO');
      expect(ui.chipToastTitle.textContent).toBe('B01 › CHIP 02 VERIFICADO');
      expect(ui.chipToastBits.textContent).toBe('8.192 BITS');
      setLocale('en');
      ui.applyLanguage('en');
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('UI bank cleared banner', () => {
  beforeAll(() => {
    (globalThis as unknown as { document: unknown }).document = makeDocument();
  });

  afterEach(async () => {
    const { setLocale } = await import('../src/shared/i18n.js');
    setLocale('en');
    vi.useRealTimers();
  });

  it('renders the banner, updates in place, restarts its timer and auto-hides', async () => {
    vi.useFakeTimers();
    try {
      const { setLocale } = await import('../src/shared/i18n.js');
      setLocale('en');
      const { UI } = await import('../src/modes/classic/UI.js');
      const ui = new UI() as unknown as {
        showBankCleared: (event: { bank: number; totalKb: number }) => void;
        bankToast: FakeElement;
        bankToastText: FakeElement;
      };

      ui.showBankCleared({ bank: 0, totalKb: 64 });

      expect(ui.bankToast.classList.contains('bank-toast-visible')).toBe(true);
      expect(ui.bankToastText.textContent).toBe('BANK 00 CLEARED // 64 KB');

      vi.advanceTimersByTime(4000);
      ui.showBankCleared({ bank: 2, totalKb: 192 });

      expect(ui.bankToast.classList.contains('bank-toast-visible')).toBe(true);
      expect(ui.bankToastText.textContent).toBe('BANK 02 CLEARED // 64 KB');

      vi.advanceTimersByTime(4999);
      expect(ui.bankToast.classList.contains('bank-toast-visible')).toBe(true);
      vi.advanceTimersByTime(1);
      expect(ui.bankToast.classList.contains('bank-toast-visible')).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it('refreshes a visible banner when the language changes', async () => {
    vi.useFakeTimers();
    try {
      const { setLocale } = await import('../src/shared/i18n.js');
      setLocale('en');
      const { UI } = await import('../src/modes/classic/UI.js');
      const ui = new UI() as unknown as {
        showBankCleared: (event: { bank: number; totalKb: number }) => void;
        applyLanguage: (locale: 'en' | 'es') => void;
        bankToastText: FakeElement;
      };

      ui.showBankCleared({ bank: 1, totalKb: 128 });
      setLocale('es');
      ui.applyLanguage('es');

      expect(ui.bankToastText.textContent).toBe('BANCO 01 COMPLETADO // 64 KB');
      setLocale('en');
      ui.applyLanguage('en');
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('UI capacity expanded toast', () => {
  beforeAll(() => {
    (globalThis as unknown as { document: unknown }).document = makeDocument();
  });

  afterEach(async () => {
    const { setLocale } = await import('../src/shared/i18n.js');
    setLocale('en');
    vi.useRealTimers();
  });

  it('queues normal then special in one reusable card and auto-hides', async () => {
    vi.useFakeTimers();
    try {
      const { setLocale } = await import('../src/shared/i18n.js');
      setLocale('en');
      const { UI } = await import('../src/modes/classic/UI.js');
      const ui = new UI() as unknown as {
        showCapacityExpanded: (event: { kind: 'normal' | 'special'; limit: number }) => void;
        capacityToast: FakeElement;
        capacityToastText: FakeElement;
      };

      ui.showCapacityExpanded({ kind: 'normal', limit: 4 });
      expect(ui.capacityToast.classList.contains('capacity-toast-visible')).toBe(true);
      expect(ui.capacityToastText.textContent).toBe('Capacity expanded to 4 pulses');

      ui.showCapacityExpanded({ kind: 'special', limit: 2 });
      expect(ui.capacityToastText.textContent).toBe('Capacity expanded to 4 pulses');

      vi.advanceTimersByTime(4999);
      expect(ui.capacityToast.classList.contains('capacity-toast-visible')).toBe(true);
      expect(ui.capacityToastText.textContent).toBe('Capacity expanded to 4 pulses');
      vi.advanceTimersByTime(1);
      expect(ui.capacityToast.classList.contains('capacity-toast-visible')).toBe(true);
      expect(ui.capacityToastText.textContent).toBe('Special capacity expanded to 2 pulses');

      vi.advanceTimersByTime(4999);
      expect(ui.capacityToast.classList.contains('capacity-toast-visible')).toBe(true);
      vi.advanceTimersByTime(1);
      expect(ui.capacityToast.classList.contains('capacity-toast-visible')).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it('refreshes the active card when the language changes', async () => {
    vi.useFakeTimers();
    try {
      const { setLocale } = await import('../src/shared/i18n.js');
      setLocale('en');
      const { UI } = await import('../src/modes/classic/UI.js');
      const ui = new UI() as unknown as {
        showCapacityExpanded: (event: { kind: 'normal' | 'special'; limit: number }) => void;
        applyLanguage: (locale: 'en' | 'es') => void;
        capacityToastText: FakeElement;
      };

      ui.showCapacityExpanded({ kind: 'normal', limit: 4 });
      setLocale('es');
      ui.applyLanguage('es');
      expect(ui.capacityToastText.textContent).toBe('Capacidad ampliada a 4 pulsos');
      setLocale('en');
      ui.applyLanguage('en');
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('UI temporary auto-buy toggle', () => {
  beforeAll(() => {
    (globalThis as unknown as { document: unknown }).document = makeDocument();
  });

  it('toggles autoBuyPiercing on change and keeps it after UI refresh', async () => {
    const { UI } = await import('../src/modes/classic/UI.js');
    const ui = new UI() as unknown as {
      bindTemporaryPiercing: (onBuy: () => void, onAutoBuy: (enabled: boolean) => void) => void;
      updateTemporaryPiercing: (item: unknown, autoBuy: boolean) => void;
      autoBuyPiercing: FakeElement;
    };

    let autoBuy = false;
    ui.bindTemporaryPiercing(() => {}, (enabled) => {
      autoBuy = enabled;
    });

    ui.autoBuyPiercing.checked = true;
    ui.autoBuyPiercing.dispatch('change');
    expect(autoBuy).toBe(true);

    ui.updateTemporaryPiercing({ name: 'n', description: 'd', price: 10, count: 0, limit: 3, affordable: true, canBuy: true }, autoBuy);
    expect(ui.autoBuyPiercing.checked).toBe(true);

    ui.autoBuyPiercing.checked = false;
    ui.autoBuyPiercing.dispatch('change');
    expect(autoBuy).toBe(false);

    ui.updateTemporaryPiercing({ name: 'n', description: 'd', price: 10, count: 0, limit: 3, affordable: true, canBuy: true }, autoBuy);
    expect(ui.autoBuyPiercing.checked).toBe(false);
  });
});

describe('UI shop sections', () => {
  beforeAll(() => {
    (globalThis as unknown as { document: unknown }).document = makeDocument();
  });

  function shopItem(id: string, group: string) {
    return {
      id,
      group,
      name: id,
      description: id,
      level: 0,
      maxed: false,
      price: 10,
      affordable: true,
    } as never;
  }

  function rowNames(list: FakeElement): string[] {
    return list.children
      .filter((row) => row.tagName === 'LI' && row.children[0]?.tagName === 'BUTTON')
      .map((row) => row.children[0].children.find((child) => child.tagName === 'STRONG')?.textContent ?? '');
  }

  function rowIcons(list: FakeElement): FakeElement[] {
    return list.children.flatMap((row) =>
      (row.children[0]?.children ?? []).filter((child) => child.className.includes('pulse-icon')),
    );
  }

  it('renders Permanent, Temporary and Manual Click sections in order', async () => {
    const { UI } = await import('../src/modes/classic/UI.js');
    const ui = new UI() as unknown as {
      createShop: (items: never[], onBuy: (id: string) => void) => void;
      bindTemporaryPiercing: (onBuy: () => void, onAutoBuy: (enabled: boolean) => void) => void;
      shopList: FakeElement;
      shopManualList: FakeElement;
      piercingShopList: FakeElement;
      temporaryButton: FakeElement;
    };

    const newGame = [
      shopItem('extraPulse', 'general'),
      shopItem('explosivePulse', 'general'),
      shopItem('clickSize', 'general'),
      shopItem('clickBonus', 'general'),
    ];
    ui.createShop(newGame, () => {});

    const permanentHeading = ui.shopList.children[0];
    expect(permanentHeading.dataset.section).toBe('permanent');
    expect(permanentHeading.textContent).toBe('Permanent Pulses');
    expect(rowNames(ui.shopList)).toEqual(['Normal Pulse', 'Blast Pulse']);
    expect(ui.piercingShopList.children).toEqual([]);
    const manualHeading = ui.shopManualList.children[0];
    expect(manualHeading.dataset.section).toBe('manualClick');
    expect(manualHeading.textContent).toBe('Manual Click');
    expect(rowNames(ui.shopManualList)).toEqual(['Click Size', 'Click Bonus']);

    expect(rowIcons(ui.shopList).length).toBe(2);
    expect(rowIcons(ui.shopList).every((icon) => icon.tagName === 'CANVAS' && icon.getAttribute('aria-hidden') === 'true')).toBe(true);
    expect(rowIcons(ui.shopManualList).length).toBe(0);

    const unlocked = [
      shopItem('extraPulse', 'general'),
      shopItem('normalPulseDamage', 'normal'),
      shopItem('normalPulseSpeed', 'normal'),
      shopItem('normalPulseSize', 'normal'),
      shopItem('explosivePulse', 'general'),
      shopItem('explosivePulseDamage', 'blast'),
      shopItem('explosivePulseSpeed', 'blast'),
      shopItem('explosivePulseSize', 'blast'),
      shopItem('piercingPulseDamage', 'piercing'),
      shopItem('piercingPulseSpeed', 'piercing'),
      shopItem('piercingPulseSize', 'piercing'),
      shopItem('clickSize', 'general'),
      shopItem('clickBonus', 'general'),
    ];
    ui.createShop(unlocked, () => {});

    expect(rowNames(ui.shopList)).toEqual([
      'Normal Pulse',
      '+ Damage',
      '+ Speed',
      '+ Size',
      'Blast Pulse',
      '+ Damage',
      '+ Speed',
      '+ Size',
    ]);
    const nestedRows = ui.shopList.children.filter((row) => row.className.includes('shop-sub-item'));
    expect(nestedRows.length).toBe(6);
    expect(rowNames(ui.piercingShopList)).toEqual(['+ Damage', '+ Speed', '+ Size']);
    expect(ui.piercingShopList.children.every((row) => row.className.includes('shop-sub-item'))).toBe(true);
    expect(rowIcons(ui.shopList).length).toBe(2);
    expect(rowIcons(ui.piercingShopList).length).toBe(0);

    ui.temporaryButton.children = ui.temporaryButton.children.filter((child) => !child.className.includes('pulse-icon'));
    delete ui.temporaryButton.dataset.pulseIcon;
    ui.bindTemporaryPiercing(() => {}, () => {});
    expect(ui.temporaryButton.children[0].tagName).toBe('CANVAS');
    expect(ui.temporaryButton.children[0].className).toContain('pulse-icon');
  });

  it('shows the localized capacity limit on a blocked shop row', async () => {
    const { setLocale } = await import('../src/shared/i18n.js');
    setLocale('en');
    const { UI } = await import('../src/modes/classic/UI.js');
    const ui = new UI() as unknown as {
      createShop: (items: never[], onBuy: (id: string) => void) => void;
      applyLanguage: (locale: 'en' | 'es') => void;
      shopButtons: Map<string, { button: FakeElement; level: FakeElement }>;
    };
    const item = {
      id: 'extraPulse',
      group: 'general',
      name: 'Normal Pulse',
      description: 'One more Normal Pulse',
      level: 3,
      maxed: false,
      price: 100,
      affordable: false,
      cap: 3,
      capBlocked: true,
      nextCapCell: 2,
    } as never;

    ui.createShop([item], () => {});
    const row = ui.shopButtons.get('extraPulse')!;
    expect(row.button.disabled).toBe(true);
    expect(row.level.textContent).toBe('CAP 3/3 · EXPANDS AT CELL 2');

    setLocale('es');
    ui.applyLanguage('es');
    expect(row.level.textContent).toBe('LÍMITE 3/3 · SE AMPLÍA EN CELDA 2');
    setLocale('en');
    ui.applyLanguage('en');
  });
});

describe('UI offline summary', () => {
  it('opens the modal and reports collect', async () => {
    const { UI } = await import('../src/modes/classic/UI.js');
    const ui = new UI() as unknown as {
      bindOffline: (onCollect: () => void) => void;
      openOffline: (result: unknown) => void;
      offlineDialog: FakeElement;
      offlineElapsed: FakeElement;
      offlineBits: FakeElement;
      offlineCollect: FakeElement;
    };

    let collected = false;
    ui.bindOffline(() => {
      collected = true;
    });

    ui.openOffline({
      elapsedSeconds: 8100,
      appliedSeconds: 8100,
      capped: true,
      bitsCleared: 3,
      sectorsCleared: 1,
      cyclesEarned: 10,
      finalSector: 2,
      bitsLeft: 100,
      partialBits: 0,
      finished: false,
    });

    expect(ui.offlineDialog.open).toBe(true);
    expect(ui.offlineElapsed.textContent).toContain('2h 15m');
    expect(ui.offlineBits.textContent).toBe('3');

    ui.offlineCollect.dispatch('click');
    expect(ui.offlineDialog.open).toBe(false);
    expect(collected).toBe(true);
  });
});

function hudState(overrides: Partial<HudState> = {}): HudState {
  return {
    bitsLeft: 100,
    sector: 1,
    cycles: 0,
    finished: false,
    autoBuyPiercing: false,
    architectureTier: 'bit',
    cellArchitectureUnlocked: false,
    chipArchitectureUnlocked: false,
    bankArchitectureUnlocked: false,
    chipLabel: 'Current Chip',
    chipPercentText: '0%',
    chipPercent: 0,
    bankLabel: 'Current Bank',
    bankPercentText: '0%',
    bankPercent: 0,
    locationPath: 'B00 > C00 > CELL 00',
    locationIndex: '1 / 10240',
    ramCleared: '0 / 640 KB',
    ramKb: 0,
    bank: 0,
    chip: 0,
    cell: 0,
    prestigePoints: 0,
    rebootCount: 0,
    prestigeMultiplier: 1,
    pendingChips: 0,
    prestigeUnlocked: false,
    ...overrides,
  };
}

describe('UI dynamic architecture HUD', () => {
  it('renders architecture labels, values and preserves RAM cleared', async () => {
    const { UI } = await import('../src/modes/classic/UI.js');
    const ui = new UI() as unknown as {
      update: (state: HudState) => void;
      chipProgressLabel: FakeElement;
      chipProgress: FakeElement;
      chipProgressFill: FakeElement;
      bankProgressLabel: FakeElement;
      bankProgress: FakeElement;
      bankProgressFill: FakeElement;
      ramCleared: FakeElement;
    };

    ui.update(hudState({
      chipLabel: 'System RAM',
      chipPercentText: '12.3%',
      chipPercent: 12.3,
      bankLabel: 'Cleared Banks',
      bankPercentText: '3 / 10',
      bankPercent: 30,
      ramCleared: '64.0 / 640 KB',
    }));

    expect(ui.chipProgressLabel.textContent).toBe('System RAM');
    expect(ui.chipProgress.textContent).toBe('12.3%');
    expect(ui.bankProgressLabel.textContent).toBe('Cleared Banks');
    expect(ui.bankProgress.textContent).toBe('3 / 10');
    expect(ui.bankProgressFill.style.width).toBe('30%');
    expect(ui.ramCleared.textContent).toBe('64.0 / 640 KB');
  });
});

describe('UI prestige panel and reboot dialog', () => {
  it('shows locked state with progress, permanent stats and a disabled Reboot button', async () => {
    const { UI } = await import('../src/modes/classic/UI.js');
    const ui = new UI() as unknown as {
      update: (state: HudState) => void;
      prestigeLockedBlock: FakeElement;
      prestigeValues: FakeElement;
      prestigeProgressText: FakeElement;
      prestigePending: FakeElement;
      prestigeChips: FakeElement;
      prestigeReboots: FakeElement;
      prestigeMultiplier: FakeElement;
      rebootButton: FakeElement;
    };

    ui.update(hudState({
      ramKb: 32,
      prestigePoints: 8,
      rebootCount: 1,
      prestigeMultiplier: 1.32,
      pendingChips: 0,
    }));

    expect(ui.rebootButton.disabled).toBe(true);
    expect(ui.prestigeLockedBlock.hidden).toBe(false);
    expect(ui.prestigeValues.hidden).toBe(false);
    expect(ui.prestigeProgressText.textContent).toContain('32 / 64');
    expect(ui.prestigePending.textContent).toBe('0');
    expect(ui.prestigeChips.textContent).toBe('8');
    expect(ui.prestigeReboots.textContent).toBe('1');
    expect(ui.prestigeMultiplier.textContent).toBe('+32%');
  });

  it('shows chips, reboots, bonus and an enabled Reboot button when unlocked', async () => {
    const { UI } = await import('../src/modes/classic/UI.js');
    const ui = new UI() as unknown as {
      update: (state: HudState) => void;
      prestigeLockedBlock: FakeElement;
      prestigeValues: FakeElement;
      prestigePending: FakeElement;
      prestigeChips: FakeElement;
      prestigeReboots: FakeElement;
      prestigeMultiplier: FakeElement;
      rebootButton: FakeElement;
    };

    ui.update(hudState({
      ramKb: 64,
      prestigeUnlocked: true,
      prestigePoints: 8,
      rebootCount: 1,
      prestigeMultiplier: 1.32,
      pendingChips: 8,
    }));

    expect(ui.rebootButton.disabled).toBe(false);
    expect(ui.prestigeLockedBlock.hidden).toBe(true);
    expect(ui.prestigeValues.hidden).toBe(false);
    expect(ui.prestigePending.textContent).toBe('8');
    expect(ui.prestigeChips.textContent).toBe('8');
    expect(ui.prestigeReboots.textContent).toBe('1');
    expect(ui.prestigeMultiplier.textContent).toBe('+32%');
  });

  it('fills the dialog and reports confirm, cancel and Escape as cancel', async () => {
    const { UI } = await import('../src/modes/classic/UI.js');
    const ui = new UI() as unknown as {
      bindPrestige: (callbacks: { onRequest: () => void; onConfirm: () => void; onCancel: () => void }) => void;
      openRebootDialog: (preview: unknown) => void;
      rebootDialog: FakeElement;
      rebootEarn: FakeElement;
      rebootTotal: FakeElement;
      rebootMultiplier: FakeElement;
      rebootCancel: FakeElement;
      rebootConfirm: FakeElement;
      rebootButton: FakeElement;
    };

    let requests = 0;
    let confirms = 0;
    let cancels = 0;
    ui.bindPrestige({
      onRequest: () => { requests++; },
      onConfirm: () => { confirms++; },
      onCancel: () => { cancels++; },
    });

    ui.rebootButton.dispatch('click');
    expect(requests).toBe(1);

    const preview = {
      unlocked: true,
      pendingChips: 8,
      totalPoints: 16,
      rebootCount: 1,
      multiplier: 1.32,
      nextMultiplier: 1.64,
    };

    ui.openRebootDialog(preview);
    expect(ui.rebootDialog.open).toBe(true);
    expect(ui.rebootEarn.textContent).toBe('8');
    expect(ui.rebootTotal.textContent).toBe('16');
    expect(ui.rebootMultiplier.textContent).toBe('+64%');

    ui.rebootConfirm.dispatch('click');
    expect(ui.rebootDialog.open).toBe(false);
    expect(confirms).toBe(1);
    expect(cancels).toBe(0);

    ui.openRebootDialog(preview);
    ui.rebootCancel.dispatch('click');
    expect(ui.rebootDialog.open).toBe(false);
    expect(confirms).toBe(1);
    expect(cancels).toBe(1);

    // The browser fires 'cancel' then 'close' on Escape. The UI treats the
    // native close as a cancel, so simulating that pair must cancel too.
    ui.openRebootDialog(preview);
    ui.rebootDialog.dispatch('cancel');
    ui.rebootDialog.close();
    expect(ui.rebootDialog.open).toBe(false);
    expect(confirms).toBe(1);
    expect(cancels).toBe(2);
  });
});

describe('UI help modal', () => {
  it('replaces the intro replay with a help button that opens and closes', async () => {
    const { UI } = await import('../src/modes/classic/UI.js');
    const ui = new UI() as unknown as {
      bindHelp: (onOpen: () => void, onClose: () => void) => void;
      helpButton: FakeElement | null;
      helpDialog: FakeElement | null;
      helpClose: FakeElement | null;
      introButton?: unknown;
    };

    let opens = 0;
    let closes = 0;
    ui.bindHelp(() => { opens++; }, () => { closes++; });

    expect(ui.helpButton).not.toBeNull();
    expect(ui.helpDialog).not.toBeNull();
    expect(ui.introButton).toBeUndefined();
    expect(ui.helpDialog?.open).toBe(false);

    ui.helpButton?.dispatch('click');
    expect(ui.helpDialog?.open).toBe(true);
    expect(opens).toBe(1);

    ui.helpClose?.dispatch('click');
    expect(ui.helpDialog?.open).toBe(false);
    expect(closes).toBe(1);

    // Escape closes a native dialog and fires its close event.
    ui.helpButton?.dispatch('click');
    ui.helpDialog?.close();
    expect(ui.helpDialog?.open).toBe(false);
    expect(closes).toBe(2);
    expect(opens).toBe(2);
  });
});

describe('UI debug tools', () => {
  it('creates the section and reports button clicks when DEBUG_MODE is on', async () => {
    const { UI } = await import('../src/modes/classic/UI.js');
    const ui = new UI() as unknown as {
      bindDebug: (callbacks: {
        onCycles: () => void;
        onClearCell: () => void;
        onCompleteChip: () => void;
        onCompleteBank: () => void;
        onAdvanceBank: () => void;
        onOffline: () => void;
        onPrestigePoints: () => void;
        onComplete: () => void;
      }) => void;
      debugTitle: FakeElement | null;
      debugCyclesButton: FakeElement | null;
      debugClearCellButton: FakeElement | null;
      debugCompleteChipButton: FakeElement | null;
      debugCompleteBankButton: FakeElement | null;
      debugBankButton: FakeElement | null;
      debugOfflineButton: FakeElement | null;
      debugChipsButton: FakeElement | null;
      debugCompleteButton: FakeElement | null;
      debugBanner: FakeElement | null;
    };

    expect(ui.debugTitle?.textContent).toBe('DEBUG TOOLS');
    expect(ui.debugBanner?.textContent).toBe('DEBUG MODE');
    expect(ui.debugBanner?.getAttribute('role')).toBe('note');
    expect(ui.debugBanner?.getAttribute('popover')).toBe('manual');
    expect(ui.debugCompleteButton?.textContent).toBe('COMPLETE 640 KB');
    expect(ui.debugClearCellButton?.textContent).toBe('CLEAR CELL');
    expect(ui.debugCompleteChipButton?.textContent).toBe('COMPLETE CHIP');
    expect(ui.debugCompleteBankButton?.textContent).toBe('COMPLETE BANK');

    const calls = { cycles: 0, clearCell: 0, completeChip: 0, completeBank: 0, bank: 0, offline: 0, chips: 0, complete: 0 };
    ui.bindDebug({
      onCycles: () => { calls.cycles++; },
      onClearCell: () => { calls.clearCell++; },
      onCompleteChip: () => { calls.completeChip++; },
      onCompleteBank: () => { calls.completeBank++; },
      onAdvanceBank: () => { calls.bank++; },
      onOffline: () => { calls.offline++; },
      onPrestigePoints: () => { calls.chips++; },
      onComplete: () => { calls.complete++; },
    });

    ui.debugCyclesButton?.dispatch('click');
    ui.debugClearCellButton?.dispatch('click');
    ui.debugCompleteChipButton?.dispatch('click');
    ui.debugCompleteBankButton?.dispatch('click');
    ui.debugBankButton?.dispatch('click');
    ui.debugOfflineButton?.dispatch('click');
    ui.debugChipsButton?.dispatch('click');
    ui.debugCompleteButton?.dispatch('click');

    expect(calls).toEqual({ cycles: 1, clearCell: 1, completeChip: 1, completeBank: 1, bank: 1, offline: 1, chips: 1, complete: 1 });
  });

  it('creates nothing when DEBUG_MODE is off', async () => {
    vi.resetModules();
    vi.doMock('../src/modes/classic/config.js', async (importOriginal) => {
      const actual = await importOriginal<typeof import('../src/modes/classic/config.js')>();
      return { ...actual, DEBUG_MODE: false };
    });
    const previous = (globalThis as unknown as { document: unknown }).document;
    (globalThis as unknown as { document: unknown }).document = makeDocument();
    try {
      const { UI } = await import('../src/modes/classic/UI.js');
      const ui = new UI() as unknown as {
        debugTitle: FakeElement | null;
        debugCyclesButton: FakeElement | null;
        debugClearCellButton: FakeElement | null;
        debugCompleteChipButton: FakeElement | null;
        debugCompleteBankButton: FakeElement | null;
        debugBankButton: FakeElement | null;
        debugOfflineButton: FakeElement | null;
        debugChipsButton: FakeElement | null;
        debugCompleteButton: FakeElement | null;
        debugBanner: FakeElement | null;
      };
      const body = (globalThis as unknown as { document: { body: FakeElement } }).document.body;

      expect(ui.debugTitle).toBeNull();
      expect(ui.debugCyclesButton).toBeNull();
      expect(ui.debugClearCellButton).toBeNull();
      expect(ui.debugCompleteChipButton).toBeNull();
      expect(ui.debugCompleteBankButton).toBeNull();
      expect(ui.debugBankButton).toBeNull();
      expect(ui.debugOfflineButton).toBeNull();
      expect(ui.debugChipsButton).toBeNull();
      expect(ui.debugCompleteButton).toBeNull();
      expect(ui.debugBanner).toBeNull();
      expect(body.children.length).toBe(0);
      expect(body.classList.contains('debug-mode')).toBe(false);
    } finally {
      (globalThis as unknown as { document: unknown }).document = previous;
      vi.doUnmock('../src/modes/classic/config.js');
      vi.resetModules();
    }
  });
});

describe('UI victory modal', () => {
  it('shows the summary, completes dialogue, blocks Escape, refreshes language and reports actions', async () => {
    const globals = globalThis as unknown as {
      window?: unknown;
      requestAnimationFrame?: unknown;
      Element?: unknown;
    };
    const previousWindow = globals.window;
    const previousRaf = globals.requestAnimationFrame;
    const previousElement = globals.Element;
    globals.window = { matchMedia: () => ({ matches: false }) };
    globals.requestAnimationFrame = () => 0;
    globals.Element = class {};
    try {
      const { UI } = await import('../src/modes/classic/UI.js');
      const i18n = await import('../src/shared/i18n.js');
      const ui = new UI() as unknown as {
        bindVictory: (callbacks: { onReboot: () => void; onTitle: () => void; onVoice: () => void }) => void;
        openVictory: (summary: unknown) => void;
        applyLanguage: (locale: 'en' | 'es') => void;
        victoryDialog: FakeElement;
        victoryText: FakeElement;
        victoryCells: FakeElement;
        victoryChips: FakeElement;
        victoryReboots: FakeElement;
        victoryCycles: FakeElement;
        victoryReboot: FakeElement;
        victoryTitle: FakeElement;
        rebootDialog: FakeElement;
        update: (state: HudState) => void;
      };

      let reboots = 0;
      let titles = 0;
      let voices = 0;
      ui.bindVictory({
        onReboot: () => { reboots++; },
        onTitle: () => { titles++; },
        onVoice: () => { voices++; },
      });

      ui.openVictory({ chipsTotal: 35, chipsPending: 25, reboots: 2, cyclesEarned: 12345 });

      expect(ui.victoryDialog.open).toBe(true);
      expect(ui.victoryCells.textContent).toBe('10,240 / 10,240');
      expect(ui.victoryChips.textContent).toBe('35 (+25)');
      expect(ui.victoryReboots.textContent).toBe('2');
      expect(ui.victoryCycles.textContent).toBe('12,345');
      expect(ui.victoryReboot.focused).toBe(true);

      ui.victoryDialog.dispatch('click', { target: null });
      expect(ui.victoryText.textContent).toBe(i18n.messages().victory.text);
      expect(voices).toBeGreaterThanOrEqual(0);

      let prevented = false;
      ui.victoryDialog.dispatch('cancel', {
        preventDefault: () => {
          prevented = true;
        },
      });
      expect(prevented).toBe(true);
      expect(ui.victoryDialog.open).toBe(true);

      i18n.setLocale('es');
      ui.applyLanguage('es');
      expect(ui.victoryDialog.open).toBe(true);
      expect(ui.victoryCells.textContent).toBe('10.240 / 10.240');
      expect(ui.victoryChips.textContent).toBe('35 (+25)');
      expect(ui.victoryText.textContent).toBe('');
      i18n.setLocale('en');
      ui.applyLanguage('en');

      ui.victoryReboot.dispatch('click');
      expect(ui.victoryDialog.open).toBe(false);
      expect(reboots).toBe(1);
      expect(ui.rebootDialog.open).toBe(false);

      ui.openVictory({ chipsTotal: 10, chipsPending: 0, reboots: 0, cyclesEarned: 99 });
      expect(ui.victoryChips.textContent).toBe('10');
      ui.victoryTitle.dispatch('click');
      expect(ui.victoryDialog.open).toBe(false);
      expect(titles).toBe(1);

      ui.update(hudState());
    } finally {
      globals.window = previousWindow;
      globals.requestAnimationFrame = previousRaf;
      globals.Element = previousElement;
    }
  });

  it('keeps CONTINUE available and wired on the title screen', async () => {
    const { UI } = await import('../src/modes/classic/UI.js');
    const ui = new UI() as unknown as {
      bindTitleScreen: (onContinue: () => void, onNewGame: () => void) => void;
      openTitleScreen: (hasSave: boolean, record: null) => void;
      titleContinue: FakeElement;
      titleNew: FakeElement;
      titleScreenDialog: FakeElement;
    };
    let continued = 0;
    let newGames = 0;
    ui.bindTitleScreen(() => { continued++; }, () => { newGames++; });

    ui.openTitleScreen(true, null);
    expect(ui.titleScreenDialog.open).toBe(true);
    expect(ui.titleContinue.hidden).toBe(false);
    ui.titleContinue.dispatch('click');

    expect(continued).toBe(1);
    expect(newGames).toBe(0);
  });
});

describe('UI accessibility and dialog Escape behavior', () => {
  it('marks every native dialog as a labeled modal and names the RAM map title', () => {
    const dialogs = indexHtml.match(/<dialog\b[^>]*>/g) ?? [];
    expect(dialogs).toHaveLength(7);
    for (const dialog of dialogs) {
      expect(dialog).toContain('role="dialog"');
      expect(dialog).toContain('aria-modal="true"');
      expect(dialog).toMatch(/aria-labelledby="[^"]+"/);
    }
    expect(indexHtml).toContain('id="map-title"');
    expect(indexHtml).toMatch(/<dialog\b[^>]*id="memory-map"[^>]*aria-labelledby="map-title"/);
  });

  it('syncs the sound button label with mute state and language', async () => {
    expect(indexHtml).toContain('class="sound-icon sound-icon-unmuted"');
    expect(indexHtml).toContain('class="sound-icon sound-icon-muted"');
    expect(indexHtml).toMatch(/id="sound-button"[^>]*aria-pressed="true"/);
    const { UI } = await import('../src/modes/classic/UI.js');
    const i18n = await import('../src/shared/i18n.js');
    const ui = new UI() as unknown as {
      bindSound: (muted: boolean, onToggle: () => boolean) => void;
      applyLanguage: (locale: 'en' | 'es') => void;
    };
    const sound = document.getElementById('sound-button') as unknown as FakeElement;
    let muted = false;
    ui.bindSound(muted, () => {
      muted = !muted;
      return muted;
    });

    expect(sound.getAttribute('aria-label')).toBe('Sound on. Mute sound.');
    sound.dispatch('click');
    expect(muted).toBe(true);
    expect(sound.getAttribute('aria-label')).toBe('Sound off. Turn sound on.');

    i18n.setLocale('es');
    ui.applyLanguage('es');
    expect(sound.getAttribute('aria-label')).toBe('Sonido desactivado. Activar sonido.');
    i18n.setLocale('en');
    ui.applyLanguage('en');
  });

  it('blocks Escape on title, offline and first-run intro dialogs', async () => {
    const globals = globalThis as unknown as {
      window?: unknown;
      requestAnimationFrame?: unknown;
    };
    const previousWindow = globals.window;
    const previousRaf = globals.requestAnimationFrame;
    globals.window = { matchMedia: () => ({ matches: false }) };
    globals.requestAnimationFrame = () => 0;
    try {
      const { UI } = await import('../src/modes/classic/UI.js');
      const ui = new UI() as unknown as {
        bindTitleScreen: (onContinue: () => void, onNewGame: () => void) => void;
        openTitleScreen: (hasSave: boolean, record: null) => void;
        bindOffline: (onCollect: () => void) => void;
        openOffline: (result: {
          appliedSeconds: number;
          bitsCleared: number;
          sectorsCleared: number;
          cyclesEarned: number;
          capped: boolean;
        }) => void;
        bindIntro: (
          onOpen: () => void,
          onStart: () => void,
          onClose: () => void,
          onVoice: () => void,
        ) => void;
        openIntro: (firstRun: boolean) => void;
        titleScreenDialog: FakeElement;
        offlineDialog: FakeElement;
        introDialog: FakeElement;
      };

      ui.bindTitleScreen(() => {}, () => {});
      ui.openTitleScreen(false, null);
      let prevented = false;
      ui.titleScreenDialog.dispatch('cancel', {
        preventDefault: () => {
          prevented = true;
        },
      });
      expect(prevented).toBe(true);
      expect(ui.titleScreenDialog.open).toBe(true);
      ui.titleScreenDialog.close();

      ui.bindOffline(() => {});
      ui.openOffline({ appliedSeconds: 1, bitsCleared: 2, sectorsCleared: 3, cyclesEarned: 4, capped: false });
      prevented = false;
      ui.offlineDialog.dispatch('cancel', {
        preventDefault: () => {
          prevented = true;
        },
      });
      expect(prevented).toBe(true);
      expect(ui.offlineDialog.open).toBe(true);
      ui.offlineDialog.close();

      ui.bindIntro(() => {}, () => {}, () => {}, () => {});
      ui.openIntro(true);
      prevented = false;
      ui.introDialog.dispatch('cancel', {
        preventDefault: () => {
          prevented = true;
        },
      });
      expect(prevented).toBe(true);
      expect(ui.introDialog.open).toBe(true);
      ui.introDialog.close();

      ui.openIntro(false);
      prevented = false;
      ui.introDialog.dispatch('cancel', {
        preventDefault: () => {
          prevented = true;
        },
      });
      expect(prevented).toBe(false);
      ui.introDialog.close();
    } finally {
      globals.window = previousWindow;
      globals.requestAnimationFrame = previousRaf;
    }
  });

  it('allows Escape on help, map and reboot dialogs', async () => {
    const { UI } = await import('../src/modes/classic/UI.js');
    const ui = new UI() as unknown as {
      bindHelp: (onOpen: () => void, onClose: () => void) => void;
      openHelp: () => void;
      bindMemoryMap: (getData: () => MapData, onOpen: () => void, onClose: () => void) => void;
      bindPrestige: (callbacks: { onRequest: () => void; onConfirm: () => void; onCancel: () => void }) => void;
      openRebootDialog: (preview: { pendingChips: number; totalPoints: number; nextMultiplier: number }) => void;
      helpDialog: FakeElement;
      memoryMapDialog: FakeElement;
      rebootDialog: FakeElement;
    };

    const checkAllowed = (dialog: FakeElement): void => {
      let prevented = false;
      dialog.dispatch('cancel', {
        preventDefault: () => {
          prevented = true;
        },
      });
      expect(prevented).toBe(false);
    };

    ui.bindHelp(() => {}, () => {});
    ui.openHelp();
    checkAllowed(ui.helpDialog);
    ui.helpDialog.close();

    ui.bindMemoryMap(() => ({ currentIndex: 0 }) as unknown as MapData, () => {}, () => {});
    ui.memoryMapDialog.open = true;
    checkAllowed(ui.memoryMapDialog);
    ui.memoryMapDialog.close();

    ui.bindPrestige({ onRequest: () => {}, onConfirm: () => {}, onCancel: () => {} });
    ui.openRebootDialog({ pendingChips: 1, totalPoints: 2, nextMultiplier: 1.1 });
    checkAllowed(ui.rebootDialog);
    ui.rebootDialog.close();
  });
});

describe('UI Architecture tab', () => {
  function makeCard(overrides: Partial<ArchitectureCardState> & { tier: ArchitectureCardState['tier'] }): ArchitectureCardState {
    return {
      state: 'locked',
      unlocked: false,
      affordable: false,
      price: 0,
      clearedUnits: 0,
      requiredUnits: 0,
      ...overrides,
    };
  }

  function makeCards(cell: Partial<ArchitectureCardState> = {}): ArchitectureCardState[] {
    return [
      makeCard({ tier: 'bit', state: 'active' }),
      makeCard({ tier: 'cell', price: 15000, requiredUnits: 1, ...cell }),
      makeCard({ tier: 'chip', price: 1500000, requiredUnits: 1 }),
      makeCard({ tier: 'bank', price: 30000000, requiredUnits: 3 }),
    ];
  }

  it('renders four cards, updates their states, buys from Ready and refreshes copy on language switch', async () => {
    const { UI } = await import('../src/modes/classic/UI.js');
    const i18n = await import('../src/shared/i18n.js');
    i18n.setLocale('en');
    type Row = {
      card: FakeElement;
      name: FakeElement;
      state: FakeElement;
      description: FakeElement;
      requirement: FakeElement;
      cost: FakeElement;
      button: FakeElement | null;
    };
    const ui = new UI() as unknown as {
      bindArchitecture: (onBuy: (tier: 'cell' | 'chip' | 'bank') => void) => void;
      updateArchitecture: (cards: ArchitectureCardState[]) => void;
      applyLanguage: (locale: 'en' | 'es') => void;
      architectureRows: Map<ArchitectureCardState['tier'], Row>;
      architectureList: FakeElement;
    };
    let bought: string | null = null;
    ui.bindArchitecture((tier) => { bought = tier; });

    ui.updateArchitecture(makeCards());
    expect(ui.architectureList.children).toHaveLength(4);
    const bit = ui.architectureRows.get('bit')!;
    const cell = ui.architectureRows.get('cell')!;
    const chip = ui.architectureRows.get('chip')!;
    const bank = ui.architectureRows.get('bank')!;
    expect(bit.card.dataset.state).toBe('active');
    expect(bit.button).toBeNull();
    expect(bit.requirement.hidden).toBe(true);
    expect(bit.cost.hidden).toBe(true);
    expect(cell.card.dataset.state).toBe('locked');
    expect(cell.state.textContent).toBe('Locked');
    expect(cell.requirement.textContent).toBe('Chips cleared: 0 / 1');
    expect(cell.cost.textContent).toBe('Cost: 15,000 Cycles');
    expect(cell.button?.hidden).toBe(true);
    expect(chip.card.dataset.state).toBe('locked');
    expect(bank.card.dataset.state).toBe('locked');
    expect(bank.requirement.textContent).toContain('0 / 3');

    // Ready and affordable: the purchase button shows and works.
    ui.updateArchitecture(makeCards({ state: 'ready', unlocked: true, affordable: true }));
    expect(cell.card.dataset.state).toBe('ready');
    expect(cell.state.textContent).toBe('Ready');
    expect(cell.requirement.hidden).toBe(true);
    expect(cell.button?.hidden).toBe(false);
    expect(cell.button?.disabled).toBe(false);
    expect(cell.button?.textContent).toBe('UPGRADE');
    cell.button?.dispatch('click');
    expect(bought).toBe('cell');

    // Ready but not affordable: the button is disabled.
    ui.updateArchitecture(makeCards({ state: 'ready', unlocked: true, affordable: false }));
    expect(cell.button?.hidden).toBe(false);
    expect(cell.button?.disabled).toBe(true);

    // Completed: no cost and no purchase button.
    ui.updateArchitecture(makeCards({ state: 'completed', unlocked: true }));
    expect(cell.card.dataset.state).toBe('completed');
    expect(cell.cost.hidden).toBe(true);
    expect(cell.button?.hidden).toBe(true);

    // Spanish copy updates in place.
    i18n.setLocale('es');
    ui.applyLanguage('es');
    expect(cell.name.textContent).toBe('Arquitectura de celda');
    expect(cell.state.textContent).toBe('Completado');
    i18n.setLocale('en');
    ui.applyLanguage('en');
    expect(cell.state.textContent).toBe('Completed');
  });

  it('shows tier pulse headings and icons for Chip and Bank tiers in the shop', async () => {
    const { UI } = await import('../src/modes/classic/UI.js');
    const { Shop } = await import('../src/modes/classic/Shop.js');
    const i18n = await import('../src/shared/i18n.js');
    i18n.setLocale('en');
    const state = { cycles: 0, architectureTier: 'chip' as 'chip' | 'bank' | 'bit' };
    const shopGame = {
      state,
      piercingUnlocked: false,
      spend: vi.fn(() => true),
      addPulse: vi.fn(),
      addCellPulse: vi.fn(),
      addChipPulse: vi.fn(),
      addBankPulse: vi.fn(),
      setPulseSpeed: vi.fn(),
      setPulseDamage: vi.fn(),
      setPulseRadius: vi.fn(),
      setCellPulseSpeed: vi.fn(),
      setCellPulseDamage: vi.fn(),
      setCellPulseRadius: vi.fn(),
      setChipPulseSpeed: vi.fn(),
      setChipPulseDamage: vi.fn(),
      setChipPulseRadius: vi.fn(),
      setBankPulseSpeed: vi.fn(),
      setBankPulseDamage: vi.fn(),
      setBankPulseRadius: vi.fn(),
      setUpgradeLevels: vi.fn(),
      clickSize: 0,
      clickBonus: 0,
    };
    const shop = new Shop(shopGame as unknown as ConstructorParameters<typeof Shop>[0]);
    const ui = new UI() as unknown as {
      createShop: (items: ReturnType<typeof shop.getItems>, onBuy: (id: string) => void) => void;
      shopList: FakeElement;
      temporariesSection: FakeElement;
      shopButtons: Map<string, { button: FakeElement }>;
    };

    ui.createShop(shop.getItems(), () => {});
    expect(ui.temporariesSection.hidden).toBe(true);
    expect(ui.shopList.children[0].textContent).toBe('Chip Pulses');
    expect(ui.shopButtons.get('extraCellPulse')).toBeUndefined();
    expect(ui.shopButtons.get('extraChipPulse')?.button.children[0].tagName).toBe('CANVAS');
    expect(ui.shopButtons.get('extraChipPulse')?.button.className).toContain('has-pulse-icon');

    state.architectureTier = 'bank';
    ui.createShop(shop.getItems(), () => {});
    expect(ui.shopList.children[0].textContent).toBe('Bank Pulses');
    expect(ui.shopButtons.get('extraChipPulse')).toBeUndefined();
    expect(ui.shopButtons.get('extraBankPulse')?.button.children[0].tagName).toBe('CANVAS');
  });
});

describe('UI achievement cards', () => {
  beforeAll(() => {
    (globalThis as unknown as { document: unknown }).document = makeDocument();
  });

  afterEach(async () => {
    const { setLocale } = await import('../src/shared/i18n.js');
    setLocale('en');
  });

  it('renders name, state, description and localized reward as separate blocks', async () => {
    const { UI } = await import('../src/modes/classic/UI.js');
    const { ACHIEVEMENTS } = await import('../src/modes/classic/config.js');
    const i18n = await import('../src/shared/i18n.js');
    i18n.setLocale('en');
    const base = ACHIEVEMENTS.find((item) => item.id === 'processorPower');
    if (!base) throw new Error('Expected processorPower achievement');
    const ui = new UI() as unknown as {
      createAchievements: (items: AchievementItem[]) => void;
      applyLanguage: (locale: 'en' | 'es') => void;
      achievementRows: Map<string, { row: FakeElement; state: FakeElement; reward: FakeElement }>;
    };
    ui.createAchievements([{ ...base, completed: true }]);
    const view = ui.achievementRows.get('processorPower');
    if (!view) throw new Error('Expected an achievement row');
    expect(view.row.classList.contains('completed')).toBe(true);
    const head = view.row.children[0];
    if (!head) throw new Error('Expected an achievement header');
    expect(head.className).toBe('achievement-head');
    expect(head.children[0]?.tagName).toBe('STRONG');
    expect(head.children[0]?.textContent).toBe('Processor Power');
    expect(head.children[1]?.className).toBe('achievement-status');
    expect(head.children[1]?.textContent).toBe('Unlocked');
    expect(view.row.children[1]?.className).toBe('achievement-description');
    expect(view.row.children[1]?.textContent).toBe('Earn 50,000 total CPU Cycles.');
    expect(view.row.children[2]?.className).toBe('achievement-reward');
    expect(view.reward.textContent).toBe('+5,000 Cycles');

    i18n.setLocale('es');
    ui.applyLanguage('es');
    const localized = ui.achievementRows.get('processorPower');
    if (!localized) throw new Error('Expected a localized achievement row');
    expect(localized.state.textContent).toBe('Desbloqueado');
    expect(localized.reward.textContent).toBe('+5.000 Ciclos');
    expect(localized.row.children[1]?.textContent).toBe('Gana 50.000 Ciclos de CPU en total.');
  });
});
