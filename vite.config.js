import { defineConfig } from 'vite';
import { earthquakePagesPlugin } from './scripts/pages/vite-plugin.mjs';

export default defineConfig({
  base: './',
  plugins: [earthquakePagesPlugin()],
  build: {
    target: 'es2022',
    // three.js alone is larger than the default 500 kB warning limit.
    chunkSizeWarningLimit: 800,
    // One page for each language, see src/language.js.
    rollupOptions: { input: { tr: 'index.html', en: 'en/index.html' } },
  },
});
