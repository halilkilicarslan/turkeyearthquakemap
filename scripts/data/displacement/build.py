"""Builds displacement-2023.png and fault-trace-2023.json in public/data. See README.md in this folder."""

import json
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
TRACE_OUT = ROOT / "public" / "data" / "fault-trace-2023.json"
URL = "https://zenodo.org/api/records/14927371/files/3D_field.zip/content"
TRACE_URL = (
    "https://www.sciencebase.gov/catalog/file/get/644ad9afd34e45f6ddccf736"
    "?f=__disk__28%2Fa0%2F47%2F28a047f60d9f4a658659d499cc66749713aaf5b3"
)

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
FILL_STEPS = 3000
STEP = 0.05  # metres


def download(url, name):
    target = CACHE / name
    if not target.exists():
        CACHE.mkdir(parents=True, exist_ok=True)
        partial = target.with_suffix(".partial")
        urllib.request.urlretrieve(url, partial)
        partial.rename(target)
    return target


def read_trace(archive):
    """The lines along which the ground broke, each a list of longitude and latitude."""
    with zipfile.ZipFile(archive) as files:
        name = next(name for name in files.namelist() if name.endswith(".geojson"))
        features = json.loads(files.read(name))["features"]
    lines = []
    for feature in features:
        geometry = feature["geometry"]
        lines += [geometry["coordinates"]] if geometry["type"] == "LineString" else geometry["coordinates"]
    return [[(round(lon, 4), round(lat, 4)) for lon, lat, *_ in line] for line in lines]


def crossing(lines, down, right):
    """For every cell: does the fault run between its centre and the point that many rows down and columns right?"""
    result = np.zeros((ROWS, COLUMNS), dtype=bool)
    reach = int(max(abs(down), abs(right))) + 2
    for line in lines:
        # In rows and columns, a whole number is the centre of a cell.
        points = [
            ((AREA[3] - lat) * CELLS_PER_DEGREE - 0.5, (lon - AREA[0]) * CELLS_PER_DEGREE - 0.5) for lon, lat in line
        ]
        for (y1, x1), (y2, x2) in zip(points, points[1:]):
            top, bottom = max(0, int(min(y1, y2)) - reach), min(ROWS, int(max(y1, y2)) + reach + 1)
            left, end = max(0, int(min(x1, x2)) - reach), min(COLUMNS, int(max(x1, x2)) + reach + 1)
            if top >= bottom or left >= end:
                continue
            y, x = np.mgrid[top:bottom, left:end]
            side = lambda py, px: (x2 - x1) * (py - y1) - (y2 - y1) * (px - x1)
            other = lambda py, px: right * (py - y) - down * (px - x)
            result[top:bottom, left:end] |= (side(y, x) * side(y + down, x + right) < 0) & (
                other(y1, x1) * other(y2, x2) <= 0
            )
    return result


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


def cells(archive, lines):
    """East, north and up of every cell. In a cell on a fault all three come from the side of its centre."""
    middles = (np.arange(PIXELS) + 0.5) / PIXELS - 0.5
    beyond_fault = np.stack([crossing(lines, down, right) for down in middles for right in middles], axis=-1)
    result = []
    for component in "enu":
        values = read(archive, f"m{component}")
        values[~(read(archive, f"ms{component}") < LARGEST_UNCERTAINTY)] = np.nan
        values[beyond_fault] = np.nan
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


def without_outliers(movement, lines):
    """Vector median: each cell takes the movement that is closest to all others among the 25 cells around it.

    Cells on the other side of the fault do not count.
    """
    padded = np.pad(movement, ((0, 0), (2, 2), (2, 2)), constant_values=np.nan)
    around = np.lib.stride_tricks.sliding_window_view(padded, (5, 5), axis=(1, 2)).reshape(3, ROWS, COLUMNS, 25).copy()
    for i in range(25):
        around[:, crossing(lines, i // 5 - 2, i % 5 - 2), i] = np.nan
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


def filled_gaps(movement, measured, lines):
    """Gaps get a smooth transition between the measured cells around them, but nothing from across the fault."""
    row, column, distance = nearest_measured(measured)
    filled = movement[:, row, column]
    gaps = ~measured & np.isfinite(distance)
    filled[:, ~measured & ~gaps] = 0
    neighbours = []
    for down, right in ((0, 1), (1, 0), (0, -1), (-1, 0)):
        open_way = ~crossing(lines, down, right) & np.roll(measured | gaps, (-down, -right), axis=(0, 1))
        if down:
            open_way[-1 if down > 0 else 0] = False
        else:
            open_way[:, -1 if right > 0 else 0] = False
        neighbours.append((down, right, open_way))
    count = np.maximum(sum(open_way.astype(int) for *_, open_way in neighbours), 1)
    enclosed = sum(open_way.astype(int) for *_, open_way in neighbours) == 0
    for _ in range(FILL_STEPS):
        around = sum(
            np.where(open_way, np.roll(filled, (-down, -right), axis=(1, 2)), 0) for down, right, open_way in neighbours
        )
        filled = np.where(gaps & ~enclosed, around / count, filled)
    return filled * np.clip(1 - np.where(gaps | measured, distance, FADE) / FADE, 0, 1)


def main():
    archive = download(URL, "3D_field.zip")
    lines = read_trace(download(TRACE_URL, "simple_fault.zip"))
    TRACE_OUT.write_text(json.dumps(lines, separators=(",", ":")) + "\n")
    movement = without_outliers(cells(archive, lines), lines)
    longitude = AREA[0] + (np.arange(COLUMNS) + 0.5) / CELLS_PER_DEGREE
    latitude = AREA[3] - (np.arange(ROWS) + 0.5) / CELLS_PER_DEGREE
    movement[:, (latitude[:, None] < 35.93) & (longitude > 37.4) & (longitude < 38.45)] = np.nan
    measured = np.isfinite(movement).all(axis=0)
    filled = filled_gaps(movement, measured, lines)

    steps = np.rint(filled / STEP).astype(int)
    assert abs(steps[:2]).max() <= 127 and abs(steps[2]).max() <= 63, "a value does not fit into the file"
    picture = np.stack([steps[0] + 127, steps[1] + 127, (steps[2] + 64) * 2 + measured], axis=-1).astype("uint8")
    Image.fromarray(picture).save(OUT, optimize=True)

    horizontal = np.where(measured, np.hypot(movement[0], movement[1]), 0)
    at = np.unravel_index(horizontal.argmax(), horizontal.shape)
    print(f"{OUT.relative_to(ROOT)}: {OUT.stat().st_size / 1000:.0f} kB, {measured.mean():.0%} of the area measured")
    print(f"largest movement {horizontal[at]:.2f} m in row {at[0]}, column {at[1]}")


if __name__ == "__main__":
    main()
