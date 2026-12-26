// Adds the pages of the earthquakes to the build and to the development server.
import { earthquakePages } from './build.mjs';
import { linkIn, mapPath } from '../../src/content/map-paths.js';
import { mapViewPage, mapViews } from './map-views.mjs';
import { notFoundPage } from './not-found.mjs';

export const earthquakePagesPlugin = () => ({
  name: 'earthquake-pages',
  generateBundle() {
    for (const { path, html } of earthquakePages()) this.emitFile({ type: 'asset', fileName: path, source: html });
    this.emitFile({ type: 'asset', fileName: '404.html', source: notFoundPage() });
  },
  configureServer(server) {
    server.middlewares.use((request, response, next) => {
      // The pages of the map views are copies of the built map. The development server has only the old addresses.
      const { pathname, search } = new URL(request.url, 'http://localhost'),
        view = linkIn({ pathname, search, hash: '' });
      if (view) {
        response.writeHead(302, { location: `${pathname.startsWith('/map/') ? '/en/' : '/'}#${view}` });
        return response.end();
      }
      const path = request.url.split(/[?#]/)[0].slice(1),
        page = earthquakePages().find((entry) => entry.path === `${path}index.html` || entry.path === path);
      if (!page) return next();
      response.setHeader('content-type', 'text/html; charset=utf-8');
      response.end(page.html);
    });
  },
});

const BUILT = { tr: 'index.html', en: 'en/index.html' };

/** Adds a page for every view of the map. Runs last, it copies the built pages. */
export const mapViewsPlugin = () => ({
  name: 'map-views',
  enforce: 'post',
  generateBundle(_, bundle) {
    for (const [language, file] of Object.entries(BUILT))
      for (const view of mapViews(language))
        this.emitFile({
          type: 'asset',
          fileName: `${mapPath(view.link, language)}index.html`,
          source: mapViewPage(bundle[file].source, view, language),
        });
  },
});
