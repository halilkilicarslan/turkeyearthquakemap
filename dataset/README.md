# Türkiye Earthquake Dataset

The data of [turkeyearthquakemap.app](https://turkeyearthquakemap.app/) as tables: 103 deadly earthquakes since 1900 with every value of every source, the earthquakes of magnitude 3 and above since 1990, active faults, and the seismic hazard of 81 provinces and 973 districts.

It describes past earthquakes and a published model of the hazard. It is no forecast and no basis for engineering or safety decisions. The official values are those of AFAD.

> **There is no common licence.** The values of Kandilli Observatory may be used with attribution, but commercially only with the written permission of Boğaziçi University. See [Terms](#terms) before you use the files.

## Files

| File                       | One row or feature is                                                                      |
| -------------------------- | ------------------------------------------------------------------------------------------ |
| `events.csv`               | A deadly earthquake since 1900, with the values that the site shows                        |
| `event_values.csv`         | One value of one source for an earthquake: magnitude, deaths, injured or buildings         |
| `deaths_by_area.csv`       | The deaths in one province, for six earthquakes. Often an older count than the total       |
| `sources.csv`              | A source with its link and terms                                                           |
| `ruptures.geojson`         | The line of a rupture, for 14 earthquakes                                                  |
| `shaking_maps.csv`         | Whether an earthquake has a shaking map, or why not                                        |
| `station_records.csv`      | A recording of a seismic station                                                           |
| `catalogue_since_1990.csv` | An earthquake of magnitude 3 and above                                                     |
| `faults.geojson`           | An active fault                                                                            |
| `places.csv`               | A province or district: hazard, nearest fault, earthquakes of magnitude 4 and above nearby |
| `place_outlines.geojson`   | The border of a province or district, as lines                                             |
| `datapackage.json`         | Names and types of all columns of the CSV files                                            |

### JSON

The same data for programs, written from the same rows as the CSV files:

| File                        | Content                                                                                                      |
| --------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `events.json`               | The 103 earthquakes. Each one also holds its `values`, `deaths_by_area`, `shaking_map` and `station_records` |
| `sources.json`              | The sources and their terms                                                                                  |
| `catalogue_since_1990.json` | The catalogue                                                                                                |
| `places.json`               | The provinces and districts                                                                                  |

The names are those of the CSV columns. Unknown is `null`, yes and no are `true` and `false`. The terms are the same too.

Images, waveforms and the hazard grid are not copied here. They are in `public/data` and `data`, see [DATA_LICENSES.md](../DATA_LICENSES.md).

## How to read it

- **An empty cell means unknown**, never zero. In JSON it is `null`.
- `event_id` is the link of the earthquake on the site, such as `1999-izmit` in `turkeyearthquakemap.app/map/1999-izmit/`. It connects the files and does not change. `source_id` connects to `sources.csv`, several are separated by `;`.
- Coordinates are WGS 84 in degrees. Units: km for length and depth, m for slip, g for acceleration, mm per year for the slip rate of a fault. `pga_475` is the peak ground acceleration on rock with a return period of 475 years.
- `date_local` and `time_local` are the time in Türkiye on that day, `date_utc` is UTC.
- `magnitude_type` is Ms, Mw, mb or ML. Different types can differ by some tenths for the same earthquake.
- `position_quality` is `district centre` where no epicentre was found, and `approximate start of the rupture` where the site shows an approximate starting point near the drawn rupture. Neither has a `position_source`: do not use them as measured epicentres.
- `check` says how far a value was verified: `compared` = found on 25 or 26 December 2026 in the source, or in one of them where several are named. `open` = no source is recorded for this value, at the moment there is none. `open` in a `_source` column means the same. A few numbers of buildings are sums or differences of numbers in the source (2011 Van, 2020 Elazığ).
- The two earthquakes of 6 February 2023 have one common number of losses. It is in the row of the second one, so that a sum does not count it twice.
- `losses_scope` and `scope` say what a number covers. NOAA often counts all countries.
- Building counts do not measure the same thing in every source, do not compare them.

## Known limits

- The site shows a different magnitude than AFAD for eight earthquakes: 1935 Digor, 1941 Erciş, 1976 Çaldıran, 1983 Horasan, 1995 Dinar, 2003 Bingöl, 2022 Gölyaka and 2023 Hatay. Both values are in `event_values.csv` and on the card.
- The number of deaths differs from the table of AFAD for eleven, most of all for 1924 Horasan (60, AFAD 161), 1935 Digor (540, AFAD 200) and 1943 Ladik (4,016, AFAD 2,824).
- Ten of the 14 earthquakes with a rupture have an approximate start instead of a measured epicentre, 3 to 55 km from the epicentre of NOAA.
- The magnitude of 1967 Mudurnu (7.1) is from an older page of Kandilli. AFAD and the table of Kandilli have 6.8.
- For Düzce 1999, 710 deaths are those of Düzce province alone. The total in the same source is 763, other totals go up to 894.
- Some sources are press articles that quote an official statement or report, see `kind` in `sources.csv`.
- NOAA gives 9,111 injured for Bingöl 1971. That is doubtful, it is the number of damaged buildings in the table of Kandilli.
- The catalogue has no event ids, times or magnitude types yet, the faults have no ids of GEM.
- More in [Known limits of the data](../DATA_LICENSES.md#known-limits-of-the-data).

## Terms

| Data                                                                                                             | Terms                                                                                                                                 |
| ---------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Values of Kandilli Observatory: `terms` in `event_values.csv`, `commercial_use_needs_permission` in `events.csv` | Name Kandilli Observatory. Commercial use only with the written permission of Boğaziçi University ([notice, in the footer][kandilli]) |
| Values of NOAA                                                                                                   | Unrestricted access, NOAA asks to be [cited](https://doi.org/10.7289/V5TD9V7K)                                                        |
| Values of AFAD, papers and press                                                                                 | No licence stated or not checked, see `sources.csv`. Name the source                                                                  |
| `catalogue_since_1990`, `shaking_maps.csv`                                                                       | Public domain (USGS)                                                                                                                  |
| `faults.geojson`, `ruptures.geojson`                                                                             | CC BY-SA 4.0, GEM Global Active Faults Database, Styron and Pagani 2020                                                               |
| `places`, `place_outlines.geojson`                                                                               | ODbL 1.0, © OpenStreetMap contributors, Overture Maps. The hazard columns: CC BY 4.0, ESHM20, Danciu et al. 2021                      |
| `station_records.csv`                                                                                            | CC BY 4.0, AFAD Turkish National Strong Motion Network processed by ESM, and GEOFON                                                   |

[kandilli]: http://www.koeri.boun.edu.tr/sismo/2/deprem-bilgileri/buyuk-depremler/

## Changing it

Do not edit the files here, `npm run data:dataset` writes them. The values of the sources are in `scripts/data/dataset/source-values.json`, everything else comes from the files of the site. The monthly refresh of the catalogue runs it too, and `npm run test:data` fails if the files are out of date.
