# Contributing

Thank you for helping. This project is about real people who lost their lives, so two things matter most: **every number needs a source**, and **the tone stays respectful**.

## Workflow

1. Open an issue first, unless it is a small fix. It saves you work that might not be merged.
2. Fork the repository and create a branch from `master`.
3. Make your change and run `npm run check`.
4. Open a pull request to `master` and fill in the template.
5. When the checks pass and all conversations are resolved, the pull request is squashed into one commit and merged.

Nobody pushes to `master` directly, not even the owner.

## Language

Commit messages, pull requests, documents, code and comments are in English. The site itself is in Turkish and English. Issues can be in Turkish or English. If your English is not perfect, open the pull request anyway, we will fix the text together.

## Branch names

`type/short-description`: `feat/district-scenario`, `fix/mobile-menu`, `data/1939-casualties`.

## Commit messages and pull request titles

We use [Conventional Commits](https://www.conventionalcommits.org). The title of a pull request becomes the commit message, so it is checked automatically.

| Type                        | When                                          |
| --------------------------- | --------------------------------------------- |
| `feat`                      | A new feature                                 |
| `fix`                       | A bug fix                                     |
| `data`                      | Data added or corrected, a source changed     |
| `docs`                      | Documents only                                |
| `perf`                      | Speed and memory                              |
| `refactor`, `style`, `test` | Code changes that do not change the behaviour |
| `build`, `ci`, `chore`      | Tools and maintenance                         |
| `revert`                    | Undoes a change                               |

Example: `data(1999): use the AFAD number of injured`

## Rules for data

- Link a source in the pull request for every new or changed number.
- AFAD magnitudes take priority. If you use another source, say why.
- If sources disagree, do not pick one silently. Give the range and the sources.
- **Magnitude** and **intensity** are different things. 7.7 is a magnitude.
- Add the source and the licence of a new data file to [DATA_LICENSES.md](DATA_LICENSES.md). Data without a clear licence is not accepted.

## Rules for content

- No earthquake predictions and no dates for future earthquakes.
- No claim that a building, a neighbourhood or a district is "safe".
- Everything illustrative or hypothetical is clearly labelled.
- Loss is not entertainment. We do not animate collapsing buildings or people.

## Rules for code

- Files, variables, functions and comments in English, user interface text in Turkish and English, see [Languages](README.md#how-it-works). A change to one text needs the same change to the other.
- Prettier formats the code: `npm run format`. ESLint looks for mistakes and unused code, its rules are in `eslint.config.js`.
- No files larger than 5 MB.
- No keys, passwords or `.env` files.
- Add desktop and phone screenshots to the pull request if anything looks different.
- Ask in an issue before you add a dependency.

## Running it locally

You need Node.js 22.13 or newer.

```sh
npm ci
npm run dev               # development server
npm run check             # format, lint, data and licence checks
npm run build             # production build
npm test                  # data tests and browser tests, needs Google Chrome
npm run data:hazard       # downloads the hazard data and writes it into the map
npm run data:intensity    # downloads the shaking maps of USGS
npm run data:earthquakes  # downloads the earthquakes since 1990, updates the counts and the texts
npm run data:dataset      # writes dataset/ again, after every change of a number or a data file
python3 scripts/data/recordings/build.py  # downloads what the seismic stations recorded
```

The catalogue also refreshes itself: on the first day of a month `.github/workflows/refresh-catalogue.yml` opens a pull request with the new earthquakes. Press "Approve workflows to run" there, check the numbers and merge it. It can be started by hand in the Actions tab. If the branch `data/monthly-catalogue` still has an open pull request, it is replaced.

## Tests

- **Data tests** (`tests/data/`): are the numbers consistent, are the files complete. No browser needed, `npm run test:data`.
- **Browser tests** (`tests/browser/`): menu, map, search, keyboard, film.
- **Text snapshots** (`tests/browser/snapshots/`): the text of every view. If you changed a text or a number on purpose, run `npm run test:update` and add the changed files to the pull request.
- **Visual comparison**: every pull request draws the old and the new version side by side. The result is in the summary of the "visual" check. It does not block the merge, it only shows what changed.

On GitHub the browser tests run in three parts at the same time, and `check` turns green when every part and the other checks have passed.

## Structure of the code

| Folder         | Content                                                                      |
| -------------- | ---------------------------------------------------------------------------- |
| `src/content/` | Earthquakes, cities, film script and tour stops. Text is changed here        |
| `src/scene/`   | The three.js scene: map, faults, ruptures, lights, aftershocks               |
| `src/modes/`   | The views: overview, earthquake, satellite, depth, terrain tour, province    |
| `src/ui/`      | Labels, charts, buttons, search, mouse and keyboard                          |
| `src/film/`    | Film and sound                                                               |
| `src/state.js` | State that several modules change                                            |
| `worker/`      | The script of the live site that hands on the list of SİSMAR                 |
| `src/app.js`   | The start. The order of the imports is the order in which the scene is built |

## Contributions written with AI

They are welcome. Make sure that you understand what you submit, check the data against its source, and say in the pull request that you used AI.

## License

Your code is published under the [MIT](LICENSE) licence. Do not add code, data, images or sound that you have no right to submit.
