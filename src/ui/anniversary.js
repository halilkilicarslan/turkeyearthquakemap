// A quiet line on the opening view on the anniversary of an earthquake. It opens the card of that earthquake.
import { $ } from '../utils.js';
import { anniversariesOn } from '../content/anniversaries.js';
import { selectEarthquake } from '../modes/earthquake.js';

$('anniversary').append(
  ...anniversariesOn(new Date()).map(({ index, text }) => {
    const button = document.createElement('button'),
      label = document.createElement('span');
    button.className = 'link-button';
    label.textContent = text;
    button.append(label);
    button.onclick = () => selectEarthquake(index);
    return button;
  }),
);
