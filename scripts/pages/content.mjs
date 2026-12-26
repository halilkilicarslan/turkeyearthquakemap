// What the pages of the earthquakes add to the data: names, sources in both languages, words for the values.
// Every number on a page comes from src/content or dataset/, none is written here without its place there.

/** What people also call an earthquake. They search for these names. */
export const OTHER_NAMES = {
  '1999a': {
    tr: ['Gölcük depremi', 'Marmara depremi', '17 Ağustos depremi'],
    en: ['Gölcük earthquake', 'Marmara earthquake', 'Kocaeli earthquake'],
  },
  '2020b': { tr: ['Sisam depremi'], en: ['Samos earthquake'] },
  '2023a': {
    tr: ['Kahramanmaraş depremi', '6 Şubat depremi'],
    en: ['Kahramanmaraş earthquake', '2023 Türkiye earthquake'],
  },
  '2023b': {
    tr: ['Kahramanmaraş depremi', '6 Şubat depremi'],
    en: ['Kahramanmaraş earthquake', '2023 Türkiye earthquake'],
  },
};

/** The card of the second earthquake of 6 February 2023 names both, its page only its own. */
export const NAMES = { '2023b': 'Elbistan' };

/** Replaces the note of the card where the table on the page already says a part of it. */
export const NOTES = {
  '1999a': {
    tr: 'Meclis raporunda can kaybı 18.373.',
    en: 'The report of the parliament has 18,373 deaths.',
  },
  2011: {
    tr: "En çok can kaybı Erciş'te. 9 Kasım'daki ikinci depremde 40 kişi daha hayatını kaybetti.",
    en: 'Most deaths were in Erciş. The second earthquake, on 9 November, killed 40 more people.',
  },
};

/** Sentences in the notes of the cards that a page says in another place: in its table or below its picture. */
export const SAID_ELSEWHERE = [
  /^(Can kaybı ve hasar Kandilli Rasathanesi'nin tablosundan|Deaths and damage from the table of Kandilli Observatory)\.$/,
  /^(Sayılar NOAA veritabanından, Kandilli tablosunda can kaybı yok|Numbers from the NOAA database, the table of Kandilli Observatory has no deaths)\.$/,
  /^(NOAA can kaybını [\d.]+ veriyor|NOAA (gives|has) [\d,]+ deaths?)\.$/,
  /^(Kırığın yeri bilinmiyor, yalnız merkez üssü gösteriliyor|The position of the rupture is not known, only the epicentre is shown)\.$/,
  /^(Merkez üssü kesin değil, ilçe merkezine konuldu|The epicentre is not certain, it was placed on the centre of the district)\.$/,
  /^(İl dağılımı bulunamadı, ışıklar tek noktada|No numbers by province were found, the lights are in one place)\.$/,
];

const CHAIN = [
  ['Zabcı et al. 2011', 'https://aj.tubitak.gov.tr/earth/issues/yer-11-20-4/yer-20-4-4-0910-48.pdf'],
  ['Hartleb et al. 2002', 'https://web.itu.edu.tr/~cakirz/papers/hartlebetal2002.pdf'],
];
const KANDILLI_HISTORY = [
  ['Kandilli, 1939-1999', 'http://www.koeri.boun.edu.tr/depremmuh/eqspecials/kocaeli/eqhistory.htm'],
];
const FEBRUARY_2023 = [['Scientific Reports 2024', 'https://link.springer.com/article/10.1038/s41598-024-55009-5']];

/** Papers behind the ruptures, the same as in README.md and in the methods of the site. */
export const RUPTURE_SOURCES = {
  1939: CHAIN,
  1942: CHAIN,
  1943: [...CHAIN, ['JMO, 1943', 'https://eski.jmo.org.tr/resimler/ekler/38a50fb36b97123_ek.pdf']],
  1944: [
    ...CHAIN,
    [
      'USGS, 1944',
      'https://webarchive.library.unt.edu/eot2008/20090827115717/http:/earthquake.usgs.gov/learning/today/his_02_01.php',
    ],
  ],
  1957: KANDILLI_HISTORY,
  1967: KANDILLI_HISTORY,
  1992: [['İTÜ, 1992', 'https://polen.itu.edu.tr/entities/publication/ab7104fe-4150-4ee2-aa54-7711b091fd04']],
  '1999a': [['Barka et al. 2002', 'https://web.itu.edu.tr/~cakirz/papers/barkaetal2002.pdf']],
  '1999b': CHAIN,
  2011: [['Elliott et al. 2013', 'https://pubs.usgs.gov/publication/70047707']],
  '2020a': [['GJI ggaa350, 2020', 'https://www.earth-prints.org/bitstream/2122/14103/1/ggaa350.pdf']],
  '2020b': [['HAL insu-03251257', 'https://hal-insu.archives-ouvertes.fr/insu-03251257']],
  '2023a': FEBRUARY_2023,
  '2023b': FEBRUARY_2023,
};

/** What a number of losses covers where that is not Türkiye alone, by the scope in dataset/. */
export const SCOPES = {
  'all countries': ['bütün ülkeler', 'all countries'],
  'both sides of the border': ['sınırın iki yanı', 'both sides of the border'],
  'Kars side only': ['yalnız Kars tarafı', 'Kars side only'],
  'Düzce province only': ['yalnız Düzce ili', 'Düzce province only'],
  'Türkiye, both earthquakes of 2023-02-06 together': ['iki depremin toplamı', 'both earthquakes together'],
  'all countries, both earthquakes of 2023-02-06 together': [
    'bütün ülkeler, iki depremin toplamı',
    'all countries, both earthquakes together',
  ],
};

/** Notes on single values in dataset/. */
export const VALUE_NOTES = {
  'At least': ['en az', 'at least'],
  "Injured doubtful: the same number as the damaged buildings in Kandilli's table": [
    'şüpheli, Kandilli tablosundaki hasarlı bina sayısının aynısı',
    "doubtful, the same number as the damaged buildings in Kandilli's table",
  ],
};

/** Short name for the tables and the full title for the list, [Turkish, English]. Links and terms: sources.json. */
export const SOURCE_NAMES = {
  'afad-tbmm-table': {
    short: ['AFAD ve TBMM', 'AFAD and parliament'],
    title: [
      'AFAD ve TBMM verileri, Afet Yönetimi ÖİK raporu, tablo 6 (s. 23)',
      'AFAD and TBMM (parliament), table 6 (p. 23) in the ÖİK report on disaster management, in Turkish',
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
  'imo-1999': {
    short: ['İMO', 'İMO'],
    title: [
      'İnşaat Mühendisleri Odası (İMO) Uşak Şubesi, 1999 depreminin 20. yılı açıklaması',
      'Chamber of Civil Engineers (İMO), Uşak branch, statement 20 years after 1999, in Turkish',
    ],
  },
  'afad-table-2023': {
    short: ['AFAD', 'AFAD'],
    title: [
      '2023 Kahramanmaraş ve Hatay Depremleri Raporu, tablo 9 (s. 17), AFAD',
      'AFAD, table 9 (p. 17) in the report on the earthquakes of 2023, in Turkish',
    ],
  },
  'kandilli-history': {
    short: ['Kandilli Rasathanesi, 1939-1999', 'Kandilli Observatory, 1939-1999'],
    title: [
      "Kandilli Rasathanesi, Kuzey Anadolu Fayı'nda 1939-1999 depremleri (İngilizce)",
      'Kandilli Observatory, earthquakes on the North Anatolian Fault, 1939 to 1999',
    ],
  },
  iisee: {
    short: ['IISEE', 'IISEE'],
    title: [
      'IISEE (Japonya), Türkiye depremleri kataloğu (İngilizce)',
      'IISEE (Japan), catalogue of damaging earthquakes in Türkiye',
    ],
  },
  'mcgill-1946': {
    short: ['Cumhuriyet, 8 Haziran 1946', 'Cumhuriyet, 8 June 1946'],
    title: [
      'McGill Üniversitesi, Earthquake Memory Türkiye, 8 Haziran 1946 tarihli Cumhuriyet gazetesinden (İngilizce)',
      'McGill University, Earthquake Memory Türkiye, from the newspaper Cumhuriyet of 8 June 1946',
    ],
  },
  'usgs-1992': {
    short: ['USGS', 'USGS'],
    title: ['USGS, 1992 Erzincan depreminin etkileri (İngilizce)', 'USGS, impact of the Erzincan earthquake of 1992'],
  },
  'meguro-nakano-1993': {
    short: ['Meguro ve Nakano 1993', 'Meguro and Nakano 1993'],
    title: [
      'Meguro ve Nakano 1993, Tokyo Üniversitesi, Seisan Kenkyu 45 (3), Erzincan havzası (İngilizce)',
      'Meguro and Nakano 1993, University of Tokyo, Seisan Kenkyu 45 (3), Erzincan basin',
    ],
  },
  'ozmen-2000': {
    short: ['Özmen 2000', 'Özmen 2000'],
    title: [
      'Özmen 2000, Düzce depreminin hasarı, Başbakanlık Kriz Merkezi sayıları',
      'Özmen 2000, damage of the Düzce earthquake, numbers of the Prime Ministry Crisis Centre, in Turkish',
    ],
  },
  'afad-golyaka-2022': {
    short: ['AFAD', 'AFAD'],
    title: ['AFAD, Gölyaka (Düzce) Mw 5,9 ön raporu', 'AFAD, preliminary report Gölyaka (Düzce) Mw 5.9, in Turkish'],
  },
  'kandilli-bulanik-2011': {
    short: ['Kandilli Rasathanesi, 2011', 'Kandilli Observatory, 2011'],
    title: ['Kandilli Rasathanesi, 2011 Bulanık raporu', 'Kandilli Observatory, report on Bulanık 2011, in Turkish'],
  },
  'erbaa-niksar-archive': {
    short: ['Arşiv belgesi, 1942', 'Archive document, 1942'],
    title: ['Erbaa ve Niksar 1942, arşiv belgesi', 'Erbaa and Niksar 1942, archive document, in Turkish'],
  },
  'ladik-1943': {
    short: ['Meclis, 1943', 'Parliament, 1943'],
    title: [
      "1943 Ladik Depremi, 13 Aralık 1943'te Meclis'te yapılan açıklama",
      '1943 Ladik Depremi, statement in parliament of 13 December 1943, in Turkish',
    ],
  },
  'ozcelik-1944': {
    short: ['Özçelik', 'Özçelik'],
    title: ['Özçelik, 1944 Bolu-Gerede', 'Özçelik, 1944 Bolu-Gerede, in Turkish'],
  },
  'losses-1939-list': {
    short: ['İllere göre döküm', 'Count by province'],
    title: ['1939, illere göre döküm', '1939, count by province, in Turkish'],
  },
  'gecer-2021': { short: ['Geçer 2021', 'Geçer 2021'], title: ['Geçer 2021', 'Geçer 2021, in Turkish'] },
  'abant-1957-wikipedia': {
    short: ['Wikipedia', 'Wikipedia'],
    title: ['Wikipedia, 1957 Abant depremi (İngilizce)', 'Wikipedia, 1957 Abant earthquake'],
  },
  'jmo-1992': {
    short: ['JMO', 'JMO'],
    title: [
      'Jeoloji Mühendisleri Odası (JMO), 1992, resmî can kaybı ve yaralı sayısı',
      'Chamber of Geological Engineers (JMO), official deaths and injured of 1992, in Turkish',
    ],
  },
  'mitchell-1993': {
    short: ['Mitchell 1993', 'Mitchell 1993'],
    title: ['Mitchell 1993, 1992 depreminin hasarı (İngilizce)', 'Mitchell 1993, damage of 1992'],
  },
  'duzce-1999-press': {
    short: ['Cumhuriyet', 'Cumhuriyet'],
    title: ['Cumhuriyet gazetesi, 12 Kasım 1999 Düzce depremi', 'Cumhuriyet (newspaper), Düzce 1999, in Turkish'],
  },
  'van-2011-wikipedia': {
    short: ['Wikipedia', 'Wikipedia'],
    title: ["Wikipedia, AFAD'ın Van açıklamaları (İngilizce)", 'Wikipedia, statements of AFAD on Van'],
  },
  'itu-van-2011': { short: ['İTÜ', 'İTÜ'], title: ['İTÜ, Van 2011', 'İTÜ (Istanbul Technical University), Van 2011'] },
  'elazig-2020-press': {
    short: ['Milliyet', 'Milliyet'],
    title: [
      'Milliyet gazetesi, 2020 Elazığ depreminde illere göre can kaybı',
      'Milliyet (newspaper), Elazığ 2020 by province, in Turkish',
    ],
  },
  'malatya-2020-press': {
    short: ['Hürriyet', 'Hürriyet'],
    title: [
      'Hürriyet gazetesi, 2020 yaralı sayısı ve Elazığ ile Malatya hasar tespiti',
      'Hürriyet (newspaper), injured of 2020 and surveys in Elazığ and Malatya, in Turkish',
    ],
  },
  'izmir-2020-press': {
    short: ['Ensonhaber', 'Ensonhaber'],
    title: [
      'Ensonhaber, İzmir depreminin üstünden 1 yıl geçti',
      'Ensonhaber (news site), İzmir after one year, in Turkish',
    ],
  },
  'trt-2023': {
    short: ['TRT Haber', 'TRT Haber'],
    title: [
      "TRT Haber, İçişleri Bakanı'nın 2023 depremleri açıklaması",
      'TRT Haber (public broadcaster), statement of the Minister of the Interior on 2023, in Turkish',
    ],
  },
  'buildings-2023-press': {
    short: ['Milliyet', 'Milliyet'],
    title: ['Milliyet gazetesi, 2023 bina hasarı', 'Milliyet (newspaper), buildings of 2023, in Turkish'],
  },
  'provinces-2023-press': {
    short: ['Tokat Haber', 'Tokat Haber'],
    title: ['Tokat Haber, 2023, illere göre can kaybı', 'Tokat Haber (newspaper), 2023 by province, in Turkish'],
  },
  open: { short: ['Kaynağı kayıtlı değil', 'Source not recorded'] },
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
