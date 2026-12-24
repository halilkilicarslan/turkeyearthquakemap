# Türkiye Deprem Haritası

![3D map of Türkiye, the North and East Anatolian faults glow orange](public/cover.jpg)

An open source, interactive 3D map of earthquakes in Türkiye: the active faults, every deadly earthquake since 1900, and the seismic hazard of each province and district. Built with [three.js](https://threejs.org), runs in the browser. The user interface is in Turkish.

| Since 1900                                                          | One earthquake                                                           |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| ![Overview: hazard colours, faults and earthquakes](docs/map.jpg)   | ![The wave of 6 February 2023 spreads over the map](docs/earthquake.jpg) |
| **Places shaped by the fault**                                      | **The film**                                                             |
| ![İzmit Bay and Lake Sapanca lined up on a fault](docs/terrain.jpg) | ![The silent fault below the Sea of Marmara in the film](docs/film.jpg)  |

Data and terrain in the pictures: GEM, ESHM20, USGS, Copernicus DEM, © OpenStreetMap contributors, Overture Maps, NOAA, Natural Earth. Details: [DATA_LICENSES.md](DATA_LICENSES.md).

## Features

- Expected ground acceleration for 81 provinces and their districts
- 103 deadly earthquakes since 1900: 14 with an animated rupture, the others with epicentre, casualties and damage
- A link for every earthquake: add `#1999-izmit` or `#2023-pazarcik` to the address and the map opens there
- More than 14,000 earthquakes below the ground
- Real terrain, 90 m for the whole country and 30 m in eight regions, with lakes and the sea floor
- A tour of twelve places shaped by a fault
- "Deprem Kuşağı: Türkiye", a short documentary from the 1939 Erzincan earthquake to the Sea of Marmara

## Getting started

You need Node.js 22.12 or newer.

```sh
npm ci
npm run dev
```

`npm run build` writes the site to `dist/`. It runs on any static server, also in a subfolder.

The voice of the narrator is not in the repository ([why](DATA_LICENSES.md#anlatıcı-sesi), in Turkish). The film plays `public/narration.mp3` and the earthquake cards play `public/narration/<earthquake id>.mp3` if the files exist. Without them the narration stays on screen as text.

> **Status:** The app was ported from a working prototype. Names in the code and in the data files are English. Short names inside the GLSL shaders, HTML ids and CSS classes are still Turkish.

## What this map is not

The map shows past earthquakes and published scientific models. It does not predict earthquakes and does not say whether a building is safe. It is an independent project and not the official Turkish Earthquake Hazard Map. For official information see [AFAD](https://www.afad.gov.tr).

## Contributing

To report a bug, correct data or write code, see [CONTRIBUTING.md](CONTRIBUTING.md#in-english). Direct pushes to `master` are disabled, every change arrives as a pull request.

## License

The code is licensed under [MIT](LICENSE). **The data is not**, each source has its own terms: [DATA_LICENSES.md](DATA_LICENSES.md).

## Türkçe

Türkiye'nin faylarını, 1900'den bugüne can kaybı olan 103 depremi ve deprem tehlikesini üç boyutlu gösteren açık kaynak bir harita. Deprem tahmini yapmaz, resmî bilgi için [AFAD](https://www.afad.gov.tr) kaynaklarını kullan. Hata bildirmek ya da katkı vermek için [katkı rehberine](CONTRIBUTING.md) bak, Türkçe issue açabilirsin.
