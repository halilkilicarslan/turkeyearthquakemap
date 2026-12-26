// Places where a fault shaped the land, in the order of the tour: along each fault from one end to the other.
// view: longitude, latitude, distance, tilt, heading. sight: what to look for. link: its address on the map.

import { t as textOfPage } from '../language.js';

/** The stops in the language of t, the pages of the build need both. */
export const terrainStops = (t) => {
  const NORTH = t('Kuzey Anadolu Fayı', 'North Anatolian Fault'),
    EAST = t('Doğu Anadolu Fayı', 'East Anatolian Fault'),
    OTHER = t('Öteki faylar', 'Other faults');

  return [
    {
      link: 'arazi-istanbul',
      name: 'İstanbul',
      sight: t('Denizin altı', 'Below the sea'),
      fault: NORTH,
      view: [28.95, 40.95, 1.05, 0.98, 0.1],
      text: t(
        "Ana fay kentin güneyinde, Marmara'nın altından geçiyor. Bu parça 1766'dan beri sessiz.",
        'The main fault runs south of the city, below the Sea of Marmara. This section has been quiet since 1766.',
      ),
    },
    {
      link: 'arazi-izmit',
      name: 'İzmit',
      sight: t('Körfez ve göl', 'Bay and lake'),
      fault: NORTH,
      view: [29.95, 40.71, 0.9, 1, 0.12],
      text: t('Körfez ile Sapanca Gölü fay boyunca diziliyor.', 'The bay and Lake Sapanca line up along the fault.'),
    },
    {
      link: 'arazi-gerede',
      name: 'Gerede',
      sight: t('Uzun vadiler', 'Long valleys'),
      fault: NORTH,
      view: [32, 40.76, 1.15, 0.98, 0.1],
      text: t(
        "Fay, Bolu'dan Gerede'ye ve doğusuna uzanan vadileri izliyor. 1944'te burada 180 kilometrelik bir kırık oluştu.",
        'The fault follows the valleys from Bolu to Gerede and further east. In 1944 it broke here for 180 kilometres.',
      ),
    },
    {
      link: 'arazi-erzincan',
      name: 'Erzincan',
      sight: t('Çöküntü ovası', 'A sunken plain'),
      fault: NORTH,
      view: [39.52, 39.84, 0.7, 0.8, 0.2],
      text: t('Ova, fayın açtığı bir çöküntü.', 'The plain is a basin that the fault pulled open.'),
    },
    {
      link: 'arazi-yedisu',
      name: 'Yedisu',
      sight: t('Sessiz bölüm', 'The quiet section'),
      fault: NORTH,
      view: [40.5, 39.42, 1.05, 0.98, 0.12],
      text: t(
        "Erzincan ile Karlıova arasındaki bu bölüm 1784'ten beri kırılmadı. 1939'da başlayan zincirin dışında kaldı.",
        'This section between Erzincan and Karlıova has not broken since 1784. The chain that began in 1939 left it out.',
      ),
    },
    {
      link: 'arazi-elazig',
      name: 'Elazığ',
      sight: t('Hazar Gölü', 'Lake Hazar'),
      fault: EAST,
      view: [39.2, 38.45, 0.85, 0.95, 0.2],
      text: t('Hazar Gölü fayın üstündeki bir çöküntüde.', 'Lake Hazar lies in a basin on the fault.'),
    },
    {
      link: 'arazi-maras',
      name: 'Maraş',
      sight: t('2023 kırığı', 'Rupture of 2023'),
      fault: EAST,
      view: [36.95, 37.4, 1.1, 0.95, 0.2],
      text: t(
        "2023'teki ilk kırılma bu bölgede, Narlı yakınında başladı.",
        'The first rupture of 2023 began in this area, near Narlı.',
      ),
    },
    {
      link: 'arazi-hatay',
      name: 'Hatay',
      sight: t('Uzun çukur', 'A long trough'),
      fault: EAST,
      view: [36.35, 36.45, 1.05, 0.95, 0.15],
      text: t(
        "Amanos Dağları'nın eteğindeki uzun çukur fay boyunca uzanıyor.",
        'The long trough at the foot of the Amanos Mountains runs along the fault.',
      ),
    },
    {
      link: 'arazi-van',
      name: 'Van',
      sight: t('Gizli fay', 'A hidden fault'),
      fault: OTHER,
      view: [43.4, 38.72, 1, 0.92, 0.12],
      text: t(
        "2011'de kırılan fay gölün doğusunda. Kayma yüzeye çıkmadı.",
        'The fault that broke in 2011 is east of the lake. The slip did not reach the surface.',
      ),
    },
    {
      link: 'arazi-tuz-golu',
      name: t('Tuz Gölü', 'Lake Tuz'),
      sight: t('Düz kıyı', 'A straight shore'),
      fault: OTHER,
      view: [33.75, 38.68, 1.5, 0.95, -0.35],
      text: t(
        'Gölün doğusunu düz bir fay sınırlıyor. İncelenen bir bölümünde büyük depremlerin arası on bin yılı buluyor. Bu, tehlike olmadığı anlamına gelmez.',
        'A straight fault borders the lake in the east. In one section that was studied, up to ten thousand years pass between great earthquakes. That does not mean there is no hazard.',
      ),
    },
    {
      link: 'arazi-denizli',
      name: 'Denizli',
      sight: 'Pamukkale',
      fault: OTHER,
      view: [29.12, 37.88, 0.95, 0.98, 0.15],
      text: t(
        "Pamukkale'nin travertenleri ve Hierapolis, ovanın kenarındaki fayın üzerinde. Antik kent MS 60'taki depremde ağır hasar gördü.",
        'The travertines of Pamukkale and Hierapolis are on the fault at the edge of the plain. The earthquake of 60 AD badly damaged the ancient city.',
      ),
    },
    {
      link: 'arazi-izmir',
      name: 'İzmir',
      sight: t('Körfez', 'The bay'),
      fault: OTHER,
      view: [27.12, 38.36, 0.8, 0.95, 0.1],
      text: t(
        'Körfezin ucundaki yumuşak zemin, uzaktaki depremin sarsıntısını da büyütür.',
        'The soft ground at the end of the bay makes even the shaking of distant earthquakes stronger.',
      ),
    },
  ];
};

export const TERRAIN_STOPS = terrainStops(textOfPage);
