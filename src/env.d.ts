// Set by Vite (`define` in vite.config.ts) from the version in package.json.
declare const __APP_VERSION__: string;

// Set in main.ts in development builds, to try things in the browser console.
interface Window {
  game?: import('./Game.js').Game;
}
