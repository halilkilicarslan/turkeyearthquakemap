// The earthquakes that happened on this day of the year.
import { t } from '../language.js';
import { EARTHQUAKES, TURKISH_EARTHQUAKES } from './earthquakes.js'; // in the same order

// The day changes with the clocks in Türkiye, wherever the visitor is.
const DAY = new Intl.DateTimeFormat('tr-TR', { timeZone: 'Europe/Istanbul', day: 'numeric', month: 'long' }),
  YEAR = new Intl.DateTimeFormat('en', { timeZone: 'Europe/Istanbul', year: 'numeric' });

/** One entry per earthquake: its position in EARTHQUAKES and one line of text. Empty on most days. */
export function anniversariesOn(now) {
  const day = `${DAY.format(now)} `,
    thisYear = +YEAR.format(now);
  return EARTHQUAKES.flatMap((quake, index) => {
    const years = thisYear - quake.year;
    // The second earthquake of 6 February 2023 belongs to the first one.
    if (years < 1 || quake.isFollowUp || !TURKISH_EARTHQUAKES[index].date.startsWith(day)) return [];
    const name = `${quake.year} ${quake.hasFollowUp ? 'Kahramanmaraş' : quake.shortName || quake.name}`;
    return {
      index,
      text: t(
        `Bugün ${name} ${quake.hasFollowUp ? 'depremlerinin' : 'depreminin'} ${years}. yıl dönümü`,
        `${years} ${years === 1 ? 'year' : 'years'} ago today: the ${name} ${quake.hasFollowUp ? 'earthquakes' : 'earthquake'}`,
      ),
    };
  });
}
