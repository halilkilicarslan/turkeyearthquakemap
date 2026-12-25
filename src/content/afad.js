// What AFAD, the disaster agency of Türkiye, says where the card shows another number.
// The numbers of the card stay as they are: they come from the same source as the damage and the narrator reads them.
// Sources: AFAD and TBMM table (report of the ÖİK on disaster management, p. 23), for 2022 AFAD's report on Gölyaka.
// Both are linked in the methods. A data test compares the values with scripts/data/dataset/source-values.json.

/** By id of the earthquake. magnitude: [AFAD, its scale, scale of the value on the card] */
export const AFAD_VALUES = {
  '1924-09-13': { deaths: 161 },
  '1935-05-01': { magnitude: [6, 'Ms', 'Mw'], deaths: 200 },
  '1938-04-19': { deaths: 149 },
  '1941-09-10': { magnitude: [6, 'Ms', 'Ms'], deaths: 194 },
  '1966-08-19': { deaths: 2394 },
  '1976-11-24': { magnitude: [7, 'Mw', 'Ms'] },
  '1983-10-30': { magnitude: [6.6, 'Mw', 'Ms'] },
  '1995-10-01': { magnitude: [6.4, 'Mw', 'Ms'], deaths: 94 },
  '1998-06-27': { deaths: 145 },
  '2003-05-01': { magnitude: [6.3, 'Mw', 'Ms'], deaths: 184 },
  '2022-11-23': { magnitude: [5.9, 'Mw', 'Mw'] },
  '2023-02-20': { magnitude: [6.4, 'Mw', 'Mw'] },
};
