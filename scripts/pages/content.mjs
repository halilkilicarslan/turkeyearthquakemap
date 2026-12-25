// What the pages of the earthquakes add to the data: names, sources in both languages, words for the values.
// Every number on a page comes from src/content or dataset/, none is written here without its place there.

/** The earthquakes that have a page, by id. Without a page the lists lead to the map. */
export const PAGE_IDS = ['1999a'];

/** What people also call an earthquake. They search for these names. */
export const OTHER_NAMES = {
  '1999a': {
    tr: ['Gölcük depremi', 'Marmara depremi', '17 Ağustos depremi'],
    en: ['Gölcük earthquake', 'Marmara earthquake', 'Kocaeli earthquake'],
  },
};

/** Replaces the note of the card where the table on the page already says a part of it. */
export const NOTES = {
  '1999a': {
    tr: 'Meclis raporunda can kaybı 18.373.',
    en: 'The report of the parliament has 18,373 deaths.',
  },
};

/** Papers behind the length and slip of a rupture, the same as in README.md. */
export const RUPTURE_SOURCES = {
  '1999a': [['Barka et al. 2002', 'https://web.itu.edu.tr/~cakirz/papers/barkaetal2002.pdf']],
};

/** Short name for the tables and the full title for the list, [Turkish, English]. Links and terms: sources.json. */
export const SOURCE_NAMES = {
  'afad-tbmm-table': {
    short: ['AFAD ve TBMM', 'AFAD and parliament'],
    title: [
      'AFAD ve TBMM 2021, tablo 6 (s. 23), Afet Yönetimi ÖİK raporu',
      'AFAD and TBMM (parliament) 2021, table 6 (p. 23), report on disaster management, in Turkish',
    ],
  },
  kandilli: {
    short: ['Kandilli Rasathanesi', 'Kandilli Observatory'],
    title: [
      'Boğaziçi Üniversitesi Kandilli Rasathanesi, Büyük Depremler',
      'Kandilli Observatory, Boğaziçi University, Büyük Depremler (large earthquakes), in Turkish',
    ],
  },
  noaa: {
    short: ['NOAA', 'NOAA'],
    title: [
      'NOAA NCEI/WDS, Önemli Depremler Veritabanı (İngilizce)',
      'NOAA NCEI/WDS Global Significant Earthquake Database',
    ],
  },
  'afad-sakarya-1999': {
    short: ['AFAD Sakarya', 'AFAD Sakarya'],
    title: ['AFAD Sakarya İl Müdürlüğü, 17 Ağustos', 'AFAD, Sakarya office, 17 August, in Turkish'],
  },
  'tbmm-1999-press': {
    short: ['Cumhuriyet', 'Cumhuriyet'],
    title: [
      'Cumhuriyet gazetesi, 1999 depremi üzerine Meclis raporunun verileri',
      'Cumhuriyet (newspaper), data of the parliament report on 1999, in Turkish',
    ],
  },
  'provinces-1999-press': {
    short: ['Milliyet', 'Milliyet'],
    title: [
      'Milliyet gazetesi, 1999 depreminde illere göre can kaybı',
      'Milliyet (newspaper), 1999 by province, in Turkish',
    ],
  },
};

/** Categories of damage that the site itself does not show, the others are in ENGLISH_BUILDINGS. */
export const DAMAGE = {
  damaged: ['Hasarlı bina', 'Damaged buildings'],
  'collapsed or heavily damaged': ['Yıkık veya ağır hasarlı bina', 'Destroyed or heavily damaged buildings'],
};

/** Steps of the intensity scale and their words, the same as on the map (src/content/intensity.js). */
export const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
export const STRENGTH = [
  [],
  ['hissedilmez', 'not felt'],
  ['zayıf', 'weak'],
  ['zayıf', 'weak'],
  ['hafif', 'light'],
  ['orta', 'moderate'],
  ['güçlü', 'strong'],
  ['çok güçlü', 'very strong'],
  ['yıkıcı', 'severe'],
  ['çok yıkıcı', 'violent'],
  ['aşırı yıkıcı', 'extreme'],
];
