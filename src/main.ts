import { Game } from './Game.js';
import { Shop } from './Shop.js';
import { UI } from './UI.js';
import { Sound } from './Sound.js';
import { readSave, writeSave, deleteSave, readMuted, writeMuted } from './Save.js';
import { SAVE } from './config.js';

const canvas = document.getElementById('game-canvas');
if (!(canvas instanceof HTMLCanvasElement)) throw new Error('Missing #game-canvas in index.html');

const ui = new UI();
const sound = new Sound(readMuted());
const game = new Game(
  canvas,
  refresh,
  (name) => sound.play(name),
  (achievement) => {
    sound.play('achievement');
    ui.showAchievement(achievement);
    ui.updateAchievements(game.getAchievementItems());
    refresh();
    save();
  },
);
const shop = new Shop(game);
let savingEnabled = true;

function save() {
  if (savingEnabled) writeSave({ ...game.getSaveData(), levels: shop.levels });
}

function refresh(state = game.getState()) {
  ui.update(state);
  ui.updateShop(shop.getItems());
}

ui.setVersion(__APP_VERSION__);
ui.createShop(shop.getItems(), (id) => {
  if (shop.buy(id)) {
    sound.play('buy');
    refresh();
    save();
  }
});
ui.bindSound(sound.muted, () => {
  sound.muted = !sound.muted;
  writeMuted(sound.muted);
  return sound.muted;
});
// Audio can only start after the player does something.
// "true" runs this before the click reaches the game.
window.addEventListener('pointerdown', () => sound.unlock(), true);
window.addEventListener('keydown', () => sound.unlock(), true);
ui.bindReset(() => {
  savingEnabled = false; // Do not save again while the page reloads.
  deleteSave();
  location.reload();
});
ui.bindMemoryMap(
  () => game.getMemoryMapData(),
  () => game.pause(),
  () => game.resume(),
);

const saved = readSave();
if (saved) {
  game.load(saved);
  shop.load(saved.levels);
  game.reconcileAchievements(shop.levels, shop.getTotalSpent());
}
ui.createAchievements(game.getAchievementItems());
refresh();
game.start();

// Save often, and also when the player leaves or hides the page.
setInterval(save, SAVE.intervalMs);
window.addEventListener('pagehide', save);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) save();
});

// Handy for testing in the browser console. Not included in production builds.
if (import.meta.env.DEV) window.game = game;
