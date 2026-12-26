// Adds the pages of the earthquakes to the build and to the development server.
import { readFileSync } from 'node:fs';
import { earthquakePages } from './build.mjs';
import { mapPath } from '../../src/content/map-paths.js';
import { mapViewPage, mapViews } from './map-views.mjs';
import { notFoundPage } from './not-found.mjs';

/** The map in each language, its views are copies of it. */
const MAPS = { tr: 'index.html', en: 'en/index.html' };

export const earthquakePagesPlugin = () => ({
  name: 'earthquake-pages',
  generateBundle() {
    for (const { path, html } of earthquakePages()) this.emitFile({ type: 'asset', fileName: path, source: html });
    this.emitFile({ type: 'asset', fileName: '404.html', source: notFoundPage() });
  },
  configureServer(server) {
    server.middlewares.use(async (request, response, next) => {
      const { pathname } = new URL(request.url, 'http://localhost');
      // Writing all pages takes a second, too long for every file that the map loads.
      if (!/(\/|\.html)$/.test(pathname)) return next();
      const [language, view] =
        Object.keys(MAPS)
          .map((code) => [code, mapViews(code).find(({ link }) => pathname === `/${mapPath(link, code)}`)])
          .find(([, found]) => found) ?? [];
      if (view) {
        const html = mapViewPage(readFileSync(MAPS[language], 'utf8'), view, language);
        response.setHeader('content-type', 'text/html; charset=utf-8');
        return response.end(await server.transformIndexHtml(pathname, html));
      }
      const path = request.url.split(/[?#]/)[0].slice(1),
        page = earthquakePages().find((entry) => entry.path === `${path}index.html` || entry.path === path);
      if (!page) return next();
      response.setHeader('content-type', 'text/html; charset=utf-8');
      response.end(page.html);
    });
  },
});

/** Adds a page for every view of the map. Runs last, it copies the built pages. */
export const mapViewsPlugin = () => ({
  name: 'map-views',
  enforce: 'post',
  generateBundle(_, bundle) {
    for (const [language, file] of Object.entries(MAPS))
      for (const view of mapViews(language))
        this.emitFile({
          type: 'asset',
          fileName: `${mapPath(view.link, language)}index.html`,
          source: mapViewPage(bundle[file].source, view, language),
        });
  },
});
