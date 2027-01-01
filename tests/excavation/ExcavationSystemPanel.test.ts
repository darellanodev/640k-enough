import { describe, expect, it } from 'vitest';
import { ExcavationSystemPanel } from '../../src/modes/excavation/ExcavationSystemPanel.js';

// Minimal fake of the DOM calls used by the panel.
class FakeElement {
  children: FakeElement[] = [];
  className = '';
  textContent = '';
  type = '';
  removed = false;
  disabled = false;
  classes = new Set<string>();
  classList = { add: (name: string) => this.classes.add(name), remove: (name: string) => this.classes.delete(name) };
  listeners: Record<string, () => void> = {};
  append(...nodes: FakeElement[]): void { this.children.push(...nodes); }
  addEventListener(type: string, listener: () => void): void { this.listeners[type] = listener; }
  remove(): void { this.removed = true; }
}

describe('Excavation System tab', () => {
  it('resets only on the second click and gives the panels back on unmount', () => {
    const panels: Record<string, FakeElement> = { 'system-panel': new FakeElement(), 'shop-panel': new FakeElement(), 'autobuy-piercing': new FakeElement() };
    Object.defineProperty(globalThis, 'document', {
      configurable: true,
      value: { getElementById: (id: string) => panels[id] ?? null, createElement: () => new FakeElement() },
    });
    let resets = 0;
    const panel = new ExcavationSystemPanel();
    panel.mount(() => resets++);
    const root = panels['system-panel'].children[0];
    const button = root.children[root.children.length - 1];

    button.listeners.click();
    button.listeners.blur();
    button.listeners.click();
    expect(resets).toBe(0);
    button.listeners.click();
    expect(resets).toBe(1);

    expect(panels['shop-panel'].classes.has('excavation-mode')).toBe(true);
    expect(panels['autobuy-piercing'].disabled).toBe(true);
    panel.unmount();
    expect(panels['autobuy-piercing'].disabled).toBe(false);

    // Preserve a previously disabled Classic control across a refresh.
    panels['autobuy-piercing'].disabled = true;
    panel.mount(() => resets++);
    panel.unmount();
    expect(panels['autobuy-piercing'].disabled).toBe(true);
    expect(root.removed).toBe(true);
    expect(panels['system-panel'].classes.size + panels['shop-panel'].classes.size).toBe(0);
  });
});
