// A quiet line on the opening view on the anniversary of an earthquake. It opens the card of that earthquake.
import { $ } from '../utils.js';
import { anniversariesOn } from '../content/anniversaries.js';
import { selectEarthquake } from '../modes/earthquake.js';

// ?day=2026-12-27 shows the line of another day.
const chosenDay = new Date(`${new URLSearchParams(location.search).get('day')}T12:00:00+03:00`),
  now = isNaN(chosenDay) ? new Date() : chosenDay;

$('anniversary').append(
  ...anniversariesOn(now).map(({ index, text }) => {
    const button = document.createElement('button'),
      label = document.createElement('span');
    button.className = 'link-button';
    label.textContent = text;
    button.append(label);
    button.onclick = () => selectEarthquake(index);
    return button;
  }),
);
