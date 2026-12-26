// The page for an address that does not exist, dist/404.html. Cloudflare serves it with the status 404, see
// not_found_handling in wrangler.jsonc. Both domains share the file, so it speaks both languages.
import { PRIVACY_PATHS, SITES, css, fonts } from './layout.mjs';

const part = (language, heading, text, map, list, privacy) => `<section lang="${language}">
<h2>${heading}</h2>
<p>${text}</p>
<p><a href="${SITES[language].origin}">${map}</a> · <a href="${SITES[language].origin}${SITES[language].folder}/">${list}</a> · <a href="${SITES[language].origin}${PRIVACY_PATHS[language]}">${privacy}</a></p>
</section>`;

export const notFoundPage = () => `<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8">
<title>404 · Türkiye Deprem Haritası</title>
<meta name="robots" content="noindex">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#000000">
<link rel="icon" type="image/svg+xml" href="/icon.svg">
<style>${fonts}${css}</style>
</head>
<body>
<main>
<h1>404</h1>
${part('tr', 'Sayfa bulunamadı', 'Bu adreste bir sayfa yok. Aradığınız depremi haritada veya listede bulabilirsiniz.', '3B haritayı aç', 'Deprem listesi', 'Gizlilik')}
${part('en', 'Page not found', 'There is no page at this address. You can find the earthquake on the map or in the list.', 'Open the 3D map', 'List of earthquakes', 'Privacy')}
</main>
</body>
</html>
`;
