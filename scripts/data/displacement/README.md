# Ground displacement of February 2023

Builds `public/data/displacement-2023.png`: how far the ground moved east, north and up in the earthquakes of 6 February 2023, measured by the Sentinel-1 radar satellites. You only need this if you want to change the file.

```sh
pip install -r scripts/data/displacement/requirements.txt
python3 scripts/data/displacement/build.py  # downloads 330 MB to .cache/displacement, then takes about a minute
```

Source: Nergizci et al. 2025, [data](https://doi.org/10.5281/zenodo.14927371) under CC BY 4.0, [paper](https://doi.org/10.1029/2025JB031421).

It also writes `public/data/fault-trace-2023.json`, the simplified rupture of both earthquakes: Reitman et al. 2023, [data](https://doi.org/10.5066/P985I7U2), USGS, public domain. A list of lines, each a list of longitude and latitude.

| Step              | What it does                                                                                                                                                                                                                                               |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Uncertain pixels  | Pixels of about 100 m whose published uncertainty is 0.6 m or more are left out                                                                                                                                                                            |
| Cells of 1 km     | A cell of 0.01 degrees is the median of its 100 pixels. With fewer than 20 of them, or if they disagree by more than 0.6 m, it counts as not measured, and so does a cell with hardly any measured neighbours. Most of these are in snow on high mountains |
| Cells on a fault  | Only the pixels on the same side of the mapped rupture as the centre of the cell count. North and up also leave out pixels whose eastward movement is more than 1 m from the median                                                                        |
| Single outliers   | Vector median: each cell takes the movement that is closest to all the others among the 25 cells around it, without those across the fault                                                                                                                 |
| Separate southern | One satellite frame in Syria is left out. It touches the others only at its edge and is shifted against them                                                                                                                                               |
| Gaps              | They get a smooth transition between the measured cells around them, never across the fault, fading out over 20 km, so that the ground does not tear. Marked as not measured                                                                               |

One pixel is one cell: red east, green north, both as `(value - 127) * 0.05` metres. Blue holds `(value >> 1) - 64` times 0.05 metres up, its lowest bit says whether the cell was measured. The area is in `AREA` in `build.py` and in `src/displacement.js`, `npm run test:data` compares the size.
