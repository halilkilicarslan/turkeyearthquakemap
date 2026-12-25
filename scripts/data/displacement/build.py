"""Builds public/data/displacement-2023.png from the satellite measurements. See README.md in this folder."""

import urllib.request
import zipfile
from pathlib import Path

import numpy as np
import rasterio
from PIL import Image
from rasterio.windows import from_bounds

ROOT = Path(__file__).resolve().parents[3]
CACHE = ROOT / ".cache" / "displacement"
OUT = ROOT / "public" / "data" / "displacement-2023.png"
URL = "https://zenodo.org/api/records/14927371/files/3D_field.zip/content"

# West, east, south, north. The same as AREA in src/displacement.js.
AREA = (35.6, 39.9, 35.4, 39.5)
CELLS_PER_DEGREE, PIXELS = 100, 10
COLUMNS = round((AREA[1] - AREA[0]) * CELLS_PER_DEGREE)
ROWS = round((AREA[3] - AREA[2]) * CELLS_PER_DEGREE)

LARGEST_UNCERTAINTY = 0.6  # metres
FEWEST_PIXELS = 20
LARGEST_SPREAD = 0.6  # metres, median distance of the pixels from their median
FEWEST_NEIGHBOURS = 4  # of 8
SAME_SIDE = 1  # metres
FADE = 20  # kilometres
STEP = 0.05  # metres


def download():
    target = CACHE / "3D_field.zip"
    if not target.exists():
        CACHE.mkdir(parents=True, exist_ok=True)
        partial = target.with_suffix(".partial")
        urllib.request.urlretrieve(URL, partial)
        partial.rename(target)
    return target


def read(archive, name):
    with rasterio.open(f"zip://{archive}!3D_field/{name}_001_decomp.tif") as file:
        window = from_bounds(AREA[0], AREA[2], AREA[1], AREA[3], file.transform).round_offsets().round_lengths()
        values = file.read(1, window=window, out_dtype="float32")
    assert values.shape == (ROWS * PIXELS, COLUMNS * PIXELS), values.shape
    return values.reshape(ROWS, PIXELS, COLUMNS, PIXELS).swapaxes(1, 2).reshape(ROWS, COLUMNS, PIXELS**2)


def median(values):
    """Median of the last axis, NaN where there is nothing."""
    empty = ~np.isfinite(values).any(axis=-1)
    result = np.nanmedian(np.where(empty[..., None], 0, values), axis=-1)
    return np.where(empty, np.nan, result)


def cells(archive):
    """East, north and up of every cell. In a cell on a fault all three come from the side that covers most of it."""
    result = []
    for component in "enu":
        values = read(archive, f"m{component}")
        values[~(read(archive, f"ms{component}") < LARGEST_UNCERTAINTY)] = np.nan
        if component == "e":
            east = values.copy()
            same_side = abs(east - median(east)[..., None]) < SAME_SIDE
        else:
            values[np.isfinite(east) & ~same_side] = np.nan
        middle = median(values)
        middle[np.isfinite(values).sum(axis=-1) < FEWEST_PIXELS] = np.nan
        if component != "e":  # on a fault the eastward movement spreads because it has two sides
            middle[median(abs(values - middle[..., None])) > LARGEST_SPREAD] = np.nan
        result.append(middle)
    movement = np.stack(result)
    measured = np.isfinite(movement).all(axis=0)
    around = np.lib.stride_tricks.sliding_window_view(np.pad(measured, 1), (3, 3)).sum(axis=(-1, -2)) - 1
    movement[:, ~(measured & (around >= FEWEST_NEIGHBOURS))] = np.nan
    return movement


def without_outliers(movement):
    """Vector median: each cell takes the movement among the 25 cells around it that is closest to all the others."""
    padded = np.pad(movement, ((0, 0), (2, 2), (2, 2)), constant_values=np.nan)
    around = np.lib.stride_tricks.sliding_window_view(padded, (5, 5), axis=(1, 2)).reshape(3, ROWS, COLUMNS, 25)
    apart = np.sqrt(((around[..., :, None] - around[..., None, :]) ** 2).sum(axis=0))
    total = np.where(np.isfinite(around[0]), np.nansum(apart, axis=-1), np.inf)
    best = total.argmin(axis=-1)
    chosen = np.take_along_axis(around, np.broadcast_to(best[None, ..., None], (3, ROWS, COLUMNS, 1)), axis=-1)[..., 0]
    return np.where(np.isfinite(movement), chosen, np.nan)


def nearest_measured(measured):
    """Row and column of the nearest measured cell and its distance in kilometres."""
    height, width = 111.3 / CELLS_PER_DEGREE, 86.5 / CELLS_PER_DEGREE
    rows, columns = np.indices(measured.shape)
    distance = np.where(measured, 0, np.inf)
    row, column = rows.copy(), columns.copy()
    reach = int(FADE / width) + 1
    # Rings around every gap, the nearest cells first.
    offsets = [(j, i) for j in range(-reach, reach + 1) for i in range(-reach, reach + 1)]
    for j, i in sorted(offsets, key=lambda offset: np.hypot(offset[0] * height, offset[1] * width)):
        away = np.hypot(j * height, i * width)
        if away > FADE:
            break
        gaps = np.nonzero(np.isinf(distance))
        to_row, to_column = gaps[0] + j, gaps[1] + i
        inside = (to_row >= 0) & (to_row < ROWS) & (to_column >= 0) & (to_column < COLUMNS)
        found = inside.copy()
        found[inside] = measured[to_row[inside], to_column[inside]]
        at = gaps[0][found], gaps[1][found]
        distance[at], row[at], column[at] = away, to_row[found], to_column[found]
    return row, column, distance


def main():
    archive = download()
    movement = without_outliers(cells(archive))
    longitude = AREA[0] + (np.arange(COLUMNS) + 0.5) / CELLS_PER_DEGREE
    latitude = AREA[3] - (np.arange(ROWS) + 0.5) / CELLS_PER_DEGREE
    movement[:, (latitude[:, None] < 35.93) & (longitude > 37.4) & (longitude < 38.45)] = np.nan
    measured = np.isfinite(movement).all(axis=0)
    row, column, distance = nearest_measured(measured)
    filled = movement[:, row, column] * np.clip(1 - distance / FADE, 0, 1)
    filled = np.where(np.isfinite(distance), filled, 0)

    steps = np.rint(filled / STEP).astype(int)
    assert abs(steps[:2]).max() <= 127 and abs(steps[2]).max() <= 63, "a value does not fit into the file"
    picture = np.stack([steps[0] + 127, steps[1] + 127, (steps[2] + 64) * 2 + measured], axis=-1).astype("uint8")
    Image.fromarray(picture).save(OUT, optimize=True)

    horizontal = np.where(measured, np.hypot(movement[0], movement[1]), 0)
    at = np.unravel_index(horizontal.argmax(), horizontal.shape)
    print(f"{OUT.relative_to(ROOT)}: {OUT.stat().st_size / 1000:.0f} kB, {measured.mean():.0%} of the area measured")
    print(f"largest movement {horizontal[at]:.2f} m at {longitude[at[1]]:.3f}, {latitude[at[0]]:.3f}")


if __name__ == "__main__":
    main()
