// The addresses of the map: /harita/1999-izmit/ in Turkish, /map/1999-izmit/ in English.
// The code names a view by its link, which is the same in both languages: 1999-izmit, ankara, ankara-golbasi,
// son-depremler. Until December 2026 the link stood after # in the address, those addresses still open their view.
// scripts/pages/map-views.mjs writes a page for every address, only the districts share that of their province.

const FOLDERS = { tr: 'harita', en: 'map' };
const DISTRICT = { tr: 'ilce', en: 'district' };

/** Links that are words, in English. Those of places and earthquakes are names. */
const ENGLISH = { 'son-depremler': 'recent-earthquakes', '2023-yer-hareketi': '2023-ground-movement' };
const TURKISH = Object.fromEntries(Object.entries(ENGLISH).map((pair) => pair.toReversed()));

const toEnglish = (link) => ENGLISH[link] ?? link.replace(/^uydu-/, 'satellite-');
const toLink = (name) => TURKISH[name] ?? name.replace(/^satellite-/, 'uydu-');

/** No name of a province has a hyphen, so the first one separates it from its district. */
const isDistrict = (link) => !ENGLISH[link] && !/^(\d|uydu-)/.test(link) && link.includes('-');

/** The address of a view below the root of the site: harita/ankara/?ilce=golbasi */
export function mapPath(link, language) {
  if (isDistrict(link)) {
    const [province, ...district] = link.split('-');
    return `${FOLDERS[language]}/${province}/?${DISTRICT[language]}=${district.join('-')}`;
  }
  return `${FOLDERS[language]}/${language === 'en' ? toEnglish(link) : link}/`;
}

const VIEW = new RegExp(`/(?:${Object.values(FOLDERS).join('|')})/([^/]+)/(?:index\\.html)?$`);

/** Whether this is the page of a view, not the opening page of the map. */
export const isViewPath = (pathname) => VIEW.test(pathname);

/** The link that an address names, in the old form after # or in the new one. Empty for the opening view. */
export function linkIn({ pathname, search, hash }) {
  if (hash.length > 1) return hash.slice(1).toLowerCase();
  const name = pathname.match(VIEW)?.[1].toLowerCase();
  if (!name) return '';
  const query = new URLSearchParams(search),
    district = Object.values(DISTRICT)
      .map((key) => query.get(key))
      .find(Boolean);
  return toLink(name) + (district ? `-${district.toLowerCase()}` : '');
}

/** What stands after ? besides the district, it stays when the view changes. */
export function otherQuery(search) {
  const query = new URLSearchParams(search);
  for (const key of Object.values(DISTRICT)) query.delete(key);
  return query;
}
