"""Cuts the satellite images of "Before and after" out of Sentinel-2 scenes and writes them to public/data/satellite.

  pip install -r scripts/data/terrain/requirements.txt pillow
  python3 scripts/data/satellite/build.py            # everything, about a minute
  python3 scripts/data/satellite/build.py antakya    # one place

The scenes lie in a public archive on AWS and need no account. Every image gets the same tone curve, nothing is
adjusted per date: a place that is brighter in one image was brighter from above.
The places and dates have to match src/content/satellite.js, npm run test:data compares them.
"""

import json
import os
import sys
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
import rasterio
from PIL import Image
from rasterio.enums import Resampling
from rasterio.transform import from_bounds
from rasterio.vrt import WarpedVRT

os.environ.setdefault('GDAL_DISABLE_READDIR_ON_OPEN', 'EMPTY_DIR')

API = 'https://earth-search.aws.element84.com/v1/collections'
OUT = Path(__file__).resolve().parents[3] / 'public/data/satellite'
METRES_PER_PIXEL = 10  # what Sentinel-2 sees

# west, east, south, north and the scene of each date
PLACES = {
    'antakya': (
        (36.098, 36.212, 36.164, 36.256),
        [
            'S2A_36SYF_20220912_0_L2A',
            'S2B_T36SYF_20230125T082247_L2A',
            'S2A_T36SYF_20230209T082246_L2A',
            'S2A_T36SYF_20230917T082942_L2A',
            'S2B_T36SYF_20240926T082717_L2A',
            'S2A_T36SYF_20260903T082557_L2A',
        ],
    ),
    'kahramanmaras': (
        (36.868, 36.982, 37.529, 37.621),
        [
            'S2A_37SCB_20220912_0_L2A',
            'S2B_T37SCB_20230125T082247_L2A',
            'S2A_T37SCB_20230209T082246_L2A',
            'S2A_T37SCB_20230917T081755_L2A',
            'S2B_T37SCB_20240906T082116_L2A',
            'S2A_T37SCB_20260903T082557_L2A',
        ],
    ),
    'nurdagi': (
        (36.70, 36.79, 37.149, 37.221),
        [
            'S2A_37SBB_20220912_0_L2A',
            'S2B_T37SBB_20230125T082247_L2A',
            'S2A_T37SBB_20230209T082246_L2A',
            'S2A_T37SBB_20230917T082942_L2A',
            'S2B_T37SBB_20240926T082717_L2A',
            'S2A_T37SBB_20260903T082557_L2A',
        ],
    ),
    'adiyaman': (
        (38.218, 38.332, 37.732, 37.824),
        [
            'S2A_37SDB_20220912_0_L2A',
            'S2B_T37SDB_20230125T082247_L2A',
            'S2A_T37SDB_20230209T082246_L2A',
            'S2A_T37SDB_20230914T081138_L2A',
            'S2A_T37SDB_20240908T081155_L2A',
            'S2A_T37SDB_20260903T082557_L2A',
        ],
    ),
    'iskenderun': (
        (36.114, 36.216, 36.549, 36.631),
        [
            'S2B_T36SYF_20230125T082247_L2A',
            'S2A_T36SYF_20230209T082246_L2A',
        ],
    ),
    'islahiye': (
        (36.561, 36.621, 36.982, 37.030),
        [
            'S2A_37SBB_20220912_0_L2A',
            'S2A_T37SBB_20230917T082942_L2A',
            'S2A_T37SBB_20260903T082557_L2A',
        ],
    ),
}


def date_of(scene):
    day = next(part for part in scene.split('_') if part[:3] == '202')[:8]
    return f'{day[:4]}-{day[4:6]}-{day[6:]}'


def reflectance(scene, bounds, width, height):
    # The newer collection has no scenes of September 2022. In the older one the offset is already subtracted.
    newer = '_T3' in scene
    collection = 'sentinel-2-c1-l2a' if newer else 'sentinel-2-l2a'
    with urllib.request.urlopen(f'{API}/{collection}/items/{scene}') as response:
        item = json.load(response)
    if not newer and not item['properties']['earthsearch:boa_offset_applied']:
        raise ValueError(f'{scene}: unexpected offset')
    bands = []
    for band in ('red', 'green', 'blue'):
        with rasterio.open(item['assets'][band]['href']) as source, WarpedVRT(
            source,
            crs='EPSG:4326',
            transform=from_bounds(bounds[0], bounds[2], bounds[1], bounds[3], width, height),
            width=width,
            height=height,
            resampling=Resampling.cubic,
        ) as warped:
            values = warped.read(1).astype(np.float32)
        empty = (values == 0).mean()
        if empty > 0.002:
            raise ValueError(f'{scene}: {empty:.1%} of the place is empty')
        bands.append(values * 1e-4 - (0.1 if newer else 0))
    return np.dstack(bands)


def tone(values):
    """Reflectance 0.01 to 0.55, the bright end is compressed so that cleared ground does not turn into plain white."""
    scaled = np.clip((values - 0.01) / 0.54, 0, 1)
    curve = np.log1p(scaled * 9) / np.log(10)
    grey = curve.mean(axis=2, keepdims=True)
    return np.clip(grey + (curve - grey) * 1.25, 0, 1) ** 1.25


def build(job):
    place, bounds, scene = job
    west, east, south, north = bounds
    height = round((north - south) * 111_320 / METRES_PER_PIXEL)
    width = round((east - west) * 111_320 * np.cos(np.radians((south + north) / 2)) / METRES_PER_PIXEL)
    pixels = (tone(reflectance(scene, bounds, width, height)) * 255).round().astype(np.uint8)
    file = OUT / f'{place}-{date_of(scene)}.webp'
    Image.fromarray(pixels).save(file, quality=80, method=6)
    return f'{file.name} {width}x{height} {file.stat().st_size // 1024} kB'


if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    wanted = sys.argv[1:] or PLACES
    jobs = [(place, PLACES[place][0], scene) for place in wanted for scene in PLACES[place][1]]
    with ThreadPoolExecutor(8) as pool:
        for line in pool.map(build, jobs):
            print(line, flush=True)
