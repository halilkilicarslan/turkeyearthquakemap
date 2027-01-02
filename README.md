# Türkiye Deprem Haritası

[![3D map of Türkiye, the North and East Anatolian faults glow orange](public/cover.jpg)](https://turkeyearthquakemap.app/)

**Live: [turkeyearthquakemap.app](https://turkeyearthquakemap.app/)** · Türkçe: [turkiyedepremharitasi.com](https://turkiyedepremharitasi.com/)

An open source, interactive 3D map of earthquakes in Türkiye: the active faults, 103 deadly earthquakes since 1900, the seismic hazard of each province and district, and a five minute documentary with a narrator. Built with [three.js](https://threejs.org), runs in the browser. In Turkish and English.

| Since 1900                                                          | One earthquake                                                           |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| ![Overview: hazard colours, faults and earthquakes](docs/map.jpg)   | ![The wave of 6 February 2023 spreads over the map](docs/earthquake.jpg) |
| **Places shaped by the fault**                                      | **The film**                                                             |
| ![İzmit Bay and Lake Sapanca lined up on a fault](docs/terrain.jpg) | ![The silent fault below the Sea of Marmara in the film](docs/film.jpg)  |

**Contents:** [What you can do](#what-you-can-do) · [Getting started](#getting-started) · [Data and sources](#data-and-sources) · [How the numbers are chosen](#how-the-numbers-are-chosen) · [Sound and narrator](#sound-and-narrator) · [How it works](#how-it-works) · [Hosting](#hosting) · [What this map is not](#what-this-map-is-not) · [Contributing](#contributing) · [License](#license)

## What you can do

- **Overview.** Watch 103 deadly earthquakes appear in order of time on a map coloured by seismic hazard.
- **Anniversaries.** On the day of the year an earthquake happened, a small card on the opening view remembers the people who died and leads to that earthquake. [`?day=2026-12-27`](https://turkeyearthquakemap.app/?day=2026-12-27) shows the card of another day.
- **One earthquake.** Each has a card with a short story, casualties and damage. For 14 of them the rupture runs along the fault while the waves spread and reach the cities. The other 89 show the epicentre.
- **Shaking map.** For 60 earthquakes the estimated intensity of USGS ShakeMap spreads over the terrain with the wave. Choose a point to read it.
- **Links.** Every earthquake has its own address: [`/map/1999-izmit/`](https://turkeyearthquakemap.app/map/1999-izmit/) opens the map there. So does every province, [`/map/izmir/`](https://turkeyearthquakemap.app/map/izmir/), and every district, together with its province: [`/map/ankara/?district=golbasi`](https://turkeyearthquakemap.app/map/ankara/?district=golbasi). In Turkish the folder is `/harita/`.
- **Pages.** Each of the 103 earthquakes also has a page without the 3D map, with its numbers, every source and a still of the map, such as [`/earthquake/1999-izmit/`](https://turkeyearthquakemap.app/earthquake/1999-izmit/), in Turkish [`/deprem/1999-izmit/`](https://turkiyedepremharitasi.com/deprem/1999-izmit/). [`/earthquake/`](https://turkeyearthquakemap.app/earthquake/) lists them all.
- **The film.** "Earthquake Belt: Türkiye" ("Deprem Kuşağı: Türkiye") tells the chain of earthquakes from Erzincan 1939 to İzmit 1999, February 2023 and the silent fault below the Sea of Marmara.
- **Places shaped by the fault.** A tour of twelve lakes, valleys and plains, in the order of the faults.
- **Provinces and districts.** Expected ground acceleration, distance to the nearest fault and the earthquakes since 1990 for 81 provinces and 973 districts.
- **Recent earthquakes.** The last 24 hours or 7 days in and around Türkiye, magnitude 2 and above with a filter, read live from EMSC: [`/map/recent-earthquakes/`](https://turkeyearthquakemap.app/map/recent-earthquakes/). SİSMAR, an independent project with more of the small earthquakes, can be chosen as a second source. Its uncertain solutions are hollow points. If a source does not answer, the card says so and the rest of the map works as before.
- **How the ground moved in 2023.** Satellite measurements of the February 2023 earthquakes move the ground of the map, enlarged 2,000 times. Choose a point to see how many metres it really moved: [`/map/2023-ground-movement/`](https://turkeyearthquakemap.app/map/2023-ground-movement/).
- **Satellite images.** Six places before and after the earthquakes of 6 February 2023, up to September 2026, with a line to drag between two dates: [`/map/satellite-antakya/`](https://turkeyearthquakemap.app/map/satellite-antakya/). The images are from Sentinel-2, 10 m per pixel, and lie on the relief.
- **Below the ground.** 14,302 earthquakes since 1990 at their depth.

## Getting started

You need Node.js 22.13 or newer.

```sh
npm ci
npm run dev
```

`npm run build` writes the site to `dist/`. It runs on any static server, also in a subfolder. The code in this repository does not track visitors. Everything in the build comes from the site itself, the font too. Only the view of the recent earthquakes asks another service, EMSC, when a visitor opens it.

There is one small piece of server code, [`worker/index.js`](worker/index.js). It hands on the list of SİSMAR, which a browser may not read from another site. Without it, on a plain static server, only that second source is missing.

The live site does count visits: Cloudflare, which hosts it, adds the script of [Cloudflare Web Analytics](https://developers.cloudflare.com/web-analytics/) to the pages. It measures page views and loading times. According to Cloudflare it [stores nothing in the browser](https://developers.cloudflare.com/speed/observatory/rum-beacon/#privacy-information), no cookies either, and [does not fingerprint individuals](https://developers.cloudflare.com/web-analytics/data-metrics/core-web-vitals/#information-collected). The script is not part of this repository, a copy of your own does not have it unless you turn it on.

What the live site processes is on its privacy page, [`/gizlilik/`](https://turkiyedepremharitasi.com/gizlilik/) and [`/privacy/`](https://turkeyearthquakemap.app/privacy/), written by [`scripts/pages/privacy.mjs`](scripts/pages/privacy.mjs). It has to change together with the settings in Cloudflare: "JavaScript detections" stays off in both zones, because it sets a cookie.

The recordings of the narrator are not in the repository, see [Sound and narrator](#sound-and-narrator). Everything works without them.

## Data and sources

Full list with licences and known limits: [DATA_LICENSES.md](DATA_LICENSES.md). The app shows the sources of single numbers under "Yöntem ve kaynaklar" (methods and sources).

| What                           | Source                                                                                                                                                                                                                                             |
| ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Active faults                  | [GEM Global Active Faults Database](https://github.com/GEMScienceTools/gem-global-active-faults), Styron and Pagani 2020                                                                                                                           |
| Seismic hazard                 | [ESHM20](https://doi.org/10.12686/a15), the 2020 European Seismic Hazard Model, Danciu et al. 2021. Peak ground acceleration on rock, 475 year return period                                                                                       |
| Earthquakes with deaths        | [Kandilli Observatory, Büyük Depremler](http://www.koeri.boun.edu.tr/sismo/2/deprem-bilgileri/buyuk-depremler/), [NOAA NCEI Significant Earthquake Database](https://doi.org/10.7289/V5TD9V7K)                                                     |
| Magnitudes and casualties      | AFAD, the disaster agency of Türkiye, for the 14 earthquakes with a rupture where it has a number. [AFAD table in the 2023 earthquake report](https://www.sbb.gov.tr/wp-content/uploads/2023/03/2023-Kahramanmaras-ve-Hatay-Depremleri-Raporu.pdf) |
| Earthquakes since 1990         | [USGS ComCat](https://earthquake.usgs.gov/data/comcat/), magnitude 3 and above                                                                                                                                                                     |
| Earthquakes of the last 7 days | [EMSC](https://www.seismicportal.eu), read live by the browser of the visitor. By choice [SİSMAR](https://berat623.github.io/Deprem/), an independent project, through this site                                                                   |
| Ground movement of 2023        | [Nergizci et al. 2025](https://doi.org/10.5281/zenodo.14927371), Sentinel-1, CC BY 4.0. Rupture: [USGS](https://doi.org/10.5066/P985I7U2)                                                                                                          |
| Shaking intensity              | [USGS ShakeMap](https://earthquake.usgs.gov/data/shakemap/), [Atlas v4](https://doi.org/10.5066/P98ATOGZ) until 2020. Model estimates, shown for 60 of the 103 earthquakes                                                                         |
| Terrain                        | [Copernicus DEM](https://registry.opendata.aws/copernicus-dem/), 90 m for the whole country, 30 m in eight regions                                                                                                                                 |
| Sea floor                      | [NOAA ETOPO 2022](https://www.ncei.noaa.gov/products/etopo-global-relief-model)                                                                                                                                                                    |
| Satellite images               | [Copernicus Sentinel-2](https://registry.opendata.aws/sentinel-2-l2a-cogs/), contains modified Copernicus Sentinel data 2022 to 2026                                                                                                               |
| Land cover                     | [Natural Earth II](https://www.naturalearthdata.com)                                                                                                                                                                                               |
| Borders, lakes, reservoirs     | © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, [Overture Maps](https://overturemaps.org)                                                                                                                                 |
| Population                     | TÜİK, Address Based Population Registration System 2025                                                                                                                                                                                            |

**As a dataset:** [`dataset/`](dataset/README.md) has the data as CSV, JSON and GeoJSON, with every value of every source for the 103 deadly earthquakes. It has no common licence, the values of Kandilli Observatory need permission for commercial use.

Papers behind the ruptures and the film:

- **1939 to 1999, the chain on the North Anatolian Fault:** Barka 1996, [Zabcı et al. 2011](https://aj.tubitak.gov.tr/earth/issues/yer-11-20-4/yer-20-4-4-0910-48.pdf), [Hartleb et al. 2002](https://web.itu.edu.tr/~cakirz/papers/hartlebetal2002.pdf)
- **1957 and 1967, length of the ruptures:** [Kandilli Observatory](http://www.koeri.boun.edu.tr/depremmuh/eqspecials/kocaeli/eqhistory.htm)
- **İzmit 1999:** [Barka et al. 2002](https://web.itu.edu.tr/~cakirz/papers/barkaetal2002.pdf)
- **Van 2011:** [Elliott et al. 2013](https://pubs.usgs.gov/publication/70047707)
- **Pazarcık and Elbistan 2023:** [length and slip](https://link.springer.com/article/10.1038/s41598-024-55009-5), duration from [USGS](https://pubs.geoscienceworld.org/ssa/tsr/article/3/2/156/623590/Rapid-Characterization-of-the-February-2023) and [a 2023 rupture model](https://www.nature.com/articles/s43247-023-01030-x)
- **Movement of the plates:** [Reilinger et al. 2006](https://doi.org/10.1029/2005JB004051)

## How the numbers are chosen

- Every number has a source. If sources disagree, the card or the methods page gives the second number too.
- AFAD magnitudes take priority. The one exception among the 14 earthquakes with a rupture is 1967: 7.1 from Kandilli, AFAD has 6.8. International catalogues differ slightly: USGS lists 7.8 for Pazarcık, AFAD 7.7.
- Province totals are often older counts than the national total, so they do not always add up to it.
- Without a published rupture there is no line on the map, only an epicentre.
- Heights are exaggerated five times and depths two times, otherwise neither would be visible.
- Speeds are simplified: ruptures run at 3 km/s, S waves at 3.5 km/s, P waves at 6 km/s.

## Sound and narrator

**The narrator is not a real person.** The voice was generated with Google Gemini.

|                    |                                                                                                                                                                                                                                                                                                                                                                                                            |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tool               | Speech generation in [Google AI Studio](https://aistudio.google.com/generate-speech)                                                                                                                                                                                                                                                                                                                       |
| Voice character    | **Charon**, described there as "Informative, lower pitch"                                                                                                                                                                                                                                                                                                                                                  |
| Model              | Gemini text to speech. The last recording, 24 December 2026, used `gemini-3.8-flash-tts`. The model name of the recordings from the day before was not written down                                                                                                                                                                                                                                        |
| Style instruction  | Turkish: "Calm, serious documentary narrator. Measured, even pace, clear diction, restrained emotion, native Istanbul Turkish. A clear pause of one second between paragraphs." English: the same with "neutral international English. Turkish place names pronounced as a native Turkish speaker would" instead of "native Istanbul Turkish"                                                              |
| Language           | Turkish and English, one set of recordings each. In the Turkish film, dates and numbers were written out as words so that the voice reads them correctly                                                                                                                                                                                                                                                   |
| Extent             | Per language: the film (about 4.5 minutes of recording) and one recording for each of the 103 earthquakes (about 28 minutes in Turkish, 26 in English)                                                                                                                                                                                                                                                     |
| Text               | Drafted with Claude, an AI assistant, then edited and approved by the owner of the project before it was recorded. The film and the cards show the same story as captions, see `src/content/`. The text as it was given to the voice is in [`data/spoken-text.json`](data/spoken-text.json) for most Turkish recordings and in [`data/spoken-text-en.json`](data/spoken-text-en.json) for the English ones |
| Check              | Every recording was transcribed with Whisper and compared with its text. Place names that came out wrong, such as Kütahya, Varto or Pülümür in Turkish and Sındırgı or Erciş in English, were recorded again. In the English recordings some names stay shortened, Karlıova sounds like "Karlova"                                                                                                          |
| Finishing (ffmpeg) | High pass at 60 Hz, loudness matched to −17 LUFS, mono MP3, 96 kbit/s                                                                                                                                                                                                                                                                                                                                      |

**The recordings are not in this repository.** The terms for passing on generated speech under an open licence are not clear, so they stay out and are not covered by the MIT licence. The app looks for these files and shows the text alone if they are missing:

- `public/narration.mp3` for the film, `public/narration/en/film.mp3` in English. `NARRATION_CUES` in `src/content/film.js` and `ENGLISH_NARRATION_CUES` in `src/content/en/film.js` say which part plays at which second
- `public/narration/<earthquake id>.mp3` for the cards, `public/narration/en/<earthquake id>.mp3` in English. `voice` in `src/content/earthquakes.js`, `src/content/point-earthquakes.js` and `src/content/en/earthquakes.js` holds the start and length of each step

To use another voice, record the same text, put your files there and adjust these times.

**All other sounds are synthesised in the browser** with the Web Audio API, in [`src/audio.js`](src/audio.js). No recording or sample is used:

- a constant low hum
- a light, quick tremor when the P wave reaches the point in view, before the strong wave
- a rumble, a rattle and middle tones that follow the wave on the screen: filtered noise, stronger when the S wave arrives. The middle tones are there for the loudspeakers of phones, which play little of the rumble
- a low thud when the first strong wave arrives
- a crackle while the fault ruptures

A larger earthquake sounds deeper and longer. The camera moves with the same two waves, see [`src/shaking.js`](src/shaking.js). The sounds are not recordings of an earthquake. They fade down while the narrator speaks, and sound starts only when the visitor chooses an earthquake or the film. Once turned off, it stays off. An iPhone on silent plays it too (iOS 17 or newer), because the visitor started it.

## How it works

Plain JavaScript modules, [three.js](https://threejs.org) and [Vite](https://vite.dev), no framework.

| Folder         | Content                                                                                      |
| -------------- | -------------------------------------------------------------------------------------------- |
| `src/content/` | Earthquakes, cities, film script, tour stops. The text is here                               |
| `src/scene/`   | The 3D scene: terrain, faults, ruptures, lights, aftershocks                                 |
| `src/modes/`   | The views: overview, earthquake, recent, satellite, depth, tour, province                    |
| `src/film/`    | Film and sound                                                                               |
| `src/ui/`      | Labels, charts, buttons, search, keyboard                                                    |
| `public/data/` | Data files, see [DATA_LICENSES.md](DATA_LICENSES.md)                                         |
| `dataset/`     | The same data as CSV, JSON and GeoJSON, written by `npm run data:dataset`                    |
| `worker/`      | The script of the live site for the list of SİSMAR                                           |
| `scripts/`     | Checks and the scripts that build the terrain, the hazard layer and the earthquake catalogue |
| `tests/`       | Data tests and browser tests                                                                 |

The terrain loads in three steps: a small map of the whole country first, then detailed tiles where the visitor looks, then 30 m terrain in the close-ups. The film depends only on its current second, so it can be paused and scrubbed.

**Pages of the earthquakes.** `scripts/pages/` writes them with every build, from `src/content/` and `dataset/`. Names and notes that only the pages need are in [`scripts/pages/content.mjs`](scripts/pages/content.mjs). After a new earthquake, `npm run data:sitemaps` adds its page to the sitemaps. `npm run images:pages` draws their pictures from the 3D map into `public/earthquakes/`, the names of the towns lie on top as text. The smaller `-share.jpg` beside each is what a shared link shows. An address that does not exist gets `404.html`, written by `scripts/pages/not-found.mjs`.

**Pages of provinces.** Each of the 81 provinces has one at `/il/<name>/` and `/province/<name>/`, `/il/` and `/province/` list them. The cards of provinces and districts link there. `scripts/pages/places.mjs` writes them from the numbers of the province cards, `npm run images:provinces` draws their pictures into `public/places/`. Both domains serve the pages of both languages, their `canonical` address names the right domain.

**Addresses of the map.** `src/content/map-paths.js` holds the addresses, `src/address.js` opens them and keeps the address bar up to date. The build writes a copy of the map for each one (`scripts/pages/map-views.mjs`) with its own title, description and preview picture, because there is no server code. For earthquakes and provinces the `canonical` address is their page with the numbers, the other views are in the sitemap themselves.

**Other pages.** `/yontem-ve-kaynaklar/` and `/methods-and-sources/` show the text of the methods dialog, taken from `index.html` and `en/index.html`. `/belgesel/` and `/documentary/` are about the film, with the text of its captions. The film itself plays at `/harita/belgesel/` and `/map/documentary/`, where it waits for a click, because browsers allow no sound without one.

**Languages.** `index.html` is the Turkish page, `en/index.html` the English one. Both run the same code, and [`src/language.js`](src/language.js) picks the text: short ones stand side by side as `t('Dinle', 'Listen')`, the stories and captions are in `src/content/en/`. The tests check that both pages have the same elements and that both texts have the same numbers.

The app was ported from a working prototype. Names in the code and in the data files are English. Short names inside the GLSL shaders, HTML ids and CSS classes are still Turkish.

## Hosting

The live site runs on [Cloudflare Workers static assets](https://developers.cloudflare.com/workers/static-assets/), set up in `wrangler.jsonc`:

- Cloudflare builds every commit on `master` with `npm run build` and deploys `dist/`. Headers are in `public/_headers`.
- Only `/api/sismar` runs a script, `worker/index.js`. A single [Durable Object](https://developers.cloudflare.com/durable-objects/), `worker/sismar-list.js`, asks SİSMAR for all data centres together, at most once in 60 seconds, also after an error. Visitors who come at the same time share one request, and each data centre keeps a copy until the next one is allowed. SİSMAR sometimes needs 45 seconds: the object waits up to 50, and visitors get the last list after 3 seconds, if it is less than 10 minutes old. A preview has an object of its own. These requests count towards the daily limit of the free plan, 100,000 for all Workers of the account. Above it this address answers with an error, the static files go on.
- Cloudflare Web Analytics is turned on for both domains in the Cloudflare dashboard, not in `wrangler.jsonc`. Cloudflare adds its script when it delivers a page, see [Getting started](#getting-started).
- Every pull request from this repository gets its own preview address, without the recordings of the narrator.
- The recordings of the narrator are not in the repository, so a second Worker, `earthquake-audio`, serves `/narration*` on the same address. New recordings are uploaded there by hand. It needs a route for each domain, `turkiyedepremharitasi.com/narration*` and `turkeyearthquakemap.app/narration*`.
- Each language has its own domain, and both domains serve the same files. `turkiyedepremharitasi.com/` is the Turkish page. `turkeyearthquakemap.app/` is the English one: a URL rewrite rule in Cloudflare serves the files of `/en/` there, without changing the address.
- Redirect rules in Cloudflare lead `/en/` of both domains to `turkeyearthquakemap.app/`, and `turkeyearthquakemap.app/tr/` to `turkiyedepremharitasi.com/`. Cloudflare runs redirects before rewrites, so the two do not loop.
- Both domains also serve the same `robots.txt`. It names one sitemap for each domain, `sitemap-tr.xml` and `sitemap-en.xml`, because a sitemap may only list pages of its own domain. For Google to crawl the site, Cloudflare must not block AI training bots: it counts Googlebot and Bingbot among them ([announcement](https://blog.cloudflare.com/content-independence-day-ai-options/)).
- These rules are not in `wrangler.jsonc` because a Worker script in front of every page would count towards the daily request limit, and static files do not. Previews and local copies have no such rules, the English page is at `/en/` there.

For a copy of your own, change `name` and `routes` in `wrangler.jsonc`, and the address in the `canonical`, `alternate`, `og:url` and `og:image` tags and the structured data of `index.html` and `en/index.html`, in `public/robots.txt` and in `public/sitemap-*.xml`.

## Posts on X

[`post-earthquakes.yml`](.github/workflows/post-earthquakes.yml) posts recent earthquakes on the X account of the map, with a picture drawn from the 3D map. The code is in `scripts/x-posts/`, nothing of it is part of the site.

- **Which ones:** magnitude 4.5 and above on the map, from EMSC, 10 to 90 minutes after the earthquake. At most 6 posts in 24 hours, beyond that only magnitude 5.5 and above.
- **What they say:** magnitude, place and time in Turkish and English, that the first data may change, AFAD for official information and EMSC as the source. Nothing about damage or victims. It is not a warning system: GitHub starts the runs every five minutes at best, often later.
- **Memory:** there is none besides the account itself. Before a post the last 24 hours of the account are read. If that fails, nothing is posted. An automatic post deleted within 90 minutes would be posted again, so turn the posts off first.
- **On and off:** the repository variable `X_POSTS_ENABLED` has to be `true`.
- **Keys:** four repository secrets. `X_CLIENT_ID` and `X_CLIENT_SECRET` are from an app of the type "Automated App / Bot" in [console.x.com](https://console.x.com) with the callback address `http://127.0.0.1:8765/callback`. `node scripts/x-posts/connect.mjs`, run once on your own computer, gives `X_REFRESH_TOKEN`. It works only once, so every run that uses it stores the next one. For that `X_SECRETS_TOKEN` is a fine-grained token of GitHub for this repository only, with the permission "Secrets: read and write".
- **If the connection is lost,** the runs fail and nothing is posted. Run `connect.mjs` again. X ends a refresh token that was not used for about six months.
- **Trial:** "Run workflow" in the Actions tab draws the latest earthquake and posts nothing. If the keys are there, it also checks that they can read the account.
- GitHub turns off scheduled workflows after 60 days without activity in the repository.

## What this map is not

The map shows past earthquakes and published scientific models. It does not predict earthquakes and does not say whether a building is safe. It is an independent project and not the official Turkish Earthquake Hazard Map. For official information see [AFAD](https://www.afad.gov.tr).

## Contributing

To report a bug, correct data or write code, see [CONTRIBUTING.md](CONTRIBUTING.md). A wrong number is as important as a bug. Issues in Turkish are welcome. Direct pushes to `master` are disabled, every change arrives as a pull request.

## License

The code is licensed under [MIT](LICENSE). **The data is not**, each source has its own terms: [DATA_LICENSES.md](DATA_LICENSES.md). If you share a picture of the map, name its sources: GEM, ESHM20, USGS, Copernicus DEM, © OpenStreetMap contributors, Overture Maps, NOAA, Natural Earth.
