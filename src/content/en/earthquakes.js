// English texts of the earthquakes, by id. Dates, numbers and sources are the same as in ../earthquakes.js and
// ../point-earthquakes.js. story has as many steps as the Turkish one.

const KANDILLI = 'Deaths and damage from the table of Kandilli Observatory.',
  NOAA = 'Numbers from the NOAA database, the table of Kandilli Observatory has no deaths.',
  NO_RUPTURE = 'The position of the rupture is not known, only the epicentre is shown.',
  TOWN = 'The epicentre is not certain, it was placed on the centre of the district.';

export const ENGLISH_BUILDINGS = {
  'Hasarlı bina': 'Damaged buildings',
  'Yıkılan bina': 'Destroyed buildings',
  'Yıkılan ev': 'Destroyed houses',
  'Yıkık veya ağır hasarlı bina': 'Destroyed or heavily damaged buildings',
  'Yıkık veya onarılamaz konut ve işyeri': 'Homes and workplaces destroyed or beyond repair',
  'Orta hasarlı': 'Moderately damaged',
  'Az hasarlı': 'Slightly damaged',
  'Yıkık veya ağır hasarlı konut ve işyeri': 'Destroyed or heavily damaged homes and workplaces',
  'Yıkık veya ağır hasarlı konut': 'Destroyed or heavily damaged homes',
  'Yıkık veya ağır hasarlı işyeri': 'Destroyed or heavily damaged workplaces',
  'Çöken bina': 'Collapsed buildings',
  'Oturulamaz durumda bina': 'Uninhabitable buildings',
  'Hasarlı, oturulabilir bina': 'Damaged, still habitable buildings',
  'Ağır hasarlı veya acil yıkılacak': 'Heavily damaged or to be demolished at once',
  'Ağır hasarlı bina': 'Heavily damaged buildings',
  'Orta hasarlı bina': 'Moderately damaged buildings',
};

export const ENGLISH_EARTHQUAKES = {
  '1900-07-12': {
    story: [
      'On 12 July 1900, a magnitude 5.9 earthquake struck the area around Kağızman, in Kars.',
      'It killed 140 people.',
    ],
    voice: [
      [0.1, 6.53],
      [7.13, 2.02],
    ],
    note: `${NOAA} ${NO_RUPTURE}`,
  },
  '1903-04-29': {
    story: [
      'On 29 April 1903, at 1:46 a.m., a magnitude 6.7 earthquake struck Malazgirt, in Muş.',
      'It killed 600 people and damaged 450 buildings. Sources give between 600 and 3,560 deaths.',
    ],
    voice: [
      [0.1, 8.71],
      [9.31, 9.16],
    ],
    note: `${KANDILLI} NOAA gives 3,560 deaths. ${NO_RUPTURE}`,
  },
  '1903-05-28': {
    story: [
      'On 28 May 1903, a magnitude 5.8 earthquake struck the area around Göle, in Ardahan.',
      'It killed 1,000 people. Only a month had passed since the Malazgirt earthquake.',
    ],
    voice: [
      [0.1, 6.83],
      [7.43, 5.64],
    ],
    note: `${NOAA} ${NO_RUPTURE}`,
  },
  '1912-08-09': {
    story: [
      'On 9 August 1912, at 3:29 a.m., a magnitude 7.3 earthquake struck Mürefte, in Tekirdağ.',
      'It killed 216 people and damaged 5,540 buildings. Sources give between 216 and 2,800 deaths.',
    ],
    voice: [
      [0.1, 8.24],
      [8.84, 10.14],
    ],
    note: `${KANDILLI} NOAA gives 2,800 deaths. ${NO_RUPTURE}`,
  },
  '1914-10-04': {
    story: [
      'On 4 October 1914, at 12:07 a.m., a magnitude 6.9 earthquake struck Burdur.',
      'It killed 300 people and damaged 6,000 buildings. Sources give between 300 and 4,000 deaths.',
    ],
    voice: [
      [0.1, 7.51],
      [8.11, 7.82],
    ],
    note: `${KANDILLI} NOAA gives 4,000 deaths. ${NO_RUPTURE}`,
  },
  '1924-05-13': {
    story: ['On 13 May 1924, a magnitude 5.3 earthquake struck the area east of Erzurum.', 'It killed 50 people.'],
    voice: [
      [0.1, 6.91],
      [7.51, 1.28],
    ],
    note: `${NOAA} ${NO_RUPTURE}`,
  },
  '1924-09-13': {
    story: [
      'On 13 September 1924, at 4:34 p.m., a magnitude 6.8 earthquake struck Horasan, in Erzurum.',
      'It killed 60 people and damaged 380 buildings.',
    ],
    voice: [
      [0.1, 8.63],
      [9.23, 3.79],
    ],
    note: `${KANDILLI} ${NO_RUPTURE}`,
  },
  '1925-01-09': {
    story: ['On 9 January 1925, a magnitude 5.8 earthquake struck Ardahan.', 'It killed 200 people.'],
    voice: [
      [0.1, 5.83],
      [6.43, 1.61],
    ],
    note: `${NOAA} ${NO_RUPTURE}`,
  },
  '1925-08-07': {
    story: [
      'On 7 August 1925, at 8:46 a.m., a magnitude 5.9 earthquake struck Dinar, in Afyon.',
      'It killed three people and damaged 2,043 buildings.',
    ],
    voice: [
      [0.1, 8.29],
      [8.89, 4.15],
    ],
    note: `${KANDILLI} ${NO_RUPTURE}`,
  },
  '1926-10-22': {
    story: [
      'On 22 October 1926, at 9:59 p.m., a magnitude 6.0 earthquake struck Kars, on the border with Armenia.',
      'It killed 355 people.',
    ],
    voice: [
      [0.1, 9.12],
      [9.72, 2.22],
    ],
    note: `${KANDILLI} NOAA gives 400 deaths. ${NO_RUPTURE}`,
  },
  '1928-03-31': {
    story: [
      'On 31 March 1928, at 2:29 a.m., a magnitude 6.5 earthquake struck Torbalı, in İzmir.',
      'It killed 50 people and damaged 2,500 buildings.',
    ],
    voice: [
      [0.1, 8.2],
      [8.8, 4.21],
    ],
    note: `${KANDILLI} NOAA gives 170 deaths. ${NO_RUPTURE}`,
  },
  '1929-05-18': {
    story: [
      'On 18 May 1929, at 8:37 a.m., a magnitude 6.1 earthquake struck Suşehri, in Sivas.',
      'It killed 64 people and damaged 1,357 buildings.',
    ],
    voice: [
      [0.1, 8.53],
      [9.13, 4.95],
    ],
    note: `${KANDILLI} ${NO_RUPTURE}`,
  },
  '1930-05-07': {
    name: 'Hakkâri, Iranian border',
    story: [
      'On 7 May 1930, at 12:34 a.m., a magnitude 7.2 earthquake struck the border between Türkiye and Iran.',
      'It killed 2,514 people. The epicentre was on the other side of the border, in the Salmas region of Iran.',
    ],
    voice: [
      [0.1, 8.65],
      [9.25, 7.72],
    ],
    note: `${KANDILLI} The table does not separate the two sides of the border. ${NO_RUPTURE}`,
  },
  '1933-07-19': {
    story: [
      'On 19 July 1933, at 10:07 p.m., a magnitude 5.7 earthquake struck Çivril, in Denizli.',
      'It killed 20 people and damaged 200 buildings.',
    ],
    voice: [
      [0.1, 8.31],
      [8.91, 3.35],
    ],
    note: `${KANDILLI} ${NO_RUPTURE} ${TOWN}`,
  },
  '1935-01-04': {
    story: [
      'On 4 January 1935, at 4:41 p.m., a magnitude 6.4 earthquake struck off the coast of Erdek, in Balıkesir.',
      'It killed five people, injured 30 and damaged 600 buildings.',
    ],
    voice: [
      [0.1, 11.07],
      [11.67, 5.37],
    ],
    note: `${KANDILLI} ${NO_RUPTURE}`,
  },
  '1935-05-01': {
    story: [
      'On 1 May 1935, a magnitude 6.1 earthquake struck the area around Digor, in Kars.',
      'It killed 540 people.',
    ],
    voice: [
      [0.1, 7.55],
      [8.15, 2.25],
    ],
    note: `${NOAA} ${NO_RUPTURE}`,
  },
  '1938-04-19': {
    story: [
      'On 19 April 1938, at 12:59 p.m., a magnitude 6.6 earthquake struck Kırşehir.',
      'It killed 160 people and damaged 4,066 buildings.',
    ],
    voice: [
      [0.1, 8.46],
      [9.06, 5.48],
    ],
    note: `${KANDILLI} NOAA gives 224 deaths. ${NO_RUPTURE}`,
  },
  '1939-09-22': {
    story: [
      'On 22 September 1939, at 2:36 a.m., a magnitude 6.6 earthquake struck Dikili, in İzmir.',
      'It killed 60 people and damaged 1,235 buildings.',
    ],
    voice: [
      [0.1, 9.52],
      [10.12, 5.35],
    ],
    note: `${KANDILLI} NOAA gives 41 deaths. ${NO_RUPTURE}`,
  },
  '1939-11-21': {
    story: [
      'On 21 November 1939, at 10:48 a.m., a magnitude 5.9 earthquake struck Tercan, in Erzincan.',
      'It killed 43 people. The great Erzincan earthquake was five weeks away.',
    ],
    voice: [
      [0.1, 9.36],
      [9.96, 5.71],
    ],
    note: `${KANDILLI} NOAA gives 13 deaths. ${NO_RUPTURE}`,
  },
  1939: {
    story: [
      'It was 1:57 in the morning. Erzincan was asleep in the snow and the cold.',
      'The fault began to break close to the city, and the rupture ran 360 kilometres west, towards Amasya.',
      'The magnitude 7.9 earthquake destroyed the city so badly that it was rebuilt a little further north. It killed 32,968 people and injured about 100,000. A chain of earthquakes that would last sixty years had begun here.',
    ],
    voice: [
      [0.1, 5.65],
      [6.25, 7.06],
      [13.81, 17.71],
    ],
    note: 'The number of injured is not certain, AFAD says "at least 100,000". The numbers by province are from a count of 32,741 people.',
  },
  '1941-09-10': {
    story: [
      'On 10 September 1941, at 11:53 p.m., a magnitude 5.9 earthquake struck Erciş, in Van.',
      'It killed 192 people and damaged 600 buildings. Seventy years later, Erciş would be destroyed once more.',
    ],
    voice: [
      [0.1, 8.14],
      [8.74, 8.46],
    ],
    note: `${KANDILLI} NOAA gives 430 deaths. ${NO_RUPTURE}`,
  },
  '1941-11-12': {
    story: [
      'On 12 November 1941, at 12:04 p.m., a magnitude 5.9 earthquake struck Erzincan.',
      'It killed 15 people. The city was shaken again two years after the destruction of 1939.',
    ],
    voice: [
      [0.1, 7.45],
      [8.05, 6.44],
    ],
    note: `${KANDILLI} ${NO_RUPTURE}`,
  },
  '1942-11-15': {
    story: [
      'On 15 November 1942, at 7:01 p.m., a magnitude 6.1 earthquake struck Bigadiç, in Balıkesir.',
      'It killed 16 people and damaged 2,187 buildings.',
    ],
    voice: [
      [0.1, 8.85],
      [9.45, 4.87],
    ],
    note: `${KANDILLI} ${NO_RUPTURE}`,
  },
  '1942-11-21': {
    story: [
      'On 21 November 1942, at 4:01 p.m., a magnitude 5.5 earthquake struck Osmancık, in Çorum.',
      'It killed two people and damaged 150 buildings.',
    ],
    voice: [
      [0.1, 8.53],
      [9.13, 3.18],
    ],
    note: `${KANDILLI} NOAA gives 17 deaths. ${NO_RUPTURE} ${TOWN}`,
  },
  1942: {
    name: 'Niksar and Erbaa',
    story: [
      'Three years later it was the turn of the short section west of the 1939 rupture.',
      'At 4:03 in the afternoon, a magnitude 7.0 earthquake broke about 50 kilometres of the fault around Niksar and Erbaa.',
      "Erbaa was almost completely destroyed, and the fires that followed swept through the town. According to AFAD, Türkiye's disaster agency, 3,000 people died and 6,300 were injured.",
    ],
    voice: [
      [0.1, 5.24],
      [5.84, 9.1],
      [15.44, 13.01],
    ],
    note: 'Number of AFAD. An archive document of 25 December 1942 gives 493 dead and 773 injured. No numbers by province were found, the lights are in one place.',
  },
  '1943-06-20': {
    story: [
      'On 20 June 1943, at 5:32 p.m., a magnitude 6.6 earthquake struck Hendek, in Sakarya.',
      'It killed 336 people and damaged 2,240 buildings.',
    ],
    voice: [
      [0.1, 8.34],
      [8.94, 4.9],
    ],
    note: `${KANDILLI} NOAA gives 285 deaths. ${NO_RUPTURE}`,
  },
  1943: {
    name: 'Tosya and Ladik',
    story: [
      'Less than a year had passed. At 1:20 in the morning, a magnitude 7.2 earthquake produced the longest rupture of the chain since 1939.',
      'It started at the western end and ran 280 kilometres east, towards the section that had broken in 1942.',
      'It killed 4,016 people and injured 4,471. Samsun and Kastamonu lost the most.',
    ],
    voice: [
      [0.1, 9.52],
      [10.12, 7.28],
      [17.9, 8.34],
    ],
    note: 'Numbers given in parliament on 13 December 1943. The table of AFAD has 2,824 deaths.',
  },
  1944: {
    name: 'Bolu and Gerede',
    story: [
      'This time only two months had passed. At 6:21 in the morning, the fault broke westwards from the place where the 1943 rupture had begun.',
      'The rupture of the magnitude 7.3 earthquake ran 180 kilometres, along Gerede and Bolu.',
      'It killed 3,959 people and injured about 7,000. More than half of the deaths were in Bolu. The chain was now getting close to Marmara.',
    ],
    voice: [
      [0.1, 9.01],
      [9.61, 6.47],
      [16.58, 9.99],
    ],
    note: 'The total is from AFAD. The numbers by province are from a count of 4,270 people, which also has 2,725 injured.',
  },
  '1944-06-25': {
    name: 'Gediz and Uşak',
    story: [
      'On 25 June 1944, at 6:16 a.m., a magnitude 6.0 earthquake struck the area between Gediz and Uşak.',
      'It killed 21 people and damaged 3,476 buildings.',
    ],
    voice: [
      [0.1, 8.28],
      [8.88, 4.35],
    ],
    note: `${KANDILLI} ${NO_RUPTURE}`,
  },
  '1944-10-06': {
    story: [
      'On 6 October 1944, at 4:34 a.m., a magnitude 6.8 earthquake struck Ayvalık, in Balıkesir.',
      'It killed 30 people and damaged 5,500 buildings.',
    ],
    voice: [
      [0.1, 7.73],
      [8.33, 3.84],
    ],
    note: `${KANDILLI} ${NO_RUPTURE}`,
  },
  '1945-03-20': {
    story: [
      'On 20 March 1945, at 9:58 a.m., a magnitude 6.0 earthquake struck Ceyhan, in Adana.',
      'It killed 13 people and damaged 2,500 buildings.',
    ],
    voice: [
      [0.1, 8.21],
      [8.81, 4.16],
    ],
    note: `${KANDILLI} NOAA gives 300 deaths. ${NO_RUPTURE}`,
  },
  '1946-02-21': {
    story: [
      'On 21 February 1946, at 5:43 p.m., a magnitude 5.5 earthquake struck Ilgın, in Konya.',
      'It killed 12 people and damaged 3,349 buildings.',
    ],
    voice: [
      [0.1, 8.82],
      [9.42, 4.63],
    ],
    note: `${KANDILLI} ${NO_RUPTURE}`,
  },
  '1946-05-31': {
    name: 'Varto and Hınıs',
    story: [
      'On 31 May 1946, at 5:12 a.m., a magnitude 5.9 earthquake struck Varto, in Muş.',
      'It killed 839 people, injured 349 and damaged 3,000 buildings. Twenty years later, a stronger earthquake would destroy the same place.',
    ],
    voice: [
      [0.1, 7.97],
      [8.57, 11.13],
    ],
    note: `${KANDILLI} ${NO_RUPTURE}`,
  },
  '1949-07-23': {
    story: [
      'On 23 July 1949, at 5:03 p.m., a magnitude 6.6 earthquake struck off the coast of Karaburun, in İzmir.',
      'It killed seven people and damaged 865 buildings.',
    ],
    voice: [
      [0.1, 8.91],
      [9.51, 3.85],
    ],
    note: `${KANDILLI} ${NO_RUPTURE}`,
  },
  '1949-08-17': {
    story: [
      'On 17 August 1949, at 8:44 p.m., a magnitude 6.7 earthquake struck Karlıova, in Bingöl.',
      'It killed 450 people, injured 355 and damaged 3,500 buildings. Karlıova is where the North and East Anatolian faults meet.',
    ],
    voice: [
      [0.1, 10.4],
      [11.0, 12.59],
    ],
    note: `${KANDILLI} NOAA gives 320 deaths. ${NO_RUPTURE}`,
  },
  '1951-04-08': {
    story: [
      'On 8 April 1951, at 11:38 p.m., a magnitude 5.8 earthquake struck İskenderun, in Hatay.',
      'It killed six people and damaged 13 buildings.',
    ],
    voice: [
      [0.1, 8.34],
      [8.94, 3.23],
    ],
    note: `${KANDILLI} ${NO_RUPTURE} ${TOWN}`,
  },
  '1951-08-13': {
    story: [
      'On 13 August 1951, at 8:33 p.m., a magnitude 6.9 earthquake struck Kurşunlu, in Çankırı.',
      'It killed 50 people, injured 150 and damaged 3,354 buildings.',
    ],
    voice: [
      [0.1, 8.29],
      [8.89, 5.97],
    ],
    note: `${KANDILLI} NOAA gives 54 deaths. ${NO_RUPTURE}`,
  },
  '1952-01-03': {
    story: [
      'On 3 January 1952, at 8:03 a.m., a magnitude 5.8 earthquake struck Pasinler, in Erzurum.',
      'It killed 41 people and damaged 701 buildings.',
    ],
    voice: [
      [0.1, 7.95],
      [8.55, 3.57],
    ],
    note: `${KANDILLI} NOAA gives 103 deaths. ${NO_RUPTURE}`,
  },
  '1952-10-22': {
    name: 'Ceyhan and Misis',
    story: [
      'On 22 October 1952, at 7:00 p.m., a magnitude 5.6 earthquake struck the area between Ceyhan and Misis, in Adana.',
      'It killed ten people and damaged 617 buildings.',
    ],
    voice: [
      [0.1, 9.19],
      [9.79, 3.62],
    ],
    note: `${KANDILLI} NOAA gives 20 deaths. ${NO_RUPTURE} ${TOWN}`,
  },
  '1953-03-18': {
    story: [
      'On 18 March 1953, at 9:06 p.m., a magnitude 7.2 earthquake struck Yenice, in Çanakkale.',
      'It killed 265 people and damaged 6,750 buildings. Sources give between 265 and 1,070 deaths.',
    ],
    voice: [
      [0.1, 8.15],
      [8.75, 9.69],
    ],
    note: `${KANDILLI} NOAA gives 1,070 deaths. ${NO_RUPTURE}`,
  },
  '1953-09-07': {
    story: [
      'On 7 September 1953, at 5:58 a.m., a magnitude 6.0 earthquake struck Kurşunlu, in Çankırı.',
      'It killed two people and damaged 230 buildings.',
    ],
    voice: [
      [0.1, 9.75],
      [10.35, 3.38],
    ],
    note: `${KANDILLI} ${NO_RUPTURE} ${TOWN}`,
  },
  '1955-07-16': {
    story: [
      'On 16 July 1955, at 9:07 a.m., a magnitude 6.8 earthquake struck Söke, in Aydın.',
      'It killed 23 people and damaged 470 buildings.',
    ],
    voice: [
      [0.1, 7.71],
      [8.31, 3.78],
    ],
    note: `${KANDILLI} ${NO_RUPTURE}`,
  },
  '1956-02-20': {
    story: [
      'On 20 February 1956, at 10:31 p.m., a magnitude 6.4 earthquake struck Eskişehir.',
      'It killed one person and damaged 2,819 buildings.',
    ],
    voice: [
      [0.1, 7.69],
      [8.29, 5.01],
    ],
    note: `${KANDILLI} NOAA gives 4 deaths. ${NO_RUPTURE}`,
  },
  '1957-04-25': {
    story: [
      'On 25 April 1957, at 4:25 a.m., a magnitude 7.1 earthquake struck Fethiye, in Muğla.',
      'It killed 67 people and damaged 3,200 buildings.',
    ],
    voice: [
      [0.1, 8.96],
      [9.56, 4.6],
    ],
    note: `${KANDILLI} NOAA gives 18 deaths. ${NO_RUPTURE}`,
  },
  1957: {
    story: [
      'The chain stayed quiet for thirteen years.',
      'Then, on the morning of 26 May, at 8:33, a short section broke around Lake Abant.',
      'The magnitude 7.1 earthquake killed 52 people and injured 101. Far fewer people died than before, but more than 5,000 buildings were damaged.',
    ],
    voice: [
      [0.1, 2.85],
      [3.45, 6.97],
      [10.92, 11.25],
    ],
    note: 'No numbers by province were found, the lights are in one place.',
  },
  '1959-10-25': {
    story: [
      'On 25 October 1959, at 5:57 p.m., a magnitude 5.3 earthquake struck Hınıs, in Erzurum.',
      'It killed 12 people, injured ten and damaged at least 1,000 buildings.',
    ],
    voice: [
      [0.1, 9.08],
      [9.68, 5.06],
    ],
    note: `Deaths and damage from the 2011 Bulanık report of Kandilli Observatory. NOAA gives 18 deaths. ${NO_RUPTURE}`,
  },
  '1963-09-18': {
    story: [
      'On 18 September 1963, at 6:58 p.m., a magnitude 6.3 earthquake struck Çınarcık, in Yalova.',
      'It killed one person and damaged 230 buildings.',
    ],
    voice: [
      [0.1, 9.96],
      [10.56, 4.01],
    ],
    note: `${KANDILLI} ${NO_RUPTURE}`,
  },
  '1964-06-14': {
    story: [
      'On 14 June 1964, at 3:15 p.m., a magnitude 6.0 earthquake struck Malatya.',
      'It killed eight people and damaged 847 buildings.',
    ],
    voice: [
      [0.1, 7.63],
      [8.23, 4.0],
    ],
    note: `${KANDILLI} ${NO_RUPTURE}`,
  },
  '1964-10-06': {
    story: [
      'On 6 October 1964, at 4:31 p.m., a magnitude 7.0 earthquake struck Manyas, in Balıkesir.',
      'It killed 23 people and damaged 5,398 buildings.',
    ],
    voice: [
      [0.1, 9.09],
      [9.69, 5.29],
    ],
    note: `${KANDILLI} NOAA gives 19 deaths. ${NO_RUPTURE}`,
  },
  '1965-06-13': {
    story: [
      'On 13 June 1965, at 10:01 p.m., a magnitude 5.7 earthquake struck Denizli.',
      'It killed 14 people and damaged 488 buildings.',
    ],
    voice: [
      [0.1, 7.61],
      [8.21, 4.07],
    ],
    note: `${KANDILLI} ${NO_RUPTURE} ${TOWN}`,
  },
  '1966-03-07': {
    name: 'Varto and Hınıs',
    story: [
      'On 7 March 1966, at 3:16 a.m., a magnitude 5.6 earthquake struck Varto, in Muş.',
      'It killed 14 people and damaged 1,100 buildings. The great earthquake was still five months away.',
    ],
    voice: [
      [0.1, 8.55],
      [9.15, 7.71],
    ],
    note: `${KANDILLI} NOAA gives 10 deaths. ${NO_RUPTURE}`,
  },
  '1966-07-12': {
    story: [
      'On 12 July 1966, a magnitude 4.6 earthquake struck the area south of Varto, in Muş.',
      'It killed 12 people and injured 20.',
    ],
    voice: [
      [0.1, 7.65],
      [8.25, 2.41],
    ],
    note: `${NOAA} ${NO_RUPTURE}`,
  },
  '1966-08-19': {
    story: [
      'On 19 August 1966, at 2:22 p.m., a magnitude 6.9 earthquake struck Varto, in Muş.',
      'It killed 2,396 people and damaged 20,007 buildings. Varto had already lost people to earthquakes in March and July of that year.',
    ],
    voice: [
      [0.1, 8.74],
      [9.34, 11.09],
    ],
    note: `${KANDILLI} ${NO_RUPTURE}`,
  },
  1967: {
    name: 'Mudurnu Valley',
    story: [
      'Ten years later it was the turn of the Mudurnu Valley.',
      'On the evening of 22 July, at 6:57, the fault broke along the valley, towards Sakarya.',
      'The destruction of the magnitude 7.1 earthquake reached Adapazarı, and 89 people died. The next place to the west was now İzmit. It would stay quiet for another 32 years.',
    ],
    voice: [
      [0.1, 3.06],
      [3.66, 6.51],
      [10.67, 12.51],
    ],
    note: 'Some sources say 86. The number of injured is between 332 and more than 400. The magnitude of 7.1 is from the page of Kandilli on 1939 to 1999, AFAD has 6.8. No numbers by province were found, the lights are in one place.',
  },
  '1967-07-26': {
    story: [
      'On 26 July 1967, at 8:53 p.m., a magnitude 5.9 earthquake struck Pülümür, in Tunceli.',
      'It killed 97 people and damaged 1,282 buildings. Four days had passed since the Mudurnu earthquake.',
    ],
    voice: [
      [0.1, 8.97],
      [9.57, 8.38],
    ],
    note: `${KANDILLI} ${NO_RUPTURE}`,
  },
  '1968-09-03': {
    story: [
      'On 3 September 1968, at 10:19 a.m., a magnitude 6.5 earthquake struck Bartın.',
      'It killed 29 people and damaged 2,478 buildings.',
    ],
    voice: [
      [0.1, 7.42],
      [8.02, 4.91],
    ],
    note: `${KANDILLI} NOAA gives 24 deaths. ${NO_RUPTURE}`,
  },
  '1969-03-28': {
    story: [
      'On 28 March 1969, at 3:48 a.m., a magnitude 6.5 earthquake struck Alaşehir, in Manisa.',
      'It killed 53 people and damaged 3,072 buildings.',
    ],
    voice: [
      [0.1, 8.92],
      [9.52, 4.39],
    ],
    note: `${KANDILLI} The table says 1970, according to NOAA it was 1969. ${NO_RUPTURE}`,
  },
  '1970-03-28': {
    story: [
      'On 28 March 1970, at 11:02 p.m., a magnitude 7.2 earthquake struck Gediz, in Kütahya.',
      'It killed 1,086 people, injured 1,174 and damaged 19,291 buildings.',
    ],
    voice: [
      [0.1, 8.47],
      [9.07, 8.66],
    ],
    note: `${KANDILLI} ${NO_RUPTURE}`,
  },
  '1971-05-12': {
    story: [
      'On 12 May 1971, at 8:25 a.m., a magnitude 5.9 earthquake struck Burdur.',
      'It killed 57 people, injured 150 and damaged 3,227 buildings. Burdur had also been destroyed 57 years earlier.',
    ],
    voice: [
      [0.1, 8.1],
      [8.7, 11.27],
    ],
    note: `${KANDILLI} ${NO_RUPTURE}`,
  },
  '1971-05-22': {
    story: [
      'On 22 May 1971, at 6:43 p.m., a magnitude 6.8 earthquake struck Bingöl.',
      'It killed 878 people and damaged 9,111 buildings. It came only ten days after the Burdur earthquake.',
    ],
    voice: [
      [0.1, 7.47],
      [8.07, 9.13],
    ],
    note: `${KANDILLI} NOAA gives 995 deaths. ${NO_RUPTURE}`,
  },
  '1975-09-06': {
    story: [
      'On 6 September 1975, at 12:20 p.m., a magnitude 6.6 earthquake struck Lice, in Diyarbakır.',
      'It killed 2,385 people, injured 3,372 and damaged 8,149 buildings.',
    ],
    voice: [
      [0.1, 8.37],
      [8.97, 9.02],
    ],
    note: `${KANDILLI} ${NO_RUPTURE}`,
  },
  '1976-11-24': {
    name: 'Çaldıran and Muradiye',
    story: [
      'On 24 November 1976, at 2:22 p.m., a magnitude 7.5 earthquake struck Çaldıran and Muradiye, in Van.',
      'It killed 3,840 people and damaged 9,232 buildings. In Çaldıran, 95 percent of the houses were destroyed.',
    ],
    voice: [
      [0.1, 10.34],
      [10.94, 10.84],
    ],
    note: `${KANDILLI} NOAA gives 5,000 deaths. The share of destroyed houses in Çaldıran is from press reports. ${NO_RUPTURE}`,
  },
  '1977-03-25': {
    story: ['On 25 March 1977, a magnitude 4.9 earthquake struck Palu, in Elazığ.', 'It killed 30 people.'],
    voice: [
      [0.1, 6.59],
      [7.19, 1.4],
    ],
    note: `${NOAA} ${NO_RUPTURE}`,
  },
  '1983-07-05': {
    story: [
      'On 5 July 1983, at 3:01 p.m., a magnitude 6.1 earthquake struck Biga, in Çanakkale.',
      'It killed three people and damaged 85 buildings.',
    ],
    voice: [
      [0.1, 8.2],
      [8.8, 3.11],
    ],
    note: `${KANDILLI} NOAA gives 5 deaths. ${NO_RUPTURE}`,
  },
  '1983-10-30': {
    name: 'Horasan and Narman',
    story: [
      'On 30 October 1983, at 7:12 a.m., a magnitude 6.9 earthquake struck Horasan and Narman, in Erzurum.',
      'It killed 1,155 people and damaged 3,241 buildings.',
    ],
    voice: [
      [0.1, 8.85],
      [9.45, 6.62],
    ],
    note: `${KANDILLI} NOAA gives 1,342 deaths. ${NO_RUPTURE}`,
  },
  '1984-09-18': {
    name: 'Olur and Şenkaya',
    story: [
      'On 18 September 1984, at 3:26 p.m., a magnitude 6.4 earthquake struck Olur and Şenkaya, in Erzurum.',
      'It killed three people, injured 38 and damaged 570 buildings.',
    ],
    voice: [
      [0.1, 9.36],
      [9.96, 5.19],
    ],
    note: `${KANDILLI} ${NO_RUPTURE}`,
  },
  '1986-05-05': {
    story: [
      'On 5 May 1986, at 6:35 a.m., a magnitude 5.9 earthquake struck Doğanşehir, in Malatya.',
      'It killed seven people and damaged 824 buildings.',
    ],
    voice: [
      [0.1, 8.25],
      [8.85, 3.83],
    ],
    note: `${KANDILLI} NOAA gives 15 deaths. ${NO_RUPTURE}`,
  },
  '1986-06-06': {
    story: [
      'On 6 June 1986, at 1:39 p.m., a magnitude 5.6 earthquake struck Doğanşehir, in Malatya.',
      'It killed one person and damaged 1,174 buildings. The same district had been shaken a month before.',
    ],
    voice: [
      [0.1, 8.16],
      [8.76, 7.56],
    ],
    note: `${KANDILLI} ${NO_RUPTURE} ${TOWN}`,
  },
  '1988-12-07': {
    name: 'Kars, Armenian border',
    story: [
      'On 7 December 1988, at 9:41 a.m., a magnitude 6.9 earthquake struck Spitak, in Armenia.',
      'The heaviest destruction was in Armenia, where about 25,000 people died. On the Kars side, four people died and 546 buildings were damaged.',
    ],
    voice: [
      [0.1, 7.81],
      [8.41, 10.0],
    ],
    note: `${KANDILLI} ${NO_RUPTURE}`,
  },
  1992: {
    story: [
      'After 53 years, the same fault shook Erzincan again.',
      'On the evening of 13 March, at 7:18, the eastern end of the 1939 rupture slipped once more. The rupture stayed deep and left no clear trace at the surface.',
      'But the epicentre was less than 8 kilometres from the centre of the new city, built after 1939. The magnitude 6.6 earthquake killed 653 people and injured 3,850.',
    ],
    voice: [
      [0.1, 3.94],
      [4.54, 10.54],
      [15.58, 13.33],
    ],
    note: 'Sources give between 498 and 677 deaths. No numbers by province were found, the lights are in one place.',
  },
  '1995-10-01': {
    story: [
      'On 1 October 1995, at 5:57 p.m., a magnitude 6.1 earthquake struck Dinar, in Afyon.',
      'It killed 90 people, injured 348 and damaged 14,156 buildings.',
    ],
    voice: [
      [0.1, 7.63],
      [8.23, 6.85],
    ],
    note: `${KANDILLI} NOAA gives 95 deaths. ${NO_RUPTURE}`,
  },
  '1995-12-05': {
    story: [
      'On 5 December 1995, at 6:49 p.m., a magnitude 5.7 earthquake struck Kığı, in Bingöl.',
      'It killed one person.',
    ],
    voice: [
      [0.1, 7.68],
      [8.28, 1.04],
    ],
    note: `${KANDILLI} ${NO_RUPTURE} ${TOWN}`,
  },
  '1996-08-14': {
    story: [
      'On 14 August 1996, at 1:55 a.m., a magnitude 5.6 earthquake struck Mecitözü, in Çorum.',
      'It killed one person and damaged 2,606 buildings.',
    ],
    voice: [
      [0.1, 9.65],
      [10.25, 4.62],
    ],
    note: `${KANDILLI} ${NO_RUPTURE} ${TOWN}`,
  },
  '1997-01-22': {
    story: [
      'On 22 January 1997, at 5:57 p.m., a magnitude 5.4 earthquake struck Antakya, in Hatay.',
      'It killed one person and damaged 1,841 buildings.',
    ],
    voice: [
      [0.1, 9.21],
      [9.81, 4.67],
    ],
    note: `${KANDILLI} ${NO_RUPTURE} ${TOWN}`,
  },
  '1998-06-27': {
    story: [
      'On 27 June 1998, at 4:55 p.m., a magnitude 6.2 earthquake struck Ceyhan, in Adana.',
      'It killed 146 people, injured 1,500 and damaged 31,463 buildings.',
    ],
    voice: [
      [0.1, 8.68],
      [9.28, 7.97],
    ],
    note: `${KANDILLI} ${NO_RUPTURE}`,
  },
  '1999a': {
    story: [
      'On the night of 17 August, at 3:02, the shores of İzmit Bay were asleep.',
      'The fault broke in both directions at once. The rupture reached 145 kilometres and stopped in the west near Hersek, on the shore of Marmara.',
      'The destruction of the magnitude 7.6 earthquake stretched across Kocaeli, Sakarya, Yalova and İstanbul. It killed 17,480 people and injured about 24,000.',
    ],
    voice: [
      [0.1, 6.18],
      [6.78, 10.0],
      [17.28, 14.2],
    ],
    note: 'The report of the parliament has 18,373 deaths. The number of injured is from AFAD, other sources give up to 48,901.',
  },
  '1999b': {
    story: [
      'The region was still recovering from the earthquake 87 days before.',
      'On the evening of 12 November, at 6:57, the fault broke about 40 kilometres further east, from the place where the İzmit rupture had ended.',
      'The magnitude 7.1 earthquake hit Düzce and Kaynaşlı hardest. It killed 845 people and injured 4,948. This was the last great link in the chain that began in 1939.',
    ],
    voice: [
      [0.1, 3.96],
      [4.56, 8.6],
      [13.66, 15.57],
    ],
    note: 'Sources give a total between 763 and 894 deaths. 710 is the number for Düzce province alone. No numbers by province were found, the lights are in one place.',
  },
  '2000-06-06': {
    story: [
      'On 6 June 2000, at 5:41 a.m., a magnitude 6.1 earthquake struck Orta, in Çankırı.',
      'It killed one person and damaged 1,766 buildings.',
    ],
    voice: [
      [0.1, 8.21],
      [8.81, 4.42],
    ],
    note: `${KANDILLI} NOAA gives 2 deaths. ${NO_RUPTURE}`,
  },
  '2000-12-15': {
    story: [
      'On 15 December 2000, at 6:44 p.m., a magnitude 5.8 earthquake struck Sultandağı, in Afyon.',
      'It killed six people, injured 41 and damaged 547 buildings.',
    ],
    voice: [
      [0.1, 7.77],
      [8.37, 5.04],
    ],
    note: `${KANDILLI} ${NO_RUPTURE}`,
  },
  '2002-02-03': {
    name: 'Çay and Sultandağı',
    story: [
      'On 3 February 2002, at 9:11 a.m., a magnitude 6.4 earthquake struck Çay and Sultandağı, in Afyon.',
      'It killed 44 people, injured 318 and damaged 622 buildings.',
    ],
    voice: [
      [0.1, 8.52],
      [9.12, 5.7],
    ],
    note: `${KANDILLI} ${NO_RUPTURE}`,
  },
  '2003-01-27': {
    story: [
      'On 27 January 2003, at 7:26 a.m., a magnitude 6.2 earthquake struck Pülümür, in Tunceli.',
      'It killed one person and damaged 50 buildings.',
    ],
    voice: [
      [0.1, 8.09],
      [8.69, 2.73],
    ],
    note: `${KANDILLI} ${NO_RUPTURE}`,
  },
  '2003-05-01': {
    story: [
      'On 1 May 2003, at 3:27 a.m., a magnitude 6.4 earthquake struck Bingöl.',
      'It killed 176 people, injured 521 and damaged 6,000 buildings. Of those who died, 84 were in the dormitory of a boarding school that collapsed in Çeltiksuyu.',
    ],
    voice: [
      [0.1, 6.64],
      [7.24, 11.98],
    ],
    note: `${KANDILLI} The deaths at the school are from press reports. ${NO_RUPTURE}`,
  },
  '2004-03-25': {
    story: [
      'On 25 March 2004, at 9:30 p.m., a magnitude 5.6 earthquake struck Aşkale, in Erzurum.',
      'It killed nine people, injured 46 and damaged 1,280 buildings.',
    ],
    voice: [
      [0.1, 7.58],
      [8.18, 5.23],
    ],
    note: `${KANDILLI} NOAA gives 10 deaths. ${NO_RUPTURE}`,
  },
  '2004-07-02': {
    story: [
      'On 2 July 2004, at 1:30 a.m., a magnitude 5.1 earthquake struck Doğubayazıt, in Ağrı.',
      'It killed 17 people, injured 21 and damaged 1,000 buildings.',
    ],
    voice: [
      [0.1, 7.37],
      [7.97, 4.62],
    ],
    note: `${KANDILLI} NOAA gives 18 deaths. ${NO_RUPTURE}`,
  },
  '2004-08-11': {
    story: [
      'On 11 August 2004, at 6:48 p.m., a magnitude 5.9 earthquake struck Sivrice, in Elazığ.',
      'It killed one person and injured 11.',
    ],
    voice: [
      [0.1, 7.59],
      [8.19, 2.09],
    ],
    note: `${NOAA} ${NO_RUPTURE}`,
  },
  '2005-01-25': {
    story: [
      'On 25 January 2005, at 6:44 p.m., a magnitude 5.9 earthquake struck Hakkâri.',
      'It killed two people and injured 22.',
    ],
    voice: [
      [0.1, 9.05],
      [9.65, 3.07],
    ],
    note: `${NOAA} ${NO_RUPTURE}`,
  },
  '2005-10-21': {
    story: [
      'On 21 October 2005, at 12:40 a.m., a magnitude 5.9 earthquake struck Sığacık Bay, in İzmir.',
      'It killed one person and injured 15.',
    ],
    voice: [
      [0.1, 8.6],
      [9.2, 2.68],
    ],
    note: `${NOAA} ${NO_RUPTURE}`,
  },
  '2010-03-08': {
    story: [
      'On 8 March 2010, at 4:32 a.m., a magnitude 6.1 earthquake struck Karakoçan, in Elazığ.',
      'It killed 42 people and injured 100.',
    ],
    voice: [
      [0.1, 9.11],
      [9.71, 2.99],
    ],
    note: `${KANDILLI} NOAA gives 51 deaths. ${NO_RUPTURE}`,
  },
  '2011-05-19': {
    story: [
      'On 19 May 2011, at 11:15 p.m., a magnitude 5.9 earthquake struck Simav, in Kütahya.',
      'It killed three people and injured 125.',
    ],
    voice: [
      [0.1, 8.74],
      [9.34, 3.42],
    ],
    note: `${KANDILLI} NOAA gives 2 deaths. ${NO_RUPTURE}`,
  },
  2011: {
    story: [
      'This earthquake happened away from the two great faults.',
      'On a Sunday, at 1:41 in the afternoon, the block north of the fault, east of Lake Van, was pushed up over the block to the south. The main slip stayed deeper than 8 kilometres and did not reach the surface.',
      'The magnitude 7.1 earthquake killed 604 people and injured 4,152. Erciş had the heaviest losses. Seventeen days later, a second earthquake took 40 more lives.',
    ],
    voice: [
      [0.1, 3.01],
      [3.61, 14.52],
      [18.63, 13.35],
    ],
    note: 'Most deaths were in Erciş. The sources disagree about the numbers by district, so all lights are there. A second earthquake on 9 November killed 40 more people.',
  },
  '2011-11-09': {
    story: [
      'On 9 November 2011, at 9:23 p.m., a magnitude 5.6 earthquake struck Edremit, in Van.',
      'It killed 40 people. Seventeen days had passed since the great earthquake of 23 October.',
    ],
    voice: [
      [0.1, 8.56],
      [9.16, 6.25],
    ],
    note: `${KANDILLI} ${NO_RUPTURE}`,
  },
  '2019-09-26': {
    story: [
      'On 26 September 2019, at 1:59 p.m., a magnitude 5.7 earthquake struck off the coast of Silivri, in İstanbul.',
      'It killed one person and injured 34.',
    ],
    voice: [
      [0.1, 9.49],
      [10.09, 2.65],
    ],
    note: `${NOAA} ${NO_RUPTURE}`,
  },
  '2020a': {
    story: [
      'This part of the East Anatolian Fault had been quiet since 1875.',
      'On the evening of 24 January, at 8:55, about 40 kilometres of it broke near Sivrice, but no continuous rupture was seen at the surface.',
      'The magnitude 6.8 earthquake killed 41 people and injured 1,631. Three years later, the same fault would break to the southwest.',
    ],
    voice: [
      [0.1, 4.91],
      [5.51, 9.65],
      [15.66, 10.47],
    ],
    note: 'The numbers of buildings are the sum of the surveys in Elazığ and Malatya.',
  },
  '2020-02-23': {
    story: [
      'On 23 February 2020, at 7:00 p.m., a magnitude 6.0 earthquake struck Başkale, in Van, on the border with Iran.',
      'It killed ten people.',
    ],
    voice: [
      [0.1, 9.12],
      [9.72, 1.05],
    ],
    note: `${NOAA} ${NO_RUPTURE}`,
  },
  '2020-06-14': {
    story: [
      'On 14 June 2020, at 5:24 p.m., a magnitude 5.9 earthquake struck Karlıova, in Bingöl.',
      'It killed one person and injured 35.',
    ],
    voice: [
      [0.1, 7.87],
      [8.47, 2.49],
    ],
    note: `${NOAA} ${NO_RUPTURE}`,
  },
  '2020b': {
    name: 'İzmir, off Samos',
    story: [
      'This time the fault was not on land. It was under the sea, north of the island of Samos.',
      'On 30 October, at 2:51 in the afternoon, part of the sea floor dropped. The small tsunami that followed dragged boats and cars along the shore.',
      'But the worst destruction was 70 kilometres away in Bayraklı, because the soft ground there made the shaking stronger. The magnitude 6.6 earthquake killed 117 people in Türkiye and injured 1,034.',
    ],
    voice: [
      [0.1, 5.35],
      [5.95, 9.19],
      [15.64, 14.29],
    ],
    note: 'Numbers for Türkiye. Two more people died on Samos. AFAD gave a magnitude of 6.6.',
  },
  '2022-11-23': {
    story: [
      'On 23 November 2022, at 4:08 a.m., a magnitude 6.1 earthquake struck Gölyaka, in Düzce.',
      'It killed two people and injured 63. Düzce was shaken again, 23 years after 1999.',
    ],
    voice: [
      [0.1, 8.45],
      [9.05, 7.08],
    ],
    note: `${NOAA} ${NO_RUPTURE}`,
  },
  '2023a': {
    story: [
      'On the night of 6 February, at 4:17, the region was asleep.',
      'The magnitude 7.7 earthquake began on a small side fault, then passed to the East Anatolian Fault. The rupture spread in both directions, more than 300 kilometres in total.',
      'Nine hours later, the same region would be shaken again.',
    ],
    voice: [
      [0.1, 4.73],
      [5.33, 12.72],
      [18.55, 3.34],
    ],
  },
  '2023b': {
    name: 'Pazarcık and Elbistan',
    story: [
      'At 1:24 in the afternoon, while people were still searching the rubble, the ground shook again.',
      'This time the Çardak fault in the north broke, with a magnitude of 7.6.',
      'Together, the two earthquakes devastated 11 provinces. In Türkiye they killed 53,537 people and injured more than 107,000.',
    ],
    voice: [
      [0.1, 5.63],
      [6.23, 4.76],
      [11.49, 10.86],
    ],
    note: 'Total of both earthquakes in Türkiye. In Syria, 8,476 more people died. The numbers by province are from an older count.',
  },
  '2023-02-20': {
    story: [
      'On 20 February 2023, at 8:04 p.m., a magnitude 6.3 earthquake struck Hatay.',
      'It killed six people and injured 764. Two weeks had passed since the earthquakes of 6 February.',
    ],
    voice: [
      [0.1, 8.48],
      [9.08, 8.18],
    ],
    note: `${NOAA} ${NO_RUPTURE}`,
  },
  '2023-02-27': {
    story: [
      'On 27 February 2023, at 12:04 p.m., a magnitude 5.2 earthquake struck Yeşilyurt, in Malatya.',
      'It killed two people and injured 260. Three weeks had passed since the earthquakes of 6 February.',
    ],
    voice: [
      [0.1, 10.27],
      [10.87, 7.68],
    ],
    note: `${NOAA} ${NO_RUPTURE}`,
  },
  '2025-06-03': {
    story: [
      'On 3 June 2025, at 2:17 a.m., a magnitude 5.8 earthquake struck off the coast of Marmaris, in Muğla.',
      'It killed one person.',
    ],
    voice: [
      [0.1, 10.38],
      [10.98, 1.28],
    ],
    note: `${NOAA} ${NO_RUPTURE}`,
  },
  '2025-08-10': {
    story: [
      'On 10 August 2025, at 7:53 p.m., a magnitude 6.1 earthquake struck Sındırgı, in Balıkesir.',
      'It killed one person and injured 52.',
    ],
    voice: [
      [0.1, 8.22],
      [8.82, 2.92],
    ],
    note: `${NOAA} ${NO_RUPTURE}`,
  },
};
