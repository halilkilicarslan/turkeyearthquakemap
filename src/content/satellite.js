// Places before and after the earthquakes of 6 February 2023, seen by the Sentinel-2 satellites.
//   bounds   [west, east, south, north] of the images. The same as in scripts/data/satellite/build.py
//   view     [longitude, latitude, distance] of the camera
//   dates    one image after the earthquakes and the one before them it is compared with. Both are from the same
//            season, otherwise dry fields would look like a trace of the earthquake.
// The texts say only what the image shows or what a source in the methods says. No image shows people or single
// buildings, and the texts do not judge the extent of the loss from them.

import { t } from '../language.js';

const BEFORE_WINTER = '2023-01-25',
  BEFORE_AUTUMN = '2022-09-12';

const COARSE = t(
  'Bu görüntüde bir nokta 10 metredir, yıkılan binalar tek tek seçilmez. Az değişmiş görünmesi, kaybın az olduğu anlamına gelmez.',
  'One dot of this image is 10 metres wide, single collapsed buildings cannot be made out. That little seems to have changed does not mean that little was lost.',
);

const THREE_DAYS = t('Depremden üç gün sonra.', 'Three days after the earthquakes.');

export const SATELLITE_PLACES = [
  {
    id: 'antakya',
    name: 'Antakya',
    sight: t('Kent merkezi', 'City centre'),
    bounds: [36.098, 36.212, 36.164, 36.256],
    view: [36.155, 36.208, 0.13],
    dates: [
      { date: '2023-02-09', before: BEFORE_WINTER, text: `${THREE_DAYS} ${COARSE}` },
      {
        date: '2023-09-17',
        before: BEFORE_AUTUMN,
        text: t(
          'Yedi ay sonra. Açık renkli alanlar, yıkılan ve yıktırılan binaların kaldırıldığı yerler.',
          'Seven months later. The pale areas are where collapsed and demolished buildings have been cleared.',
        ),
      },
      {
        date: '2024-09-26',
        before: BEFORE_AUTUMN,
        text: t(
          'Kentin büyük bölümü hâlâ boş, bazı yerlerde inşaat başlamış.',
          'Much of the city is still empty, in some places building has begun.',
        ),
      },
      {
        date: '2026-09-03',
        before: BEFORE_AUTUMN,
        text: t(
          'Boş alanların çoğunda yeni yapılar ve yollar var. Görüntü, evlerin bitip bitmediğini ya da içinde yaşayan olup olmadığını göstermez.',
          'New buildings and streets stand on most of the empty ground. The image does not show whether the homes are finished or lived in.',
        ),
      },
    ],
  },
  {
    id: 'kahramanmaras',
    name: 'Kahramanmaraş',
    sight: t('Kent merkezi', 'City centre'),
    bounds: [36.868, 36.982, 37.529, 37.621],
    view: [36.922, 37.573, 0.13],
    dates: [
      { date: '2023-02-09', before: BEFORE_WINTER, text: `${THREE_DAYS} ${COARSE}` },
      {
        date: '2023-09-17',
        before: BEFORE_AUTUMN,
        text: t(
          'Yedi ay sonra. Merkezdeki geniş, açık renkli alan binaların kaldırıldığı yer.',
          'Seven months later. The wide pale area in the centre is where buildings have been cleared.',
        ),
      },
      {
        date: '2024-09-06',
        before: BEFORE_AUTUMN,
        text: t('Aynı alanda yeni yapılar yükseliyor.', 'New buildings are going up in the same area.'),
      },
      {
        date: '2026-09-03',
        before: BEFORE_AUTUMN,
        text: t('Alanın büyük bölümünde yeni yapılar var.', 'New buildings cover most of the area.'),
      },
    ],
  },
  {
    id: 'nurdagi',
    name: 'Nurdağı',
    sight: t('Yeniden kurulan ilçe', 'A town rebuilt'),
    bounds: [36.7, 36.79, 37.149, 37.221],
    view: [36.744, 37.187, 0.1],
    dates: [
      { date: '2023-02-09', before: BEFORE_WINTER, text: `${THREE_DAYS} ${COARSE}` },
      {
        date: '2023-09-17',
        before: BEFORE_AUTUMN,
        text: t(
          "Merkezin büyük bölümü kaldırılmış. Vali, 14 Şubat 2023'te ilçenin tamamının yıkılıp yeniden yapılacağını söylemişti. Kuzeyde yeni bir mahallenin inşaatı görülüyor.",
          'Much of the centre has been cleared. On 14 February 2023 the governor had said that the whole town would be demolished and rebuilt. A new neighbourhood is under construction in the north.',
        ),
      },
      {
        date: '2024-09-26',
        before: BEFORE_AUTUMN,
        text: t(
          'Kuzeydeki yeni mahalle büyümüş, merkezin çoğu hâlâ boş.',
          'The new neighbourhood in the north has grown, most of the centre is still empty.',
        ),
      },
      {
        date: '2026-09-03',
        before: BEFORE_AUTUMN,
        text: t('Merkezde de yeni yapılar var.', 'There are new buildings in the centre too.'),
      },
    ],
  },
  {
    id: 'adiyaman',
    name: 'Adıyaman',
    sight: t('Yeni yerleşim, İndere', 'New homes, İndere'),
    bounds: [38.218, 38.332, 37.732, 37.824],
    view: [38.268, 37.785, 0.12],
    dates: [
      { date: '2023-02-09', before: BEFORE_WINTER, text: `${THREE_DAYS} ${COARSE}` },
      {
        date: '2023-09-14',
        before: BEFORE_AUTUMN,
        text: t(
          "Kentin kuzeyindeki yamaçta, İndere'de, yeni yerleşimin inşaatı başlamış.",
          'On the slope north of the city, in İndere, the construction of a new settlement has begun.',
        ),
      },
      {
        date: '2024-09-08',
        before: BEFORE_AUTUMN,
        text: t("İndere'nin yolları ve yapıları ortaya çıkmış.", 'The streets and buildings of İndere have appeared.'),
      },
      {
        date: '2026-09-03',
        before: BEFORE_AUTUMN,
        text: t(
          "İndere kentin yeni bir parçası. Ağustos 2026'daki bir habere göre burada 16.467 konut ve 355 iş yeri yapıldı.",
          'İndere has become a new part of the city. According to a news report of August 2026, 16,467 homes and 355 shops and workplaces were built here.',
        ),
      },
    ],
  },
  {
    id: 'iskenderun',
    name: 'İskenderun',
    sight: t('Limandaki yangın', 'Fire in the port'),
    bounds: [36.114, 36.216, 36.549, 36.631],
    view: [36.178, 36.597, 0.1],
    dates: [
      {
        date: '2023-02-09',
        before: BEFORE_WINTER,
        text: t(
          "Depremden üç gün sonra limandan duman yükseliyor. Devrilen konteynerlerde 6 Şubat'ta başlayan yangının söndüğü 10 Şubat'ta açıklandı.",
          'Three days after the earthquakes, smoke rises from the port. The fire began among toppled containers on 6 February and was declared extinguished on 10 February.',
        ),
      },
    ],
  },
  {
    id: 'islahiye',
    name: 'İslahiye',
    sight: t('Vadiyi kapatan heyelan', 'A landslide across a valley'),
    bounds: [36.561, 36.621, 36.982, 37.03],
    view: [36.584, 36.9995, 0.045],
    dates: [
      {
        date: '2023-09-17',
        before: BEFORE_AUTUMN,
        text: t(
          'Ortadaki açık renkli iz, depremin tetiklediği heyelan. Yaklaşık 480 metre uzunluğunda. Kayan 1,9 milyon metreküp toprak ve kaya dereyi kapattı, arkasında bir göl oluştu.',
          'The pale scar in the middle is a landslide triggered by the earthquake, about 480 metres long. The 1.9 million cubic metres of soil and rock blocked the stream, and a lake formed behind them.',
        ),
      },
      {
        date: '2026-09-03',
        before: BEFORE_AUTUMN,
        text: t(
          'Üç buçuk yıl sonra heyelanın izi hâlâ çıplak.',
          'Three and a half years later the scar of the landslide is still bare.',
        ),
      },
    ],
  },
];

/** The earthquakes whose cards lead to these images. */
export const SATELLITE_QUAKES = ['2023a', '2023b'];

export const satelliteFile = (place, date) => `satellite/${place.id}-${date}.webp`;

/** #uydu-antakya, the same in both languages */
export const satelliteLink = ({ id }) => `uydu-${id}`;

/** Position in SATELLITE_PLACES for the part of an address after #, or -1. */
export const findSatelliteLink = (hash) =>
  SATELLITE_PLACES.findIndex((place) => '#' + satelliteLink(place) === hash.toLowerCase());
