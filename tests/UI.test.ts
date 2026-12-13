import { beforeAll, describe, expect, it } from 'vitest';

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
  replaceChildren(...nodes: FakeElement[]): void {
    this.children = [...nodes];
  }
  querySelector(): null {
    return null;
  }
  querySelectorAll(): never[] {
    return [];
  }
  focus(): void {}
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
    'intro', 'intro-button', 'intro-start', 'intro-avatar', 'intro-text',
    'title-screen', 'title-continue', 'title-new', 'title-record-ram', 'title-record-location',
    'title-logo', 'title-github', 'title-creator',
    'shop-list', 'buy-temporary-piercing', 'temporary-piercing-name', 'temporary-piercing-description',
    'temporary-piercing-price', 'temporary-piercing-count', 'autobuy-piercing', 'version',
    'achievement-list', 'toast-container', 'tip-container',
    'shop-tab', 'achievements-tab', 'shop-panel', 'achievements-panel',
    'sound-button', 'sound-icon-muted', 'sound-icon-unmuted',
    'map-icon', 'reset-button', 'title-screen-continue', 'title-screen-new',
    'offline', 'offline-elapsed', 'offline-bits', 'offline-sectors', 'offline-cycles', 'offline-collect',
  ]) byId(id);

  byId('autobuy-piercing').tagName = 'INPUT';
  byId('buy-temporary-piercing').tagName = 'BUTTON';

  return {
    getElementById: (id: string) => byId(id),
    createElement: (tag: string) => new FakeElement(tag),
    createElementNS: (_ns: string, tag: string) => new FakeElement(tag),
    querySelectorAll: (selector: string) => {
      if (selector === '[role="tab"]') return [byId('shop-tab'), byId('achievements-tab')];
      return [];
    },
    activeElement: null as unknown,
    body: new FakeElement('body'),
  };
}

describe('UI temporary auto-buy toggle', () => {
  beforeAll(() => {
    (globalThis as unknown as { document: unknown }).document = makeDocument();
  });

  it('toggles autoBuyPiercing on change and keeps it after UI refresh', async () => {
    const { UI } = await import('../src/UI.js');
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

describe('UI offline summary', () => {
  it('opens the modal and reports collect', async () => {
    const { UI } = await import('../src/UI.js');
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
