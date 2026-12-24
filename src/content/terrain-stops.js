// Places where a fault shaped the land, in the order of the tour: along each fault from one end to the other.
// view: longitude, latitude, distance, tilt, heading. sight: what to look for.

const NORTH = 'Kuzey Anadolu Fayı',
  EAST = 'Doğu Anadolu Fayı',
  OTHER = 'Öteki faylar';

export const TERRAIN_STOPS = [
  {
    name: 'İstanbul',
    sight: 'Denizin altı',
    fault: NORTH,
    view: [28.95, 40.95, 1.05, 0.98, 0.1],
    text: "Ana fay kentin güneyinde, Marmara'nın altından geçiyor. Bu parça 1766'dan beri sessiz.",
  },
  {
    name: 'İzmit',
    sight: 'Körfez ve göl',
    fault: NORTH,
    view: [29.95, 40.71, 0.9, 1, 0.12],
    text: 'Körfez ile Sapanca Gölü fay boyunca diziliyor.',
  },
  {
    name: 'Gerede',
    sight: 'Uzun vadiler',
    fault: NORTH,
    view: [32, 40.76, 1.15, 0.98, 0.1],
    text: "Fay, Bolu'dan Gerede'ye ve doğusuna uzanan vadileri izliyor. 1944'te burada 180 kilometrelik bir kırık oluştu.",
  },
  {
    name: 'Erzincan',
    sight: 'Çöküntü ovası',
    fault: NORTH,
    view: [39.52, 39.84, 0.7, 0.8, 0.2],
    text: 'Ova, fayın açtığı bir çöküntü.',
  },
  {
    name: 'Yedisu',
    sight: 'Sessiz bölüm',
    fault: NORTH,
    view: [40.5, 39.42, 1.05, 0.98, 0.12],
    text: "Erzincan ile Karlıova arasındaki bu bölüm 1784'ten beri kırılmadı. 1939'da başlayan zincirin dışında kaldı.",
  },
  {
    name: 'Elazığ',
    sight: 'Hazar Gölü',
    fault: EAST,
    view: [39.2, 38.45, 0.85, 0.95, 0.2],
    text: 'Hazar Gölü fayın üstündeki bir çöküntüde.',
  },
  {
    name: 'Maraş',
    sight: '2023 kırığı',
    fault: EAST,
    view: [36.95, 37.4, 1.1, 0.95, 0.2],
    text: "2023'teki ilk kırılma bu bölgede, Narlı yakınında başladı.",
  },
  {
    name: 'Hatay',
    sight: 'Uzun çukur',
    fault: EAST,
    view: [36.35, 36.45, 1.05, 0.95, 0.15],
    text: "Amanos Dağları'nın eteğindeki uzun çukur fay boyunca uzanıyor.",
  },
  {
    name: 'Van',
    sight: 'Gizli fay',
    fault: OTHER,
    view: [43.4, 38.72, 1, 0.92, 0.12],
    text: "2011'de kırılan fay gölün doğusunda. Kayma yüzeye çıkmadı.",
  },
  {
    name: 'Tuz Gölü',
    sight: 'Düz kıyı',
    fault: OTHER,
    view: [33.75, 38.68, 1.5, 0.95, -0.35],
    text: 'Gölün doğusunu düz bir fay sınırlıyor. İncelenen bir bölümünde büyük depremlerin arası on bin yılı buluyor. Bu, tehlike olmadığı anlamına gelmez.',
  },
  {
    name: 'Denizli',
    sight: 'Pamukkale',
    fault: OTHER,
    view: [29.12, 37.88, 0.95, 0.98, 0.15],
    text: "Pamukkale'nin travertenleri ve Hierapolis, ovanın kenarındaki fayın üzerinde. Antik kent MS 60'taki depremde ağır hasar gördü.",
  },
  {
    name: 'İzmir',
    sight: 'Körfez',
    fault: OTHER,
    view: [27.12, 38.36, 0.8, 0.95, 0.1],
    text: 'Körfezin ucundaki yumuşak zemin, uzaktaki depremin sarsıntısını da büyütür.',
  },
];
