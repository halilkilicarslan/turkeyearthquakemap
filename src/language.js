// The site has two pages with the same code: / is Turkish, /en/ is English. The page says which one it is.

export const isEnglish = globalThis.document?.documentElement.lang === 'en';

/** Text of this page: t('Dinle', 'Listen') */
export const t = (turkish, english) => (isEnglish ? english : turkish);

const MONTHS = {
  Ocak: 'January',
  Şubat: 'February',
  Mart: 'March',
  Nisan: 'April',
  Mayıs: 'May',
  Haziran: 'June',
  Temmuz: 'July',
  Ağustos: 'August',
  Eylül: 'September',
  Ekim: 'October',
  Kasım: 'November',
  Aralık: 'December',
};

/** "9 Ağustos 1912" → "9 August 1912" */
export const englishDate = (date) => date.replace(/\p{L}+/u, (month) => MONTHS[month]);

/** "2011-10-23" → "23.10.2011" or "23 October 2011" */
export const formatDate = (iso) => {
  const [year, month, day] = iso.split('-');
  return t(`${day}.${month}.${year}`, `${+day} ${Object.values(MONTHS)[month - 1]} ${year}`);
};

/** The central district of a province: "Adıyaman Merkez" → "Adıyaman (centre)" */
export const placeName = (name) => t(name, name.replace(/ Merkez$/, ' (centre)'));

const FAULT_TYPES = {
  'sağ yanal': 'right-lateral strike-slip',
  'sol yanal': 'left-lateral strike-slip',
  normal: 'normal',
  ters: 'reverse',
};

export const englishFaultType = (type) => FAULT_TYPES[type];
