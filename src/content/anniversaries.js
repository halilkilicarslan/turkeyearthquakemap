// The earthquakes that happened on this day of the year.
import { t } from '../language.js';
import { EARTHQUAKES, TURKISH_EARTHQUAKES } from './earthquakes.js'; // in the same order

// The day changes with the clocks in Türkiye, wherever the visitor is.
const DAY = new Intl.DateTimeFormat('tr-TR', { timeZone: 'Europe/Istanbul', day: 'numeric', month: 'long' }),
  YEAR = new Intl.DateTimeFormat('en', { timeZone: 'Europe/Istanbul', year: 'numeric' });

const number = (value) => value.toLocaleString(t('tr-TR', 'en-GB'));

/** One entry per earthquake: its position in EARTHQUAKES and three short texts. Empty on most days. */
export function anniversariesOn(now) {
  const day = `${DAY.format(now)} `,
    thisYear = +YEAR.format(now);
  return EARTHQUAKES.flatMap((quake, index) => {
    const years = thisYear - quake.year;
    // The second earthquake of 6 February 2023 belongs to the first one and has the losses of both.
    if (years < 1 || quake.isFollowUp || !TURKISH_EARTHQUAKES[index].date.startsWith(day)) return [];
    const { deaths } = (quake.hasFollowUp ? EARTHQUAKES[index + 1] : quake).losses,
      name = `${quake.year} ${quake.hasFollowUp ? 'Kahramanmaraş' : quake.shortName || quake.name}`;
    return {
      index,
      when: t(`${years} yıl önce bugün`, `${years} ${years === 1 ? 'year' : 'years'} ago today`),
      title: `${name} ${quake.hasFollowUp ? t('depremleri', 'earthquakes') : t('depremi', 'earthquake')}`,
      deaths: t(
        `${number(deaths)} kişi hayatını kaybetti`,
        `${number(deaths)} ${deaths === 1 ? 'person' : 'people'} lost their ${deaths === 1 ? 'life' : 'lives'}`,
      ),
    };
  });
}
