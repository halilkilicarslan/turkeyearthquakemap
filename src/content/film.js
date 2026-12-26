// Film script: camera keys, chapters, captions and narration cues.

import { isEnglish, t } from '../language.js';
import { ENGLISH_CAPTIONS, ENGLISH_NARRATION_CUES, ENGLISH_SIX_SECONDS } from './en/film.js';

/* Narration: [film second, start in the audio file, duration] */
const TURKISH_NARRATION_CUES = [
  [1.2, 227.6, 31.6],
  [33.7, 0, 18.2],
  [52.9, 19.14, 16.39],
  [69.9, 36.16, 4.97],
  [76.7, 41.91, 14.16],
  [91.5, 56.59, 3.83],
  [96.3, 143.18, 14.43],
  [111.7, 158.25, 10.2],
  [123.1, 169.14, 6.86],
  [130.6, 66.37, 6.32],
  [143.3, 73.52, 6.35],
  [150.1, 80.36, 5.48],
  [157.5, 176.44, 10.96],
  [169.9, 188.08, 10.77],
  [182.1, 199.53, 13.93],
  [197.5, 214.13, 9.59],
  [213.1, 224.35, 2.54],
  [216.14, 90.24, 8.57],
  [225.5, 99.32, 5.18],
  [232.7, 105.35, 13.28],
  [249.6, 259.98, 7.79],
  [261.1, 118.92, 17.29],
  [279.4, 268.37, 4.87],
  [285.7, 137.11, 5.63],
];

export const NARRATION_CUES = isEnglish ? ENGLISH_NARRATION_CUES : TURKISH_NARRATION_CUES;

export const FILM_LENGTH = 300;

/* Seconds at which something other than a caption changes */
export const FILM_MARKS = {
  opening: 36.9,
  faultsRise: 18.9,
  platesMove: 31.2,
  faultNames: [37.5, 52.5],
  dimmedFaults: [52.5, 263.1],
  blackout: 209,
  marmara: 265.1,
  credits: 292.6,
};

/*
 * Earthquakes of the film: id, second at which the rupture starts, seconds it takes, second at which the shaking
 * fades (optional), strength of the waves (optional)
 */
export const FILM_QUAKES = [
  ['1939', 58.1, 5, 64.5],
  ['1942', 84.7, 1.5, 0, 0.42],
  ['1943', 86.5, 1.3, 0, 0.42],
  ['1944', 87.9, 1.1, 0, 0.42],
  ['1957', 89.1, 0.8, 0, 0.42],
  ['1967', 90, 1, 0, 0.42],
  ['1992', 114.1, 1.6, 117.5, 0.7],
  ['1999a', 136.4, 4.2, 143.7],
  ['1999b', 159.1, 2.2, 161.9, 0.8],
  ['2011', 173.7, 1.6, 176.5, 0.8],
  ['2020b', 186.3, 1.6, 189.9, 0.7],
  ['2020a', 199.9, 1.8, 203.5, 0.8],
  ['2023a', 217.1, 6.5],
  ['2023b', 227.7, 2.8, 233.1],
];

/* The narrator names Varto, Gediz, Bingöl, Lice, Çaldıran and Horasan at these seconds */
const SIX_SECONDS = isEnglish ? ENGLISH_SIX_SECONDS : [102.2, 103.4, 104.5, 105.5, 106.4, 107.2];

/* Losses: [ids, seconds at which their lights rise, end, seconds they take to rise] */
export const FILM_LOSSES = [
  [['1939'], [64.3], 75.7, 4],
  [['1966-08-19', '1970-03-28', '1971-05-22', '1975-09-06', '1976-11-24', '1983-10-30'], SIX_SECONDS, 110.9, 1.4],
  [['1992'], [117.3], 122.1, 2.4],
  [['1999a'], [143.7], 156.5, 4],
  [['1999b'], [161.7], 168.9, 2.6],
  [['2011'], [176.1], 181.3, 2.6],
  [['2020b'], [190.1], 196.5, 2.6],
  [['2020a'], [203.7], 208.1, 2.4],
  [['2023b'], [232.9], 247.1, 4],
];

const BROKE = t('fay kırıldı', 'of the fault broke'),
  BURIED = t('Kırık yüzeye çıkmadı', 'The rupture did not reach the surface');

/*
 * Counter next to the caption: [id, second it leaves, text, how long it really took]. It starts with the rupture and
 * counts up to ruptureKm. An earthquake without that number only shows the text.
 * 1999: 45 s (USGS, in Barka et al. 2002). Pazarcık: 89 s (USGS) to about 100 s (Nature Communications Earth, 2023).
 */
export const FILM_DISTANCES = [
  ['1939', 69.2, BROKE],
  ['1992', 116.9, BURIED],
  ['1999a', 149.5, BROKE, t('gerçekte yaklaşık 45 saniyede', 'in reality in about 45 seconds')],
  ['1999b', 166.2, BROKE],
  ['2011', 181, BURIED],
  ['2020a', 207.6, t('fay kırıldı, yüzeye çıkmadan', 'of the fault broke, below the surface')],
  ['2023a', 225.1, BROKE, t('gerçekte yaklaşık bir buçuk dakikada', 'in reality in about one and a half minutes')],
  ['2023b', 232.6, BROKE],
];

/* The chain from 1939 to 1967 with its lengths on the map: [id, pixels above or below the fault] */
export const FILM_CHAIN = {
  start: 80.6,
  end: 95.9,
  ids: [
    ['1939', -24],
    ['1942', 24],
    ['1943', -24],
    ['1944', -24],
    ['1957', 24],
    ['1967', -24],
  ],
};

/*
 * Before the last chapter the ruptures of the northern chain light up again, one after the other:
 * [id, second, pixels above or below the fault, name instead of the year]. All other ruptures and the epicentres fade out before.
 * 1,000 km: Zabcı et al. 2011, eight large earthquakes along about 1,000 km between 1939 and 1999.
 */
export const FILM_RECAP = {
  start: 247.4,
  end: 263,
  duration: 1.1,
  kilometres: 1000,
  text: t('sekiz depremde, yaklaşık', 'approximately, in eight earthquakes'),
  quakes: [
    ['1939', 250.2, -24],
    ['1942', 251.5, 24],
    ['1943', 252.3, -24],
    ['1944', 253.3, -24],
    ['1957', 254.3, 22],
    ['1967', 255, 42],
    ['1999a', 256, 24, '1999 İzmit'],
    ['1999b', 257, -24, '1999 Düzce'],
  ],
};

/*
 * Outlines of the provinces an earthquake hit: [names, second at which the first one is drawn or one second for each,
 * second they leave]. They are the provinces with recorded deaths, in today's borders. In August 1999 Düzce still
 * belonged to Bolu. For 2023 they are the eleven provinces of the official disaster area.
 * The last entry is not about an earthquake that happened: the seven provinces on the Sea of Marmara, in another colour.
 */
export const FILM_PROVINCES = [
  [['Erzincan', 'Sivas', 'Tokat', 'Giresun', 'Amasya', 'Ordu', 'Gümüşhane'], 63.4, 76],
  [['Muş', 'Kütahya', 'Bingöl', 'Diyarbakır', 'Van', 'Erzurum'], SIX_SECONDS, 111],
  [['Erzincan'], 114.4, 122],
  [['Kocaeli', 'Sakarya', 'Yalova', 'İstanbul', 'Bolu', 'Düzce', 'Bursa', 'Eskişehir'], 143.4, 156.7],
  [['Düzce', 'Bolu'], 161, 168.9],
  [['Van'], 175.6, 181.3],
  [['İzmir'], 188.3, 196.5],
  [['Elâzığ', 'Malatya'], 201.8, 208],
  [
    [
      'Kahramanmaraş',
      'Hatay',
      'Adıyaman',
      'Gaziantep',
      'Malatya',
      'Osmaniye',
      'Adana',
      'Diyarbakır',
      'Şanlıurfa',
      'Kilis',
      'Elâzığ',
    ],
    232.8,
    247.4,
  ],
  [['Kocaeli', 'İstanbul', 'Tekirdağ', 'Çanakkale', 'Balıkesir', 'Bursa', 'Yalova'], 279, 285.6, 'home'],
];

/* Epicentres without a rupture appear up to these earthquakes: [second, id] */
export const FILM_EPICENTRES = [
  [96.9, null],
  [109, '1983-10-30'],
  [157.5, '1995-10-01'],
  [169.5, '2003-05-01'],
  [182.5, '2011-11-09'],
  [212.5, '2022-11-23'],
  [246, '2025-08-10'],
];

/* Names of the opening: [text, longitude, latitude, second it appears, second it leaves, style] */
export const OPENING_NAMES = [
  [t('Avrupa', 'Europe'), 26.6, 41.75, 2.8, 7.4, 'continent'],
  [t('Asya', 'Asia'), 35.2, 39.1, 1.9, 7.4, 'continent'],
  [t('Karadeniz', 'Black Sea'), 34.6, 42.2, t(8.4, 6.4), 13.2, 'sea'],
  [t('Ege Denizi', 'Aegean Sea'), 25.9, 38.4, t(10, 8.2), 13.2, 'sea'],
  [t('Akdeniz', 'Mediterranean Sea'), 32.6, 35.85, t(11.3, 9.9), 13.2, 'sea'],
  [t('Anadolu', 'Anatolia'), 39.6, 39.3, 13.9, 16.8, 'continent'],
  [t('Anadolu', 'Anatolia'), 33.8, 39.2, 22.4, 32.8, 'continent'],
];

/*
 * The three plates: [name, longitude, latitude, second it appears, second it leaves, drift in degrees, colour].
 * The drift only shows that they move. It is not measured and not to scale.
 */
export const OPENING_PLATES = [
  [t('Avrasya levhası', 'Eurasian plate'), 35.4, 42, 26.3, 32.8, [0, -0.3], 0x7fb4ff],
  [t('Afrika levhası', 'African plate'), 30, 35.8, 28.1, 32.8, [0.25, 0.35], 0x7fe0b4],
  [t('Arabistan levhası', 'Arabian plate'), 40.6, 36, 29.8, 36, [-0.2, 0.45], 0xffb35c],
];

/* second, longitude, latitude, distance, tilt, heading */
export const CAMERA_KEYS = [
  [0, 35.2, 37.8, 18.4, 0.5, -0.06],
  [7.5, 35.2, 37.7, 17.2, 0.56, 0],
  [12.2, 34.8, 37.7, 16.6, 0.58, 0.02],
  [16.8, 40.6, 39, 6, 1.02, 0.1],
  [20.8, 42.4, 39.1, 4.4, 1.08, 0.3],
  [25.6, 35.3, 37.6, 17.2, 0.58, 0.02],
  [32.3, 35.3, 37.5, 16.6, 0.6, 0],
  [35.8, 37.6, 36.8, 6.5, 1.12, 0.12],
  [38.5, 36.2, 37.6, 8, 1, 0.05],
  [45, 34.6, 38.5, 11, 0.72, -0.05],
  [52.5, 37.5, 39.3, 7, 0.86, 0.05],
  [57.3, 39.2, 39.75, 3.2, 0.96, 0.22],
  [60.5, 38.4, 39.85, 4.6, 0.84, 0.12],
  [63.7, 37.6, 40, 5.8, 0.8, 0.08],
  [69.5, 38, 40.05, 6, 0.84, 0.16],
  [75.9, 37.8, 40.05, 6, 0.84, 0.24],
  [80.5, 36.4, 40.3, 6.2, 0.82, 0.1],
  [85, 34.2, 40.4, 7, 0.78, 0.02],
  [91.1, 33.2, 40.4, 6.6, 0.8, -0.04],
  [99, 36.7, 38.7, 13.6, 0.7, 0.02],
  [110, 36.9, 38.75, 12.8, 0.71, 0.05],
  [114.9, 39.3, 39.6, 3.4, 0.92, 0.1],
  [121.5, 39.5, 39.68, 2.6, 0.96, 0.2],
  [126.1, 33.6, 40.2, 7, 0.76, 0],
  [130.2, 30.2, 40.65, 1.7, 1, 0.02],
  [136.2, 29.98, 40.71, 1.05, 1.02, 0.08],
  [142.2, 29.9, 40.72, 0.98, 1, 0.2],
  [150.5, 30, 40.5, 3.1, 0.86, 0.22],
  [157.1, 30.3, 40.5, 2.9, 0.88, 0.16],
  [160.7, 31, 40.62, 1.9, 0.95, 0.1],
  [168.1, 31.15, 40.68, 2, 0.92, 0.24],
  [170.5, 36.8, 39.2, 7.6, 0.74, 0.14],
  [173.4, 43.2, 38.45, 2.8, 0.9, 0.1],
  [180.7, 43.35, 38.6, 2, 0.96, 0.32],
  [183.3, 35.2, 38.7, 8.4, 0.72, 0.02],
  [186.1, 26.9, 37.9, 2.6, 0.9, -0.08],
  [196.1, 27, 38.12, 2, 0.96, -0.26],
  [197.9, 33, 38.5, 8, 0.72, 0],
  [200.7, 39.15, 38.3, 2.7, 0.9, 0.08],
  [208.99, 38.95, 38.42, 2, 0.97, 0.28],
  [209.01, 37.2, 37.5, 1.5, 0.98, 0.36],
  [216.1, 37.02, 37.45, 1.15, 0.98, 0.2],
  [219.1, 37.1, 37.45, 1.5, 0.95, 0.16],
  [223.6, 36.4, 36.65, 1.2, 0.97, 0],
  [227.6, 36.9, 37.6, 4.4, 0.82, 0.05],
  [233.1, 36.3, 37, 4.5, 0.86, 0.1],
  [247.1, 36.2, 37, 4.8, 0.84, 0.22],
  [250.6, 36.6, 39.7, 6.8, 0.8, 0.06],
  [254, 34.4, 39.9, 6.8, 0.8, 0],
  [257.4, 31.6, 39.95, 6, 0.82, -0.02],
  [261.2, 31, 40, 5.6, 0.84, 0],
  [268.1, 28.75, 40.78, 2.4, 1, 0],
  [276.1, 28.65, 40.82, 1.8, 1.04, -0.07],
  [281.1, 28.5, 40.2, 5.2, 0.7, 0],
  [285.1, 28.5, 40.2, 5.1, 0.7, 0],
  [300, 28.6, 40.82, 1.5, 1.07, -0.14],
];

export const CHAPTERS = [
  0, 33.5, 52.7, 76.4, 96.1, 111.5, 122.9, 157.3, 169.7, 181.9, 197.3, 211.7, 247.7, 260.8, 279, 292.5,
];

export const STILL_TIMES = [
  27.5, 49.5, 73.5, 93.5, 110, 121, 154.5, 167.5, 180.5, 195.5, 207.5, 245.1, 259.5, 276.1, 283, 297,
];

export const TURKISH_CAPTIONS = [
  [1.2, 7.3, '', "Türkiye, Asya ile Avrupa'nın buluştuğu yerde, üç yanı denizlerle çevrili bir ülke."],
  [7.7, 12.4, '', 'Kuzeyinde Karadeniz, batısında Ege, güneyinde Akdeniz var.'],
  [12.7, 16.8, '', 'Doğuya gidildikçe Anadolu yükselir, dağlar sıklaşır.'],
  [17.2, 20.9, '', 'Bu dağları yükselten hareket, depremlerin de kaynağı.'],
  [21.2, 25.3, '', 'Çünkü Anadolu, yer kabuğunun üç büyük levhasının arasında:'],
  [25.4, 31, '', 'kuzeyde Avrasya, güneybatıda Afrika, güneydoğuda Arabistan.'],
  [31.2, 33.4, '', 'Ve hiçbiri yerinde durmuyor.'],
  [33.7, 37.8, '', "Arabistan levhası kuzeye ilerliyor ve Anadolu'yu sıkıştırıyor."],
  [38, 44.7, '', 'Anadolu, iki büyük fay boyunca her yıl yaklaşık 2 santimetre batıya doğru hareket ediyor.'],
  [
    44.9,
    52.2,
    '',
    'Ama faylar çoğu zaman kilitli kalıyor. Gerilim yüzyıllarca birikiyor, sonra saniyeler içinde boşalıyor.',
  ],
  [52.9, 57.5, '1939', '27 Aralık gecesi, Erzincan'],
  [57.5, 63.5, '1939', "7,9 büyüklüğünde. Fay, Erzincan'dan Amasya'ya 360 kilometre kırıldı."],
  [63.5, 69.4, '1939', "Sivas, Tokat ve Giresun'da da yıkım oldu."],
  [
    69.4,
    76.1,
    '*',
    'can kaybı, 1939. Yaklaşık 100.000 yaralı.',
    'Her ışık on can. Yaralı sayısı kesin değil, AFAD "en az 100.000" diyor.',
  ],
  [76.7, 80.3, '', 'Bu, altmış yıl sürecek bir zincirin ilk halkasıydı.'],
  [80.5, 84.5, '', 'Fayın kırılan bölümü rahatlarken, batısındaki bölümün yükü arttı.'],
  [84.5, 86.5, '1942', 'Niksar, 7,0'],
  [86.5, 87.9, '1943', 'Ladik, 7,2'],
  [87.9, 89.1, '1944', 'Gerede, 7,3'],
  [89.1, 90, '1957', 'Abant, 7,1'],
  [90, 91.4, '1967', 'Mudurnu, 7,1'],
  [91.4, 95.7, '', 'Bu beş depremde yaklaşık 11 bin kişi daha hayatını kaybetti.'],
  [96.3, 98.9, '', 'Ama depremler yalnız bu zincirde olmadı.'],
  [99.1, 102.1, '', "1966'dan 1983'e kadar"],
  [102.1, 103.3, '1966', 'Varto, 6,9'],
  [103.3, 104.4, '1970', 'Gediz, 7,2'],
  [104.4, 105.45, '1971', 'Bingöl, 6,8'],
  [105.45, 106.35, '1975', 'Lice, 6,6'],
  [106.35, 107.1, '1976', 'Çaldıran, 7,5'],
  [107.1, 108, '1983', 'Horasan, 6,9'],
  [108, 111.1, '', 'Bu altı depremde yaklaşık 12 bin kişi hayatını kaybetti.'],
  [111.7, 116.9, '1992', 'Zincirin başladığı yer, Erzincan, yeniden sarsıldı.'],
  [116.9, 122.1, '*', 'can kaybı, 1992. 6,6 büyüklüğünde.'],
  [123.1, 130.2, '', "Batıda ise sıradaki halka İzmit'ti. Fay burada, 1967'den sonra 32 yıl sessiz kaldı."],
  [130.6, 136.5, '1999', '17 Ağustos gecesi, saat 03.02'],
  [136.5, 143, '1999', 'İzmit, 7,6 büyüklüğünde'],
  [143.3, 149.8, '1999', 'En çok Kocaeli, Sakarya, Yalova ve İstanbul etkilendi.'],
  [
    149.8,
    156.7,
    '*',
    'can kaybı, 1999. 23.781 yaralı.',
    "Yaralı sayısı kesin değil: AFAD 23.781, başka kaynaklar 48.901'e kadar veriyor.",
  ],
  [157.5, 161.2, '1999', "87 gün sonra kırık doğuya, Düzce'ye uzandı."],
  [161.2, 166.3, '*', 'can kaybı, Kasım 1999. 7,1 büyüklüğünde.'],
  [166.4, 168.9, '1999', 'Zincirin son büyük halkası buydu.'],
  [169.9, 175.9, '2011', "Bu kez iki büyük fayın dışında, Van Gölü'nün doğusunda"],
  [175.9, 181.3, '*', 'can kaybı, 2011. 7,1 büyüklüğünde.'],
  [182.1, 188.3, '2020', "30 Ekim. Ege'de, denizin altındaki bir fay kırıldı."],
  [
    188.3,
    196.5,
    '*',
    'can kaybı, İzmir 2020. 6,6 büyüklüğünde.',
    "En ağır yıkım 70 kilometre uzaktaki Bayraklı'da oldu.",
  ],
  [197.5, 200.9, '2020', '24 Ocak. Doğu Anadolu Fayı da kırılmıştı.'],
  [200.9, 207.9, '*', 'can kaybı, Elazığ 2020. 6,8 büyüklüğünde.'],
  [213.1, 216.1, '2023', 'Üç yıl sonra aynı fayın güneybatısı kırıldı.'],
  [216.1, 225.1, '2023', "Pazarcık, 7,7 büyüklüğünde. Kırık Adıyaman'a ve Hatay'a uzandı."],
  [225.4, 232.5, '2023', 'Dokuz saat sonra Elbistan, 7,6 büyüklüğünde'],
  [232.7, 240, '2023', 'Kahramanmaraş, Hatay, Adıyaman, Gaziantep ve Malatya başta, 11 il ağır yıkım yaşadı.'],
  [240, 247.5, '*', 'can kaybı, 2023. 107.213 yaralı.', 'AFAD, Şubat 2024. Yalnız Türkiye.'],
  [
    249,
    260.4,
    '1939–1999',
    "Sekiz büyük deprem, kuzeydeki fayı Erzincan'dan İzmit Körfezi'ne kadar yaklaşık bin kilometre boyunca kırdı.",
  ],
  [261.1, 265.5, '', 'Kuzeydeki zincirde ise hâlâ kırılmayı bekleyen bir halka var:'],
  [265.5, 270.5, '', "İstanbul'un güneyinde, Marmara Denizi'nin altından geçen fay."],
  [270.8, 278.9, '', "Burada son büyük deprem 1766'da oldu. 260 yıldır gerilim birikiyor."],
  [
    279.2,
    285.4,
    '24,5 milyon',
    "kişi, Marmara Denizi'ne kıyısı olan yedi ilde yaşıyor.",
    'TÜİK, 2025 sonu. İllerin bütün nüfusu.',
  ],
  [285.6, 292.4, '', 'Ne zaman kırılacağını kimse bilmiyor. Ama o güne hazırlanmak bizim elimizde.'],
];

export const CAPTIONS = isEnglish ? ENGLISH_CAPTIONS : TURKISH_CAPTIONS;

/* Credits: [what, who] */
export const CREDITS = [
  [t('Faylar', 'Faults'), 'GEM, ESHM20'],
  [
    t('Depremler', 'Earthquakes'),
    t('AFAD, Kandilli Rasathanesi, USGS, NOAA', 'AFAD, Kandilli Observatory, USGS, NOAA'),
  ],
  [t('Arazi', 'Terrain'), 'Copernicus DEM, NOAA ETOPO, Natural Earth'],
  [
    t('Sınırlar ve göller', 'Borders and lakes'),
    t('© OpenStreetMap katkıcıları, Overture Maps', '© OpenStreetMap contributors, Overture Maps'),
  ],
  [t('Nüfus', 'Population'), 'TÜİK'],
  [t('Anlatıcı', 'Narrator'), t('Yapay zekâ sesi, Google Gemini', 'AI voice, Google Gemini')],
];
