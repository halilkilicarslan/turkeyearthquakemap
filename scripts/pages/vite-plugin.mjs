// Adds the pages of the earthquakes to the build and to the development server.
import { earthquakePages } from './build.mjs';

export const earthquakePagesPlugin = () => ({
  name: 'earthquake-pages',
  generateBundle() {
    for (const { path, html } of earthquakePages()) this.emitFile({ type: 'asset', fileName: path, source: html });
  },
  configureServer(server) {
    server.middlewares.use((request, response, next) => {
      const path = request.url.split(/[?#]/)[0].slice(1),
        page = earthquakePages().find((entry) => entry.path === `${path}index.html` || entry.path === path);
      if (!page) return next();
      response.setHeader('content-type', 'text/html; charset=utf-8');
      response.end(page.html);
    });
  },
});
