// The earthquakes of the map: rupture, camera, text and losses. UI text is Turkish.

const SINGLE_POINT_NOTE = 'İl dağılımı bulunamadı, ışıklar tek noktada.';

/*
 * One record per earthquake, in order of time.
 *   epicentre        [longitude, latitude]
 *   view             [longitude, latitude, distance] of the camera
 *   terrainView      [longitude, latitude, distance, tilt, heading] of the terrain close-up
 *   story            three steps: before the rupture, while it grows, afterwards
 *   magnitudeText    as shown on the card, magnitude is derived from it below
 *   blind            the rupture did not break the surface
 *   topDepth, bottomDepth, dip   rupture plane: km, km, horizontal km per km of depth
 *   catalogDate      day of the main shock, finds the aftershocks in the catalogue
 *   hasFollowUp, isFollowUp      the two earthquakes of 6 February 2023
 *   losses.buildings [label, count], losses.provinces [name, longitude, latitude, deaths]
 */
export const EARTHQUAKES = [
  {
    id: '1939',
    terrainView: [39.42, 39.85, 0.8, 0.74, 0.2],
    year: 1939,
    name: 'Erzincan',
    magnitudeText: '7,9',
    epicentre: [39.5, 39.8],
    date: '27 Aralık 1939',
    story: [
      'Gece saat 01.57. Erzincan karın ve soğuğun altında uykudaydı.',
      "Fay kentin yakınında kırılmaya başladı. Kırık batıya, Amasya'ya doğru 360 kilometre ilerledi.",
      'Kent o kadar ağır yıkıldı ki biraz daha kuzeyde yeniden kuruldu. Altmış yıl sürecek zincir burada başladı.',
    ],
    view: [37.6, 39.9, 6.4],
    losses: {
      deaths: 32968,
      injured: 100000,
      buildings: [['Yıkılan bina', 116720]],
      provinces: [
        ['Erzincan', 39.49, 39.74, 15470],
        ['Sivas', 37.02, 39.75, 7583],
        ['Tokat', 36.55, 40.31, 6826],
        ['Giresun', 38.39, 40.91, 1439],
        ['Amasya', 35.83, 40.65, 660],
        ['Ordu', 37.88, 40.98, 463],
        ['Gümüşhane', 39.48, 40.46, 233],
      ],
      note: 'Yaralı sayısı kesin değil, AFAD "en az 100.000" diyor. İl dağılımı 32.741 kişilik bir dökümden.',
    },
  },
  {
    id: '1942',
    year: 1942,
    name: 'Niksar ve Erbaa',
    shortName: 'Niksar',
    magnitudeText: '7,0',
    epicentre: [37.2, 40.55],
    date: '20 Aralık 1942',
    story: [
      'Öğleden sonra, saat 16.03. Üç yıl sonra sıra, 1939 kırığının batı ucuna komşu kısa parçaya geldi.',
      'Bu kez yaklaşık 50 kilometre kırıldı.',
      'Erbaa neredeyse bütünüyle yıkıldı. Ardından çıkan yangınlar kasabayı sardı.',
    ],
    view: [36.8, 40.4, 3.9],
    losses: {
      deaths: 3000,
      injured: 6300,
      buildings: [['Hasarlı bina', 32000]],
      provinces: [['Erbaa', 36.57, 40.67, 3000]],
      note: 'AFAD sayısı. 25 Aralık 1942 tarihli arşiv belgesinde 493 ölü ve 773 yaralı yazıyor. ' + SINGLE_POINT_NOTE,
    },
  },
  {
    id: '1943',
    year: 1943,
    name: 'Tosya ve Ladik',
    shortName: 'Ladik',
    magnitudeText: '7,2',
    epicentre: [33.3, 40.95],
    date: '27 Kasım 1943',
    story: [
      'Gece saat 01.20. Zincir, bir yıl geçmeden batıya doğru uzun bir adım attı.',
      "Kırık batı ucunda başladı ve doğuya, 1942'nin kırdığı parçaya doğru 280 kilometre ilerledi.",
      "1939'dan sonra zincirin en uzun kırığı buydu. En çok kaybı Samsun ve Kastamonu verdi.",
    ],
    view: [34.7, 40.6, 5.6],
    losses: {
      deaths: 4016,
      injured: 4471,
      buildings: [['Yıkılan ev', 23785]],
      provinces: [
        ['Samsun', 36.33, 41.29, 1276],
        ['Kastamonu', 33.78, 41.38, 1071],
        ['Çorum', 34.95, 40.55, 650],
        ['Tokat', 36.55, 40.31, 507],
        ['Amasya', 35.83, 40.65, 331],
        ['Çankırı', 33.62, 40.6, 181],
      ],
      note: "13 Aralık 1943'te Meclis'te açıklanan sayılar. AFAD tablosunda can kaybı 2.824.",
    },
  },
  {
    id: '1944',
    year: 1944,
    name: 'Bolu ve Gerede',
    shortName: 'Gerede',
    magnitudeText: '7,3',
    epicentre: [33.1, 40.93],
    date: '1 Şubat 1944',
    story: [
      'Sabah saat 06.21. Önceki depremin üzerinden yalnız iki ay geçmişti.',
      "Kırık, 1943'ün başladığı yerden batıya geçti. Gerede ve Bolu boyunca 180 kilometre ilerledi.",
      "Can kaybının yarıdan fazlası Bolu'daydı. Zincir artık Marmara'ya yaklaşıyordu.",
    ],
    view: [31.9, 40.4, 4.7],
    losses: {
      deaths: 3959,
      injured: 7000,
      buildings: [['Yıkık veya ağır hasarlı bina', 20865]],
      provinces: [
        ['Bolu', 31.61, 40.74, 2501],
        ['Çankırı', 33.62, 40.6, 1314],
        ['Zonguldak', 31.79, 41.45, 330],
        ['Ankara', 32.85, 39.92, 125],
      ],
      note: "Toplam AFAD'ın. İl dağılımı 4.270 kişilik bir dökümden, aynı dökümde 2.725 yaralı var.",
    },
  },
  {
    id: '1957',
    terrainView: [31.08, 40.62, 0.72, 1.02, -0.2],
    year: 1957,
    name: 'Abant',
    magnitudeText: '7,1',
    epicentre: [31.1, 40.57],
    date: '26 Mayıs 1957',
    story: [
      'Sabah saat 08.33. On üç yıldır sessiz olan zincir yeniden hareket etti.',
      'Abant Gölü çevresinde kısa bir parça kırıldı.',
      'Can kaybı öncekilere göre çok daha azdı, ama 5 binden fazla bina hasar gördü.',
    ],
    view: [30.9, 40.3, 3.7],
    losses: {
      deaths: 52,
      injured: 101,
      buildings: [['Hasarlı bina', 5200]],
      provinces: [['Abant', 31.1, 40.6, 52]],
      note: SINGLE_POINT_NOTE,
    },
  },
  {
    id: '1967',
    terrainView: [30.72, 40.63, 0.72, 1.02, 0.2],
    year: 1967,
    name: 'Mudurnu Vadisi',
    shortName: 'Mudurnu',
    magnitudeText: '7,1',
    epicentre: [30.7, 40.6],
    date: '22 Temmuz 1967',
    story: [
      "Akşam saat 18.57. Sıra Mudurnu Vadisi'ndeydi.",
      'Fay vadi boyunca, Sakarya yönünde kırıldı.',
      "Yıkım Adapazarı'na da ulaştı. Zincirin batısında artık İzmit vardı, orası 32 yıl daha sessiz kalacaktı.",
    ],
    view: [30.5, 40.3, 3.7],
    losses: {
      deaths: 89,
      injured: 0,
      buildings: [['Hasarlı bina', 7116]],
      provinces: [['Mudurnu', 30.8, 40.62, 89]],
      note:
        'Bazı kaynaklarda 86. Yaralı sayısı kaynaklarda 332 ile 400 üstü arasında. Büyüklüğü 6,8 veren kaynaklar da var. ' +
        SINGLE_POINT_NOTE,
    },
  },
  {
    id: '1992',
    terrainView: [39.52, 39.84, 0.64, 0.74, 0.2],
    year: 1992,
    name: 'Erzincan',
    magnitudeText: '6,6',
    blind: 1,
    topDepth: 3,
    epicentre: [39.6, 39.71],
    date: '13 Mart 1992',
    catalogDate: '1992-03-13',
    story: [
      'Akşam saat 19.18. Erzincan, 53 yıl sonra aynı fayla yeniden sarsıldı.',
      '1939 kırığının doğu ucu bir kez daha kaydı. Kırık derinde kaldı, yüzeyde belirgin bir iz bırakmadı.',
      "1939'dan sonra kurulan yeni kent merkezi, depremin merkezine 8 kilometreden yakındı.",
    ],
    view: [39.4, 39.45, 3.6],
    losses: {
      deaths: 653,
      injured: 3850,
      buildings: [
        ['Yıkık veya onarılamaz konut ve işyeri', 7007],
        ['Orta hasarlı', 9227],
        ['Az hasarlı', 15042],
      ],
      provinces: [['Erzincan', 39.49, 39.74, 653]],
      note: 'Can kaybı kaynaklarda 498 ile 677 arasında. ' + SINGLE_POINT_NOTE,
    },
  },
  {
    id: '1999a',
    terrainView: [29.95, 40.71, 0.9, 1.0, 0.12],
    year: 1999,
    name: 'İzmit',
    magnitudeText: '7,6',
    epicentre: [29.86, 40.75],
    date: '17 Ağustos 1999',
    catalogDate: '1999-08-17',
    story: [
      "Gece saat 03.02. İzmit Körfezi'nin çevresi uykudaydı.",
      "Kırık iki yöne birden açıldı ve 145 kilometreyi buldu. Batıda Hersek yakınında, Marmara'nın kıyısında durdu.",
      "Yıkım Kocaeli'den Sakarya'ya, Yalova'ya ve İstanbul'a uzandı.",
    ],
    view: [29.9, 40.3, 4.3],
    losses: {
      deaths: 17480,
      injured: 23781,
      buildings: [
        ['Yıkık veya ağır hasarlı konut ve işyeri', 112735],
        ['Orta hasarlı', 124131],
        ['Az hasarlı', 128042],
      ],
      provinces: [
        ['Kocaeli', 29.93, 40.76, 9477],
        ['Sakarya', 30.4, 40.76, 3891],
        ['Yalova', 29.27, 40.64, 2504],
        ['İstanbul', 28.95, 41.01, 981],
        ['Bolu', 31.61, 40.74, 270],
        ['Bursa', 29.06, 40.2, 268],
        ['Eskişehir', 30.52, 39.78, 86],
      ],
      note: "Meclis raporunda can kaybı 18.373. Yaralı sayısı AFAD'ın; başka kaynaklar 48.901'e kadar veriyor.",
    },
  },
  {
    id: '1999b',
    terrainView: [31.2, 40.78, 0.72, 1.0, -0.2],
    year: 1999,
    name: 'Düzce',
    magnitudeText: '7,1',
    epicentre: [31.2, 40.76],
    date: '12 Kasım 1999',
    catalogDate: '1999-11-12',
    story: [
      'Akşam saat 18.57. Bölge, 87 gün önceki depremin yaralarını sarıyordu.',
      'Kırık, İzmit kırığının doğu ucundan başladı ve yaklaşık 40 kilometre ilerledi.',
      "En ağır yıkım Düzce ve Kaynaşlı'daydı. 1939'da başlayan zincirin son büyük halkası bu oldu.",
    ],
    view: [31, 40.4, 3.7],
    losses: {
      deaths: 845,
      injured: 4948,
      buildings: [
        ['Yıkık veya ağır hasarlı konut', 12939],
        ['Yıkık veya ağır hasarlı işyeri', 2450],
      ],
      provinces: [['Düzce', 31.16, 40.84, 845]],
      note: 'Can kaybı kaynaklarda 710 ile 894 arasında. ' + SINGLE_POINT_NOTE,
    },
  },
  {
    id: '2011',
    terrainView: [43.4, 38.72, 1.0, 0.92, 0.12],
    year: 2011,
    name: 'Van',
    magnitudeText: '7,1',
    blind: 1,
    topDepth: 9,
    bottomDepth: 25,
    dip: 0.93,
    epicentre: [43.5, 38.7],
    date: '23 Ekim 2011',
    catalogDate: '2011-10-23',
    story: [
      'Pazar günü, saat 13.41. Bu deprem iki büyük fayın dışında oldu.',
      'Kuzeydeki blok güneydekinin üzerine bindi. Asıl kayma 8 kilometreden derinde kaldı, yüzeye çıkmadı.',
      "En ağır kayıp Erciş'teydi. On yedi gün sonra ikinci bir deprem 40 kişinin daha canını aldı.",
    ],
    view: [43.2, 38.6, 2.7],
    losses: {
      deaths: 604,
      injured: 4152,
      buildings: [
        ['Çöken bina', 2262],
        ['Oturulamaz durumda bina', 6017],
        ['Hasarlı, oturulabilir bina', 5215],
      ],
      provinces: [['Erciş', 43.36, 39.03, 604]],
      note: "En çok can kaybı Erciş'te. İlçe sayıları kaynaklarda çeliştiği için bütün ışıklar orada. 9 Kasım'daki ikinci depremde 40 kişi daha hayatını kaybetti.",
    },
  },
  {
    id: '2020a',
    terrainView: [39.0, 38.36, 0.85, 0.95, 0.2],
    year: 2020,
    name: 'Elazığ, Sivrice',
    shortName: 'Elazığ',
    magnitudeText: '6,8',
    blind: 1,
    topDepth: 4,
    epicentre: [39.06, 38.36],
    date: '24 Ocak 2020',
    catalogDate: '2020-01-24',
    story: [
      "Akşam saat 20.55. Doğu Anadolu Fayı'nın bu parçası 1875'ten beri sessizdi.",
      'Yaklaşık 40 kilometre kırıldı, ama yüzeyde sürekli bir kırık görülmedi.',
      "En çok kayıp Elazığ'daydı. Üç yıl sonra aynı fayın güneybatısı kırılacaktı.",
    ],
    view: [38.7, 38.05, 3.8],
    losses: {
      deaths: 41,
      injured: 1631,
      buildings: [
        ['Yıkılan bina', 633],
        ['Ağır hasarlı veya acil yıkılacak', 11312],
        ['Orta hasarlı', 2161],
      ],
      provinces: [
        ['Elazığ', 39.22, 38.67, 37],
        ['Malatya', 38.32, 38.35, 4],
      ],
      note: 'Bina sayıları Elazığ ve Malatya tespitlerinin toplamı.',
    },
  },
  {
    id: '2020b',
    terrainView: [26.95, 38.05, 1.2, 0.88, 0.12],
    year: 2020,
    name: 'İzmir, Sisam açıkları',
    shortName: 'İzmir',
    magnitudeText: '6,6',
    blind: 1,
    stationCity: 'İzmir',
    topDepth: 1,
    bottomDepth: 15,
    dip: 1.15,
    epicentre: [26.79, 37.86],
    date: '30 Ekim 2020',
    catalogDate: '2020-10-30',
    story: [
      "Öğleden sonra, saat 14.51. Kırılan fay bu kez karada değil, Sisam Adası'nın kuzeyinde, denizin altındaydı.",
      'Deniz tabanı çöktü. Oluşan küçük tsunami kıyıda tekneleri ve araçları sürükledi.',
      "En ağır yıkım ise 70 kilometre uzaktaki Bayraklı'da oldu. Oradaki yumuşak zemin sarsıntıyı büyüttü.",
    ],
    view: [26.75, 37.95, 3.8],
    losses: {
      deaths: 117,
      injured: 1034,
      buildings: [
        ['Ağır hasarlı bina', 679],
        ['Orta hasarlı bina', 789],
      ],
      provinces: [['Bayraklı', 27.17, 38.46, 117]],
      note: "Sayılar Türkiye için. Sisam'da iki kişi daha hayatını kaybetti. AFAD büyüklüğü 6,6 açıkladı.",
    },
  },
  {
    id: '2023a',
    terrainView: [36.95, 37.32, 1.2, 0.95, 0.2],
    year: 2023,
    name: 'Pazarcık',
    magnitudeText: '7,7',
    epicentre: [36.99, 37.445],
    date: '6 Şubat 2023',
    hasFollowUp: 1,
    story: [
      'Gece saat 04.17. Bölge uykudaydı.',
      "Kırık küçük bir yan fayda başladı, sonra Doğu Anadolu Fayı'na geçti. İki yöne toplam 300 kilometreden uzun yayıldı.",
      'Dokuz saat sonra aynı bölge bir kez daha sarsılacaktı.',
    ],
    view: [36.7, 36.9, 5.6],
  },
  {
    id: '2023b',
    terrainView: [36.62, 37.05, 1.5, 0.85, 0.12],
    year: 2023,
    name: 'Pazarcık ve Elbistan',
    magnitudeText: '7,7 ve 7,6',
    epicentre: [37.196, 38],
    date: '6 Şubat 2023',
    catalogDate: '2023-02-06',
    isFollowUp: 1,
    story: [
      'Aynı gün, saat 13.24. Enkazda arama sürerken yer yeniden sarsıldı.',
      'Bu kez kuzeydeki Çardak fayı kırıldı.',
      'İki deprem birlikte 11 ilde ağır yıkıma yol açtı.',
    ],
    view: [36.7, 37.1, 5.8],
    losses: {
      deaths: 53537,
      injured: 107213,
      buildings: [
        ['Yıkılan bina', 38901],
        ['Ağır hasarlı bina', 200250],
      ],
      provinces: [
        ['Hatay', 36.2, 36.25, 21910],
        ['Kahramanmaraş', 36.93, 37.58, 12622],
        ['Adıyaman', 38.28, 37.76, 8387],
        ['Gaziantep', 37.2, 37.06, 3897],
        ['Malatya', 38.32, 38.35, 1393],
        ['Osmaniye', 36.25, 37.07, 993],
        ['Adana', 35.33, 36.99, 454],
        ['Diyarbakır', 40.22, 37.91, 414],
      ],
      note: "İki depremin Türkiye toplamı. Suriye'de 8.476 kişi daha hayatını kaybetti. İl sayıları daha eski bir sayımdan.",
    },
  },
];

/* Close-up view. slip: largest measured slip (m), distance: to the hypocentre (km), direction: 1 right-lateral, -1 left-lateral */
export const CLOSEUPS = {
  1939: { slip: 7.5, distance: 60, direction: 1 },
  1944: { slip: 3.5, distance: 50, direction: 1 },
  '1999a': { slip: 5, distance: 42, direction: 1 },
  '2023a': { slip: 7.5, distance: 35, direction: -1 },
  '2023b': { slip: 8.7, distance: 24, direction: -1 },
};

export const CLOSEUP_NAMES = { 1939: '1939', 1944: '1944', '1999a': 'İzmit', '2023a': 'Pazarcık', '2023b': 'Elbistan' };

for (const quake of EARTHQUAKES) quake.magnitude = +(quake.isFollowUp ? '7.6' : quake.magnitudeText.replace(',', '.'));

export const TOTAL_DEATHS = EARTHQUAKES.reduce((sum, quake) => sum + (quake.losses?.deaths || 0), 0);
