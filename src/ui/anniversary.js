// A small card on the opening view on the anniversary of an earthquake, in memory of the people who died.
// It opens the card of that earthquake.
import { t } from '../language.js';
import { $ } from '../utils.js';
import { anniversariesOn } from '../content/anniversaries.js';
import { selectEarthquake } from '../modes/earthquake.js';

const element = (tag, text) => Object.assign(document.createElement(tag), { textContent: text });

// ?day=2026-12-27 shows the card of another day.
const chosenDay = new Date(`${new URLSearchParams(location.search).get('day')}T12:00:00+03:00`),
  anniversaries = anniversariesOn(isNaN(chosenDay) ? new Date() : chosenDay);

for (const { index, when, title, deaths } of anniversaries) {
  const button = document.createElement('button');
  button.append(element('small', when), element('b', title), element('span', deaths));
  button.onclick = () => selectEarthquake(index);
  $('anniversary').append(button);
}
if (anniversaries.length) $('anniversary').append(element('p', t('Saygıyla anıyoruz.', 'Remembered with respect.')));
