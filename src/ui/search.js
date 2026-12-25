// Place search.
import { placeName, t } from '../language.js';
import { $, escapeHtml } from '../utils.js';
import { districts, provinces } from '../data.js';
import { EARTHQUAKES } from '../content/earthquakes.js';
import { showPlace } from '../modes/place.js';
import { selectEarthquake } from '../modes/earthquake.js';

const toggleSearch = (open) => {
  $('search').classList.toggle('open', open);
  $('search-button').setAttribute('aria-expanded', open);
  $('search-input').tabIndex = open ? 0 : -1;
  if (open) $('search-input').focus();
  else {
    $('search-input').value = '';
    $('search-results').innerHTML = '';
  }
};

$('search-button').onpointerdown = (event) => event.preventDefault();

$('search-button').onclick = () => toggleSearch(!$('search').classList.contains('open'));

$('search-input').onblur = () =>
  setTimeout(() => {
    if (!$('search').contains(document.activeElement) && !$('search-input').value) toggleSearch(false);
  }, 120);

const foldText = (text) =>
  text
    .toLocaleLowerCase('tr')
    .replace(/[ıİ]/g, 'i')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

let matches = [];

const quakeMatches = (query) =>
  EARTHQUAKES.filter((quake) =>
    foldText(`${quake.name} ${quake.year}`)
      .split(/[ ,]+/)
      .some((word) => word.startsWith(query)),
  )
    .sort((a, b) => b.losses?.deaths - a.losses?.deaths)
    .slice(0, 4)
    .map((quake) => ({ name: `${quake.year} ${quake.name}`, province: t('deprem', 'earthquake'), quake: quake.id }));

$('search-input').oninput = () => {
  const query = foldText($('search-input').value.trim());
  matches = !query
    ? []
    : [...provinces, ...districts]
        .filter((place) => foldText(place.name).includes(query))
        .sort(
          (a, b) =>
            foldText(b.name).startsWith(query) - foldText(a.name).startsWith(query) ||
            !!a.province - !!b.province ||
            a.name.length - b.name.length,
        )
        .slice(0, 6)
        .concat(query.length > 2 ? quakeMatches(query) : []);
  $('search-results').innerHTML =
    matches
      .map(
        (place, i) =>
          `<li><button data-i="${i}">${escapeHtml(placeName(place.name))}<i>${escapeHtml(place.province || t('il', 'province'))}</i></button></li>`,
      )
      .join('') || (query ? `<li style="padding:10px">${t('Böyle bir yer yok', 'No such place')}</li>` : '');
};

const selectMatch = (index) => {
  const place = matches[index];
  if (!place) return;
  $('search-input').value = '';
  $('search-results').innerHTML = '';
  toggleSearch(false);
  $('search-input').blur();
  if (place.quake) selectEarthquake(place.quake);
  else showPlace(place);
};

$('search-input').onkeydown = (event) => {
  if (event.key === 'Enter') selectMatch(0);
  if (event.key === 'Escape') {
    toggleSearch(false);
    $('search-button').focus();
  }
};

$('search-results').onclick = (event) => {
  const button = event.target.closest('button');
  if (button) selectMatch(+button.dataset.i);
};
