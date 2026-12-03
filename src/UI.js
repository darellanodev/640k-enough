import { TOTAL_BITS, TOTAL_SECTORS } from './config.js';

const format = new Intl.NumberFormat('en-US');

// Everything that changes the HTML interface. No canvas drawing here.
export class UI {
  constructor() {
    this.bitsLeft = document.getElementById('bits-left');
    this.percent = document.getElementById('percent-cleared');
    this.sector = document.getElementById('sector');
    this.cycles = document.getElementById('cycles');
    this.progressFill = document.getElementById('progress-fill');
    this.shopList = document.getElementById('shop-list');
    this.version = document.getElementById('version');
  }

  setVersion(version) {
    this.version.textContent = `v${version}`;
  }

  update(state) {
    const percent = ((TOTAL_BITS - state.bitsLeft) / TOTAL_BITS) * 100;
    this.bitsLeft.textContent = format.format(state.bitsLeft);
    // One bit is about 0.00002%, so we need many decimals.
    this.percent.textContent = `${percent.toFixed(5)}%`;
    this.sector.textContent = `${format.format(state.sector)} / ${format.format(TOTAL_SECTORS)}`;
    this.cycles.textContent = format.format(state.cycles);
    this.progressFill.style.width = `${percent}%`;
  }

  // Create the buttons once. onBuy(id) is called on click.
  createShop(items, onBuy) {
    this.shopButtons = new Map();
    for (const item of items) {
      const button = document.createElement('button');
      button.type = 'button';
      const level = createText('span', '', 'level');
      const price = createText('span', '', 'price');
      button.append(createText('strong', item.name), createText('span', item.description), level, price);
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
      level.textContent = `Level ${item.level}`;
      price.textContent = item.maxed ? 'MAX' : `Buy: ${format.format(item.price)} cycles`;
    }
  }
}

function createText(tag, text, className = '') {
  const element = document.createElement(tag);
  element.textContent = text;
  element.className = className;
  return element;
}
