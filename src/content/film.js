// Film script: camera keys, chapters, captions and narration cues.

/* Narration: [film second, start in the audio file, duration] */
export const NARRATION_CUES = [
  [1.2, 0, 18.2],
  [20.4, 19.14, 16.39],
  [37.4, 36.16, 4.97],
  [44.2, 41.91, 14.16],
  [59, 56.59, 3.83],
  [63.8, 61.27, 11.47],
  [81.6, 73.52, 6.35],
  [88.4, 80.36, 5.48],
  [99.6, 86.8, 12.01],
  [112.4, 99.32, 5.18],
  [119.6, 105.35, 13.28],
  [137, 118.92, 17.29],
  [155.4, 137.11, 5.63],
];

export const FILM_LENGTH = 162;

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
  [62.8, 31.8, 40.5, 4.6, 0.88, -0.08],
  [68.5, 30.2, 40.65, 1.7, 1, 0.02],
  [74.5, 29.98, 40.71, 1.05, 1.02, 0.08],
  [80.5, 29.9, 40.72, 0.98, 1, 0.2],
  [84.5, 29.9, 40.55, 3.2, 0.86, 0.24],
  [95.9, 29.8, 40.55, 3.5, 0.84, 0.34],
  [95.91, 37.2, 37.5, 1.5, 0.98, 0.36],
  [103, 37.02, 37.45, 1.15, 0.98, 0.2],
  [106, 37.1, 37.45, 1.5, 0.95, 0.16],
  [110.5, 36.4, 36.65, 1.2, 0.97, 0],
  [114.5, 36.9, 37.6, 4.4, 0.82, 0.05],
  [120, 36.3, 37, 4.5, 0.86, 0.1],
  [134, 36.2, 37, 4.8, 0.84, 0.22],
  [139.5, 31.6, 39.4, 6.4, 0.8, 0.05],
  [144, 28.75, 40.78, 2.4, 1, 0],
  [152, 28.65, 40.82, 1.8, 1.04, -0.07],
  [162, 28.6, 40.82, 1.5, 1.07, -0.14],
];

export const CHAPTERS = [0, 20.2, 43.9, 63.6, 98.6, 134.6];

export const STILL_TIMES = [17, 41, 61, 93, 132, 158];

export const CAPTIONS = [
  [1.2, 5.3, '', "Arabistan levhası kuzeye ilerliyor ve Anadolu'yu sıkıştırıyor."],
  [5.5, 12.2, '', 'Anadolu, iki büyük fay boyunca her yıl yaklaşık 2 santimetre batıya doğru hareket ediyor.'],
  [
    12.4,
    19.7,
    '',
    'Ama faylar çoğu zaman kilitli kalıyor. Gerilim yüzyıllarca birikiyor, sonra saniyeler içinde boşalıyor.',
  ],
  [20.4, 25, '1939', 'Bir aralık gecesi, Erzincan'],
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
  [63.8, 68.7, '', "Sıradaki halka İzmit'ti. Fay burada 32 yıl daha sessiz kaldı."],
  [68.9, 74.8, '1999', '17 Ağustos gecesi, saat 03.02'],
  [74.8, 81.3, '1999', 'İzmit, 7,6 büyüklüğünde'],
  [81.6, 88.1, '1999', 'En çok Kocaeli, Sakarya, Yalova ve İstanbul etkilendi.'],
  [
    88.1,
    95,
    '*',
    'can kaybı, 1999. 23.781 yaralı.',
    "Yaralı sayısı kesin değil: AFAD 23.781, başka kaynaklar 48.901'e kadar veriyor.",
  ],
  [99.8, 103, '2023', 'Bu kez Doğu Anadolu Fayı kırıldı.'],
  [103, 112, '2023', "Pazarcık, 7,7 büyüklüğünde. Kırık Adıyaman'a ve Hatay'a uzandı."],
  [112.3, 119.4, '2023', 'Dokuz saat sonra Elbistan, 7,6 büyüklüğünde'],
  [119.6, 126.9, '2023', 'Kahramanmaraş, Hatay, Adıyaman, Gaziantep ve Malatya başta, 11 il ağır yıkım yaşadı.'],
  [126.9, 134.4, '*', 'can kaybı, 2023. 107.213 yaralı.', 'AFAD, Şubat 2024. Yalnız Türkiye.'],
  [137, 141.4, '', 'Kuzeydeki zincirde ise hâlâ kırılmayı bekleyen bir halka var:'],
  [141.4, 146.4, '', "İstanbul'un güneyinde, Marmara Denizi'nin altından geçen fay."],
  [146.7, 154.8, '', "Burada son büyük deprem 1766'da oldu. 260 yıldır gerilim birikiyor."],
  [155.3, 162, '', 'Ne zaman kırılacağını kimse bilmiyor. Ama o güne hazırlanmak bizim elimizde.'],
];
