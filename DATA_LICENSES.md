# Data licences

The [MIT licence](LICENSE) covers only the **code** in this repository. The data comes from the sources below and is distributed under their own licences. If you use a data file, you have to follow the terms in its row.

| File                                                                                                         | Content                                                        | Source                                                                                                                                                                                  | Licence                                |
| ------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------- |
| `public/data/faults.json`                                                                                    | Active faults                                                  | [GEM GAF-DB](https://github.com/GEMScienceTools/gem-global-active-faults), Styron and Pagani 2020                                                                                       | CC BY-SA 4.0                           |
| `public/data/ruptures.json`                                                                                  | Earthquake ruptures                                            | Cut from the GEM fault lines at the published ends of the ruptures                                                                                                                      | CC BY-SA 4.0                           |
| `public/data/provinces.json`, `public/data/districts.json`                                                   | Borders of provinces and districts                             | © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, Overture Maps                                                                                                  | ODbL 1.0                               |
| Ground acceleration in the same two files, `data/eshm20_pga_475.csv`                                         | Seismic hazard, 475 year return period                         | [ESHM20](https://doi.org/10.12686/a15), Danciu et al. 2021, [EFEHR service](https://efehr-services.ethz.ch/hazard/api/docs)                                                             | CC BY 4.0                              |
| `public/data/earthquakes.csv`                                                                                | Earthquakes since 1990                                         | [USGS ComCat](https://earthquake.usgs.gov/data/comcat/), downloaded with `npm run data:earthquakes`                                                                                     | Public domain (USGS)                   |
| `public/data/intensity/*`, `src/content/intensity.json`                                                      | Estimated shaking intensity of 60 earthquakes                  | [USGS ShakeMap](https://earthquake.usgs.gov/data/shakemap/), [Atlas v4](https://doi.org/10.5066/P98ATOGZ) until 2020, downloaded with `npm run data:intensity`                          | Public domain (USGS)                   |
| `public/data/base/color.webp`, `public/data/base/height.png`, `public/data/tiles/*`, `public/data/terrain/*` | Terrain: general map, whole country at 90 m, close-ups at 30 m | Built from several sources, see [below](#terrain)                                                                                                                                       | Per source, see below                  |
| `public/data/base/mask.png`                                                                                  | Red channel hazard, green land, blue the country               | Hazard ESHM20, land Copernicus DEM, lakes and country OpenStreetMap                                                                                                                     | Hazard CC BY 4.0, the rest as below    |
| `public/data/satellite/*`                                                                                    | Satellite images of six places, 2022 to 2026                   | Copernicus Sentinel-2, see [below](#satellite-images)                                                                                                                                   | Sentinel data licence, notice required |
| `public/data/recordings/2023a.json`, `public/data/recordings/2023b.json`                                     | What 26 stations measured on 6 February 2023                   | [AFAD, Turkish National Strong Motion Network](https://doi.org/10.7914/SN/TK), processed by [ESM 3.0](https://doi.org/10.13127/esm.3), Mascandola et al. 2026, see [below](#recordings) | CC BY 4.0                              |
| `public/data/recordings/2020a.json`                                                                          | What the station Arapgir measured on 24 January 2020           | [GEOFON](https://doi.org/10.14470/TR560404), GFZ                                                                                                                                        | CC BY 4.0                              |

`public/cover.jpg`, `public/cover-en.jpg` and `docs/*.jpg` are screenshots of the app (`npm run images`). The data and terrain in them come from the sources above, name the sources if you share them.

## Read live, not stored

The view "Recent earthquakes" asks [EMSC](https://www.seismicportal.eu/fdsn-wsevent.html), the Euro-Mediterranean Seismological Centre, for the last 7 days. The browser of the visitor does this, no copy is kept in this repository or on the site. The data is under CC BY 4.0, name EMSC as the source ([terms](https://seismicportal.eu/terms.html)). The values are preliminary and can differ from those of AFAD.

EMSC was chosen over the direct sources in December 2026: the service of AFAD rejects requests that come from a page on another site, the list of Kandilli cannot be read by such a page either and needs written permission for commercial use, and USGS lists very few of the small earthquakes in Türkiye.

## Recordings

`scripts/data/recordings/build.py` downloads the accelerations and changes them: one of the two horizontal directions, 50 values per second, scaled to the peak of each station.

AFAD registered its network under CC BY 4.0 ([record of the DOI](https://api.datacite.org/dois/10.7914/SN/TK)). ESM names a licence in every file: those of 6 February 2023 refer to the licence of the network. The files of older earthquakes, 1999 among them, say "unknown license", so they are not used here. The network of Kandilli (KO) is registered without a licence and is not used either. Checked on 25 December 2026. The site of AFAD's own database, TADAS, could not be reached for the check.

## Terrain

The scripts in `scripts/data/terrain` draw the terrain files from these sources:

| Source                                                                                                                                                                                                         | Used for                                          | Licence                                      |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- | -------------------------------------------- |
| [Copernicus DEM](https://registry.opendata.aws/copernicus-dem/) GLO-90 and GLO-30. © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018, provided under COPERNICUS by the European Union and ESA | Height, light and shadow                          | Copernicus DEM licence, attribution required |
| © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, [Overture Maps](https://overturemaps.org) 2026-12-16.0                                                                                | Lakes, reservoirs, wide rivers, border of Türkiye | ODbL 1.0                                     |
| [NOAA ETOPO 2022](https://www.ncei.noaa.gov/products/etopo-global-relief-model), 15 arc seconds                                                                                                                | Sea floor                                         | Public domain                                |
| [Natural Earth II](https://www.naturalearthdata.com)                                                                                                                                                           | Land cover and the tone of the ground             | Public domain                                |

## Satellite images

`public/data/satellite` contains modified Copernicus Sentinel data 2022, 2023, 2024 and 2026. The [licence](https://ads.atmosphere.copernicus.eu/licences/ec-sentinel) allows everybody to copy, change and distribute the data free of charge and asks for exactly this notice, with the years. The view shows it for the two images on the screen.

`scripts/data/satellite/build.py` cuts the images out of the [Sentinel-2 archive on AWS](https://registry.opendata.aws/sentinel-2-l2a-cogs/), which needs no account, and lists every scene. The red, green and blue bands (surface reflectance, 10 m) were projected to longitude and latitude and all went through the same tone curve. Nothing was painted, removed or adjusted for a single date. The images are part of the site, the browser of the visitor asks no other service for them.

- An image after the earthquakes is always compared with one from the same season before them: 25 January 2023 for winter, 12 September 2022 for autumn.
- One pixel is 10 m. Single collapsed buildings cannot be made out, most of all in the images of 9 February 2023. The images are not a damage assessment.
- The relief below them is exaggerated five times, steep slopes look stretched.

What the texts add to the images comes from: Nurdağı, [the governor on 14 February 2023](https://www.memurlar.net/haber/1055771/vali-duyurdu-felaket-orayi-yerle-bir-etti-o-ilcemizi-tamamen-yikip-kaldiriyoruz.html). İndere, [a news report of 19 August 2026](https://ensonhaber.com/adiyamanda-deprem-konutlariyla-yeni-bir-sehir-insa-edildi-h1558784). The fire in the port of İskenderun, [its start](https://www.dailysabah.com/business/transportation/fire-extinguished-at-turkiyes-quake-hit-iskenderun-port) and [its end](https://www.marinelink.com/news/iskenderun-port-resumes-operations-large-502829). An earlier announcement of 7 February was too early, smoke still rises in the image of 9 February. The landslide near İslahiye, [size and lake](https://dergipark.org.tr/tr/download/article-file/4110875) and [position](https://www.researchgate.net/figure/Overview-of-landslide-dam-at-Degirmencik-Creek-Basin-in-Islahiye-Gaziantep-N370053_fig3_381475188).

## Known limits of the data

- **Hazard values** are the raw ESHM20 grid from the EFEHR service (`data/eshm20_pga_475.csv`): rock (vs30 800 m/s), mean value, annual probability of exceedance 0.002103. The grid has a step of 0.1 degrees, smaller details are interpolated. `hazard` is the mean inside the border, `highestHazard` the highest value. Do not use them for engineering. The official values are in AFAD's Turkish Earthquake Hazard Map.
- **1939, deaths by province** come from a list of 32,741 people, the official total is 32,968.
- **Sources disagree for 1942, 1943 and 1944.** 1942: AFAD 3,000, an archive document of 25 December 1942 says 493. 1943: 4,016 announced in parliament, AFAD 2,824. 1944: AFAD 3,959, the list by province adds up to 4,270.
- **1957 and 1967** are not in AFAD's table of deadly earthquakes, their numbers come from secondary sources.
- **Which earthquakes are included?** All earthquakes with deaths in the table [Büyük Depremler](http://www.koeri.boun.edu.tr/sismo/2/deprem-bilgileri/buyuk-depremler/) of the Kandilli Observatory. The table gives no deaths after July 2004, so earthquakes of 5.0 and above from the record of [NOAA NCEI](https://doi.org/10.7289/V5TD9V7K) were added for that time. For earlier years, earthquakes that only NOAA lists were added if at least 10 people died. Earthquakes without a known magnitude were left out.
- **89 earthquakes have no rupture** (`src/content/point-earthquakes.js`), only their epicentre is shown. Position and number of injured come from NOAA, deaths and damage from Kandilli. For ten of them no epicentre was found, they are placed in the centre of the district. If the sources disagree, the card also gives the second number.
- **Shaking intensity** is a model of USGS, not a measurement. `stations` and `reports` in `src/content/intensity.json` count the observations that corrected it, 23 of the 60 maps have none. The values are rounded to 0.1 and thinned out to a grid of about one arc minute. `missing` says why an earthquake has no map: `none` USGS has none (24), `point` magnitude 7 or above but computed from a single point instead of the fault that broke (12), `centre` more than 25 km away from the epicentre of the site (6), `magnitude` more than 0.4 different and without observations (1). The map of 1939 gives Tokat an intensity of 4, where 6,826 people died.
- **1930**: the deaths cover both sides of the border, the epicentre is in Iran. **1988**: only the losses on the Kars side are counted.
- **The colours of the terrain are not a satellite image**, except in the view "Satellite images". They are a drawing, computed from height, slope and general land cover. Heights are exaggerated five times.
- **Shores of lakes** are as in OpenStreetMap. The part of Lake Tuz that dries out in summer is drawn in the colour of salt. The height data is from 2011 to 2015, the surface of reservoirs that were filled later (such as Ilısu) was levelled to the height of their shore.
- **Earthquakes since 1990** are all events of magnitude 3 and above in USGS ComCat between 25.3 and 45.1 degrees east and 35.4 and 42.5 degrees north. The first version of the file came from the collection [turkiye-deprem-verisi](https://github.com/Ayberkrk/turkiye-deprem-verisi), only from its USGS part. That collection had no earthquakes of 31 December in any year, they were added later.
- **Earthquakes near a province or district** are those of magnitude 4 and above inside the border or up to 30 km away from it. If the strongest magnitude occurs more than once, the card names the latest.
- The scripts that built the files for faults, ruptures and borders are not in the repository yet.

## Narrator voice

The narrator of the film and of the earthquake cards was generated with Google Gemini, voice **Charon**, in Google AI Studio. The terms for passing on the recordings are not clear, so the audio files (`public/narration.mp3` and `public/narration/`) are not in this repository and not covered by the MIT licence. How they were made: [Sound and narrator](README.md#sound-and-narrator).

All other sounds are synthesised in the browser by `src/audio.js` and are part of the code.

## Adding data

Add the file to the table above. `npm run check` makes sure that every file in `public/data` is mentioned here.
