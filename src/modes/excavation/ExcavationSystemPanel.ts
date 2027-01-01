import { formatNumber, messages } from '../../shared/i18n.js';
import { EXCAVATION_ACHIEVEMENTS, type ExcavationStats } from './ExcavationAchievements.js';

const ROWS = ['bits', 'manual', 'pulses', 'blasts', 'reach', 'achievements'] as const;

/**
 * Excavation content of the shared System tab. A CSS class on the shared panels
 * hides the Classic content (Reboot, debug tools, Reset), so nothing of it is changed.
 */
export class ExcavationSystemPanel {
  private root: HTMLElement | null = null;
  private autoBuy: HTMLInputElement | null = null;
  private autoBuyWasDisabled = false;
  private values = new Map<(typeof ROWS)[number], HTMLElement>();

  mount(onReset: () => void): void {
    const panel = document.getElementById('system-panel');
    if (!panel) return;
    const texts = messages().excavation.system;
    const element = <K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text = ''): HTMLElementTagNameMap[K] => {
      const node = document.createElement(tag);
      node.className = className;
      node.textContent = text;
      return node;
    };
    const root = element('div', 'excavation-system');
    root.append(element('p', 'shop-note', texts.note));
    for (const id of ROWS) {
      const row = element('div', 'prestige-row');
      const value = element('span', 'prestige-value');
      row.append(element('span', 'prestige-label', texts[id]), value);
      root.append(row);
      this.values.set(id, value);
    }
    // Erasing the run needs a second click.
    const reset = element('button', 'reset', texts.reset);
    reset.type = 'button';
    let armed = false;
    const arm = (value: boolean): void => {
      armed = value;
      reset.className = value ? 'reset confirm' : 'reset';
      reset.textContent = value ? texts.resetConfirm : texts.reset;
    };
    reset.addEventListener('click', () => {
      if (!armed) return arm(true);
      arm(false);
      onReset();
    });
    reset.addEventListener('blur', () => arm(false));
    root.append(reset);
    panel.append(root);
    this.root = root;
    panel.classList.add('excavation-mode');
    document.getElementById('shop-panel')?.classList.add('excavation-mode');
    this.autoBuy = document.getElementById('autobuy-piercing') as HTMLInputElement | null;
    if (this.autoBuy) {
      this.autoBuyWasDisabled = this.autoBuy.disabled;
      this.autoBuy.disabled = true;
    }
  }

  update(stats: ExcavationStats, unlocked: number): void {
    if (!this.root) return;
    const numbers = { ...stats, achievements: unlocked };
    for (const [id, node] of this.values) {
      const total = id === 'achievements' ? ` / ${EXCAVATION_ACHIEVEMENTS.length}` : '';
      const text = formatNumber(numbers[id]) + total;
      if (node.textContent !== text) node.textContent = text;
    }
  }

  unmount(): void {
    this.root?.remove();
    this.root = null;
    this.values.clear();
    if (this.autoBuy) this.autoBuy.disabled = this.autoBuyWasDisabled;
    this.autoBuy = null;
    document.getElementById('system-panel')?.classList.remove('excavation-mode');
    document.getElementById('shop-panel')?.classList.remove('excavation-mode');
  }
}
