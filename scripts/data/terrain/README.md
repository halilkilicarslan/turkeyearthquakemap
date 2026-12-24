# Terrain data

Builds the terrain files in `public/data/base`, `public/data/tiles` and `public/data/terrain`. You only need this if you want to change the terrain, not to work on the site.

```sh
pip install -r scripts/data/terrain/requirements.txt
python3 scripts/data/terrain/fetch.py          # downloads 1.7 GB to .cache/terrain
python3 scripts/data/terrain/build.py preview  # draws three regions to .cache/terrain/preview, half a minute
python3 scripts/data/terrain/build.py          # builds everything, about 10 minutes on two cores, 6 GB of memory
```

The whole country is drawn with one method. The general map is a smaller copy of the same picture, and the edges of the 30 m close-ups blend into it. That is why the colours stay the same while you zoom in.

| Level                             | Colour          | Height         | When it is visible              |
| --------------------------------- | --------------- | -------------- | ------------------------------- |
| General map (`base`)              | 180 per degree  | 75 per degree  | always, from the first moment   |
| Whole country (`tiles`, 58 tiles) | 1200 per degree | 200 per degree | close to the ground, where seen |
| Close-ups (`terrain`, 9 pieces)   | 2400 per degree | 400 per degree | inside the region               |

The grid of the tiles must be the same in `common.py` and in `src/scene/height.js`, `npm run test:data` checks it on the files. The red channel of `mask.png` is the hazard, `npm run data:hazard` writes it.
