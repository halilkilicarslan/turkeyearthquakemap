// The page about the film, with its text for everybody who reads instead of listening.
//   /belgesel/     Turkish
//   /documentary/  English
// The text is that of the captions in src/content/film.js and src/content/en/film.js.
import { TURKISH_EARTHQUAKES } from '../../src/content/earthquakes.js';
import { ENGLISH_CAPTIONS } from '../../src/content/en/film.js';
import { CHAPTERS, FILM_LOSSES, TURKISH_CAPTIONS } from '../../src/content/film.js';
import { DOCUMENTARY_PATHS, METHODS_PATHS, escape, formatter, inside, layout, toMap, translate } from './layout.mjs';

export const FILM_LINK = 'belgesel';
export const documentaryPath = (language) => DOCUMENTARY_PATHS[language];

const CAPTIONS = { tr: TURKISH_CAPTIONS, en: ENGLISH_CAPTIONS };

/** One for each chapter that is narrated: Turkish, English */
const HEADINGS = [
  ['Üç levhanın arasında', 'Between three plates'],
  ['Biriken gerilim', 'Strain that builds up'],
  ['1939 Erzincan', '1939 Erzincan'],
  ['Batıya ilerleyen zincir', 'The chain moves west'],
  ["1966'dan 1983'e", 'From 1966 to 1983'],
  ['1992 Erzincan', '1992 Erzincan'],
  ['1999 İzmit', '1999 İzmit'],
  ['1999 Düzce', '1999 Düzce'],
  ['2011 Van', '2011 Van'],
  ['2020 İzmir', '2020 İzmir'],
  ['2020 Elazığ', '2020 Elazığ'],
  ['2023 Pazarcık ve Elbistan', '2023 Pazarcık and Elbistan'],
  ['Bin kilometrelik kırık', 'A thousand kilometres'],
  ['Marmara', 'Marmara'],
  ['Hazırlanmak', 'Being prepared'],
];

/** The film counts these numbers up, the caption itself only has a star in their place. */
function deathsDuring([start, end]) {
  const [[id]] = FILM_LOSSES.find(([, [rise], leave]) => rise < end && leave > start);
  return TURKISH_EARTHQUAKES.find((quake) => quake.id === id).losses.deaths;
}

/** The captions of each chapter. A caption may begin a moment before the chapter that it belongs to. */
export function filmText(language) {
  const format = formatter(language),
    chapters = HEADINGS.map(([turkish, english]) => ({
      heading: translate(language)(turkish, english),
      lines: [],
    }));
  for (const caption of CAPTIONS[language]) {
    const [start, end, headline, text, note] = caption,
      chapter = CHAPTERS.findLastIndex((second) => second <= (start + end) / 2);
    const number = headline === '*' ? format(deathsDuring(caption)) : headline;
    chapters[chapter].lines.push({ headline: number, text, note });
  }
  return chapters;
}

export function documentaryPage(language) {
  const t = translate(language),
    root = '../',
    name = t('Deprem Kuşağı: Türkiye', 'Earthquake Belt: Türkiye');
  // Sentences that follow each other are one paragraph. A line with a year or a number stands alone.
  const paragraphs = (lines) =>
    lines
      .map(({ headline, text, note }, i) => {
        const start = headline || i === 0 || lines[i - 1].headline ? `${i ? '</p>\n' : ''}<p>` : ' ';
        return `${start}${headline ? `<b>${escape(headline)}</b> ` : ''}${escape(text)}${note ? ` <small class="note">${escape(note)}</small>` : ''}`;
      })
      .join('') + '</p>';
  return layout({
    language,
    paths: DOCUMENTARY_PATHS,
    title: t(`${name}, 5 dakikalık deprem belgeseli`, `${name}, a 5 minute documentary`),
    heading: name,
    description: t(
      "Türkiye'nin depremlerini üç boyutlu haritada anlatan 5 dakikalık sesli belgesel: levhalar, 1939 Erzincan'dan 2023 Kahramanmaraş'a depremler ve Marmara.",
      'A narrated 5 minute documentary on a 3D map about the earthquakes of Türkiye: the plates, the earthquakes from Erzincan 1939 to 2023, and Marmara.',
    ),
    body: `<p class="when">${t(
      'Haritanın üzerinde oynayan 5 dakikalık sesli ve altyazılı belgesel.',
      'A narrated documentary of 5 minutes with captions, played on the map itself.',
    )}</p>
<a class="open-map" ${toMap(language, root, FILM_LINK)}>${t('Belgeseli izle', 'Watch the documentary')}</a>
<p>${t(
      "Film, Türkiye'nin neden deprem ülkesi olduğunu ve 1939'dan 2023'e büyük depremlerini anlatır. Video dosyası değildir: tarayıcınızda, haritanın kendisiyle canlı çizilir. İstediğiniz yerde durdurup haritayı çevirebilirsiniz.",
      'The film tells why Türkiye has so many earthquakes, and about the great ones from 1939 to 2023. It is not a video file: your browser draws it live with the map itself. You can pause anywhere and turn the map.',
    )}</p>
<p>${t(
      'Anlatıcı gerçek bir kişi değildir, ses Google Gemini ile yapay zekâyla üretildi. Deprem sesleri de kayıt değildir. Süreler kısaltıldı, yer hareketi büyütüldü. Ayrıntılar ve kaynaklar:',
      'The narrator is not a real person, the voice was made with AI (Google Gemini). The sounds of the earthquakes are not recordings either. Times are shortened and the ground motion is exaggerated. Details and sources:',
    )} <a ${inside(language, root, METHODS_PATHS[language])}>${t('Yöntem ve kaynaklar', 'Methods and sources')}</a>.</p>
<h2>${t('Filmin metni', 'Text of the film')}</h2>
${filmText(language)
  .map(({ heading, lines }) => `<h3>${escape(heading)}</h3>\n${paragraphs(lines)}`)
  .join('\n')}
<a class="open-map" ${toMap(language, root, FILM_LINK)}>${t('Belgeseli izle', 'Watch the documentary')}</a>`,
  });
}
