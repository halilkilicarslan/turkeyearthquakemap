// Place search.
import { $, escapeHtml } from '../utils.js';
import { districts, provinces } from '../data.js';
import { showPlace } from '../modes/place.js';

const toggleSearch = (a) => {
  $('arak').classList.toggle('ac', a);
  $('b-ara').setAttribute('aria-expanded', a);
  $('ara').tabIndex = a ? 0 : -1;
  if (a) $('ara').focus();
  else {
    $('ara').value = '';
    $('sonuc').innerHTML = '';
  }
};

$('b-ara').onpointerdown = (e) => e.preventDefault();

$('b-ara').onclick = () => toggleSearch(!$('arak').classList.contains('ac'));

$('ara').onblur = () =>
  setTimeout(() => {
    if (!$('arak').contains(document.activeElement) && !$('ara').value) toggleSearch(false);
  }, 120);

const foldText = (s) =>
  s
    .toLocaleLowerCase('tr')
    .replace(/[ıİ]/g, 'i')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

let matches = [];

$('ara').oninput = () => {
  const q = foldText($('ara').value.trim());
  matches = !q
    ? []
    : [...provinces, ...districts]
        .filter((o) => foldText(o.a).includes(q))
        .sort(
          (a, b) =>
            foldText(b.a).startsWith(q) - foldText(a.a).startsWith(q) || !!a.i - !!b.i || a.a.length - b.a.length,
        )
        .slice(0, 6);
  $('sonuc').innerHTML =
    matches
      .map((o, i) => `<li><button data-i="${i}">${escapeHtml(o.a)}<i>${escapeHtml(o.i || 'il')}</i></button></li>`)
      .join('') || (q ? '<li style="padding:10px">Böyle bir yer yok</li>' : '');
};

const selectMatch = (i) => {
  const o = matches[i];
  if (!o) return;
  $('ara').value = '';
  $('sonuc').innerHTML = '';
  toggleSearch(false);
  $('ara').blur();
  showPlace(o);
};

$('ara').onkeydown = (e) => {
  if (e.key === 'Enter') selectMatch(0);
  if (e.key === 'Escape') {
    toggleSearch(false);
    $('b-ara').focus();
  }
};

$('sonuc').onclick = (e) => {
  const b = e.target.closest('button');
  if (b) selectMatch(+b.dataset.i);
};
