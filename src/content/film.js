// Film script: camera keys, chapters, captions and narration cues.

/* Narration: [film second, start in the audio file, duration] */
export const NARRATION_CUES = [
  [1.2, 0, 18.2],
  [20.4, 19.14, 16.39],
  [37.4, 36.16, 4.97],
  [44.2, 41.91, 14.16],
  [59, 56.59, 3.83],
  [63.8, 143.18, 14.43],
  [79.2, 158.25, 10.2],
  [90.6, 169.14, 6.86],
  [98.1, 66.37, 6.32],
  [110.8, 73.52, 6.35],
  [117.6, 80.36, 5.48],
  [125, 176.44, 10.96],
  [137.4, 188.08, 10.77],
  [149.6, 199.53, 13.93],
  [165, 214.13, 9.59],
  [180.6, 224.35, 2.54],
  [183.64, 90.24, 8.57],
  [193.0, 99.32, 5.18],
  [200.2, 105.35, 13.28],
  [217.6, 118.92, 17.29],
  [236.0, 137.11, 5.63],
];

export const FILM_LENGTH = 242.6;

/* Seconds at which something other than a caption changes */
export const FILM_MARKS = {
  faultNames: [5, 20],
  dimmedFaults: [20, 219.6],
  blackout: 176.5,
  marmara: 221.6,
};

/*
 * Earthquakes of the film: id, second at which the rupture starts, seconds it takes, second at which the shaking
 * fades (optional), strength of the waves (optional)
 */
export const FILM_QUAKES = [
  ['1939', 25.6, 5, 32],
  ['1942', 52.2, 1.5, 0, 0.42],
  ['1943', 54, 1.3, 0, 0.42],
  ['1944', 55.4, 1.1, 0, 0.42],
  ['1957', 56.6, 0.8, 0, 0.42],
  ['1967', 57.5, 1, 0, 0.42],
  ['1992', 81.6, 1.6, 85, 0.7],
  ['1999a', 103.9, 4.2, 111.2],
  ['1999b', 126.6, 2.2, 129.4, 0.8],
  ['2011', 141.2, 1.6, 144, 0.8],
  ['2020b', 153.8, 1.6, 157.4, 0.7],
  ['2020a', 167.4, 1.8, 171, 0.8],
  ['2023a', 184.6, 6.5],
  ['2023b', 195.2, 2.8, 200.6],
];

/* Losses: [ids, seconds at which their lights rise, end, seconds they take to rise] */
export const FILM_LOSSES = [
  [['1939'], [31.8], 43.2, 4],
  [
    ['1966-08-19', '1970-03-28', '1971-05-22', '1975-09-06', '1976-11-24', '1983-10-30'],
    [69.7, 70.9, 72, 73, 73.9, 74.7],
    78.4,
    1.4,
  ],
  [['1992'], [84.8], 89.6, 2.4],
  [['1999a'], [111.2], 124, 4],
  [['1999b'], [129.2], 136.4, 2.6],
  [['2011'], [143.6], 148.8, 2.6],
  [['2020b'], [157.6], 164, 2.6],
  [['2020a'], [171.2], 175.6, 2.4],
  [['2023b'], [200.4], 214.6, 4],
];

/* Epicentres without a rupture appear up to these earthquakes: [second, id] */
export const FILM_EPICENTRES = [
  [64.4, null],
  [76.5, '1983-10-30'],
  [125, '1995-10-01'],
  [137, '2003-05-01'],
  [150, '2011-11-09'],
  [180, '2022-11-23'],
  [216, '2025-08-10'],
];

/* second, longitude, latitude, distance, tilt, heading */
export const CAMERA_KEYS = [
  [0, 37.6, 36.8, 6.5, 1.12, 0.12],
  [6, 36.2, 37.6, 8, 1, 0.05],
  [12.5, 34.6, 38.5, 11, 0.72, -0.05],
  [20, 37.5, 39.3, 7, 0.86, 0.05],
  [24.8, 39.2, 39.75, 3.2, 0.96, 0.22],
  [28, 38.4, 39.85, 4.6, 0.84, 0.12],
  [31.2, 37.6, 40, 5.8, 0.8, 0.08],
  [37, 38, 40.05, 6, 0.84, 0.16],
  [43.4, 37.8, 40.05, 6, 0.84, 0.24],
  [48, 36.4, 40.3, 6.2, 0.82, 0.1],
  [52.5, 34.2, 40.4, 7, 0.78, 0.02],
  [58.6, 33.2, 40.4, 6.6, 0.8, -0.04],
  [66.5, 36.7, 38.7, 13.6, 0.7, 0.02],
  [77.5, 36.9, 38.75, 12.8, 0.71, 0.05],
  [82.4, 39.3, 39.6, 3.4, 0.92, 0.1],
  [89, 39.5, 39.68, 2.6, 0.96, 0.2],
  [93.6, 33.6, 40.2, 7, 0.76, 0],
  [97.7, 30.2, 40.65, 1.7, 1, 0.02],
  [103.7, 29.98, 40.71, 1.05, 1.02, 0.08],
  [109.7, 29.9, 40.72, 0.98, 1, 0.2],
  [118, 30, 40.5, 3.1, 0.86, 0.22],
  [124.6, 30.3, 40.5, 2.9, 0.88, 0.16],
  [128.2, 31, 40.62, 1.9, 0.95, 0.1],
  [135.6, 31.15, 40.68, 2, 0.92, 0.24],
  [138, 36.8, 39.2, 7.6, 0.74, 0.14],
  [140.9, 43.2, 38.45, 2.8, 0.9, 0.1],
  [148.2, 43.35, 38.6, 2, 0.96, 0.32],
  [150.8, 35.2, 38.7, 8.4, 0.72, 0.02],
  [153.6, 26.9, 37.9, 2.6, 0.9, -0.08],
  [163.6, 27, 38.12, 2, 0.96, -0.26],
  [165.4, 33, 38.5, 8, 0.72, 0],
  [168.2, 39.15, 38.3, 2.7, 0.9, 0.08],
  [176.49, 38.95, 38.42, 2, 0.97, 0.28],
  [176.51, 37.2, 37.5, 1.5, 0.98, 0.36],
  [183.6, 37.02, 37.45, 1.15, 0.98, 0.2],
  [186.6, 37.1, 37.45, 1.5, 0.95, 0.16],
  [191.1, 36.4, 36.65, 1.2, 0.97, 0],
  [195.1, 36.9, 37.6, 4.4, 0.82, 0.05],
  [200.6, 36.3, 37, 4.5, 0.86, 0.1],
  [214.6, 36.2, 37, 4.8, 0.84, 0.22],
  [220.1, 31.6, 39.4, 6.4, 0.8, 0.05],
  [224.6, 28.75, 40.78, 2.4, 1, 0],
  [232.6, 28.65, 40.82, 1.8, 1.04, -0.07],
  [242.6, 28.6, 40.82, 1.5, 1.07, -0.14],
];

export const CHAPTERS = [0, 20.2, 43.9, 63.6, 79, 90.4, 124.8, 137.2, 149.4, 164.8, 179.2, 215.2];

export const STILL_TIMES = [17, 41, 61, 77.5, 88.5, 122, 135, 148, 163, 175, 212.6, 238.6];

export const CAPTIONS = [
  [1.2, 5.3, '', "Arabistan levhası kuzeye ilerliyor ve Anadolu'yu sıkıştırıyor."],
  [5.5, 12.2, '', 'Anadolu, iki büyük fay boyunca her yıl yaklaşık 2 santimetre batıya doğru hareket ediyor.'],
  [
    12.4,
    19.7,
    '',
    'Ama faylar çoğu zaman kilitli kalıyor. Gerilim yüzyıllarca birikiyor, sonra saniyeler içinde boşalıyor.',
  ],
  [20.4, 25, '1939', '27 Aralık gecesi, Erzincan'],
  [25, 31, '1939', "7,9 büyüklüğünde. Fay, Erzincan'dan Amasya'ya 360 kilometre kırıldı."],
  [31, 36.9, '1939', "Sivas, Tokat ve Giresun'da da yıkım oldu."],
  [
    36.9,
    43.6,
    '*',
    'can kaybı, 1939. Yaklaşık 100.000 yaralı.',
    'Her ışık on can. Yaralı sayısı kesin değil, AFAD "en az 100.000" diyor.',
  ],
  [44.2, 47.8, '', 'Bu, altmış yıl sürecek bir zincirin ilk halkasıydı.'],
  [48, 52, '', 'Fayın kırılan bölümü rahatlarken, batısındaki bölümün yükü arttı.'],
  [52, 54, '1942', 'Niksar, 7,0'],
  [54, 55.4, '1943', 'Ladik, 7,2'],
  [55.4, 56.6, '1944', 'Gerede, 7,3'],
  [56.6, 57.5, '1957', 'Abant, 7,1'],
  [57.5, 58.9, '1967', 'Mudurnu, 7,1'],
  [58.9, 63.2, '', 'Bu beş depremde yaklaşık 11 bin kişi daha hayatını kaybetti.'],
  [63.8, 66.4, '', 'Ama depremler yalnız bu zincirde olmadı.'],
  [66.6, 69.6, '', "1966'dan 1983'e kadar"],
  [69.6, 70.8, '1966', 'Varto, 6,9'],
  [70.8, 71.9, '1970', 'Gediz, 7,2'],
  [71.9, 72.95, '1971', 'Bingöl, 6,8'],
  [72.95, 73.85, '1975', 'Lice, 6,6'],
  [73.85, 74.6, '1976', 'Çaldıran, 7,5'],
  [74.6, 75.5, '1983', 'Horasan, 6,9'],
  [75.5, 78.6, '', 'Bu altı depremde yaklaşık 12 bin kişi hayatını kaybetti.'],
  [79.2, 84.4, '1992', 'Zincirin başladığı yer, Erzincan, yeniden sarsıldı.'],
  [84.4, 89.6, '*', 'can kaybı, 1992. 6,6 büyüklüğünde.'],
  [90.6, 97.7, '', "Batıda ise sıradaki halka İzmit'ti. Fay burada, 1967'den sonra 32 yıl sessiz kaldı."],
  [98.1, 104.0, '1999', '17 Ağustos gecesi, saat 03.02'],
  [104.0, 110.5, '1999', 'İzmit, 7,6 büyüklüğünde'],
  [110.8, 117.3, '1999', 'En çok Kocaeli, Sakarya, Yalova ve İstanbul etkilendi.'],
  [
    117.3,
    124.2,
    '*',
    'can kaybı, 1999. 23.781 yaralı.',
    "Yaralı sayısı kesin değil: AFAD 23.781, başka kaynaklar 48.901'e kadar veriyor.",
  ],
  [125, 128.7, '1999', "87 gün sonra kırık doğuya, Düzce'ye uzandı."],
  [128.7, 133.8, '*', 'can kaybı, Kasım 1999. 7,1 büyüklüğünde.'],
  [133.9, 136.4, '1999', 'Zincirin son büyük halkası buydu.'],
  [137.4, 143.4, '2011', "Bu kez iki büyük fayın dışında, Van Gölü'nün doğusunda"],
  [143.4, 148.8, '*', 'can kaybı, 2011. 7,1 büyüklüğünde.'],
  [149.6, 155.8, '2020', "30 Ekim. Ege'de, denizin altındaki bir fay kırıldı."],
  [
    155.8,
    164,
    '*',
    'can kaybı, İzmir 2020. 6,6 büyüklüğünde.',
    "En ağır yıkım 70 kilometre uzaktaki Bayraklı'da oldu.",
  ],
  [165, 168.4, '2020', '24 Ocak. Doğu Anadolu Fayı da kırılmıştı.'],
  [168.4, 175.4, '*', 'can kaybı, Elazığ 2020. 6,8 büyüklüğünde.'],
  [180.6, 183.6, '2023', 'Üç yıl sonra aynı fayın güneybatısı kırıldı.'],
  [183.6, 192.6, '2023', "Pazarcık, 7,7 büyüklüğünde. Kırık Adıyaman'a ve Hatay'a uzandı."],
  [192.9, 200.0, '2023', 'Dokuz saat sonra Elbistan, 7,6 büyüklüğünde'],
  [200.2, 207.5, '2023', 'Kahramanmaraş, Hatay, Adıyaman, Gaziantep ve Malatya başta, 11 il ağır yıkım yaşadı.'],
  [207.5, 215.0, '*', 'can kaybı, 2023. 107.213 yaralı.', 'AFAD, Şubat 2024. Yalnız Türkiye.'],
  [217.6, 222.0, '', 'Kuzeydeki zincirde ise hâlâ kırılmayı bekleyen bir halka var:'],
  [222.0, 227.0, '', "İstanbul'un güneyinde, Marmara Denizi'nin altından geçen fay."],
  [227.3, 235.4, '', "Burada son büyük deprem 1766'da oldu. 260 yıldır gerilim birikiyor."],
  [235.9, 242.6, '', 'Ne zaman kırılacağını kimse bilmiyor. Ama o güne hazırlanmak bizim elimizde.'],
];
