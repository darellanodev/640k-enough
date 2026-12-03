import { Game } from './Game.js';
import { Shop } from './Shop.js';
import { UI } from './UI.js';

const ui = new UI();
const game = new Game(document.getElementById('game-canvas'), refresh);
const shop = new Shop(game);

function refresh(state) {
  ui.update(state);
  ui.updateShop(shop.getItems());
}

ui.setVersion(__APP_VERSION__);
ui.createShop(shop.getItems(), (id) => {
  if (shop.buy(id)) refresh(game.state);
});
game.start();

// Handy for testing in the browser console. Not included in production builds.
if (import.meta.env.DEV) window.game = game;
