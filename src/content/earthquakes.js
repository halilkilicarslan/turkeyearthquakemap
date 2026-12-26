// The earthquakes of the map: rupture, camera, text and losses. UI text is Turkish.

import { englishDate, isEnglish } from '../language.js';
import { ENGLISH_BUILDINGS, ENGLISH_EARTHQUAKES } from './en/earthquakes.js';
import { POINT_EARTHQUAKES } from './point-earthquakes.js';

const SINGLE_POINT_NOTE = 'İl dağılımı bulunamadı, ışıklar tek noktada.';

/*
 * One record per earthquake, in order of time.
 *   epicentre        [longitude, latitude]
 *   view             [longitude, latitude, distance] of the camera
 *   terrainView      [longitude, latitude, distance, tilt, heading] of the terrain close-up
 *   story            three steps: before the rupture, while it grows, afterwards. The narrator reads the same words.
 *   voice            start and duration of each step in the recording, seconds
 *   magnitudeText    as shown on the card, magnitude is derived from it below
 *   ruptureKm        published length of the rupture, the line on the map can be a few km off
 *   blind            the rupture did not break the surface
 *   topDepth, bottomDepth, dip   rupture plane: km, km, horizontal km per km of depth
 *   catalogDate      day of the main shock, finds the aftershocks in the catalogue
 *   hasFollowUp, isFollowUp      the two earthquakes of 6 February 2023
 *   losses.buildings [label, count], losses.provinces [name, longitude, latitude, deaths]
 */
const DETAILED_EARTHQUAKES = [
  {
    id: '1939',
    terrainView: [39.42, 39.85, 0.8, 0.74, 0.2],
    year: 1939,
    name: 'Erzincan',
    magnitudeText: '7,9',
    epicentre: [39.5, 39.8],
    ruptureKm: 360,
    date: '27 Aralık 1939',
    slip: 7.5, // largest measured slip in m
    story: [
      "Gece saat 01.57'ydi. Erzincan, karın ve soğuğun altında uykudaydı.",
      "Fay kentin yakınında kırılmaya başladı, kırık batıya, Amasya'ya doğru 360 kilometre ilerledi.",
      '7,9 büyüklüğündeki depremde kent o kadar ağır yıkıldı ki biraz daha kuzeyde yeniden kuruldu. 32.968 kişi hayatını kaybetti, yaklaşık 100 bin kişi yaralandı. Altmış yıl sürecek bir deprem zinciri burada başlamıştı.',
    ],
    voice: [
      [0.1, 5.66],
      [6.16, 7.02],
      [13.58, 16.4],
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
    ruptureKm: 50,
    date: '20 Aralık 1942',
    story: [
      'Üç yıl sonra sıra, 1939 kırığının batısındaki kısa parçaya geldi.',
      "Öğleden sonra saat 16.03'te, 7,0 büyüklüğündeki depremle Niksar ve Erbaa çevresinde yaklaşık 50 kilometre kırıldı.",
      "Erbaa neredeyse bütünüyle yıkıldı, ardından çıkan yangınlar kasabayı sardı. AFAD'a göre 3.000 kişi hayatını kaybetti, 6.300 kişi yaralandı.",
    ],
    voice: [
      [0.1, 4.63],
      [5.13, 7.94],
      [13.47, 9.67],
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
    ruptureKm: 280,
    date: '27 Kasım 1943',
    story: [
      "Aradan bir yıl bile geçmemişti. Gece saat 01.20'de, 7,2 büyüklüğündeki depremle zincirin 1939'dan sonraki en uzun kırığı oluştu.",
      "Kırık batı ucunda başladı ve doğuya, 1942'de kırılan parçaya doğru 280 kilometre ilerledi.",
      '4.016 kişi hayatını kaybetti, 4.471 kişi yaralandı. En çok kaybı Samsun ve Kastamonu verdi.',
    ],
    voice: [
      [0.1, 9.97],
      [10.47, 6.75],
      [17.62, 7.64],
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
    ruptureKm: 180,
    date: '1 Şubat 1944',
    slip: 3.5,
    story: [
      "Bu kez yalnız iki ay geçmişti. Sabah saat 06.21'de fay, 1943 kırığının başladığı yerden batıya doğru kırıldı.",
      '7,3 büyüklüğündeki depremde kırık, Gerede ve Bolu boyunca 180 kilometre ilerledi.',
      "3.959 kişi hayatını kaybetti, yaklaşık 7.000 kişi yaralandı. Kayıpların yarıdan fazlası Bolu'daydı. Zincir artık Marmara'ya yaklaşıyordu.",
    ],
    voice: [
      [0.1, 8.58],
      [9.08, 5.61],
      [15.09, 10.1],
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
    ruptureKm: 40,
    date: '26 Mayıs 1957',
    story: [
      'Zincir on üç yıl sessiz kaldı.',
      "Sonra 26 Mayıs sabahı, saat 08.33'te, Abant Gölü çevresinde kısa bir parça kırıldı.",
      '7,1 büyüklüğündeki depremde 52 kişi hayatını kaybetti, 101 kişi yaralandı. Can kaybı öncekilerden çok daha azdı, ama 5 binden fazla bina hasar gördü.',
    ],
    voice: [
      [0.1, 1.78],
      [2.28, 6.02],
      [8.7, 11.77],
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
    ruptureKm: 80,
    date: '22 Temmuz 1967',
    story: [
      "On yıl sonra sıra Mudurnu Vadisi'ndeydi.",
      "22 Temmuz akşamı, saat 18.57'de, fay vadi boyunca Sakarya yönünde kırıldı.",
      "7,1 büyüklüğündeki depremin yıkımı Adapazarı'na da ulaştı, 89 kişi hayatını kaybetti. Zincirin batısında artık İzmit vardı. Orası 32 yıl daha sessiz kalacaktı.",
    ],
    voice: [
      [0.1, 2.52],
      [3.02, 5.93],
      [9.35, 12.06],
    ],
    view: [30.5, 40.3, 3.7],
    losses: {
      deaths: 89,
      injured: 0,
      buildings: [['Hasarlı bina', 7116]],
      provinces: [['Mudurnu', 30.8, 40.62, 89]],
      note:
        "Bazı kaynaklarda 86. Yaralı sayısı kaynaklarda 332 ile 400 üstü arasında. 7,1 büyüklüğü Kandilli'nin 1939-1999 sayfasından, AFAD 6,8 veriyor. " +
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
      'Erzincan, 53 yıl sonra aynı fayla yeniden sarsıldı.',
      "13 Mart akşamı, saat 19.18'de, 1939 kırığının doğu ucu bir kez daha kaydı. Kırık derinde kaldı, yüzeyde belirgin bir iz bırakmadı.",
      "Ama depremin merkezi, 1939'dan sonra kurulan yeni kentin merkezine 8 kilometreden yakındı. 6,6 büyüklüğündeki depremde 653 kişi hayatını kaybetti, 3.850 kişi yaralandı.",
    ],
    voice: [
      [0.1, 3.8],
      [4.3, 10.28],
      [14.98, 14.05],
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
    ruptureKm: 145,
    date: '17 Ağustos 1999',
    slip: 5,
    catalogDate: '1999-08-17',
    story: [
      "17 Ağustos gecesi, saat 03.02'de, İzmit Körfezi'nin çevresi uykudaydı.",
      "Fay iki yöne birden kırıldı. Kırık 145 kilometreyi buldu, batıda Hersek yakınında, Marmara'nın kıyısında durdu.",
      "7,6 büyüklüğündeki depremin yıkımı Kocaeli, Sakarya, Yalova ve İstanbul'a uzandı. 17.480 kişi hayatını kaybetti, yaklaşık 24 bin kişi yaralandı.",
    ],
    voice: [
      [0.1, 5.53],
      [6.03, 8.48],
      [14.91, 13.49],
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
    ruptureKm: 40,
    date: '12 Kasım 1999',
    catalogDate: '1999-11-12',
    story: [
      'Bölge, 87 gün önceki depremin yaralarını sarıyordu.',
      "12 Kasım akşamı, saat 18.57'de, fay İzmit kırığının bittiği yerden doğuya doğru yaklaşık 40 kilometre daha kırıldı.",
      "7,1 büyüklüğündeki depremde en ağır yıkım Düzce ve Kaynaşlı'daydı. 845 kişi hayatını kaybetti, 4.948 kişi yaralandı. 1939'da başlayan zincirin son büyük halkası bu oldu.",
    ],
    voice: [
      [0.1, 3.36],
      [3.86, 8.71],
      [12.97, 15.5],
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
      note: 'Kaynaklarda toplam can kaybı 763 ile 894 arasında. 710, yalnız Düzce ilinin sayısı. ' + SINGLE_POINT_NOTE,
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
      'Bu deprem iki büyük fayın dışında oldu.',
      "Bir pazar günü, saat 13.41'de, Van Gölü'nün doğusunda kuzeydeki blok güneydekinin üzerine bindi. Asıl kayma 8 kilometreden derinde kaldı, yüzeye çıkmadı.",
      "7,1 büyüklüğündeki depremde 604 kişi hayatını kaybetti, 4.152 kişi yaralandı. En ağır kayıp Erciş'teydi. On yedi gün sonra ikinci bir deprem 40 can daha aldı.",
    ],
    voice: [
      [0.1, 2.33],
      [2.83, 11.59],
      [14.82, 13.07],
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
    ruptureKm: 40,
    date: '24 Ocak 2020',
    catalogDate: '2020-01-24',
    story: [
      "Doğu Anadolu Fayı'nın bu parçası 1875'ten beri sessizdi.",
      "24 Ocak akşamı, saat 20.55'te, Sivrice yakınında yaklaşık 40 kilometre kırıldı, ama yüzeyde sürekli bir kırık görülmedi.",
      '6,8 büyüklüğündeki depremde 41 kişi hayatını kaybetti, 1.631 kişi yaralandı. Üç yıl sonra aynı fayın güneybatısı kırılacaktı.',
    ],
    voice: [
      [0.1, 4.07],
      [4.57, 8.51],
      [13.48, 10.22],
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
      "Kırılan fay bu kez karada değil, Sisam Adası'nın kuzeyinde, denizin altındaydı.",
      "30 Ekim günü, saat 14.51'de deniz tabanının bir bölümü çöktü. Oluşan küçük tsunami kıyıda tekneleri ve araçları sürükledi.",
      "En ağır yıkım ise 70 kilometre uzaktaki Bayraklı'da oldu, çünkü oradaki yumuşak zemin sarsıntıyı büyüttü. 6,6 büyüklüğündeki depremde Türkiye'de 117 kişi hayatını kaybetti, 1.034 kişi yaralandı.",
    ],
    voice: [
      [0.1, 6.08],
      [6.58, 9.97],
      [16.95, 15.78],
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
    ruptureKm: 310,
    date: '6 Şubat 2023',
    slip: 7.5,
    hasFollowUp: 1,
    story: [
      "6 Şubat gecesi, saat 04.17'de bölge uykudaydı.",
      "7,7 büyüklüğündeki deprem küçük bir yan fayda başladı, sonra Doğu Anadolu Fayı'na geçti. Kırık iki yöne yayıldı, toplam uzunluğu 300 kilometreyi aştı.",
      'Dokuz saat sonra aynı bölge bir kez daha sarsılacaktı.',
    ],
    voice: [
      [0.1, 4.23],
      [4.73, 11.33],
      [16.46, 3.66],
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
    ruptureKm: 140,
    date: '6 Şubat 2023',
    slip: 8.7,
    catalogDate: '2023-02-06',
    isFollowUp: 1,
    story: [
      "Saat 13.24'te, enkazda arama sürerken yer yeniden sarsıldı.",
      "Bu kez kuzeydeki Çardak fayı kırıldı, büyüklüğü 7,6'ydı.",
      "İki deprem birlikte 11 ilde ağır yıkıma yol açtı. Türkiye'de 53.537 kişi hayatını kaybetti, 107 binden fazla kişi yaralandı.",
    ],
    voice: [
      [0.1, 5.11],
      [5.61, 4.67],
      [10.68, 10.88],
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

const MONTHS = 'Ocak Şubat Mart Nisan Mayıs Haziran Temmuz Ağustos Eylül Ekim Kasım Aralık'.split(' ');

/** Year with the day as a fraction. */
const timeOf = ({ date }) => {
  const [day, month, year] = date.split(' ');
  return +year + (MONTHS.indexOf(month) + (day - 1) / 31) / 12;
};

/** The same earthquake with its English texts. The voice belongs to the Turkish ones. */
export function toEnglish(quake) {
  const { name = quake.name, story, note, voice } = ENGLISH_EARTHQUAKES[quake.id];
  return {
    ...quake,
    name,
    story,
    voice,
    date: englishDate(quake.date),
    magnitudeText: quake.magnitudeText.replaceAll(',', '.').replace(' ve ', ' and '),
    losses: quake.losses && {
      ...quake.losses,
      note,
      buildings: quake.losses.buildings.map(([label, count]) => [ENGLISH_BUILDINGS[label], count]),
    },
  };
}

/** All earthquakes in order of time. pointOnly: no rupture data, only an epicentre. */
export const TURKISH_EARTHQUAKES = [
  ...DETAILED_EARTHQUAKES,
  ...POINT_EARTHQUAKES.map((quake) => ({
    ...quake,
    pointOnly: true,
    view: [...quake.epicentre, 3.6],
    catalogDate: quake.year >= 1990 ? quake.id : null,
    losses: {
      ...quake.losses,
      provinces: [[quake.shortName ?? quake.name, ...quake.epicentre, quake.losses.deaths]],
    },
  })),
]
  .map((quake) => ({ ...quake, time: timeOf(quake) }))
  .sort((a, b) => a.time - b.time);

/** In the language of the page. */
export const EARTHQUAKES = isEnglish ? TURKISH_EARTHQUAKES.map(toEnglish) : TURKISH_EARTHQUAKES;

/** Shown when all earthquakes are played in a row, the others would take half an hour. */
export const isMajor = (quake) => !quake.pointOnly || quake.losses.deaths >= 500;

for (const quake of EARTHQUAKES) quake.magnitude = +(quake.isFollowUp ? '7.6' : quake.magnitudeText.replace(',', '.'));

export const TOTAL_DEATHS = EARTHQUAKES.reduce((sum, quake) => sum + (quake.losses?.deaths || 0), 0);

/**
 * The sum of the lowest and of the highest number that a source gives for each earthquake, in thousands. Only numbers
 * for Türkiye count, and the number of the card always does. A data test compares it with dataset/.
 */
export const TOTAL_DEATHS_RANGE = [129_000, 153_000];
