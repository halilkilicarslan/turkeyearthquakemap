import { defineConfig } from 'vite';
import { earthquakePagesPlugin, mapViewsPlugin } from './scripts/pages/vite-plugin.mjs';
import { SISMAR_PATH, SISMAR_URL } from './worker/sismar.js';

export default defineConfig({
  base: './',
  plugins: [earthquakePagesPlugin(), mapViewsPlugin()],
  // The script of the live site does this, see worker/index.js. The dev server does not run it.
  server: {
    proxy: {
      [`/${SISMAR_PATH}`]: {
        target: new URL(SISMAR_URL).origin,
        changeOrigin: true,
        rewrite: () => SISMAR_URL.slice(new URL(SISMAR_URL).origin.length),
      },
    },
  },
  build: {
    target: 'es2022',
    // three.js alone is larger than the default 500 kB warning limit.
    chunkSizeWarningLimit: 800,
    // One page for each language, see src/language.js.
    rollupOptions: { input: { tr: 'index.html', en: 'en/index.html' } },
  },
});
