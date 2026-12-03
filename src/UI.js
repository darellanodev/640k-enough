import { TOTAL_BITS, TOTAL_SECTORS, RESET_CONFIRM_MS } from './config.js';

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
}

function createText(tag, text, className = '') {
  const element = document.createElement(tag);
  element.textContent = text;
  element.className = className;
  return element;
}
