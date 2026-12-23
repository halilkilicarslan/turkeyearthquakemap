"""Draws the ground of the whole map from the files fetch.py has downloaded.

    python3 scripts/data/terrain/build.py            everything
    python3 scripts/data/terrain/build.py patches    only the 30 m close-ups, after a complete run
    python3 scripts/data/terrain/build.py preview    only pictures for a quick look, into .cache/terrain/preview

One drawing method is used for all levels: the coarse map is the country-wide picture made smaller, so nothing changes
its colour while the visitor flies closer.
"""

import math
import os
import sys
from concurrent.futures import ThreadPoolExecutor

import cv2
import numpy as np
import pyarrow.parquet as pq
import rasterio
import shapely
from rasterio.features import rasterize
from rasterio.transform import from_origin

from common import (
    CACHE,
    EAST,
    NORTH,
    OUT,
    PATCHES,
    PATCH_COLOR,
    PATCH_MESH,
    REGIONS,
    SOUTH,
    TILE_COLOR,
    TILE_COLUMNS,
    TILE_HEIGHT,
    TILE_MESH,
    TILE_NORTH,
    TILE_ROWS,
    TILE_WEST,
    TILE_WIDTH,
    WEST,
)

METRES = 111_320
SQUASH = math.cos(math.radians(38.95))  # one degree of longitude is this much shorter than one of latitude
SALT_LAKES = {"Tuz Gölü"}
SMALLEST_LAKE = 0.12  # km²
FLATTENED_LAKE = 0.6  # km²: newer reservoirs are missing in the elevation data
SUN, SUN_HEIGHT = 300, 19

blur = lambda image, sigma: cv2.GaussianBlur(image, (0, 0), sigma)
smooth = lambda value: np.clip(value, 0, 1) ** 2 * (3 - 2 * np.clip(value, 0, 1))
rgb = lambda *values: np.float32(values)


# --- Input -----------------------------------------------------------------------------------------------------------


def read_elevation(folders, density, west, north, width, height):
    """Copernicus elevation on a grid that starts at the north-west corner. Open sea without a tile is 0.
    Later folders replace earlier ones where they have data."""
    result = np.zeros((height, width), "f4")
    for path in [path for folder in folders for path in sorted((CACHE / folder).glob("*.tif"))]:
        with rasterio.open(path) as source:
            left, top = round((source.bounds.left - west) * density), round((north - source.bounds.top) * density)
            # The tiles start half a sample outside the degree, rounding puts them on it.
            x0, y0, x1, y1 = max(left, 0), max(top, 0), min(left + density, width), min(top + density, height)
            if x0 >= x1 or y0 >= y1:
                continue
            tile = source.read(1).astype("f4")
        if tile.shape[0] != density:
            method = cv2.INTER_AREA if tile.shape[0] > density else cv2.INTER_CUBIC
            tile = cv2.resize(tile, (density, density), interpolation=method)
        result[y0:y1, x0:x1] = tile[y0 - top : y1 - top, x0 - left : x1 - left]
    return result


def find_sea(elevation, density):
    """The sea is perfectly flat in the elevation data. Small flat areas are fields and roofs."""
    kernel = np.ones((3, 3), "u1")
    flat = ((cv2.dilate(elevation, kernel) - cv2.erode(elevation, kernel)) < 0.02) & (elevation < 1.5)
    _, labels, stats, _ = cv2.connectedComponentsWithStats(flat.astype("u1"), connectivity=4)
    large = stats[:, cv2.CC_STAT_AREA] > 400 * (density / 1200) ** 2
    large[0] = False
    return cv2.dilate(large[labels].astype("u1"), kernel)


def read_water():
    table = pq.read_table(CACHE / "water.parquet")
    shapes = shapely.from_wkb(table["geometry"].to_numpy(zero_copy_only=False))
    is_area = np.isin(shapely.get_type_id(shapes), (3, 6))
    middle = np.nan_to_num(shapely.get_y(shapely.centroid(shapes)))
    area = shapely.area(shapes) * (METRES / 1000) ** 2 * np.cos(np.radians(middle)) * is_area
    kinds, classes = table["subtype"].to_pylist(), table["class"].to_pylist()
    names = [(entry or {}).get("primary") for entry in table["names"].to_pylist()]
    return [
        {"shape": shapes[i], "area": area[i], "still": kinds[i] != "river", "salt": names[i] in SALT_LAKES}
        for i in np.argsort(-area)
        if area[i] > SMALLEST_LAKE and classes[i] not in ("wastewater", "dock", "basin", "water_storage")
    ]


def read_country(density, west, north, width, height):
    """1 in Türkiye. The outline includes the territorial sea, so the coast itself is not an edge."""
    table = pq.read_table(CACHE / "country.parquet")
    shapes = shapely.from_wkb(table["geometry"].to_numpy(zero_copy_only=False))
    outline = shapes[table["class"].to_pylist().index("maritime")]
    grid = from_origin(west, north, 1 / density, 1 / density)
    return rasterize([(outline, 1)], (height, width), transform=grid, dtype="uint8")


def draw_water(water, elevation, density, west, north):
    """Rasterises the lakes and levels the ground below them. Returns 1 for water, 2 for salt."""
    height, width = elevation.shape
    grid = from_origin(west, north, 1 / density, 1 / density)
    box = shapely.box(west, north - height / density, west + width / density, north)
    inside = [lake for lake in water if lake["shape"].intersects(box)]
    result = np.zeros((height, width), "u1")
    if not inside:
        return result
    labels = rasterize(
        [(lake["shape"], index + 1) for index, lake in reversed(list(enumerate(inside)))],
        (height, width),
        transform=grid,
        dtype="int32",
    )
    result[labels > 0] = 1
    for index, lake in enumerate(inside):
        if lake["salt"]:
            result[labels == index + 1] = 2
        if not lake["still"] or lake["area"] < FLATTENED_LAKE:
            continue
        left, bottom, right, top = lake["shape"].bounds
        x0, x1 = max(int((left - west) * density) - 3, 0), min(int((right - west) * density) + 4, width)
        y0, y1 = max(int((north - top) * density) - 3, 0), min(int((north - bottom) * density) + 4, height)
        area = (labels[y0:y1, x0:x1] == index + 1).astype("u1")
        shore = cv2.dilate(area, np.ones((3, 3), "u1")) - area
        ground = elevation[y0:y1, x0:x1]
        if shore.any() and area.any():
            ground[area > 0] = np.percentile(ground[shore > 0], 35)
    return result


def read_sea_floor(longitude, latitude):
    west, density = 15.0, 240
    if not hasattr(read_sea_floor, "grid"):
        parts = []
        for name in ("N45E015", "N45E030", "N45E045"):
            with rasterio.open(CACHE / "etopo" / f"{name}.tif") as source:
                parts.append(source.read(1))
        read_sea_floor.grid = np.hstack(parts)
    x = (longitude - west) * density - 0.5
    y = (45 - latitude) * density - 0.5
    return cv2.remap(read_sea_floor.grid, x.astype("f4"), y.astype("f4"), cv2.INTER_CUBIC)


def read_land_cover():
    """Natural Earth land cover, used for the share of green and for how pale the ground is. Water is filled in."""
    x0, y0 = round((24.8 + 180) * 60), round((90 - 43) * 60)
    with rasterio.open(CACHE / "NE2_HR_LC.tif") as source:
        window = rasterio.windows.Window(x0, y0, 1240, 480)
        cover = np.moveaxis(source.read(window=window), 0, 2).astype("f4")
    missing = cover.min(2) > 250
    weight = (~missing).astype("f4")
    cover[missing] = 0
    for sigma in (3, 8, 20, 50):
        spread, share = blur(cover * weight[..., None], sigma), blur(weight, sigma)
        fill = (weight == 0) & (share > 0.01)
        cover[fill] = (spread / np.maximum(share, 1e-6)[..., None])[fill]
        weight[fill] = 1
    return cover / 255


def make_grain():
    """Repeating random texture in three sizes, 2048 samples at the density of the close-up patches."""
    random = np.random.default_rng(3)
    size, layers = 2048, []
    for sigma, strength in ((1, 3.4), (5, 17), (16, 55)):
        noise = np.pad(random.standard_normal((size, size), dtype="f4"), 64, mode="wrap")
        layers.append(blur(noise, sigma)[64:-64, 64:-64] * strength)
    return layers


# --- Drawing ---------------------------------------------------------------------------------------------------------


def slope(ground, cell):
    dy, dx = np.gradient(ground)
    return dx / cell, dy / cell


def light(ground, cell, exaggeration, azimuth, height):
    dx, dy = slope(ground * exaggeration, cell)
    a, h = math.radians(azimuth), math.radians(height)
    lit = -dx * (math.sin(a) * math.cos(h)) + dy * (math.cos(a) * math.cos(h)) + math.sin(h)
    return np.clip(lit / np.sqrt(dx * dx + dy * dy + 1), 0, 1)


def draw_block(layers, x0, y0, x1, y1):
    """Colour of one block as 8 bit BGR. Works on a wider area, because shadows and blurs reach over the edge."""
    density = layers["density"]
    scale = density / PATCH_COLOR  # the sizes below are samples of the close-up patches
    margin = round(480 * scale)
    height, width = layers["ground"].shape
    left, top = max(x0 - margin, 0), max(y0 - margin, 0)
    right, bottom = min(x1 + margin, width), min(y1 + margin, height)
    area = np.s_[top:bottom, left:right]
    ground = np.array(layers["ground"][area])
    sea = blur(layers["sea"][area].astype("f4"), max(1.6 * scale, 0.5))
    water = layers["water"][area]
    lake = blur((water > 0).astype("f4"), max(1.2 * scale, 0.5)) * (1 - sea)
    salt = blur((water == 2).astype("f4"), max(1.2 * scale, 0.5))
    country = blur(layers["country"][area].astype("f4"), max(2 * scale, 0.7))
    rows, columns = ground.shape
    longitude, latitude = np.meshgrid(
        (layers["west"] + (np.arange(left, right) + 0.5) / density).astype("f4"),
        (layers["north"] - (np.arange(top, bottom) + 0.5) / density).astype("f4"),
    )
    cell = METRES * SQUASH / density
    square_rows = round(rows / SQUASH)
    # Light and shadow are computed on square samples, latitude is stretched for it.
    to_square = lambda image: cv2.resize(image, (columns, square_rows), interpolation=cv2.INTER_CUBIC)
    from_square = lambda image: cv2.resize(image.astype("f4"), (columns, rows), interpolation=cv2.INTER_AREA)
    size = lambda samples: max(samples * scale, 0.35)

    z = to_square(ground)
    fine, medium, wide, broad = (blur(z, size(sigma)) for sigma in (0.8, 5, 22, 64))
    height_of_light = SUN_HEIGHT + 12
    sun = (
        0.27 * light(fine, cell, 2.3, SUN, height_of_light)
        + 0.25 * light(medium, cell, 3.6, SUN, height_of_light)
        + 0.24 * light(wide, cell, 6.0, SUN, height_of_light)
        + 0.24 * light(broad, cell, 11, SUN, height_of_light)
    )
    sky = 0.55 * light(fine, cell, 2.6, 20, 62) + 0.45 * light(wide, cell, 5.4, 20, 62)
    # Cast shadows: walk towards the sun and keep the highest ridge.
    heights = blur(z, size(1.5)) * 3.4 / cell
    ridge = np.full(heights.shape, -1e9, "f4")
    east, south = math.sin(math.radians(SUN)), -math.cos(math.radians(SUN))
    drop = math.tan(math.radians(SUN_HEIGHT))
    reach = np.concatenate([np.arange(1, 40, 1.0), np.arange(40, 150, 3.0), np.arange(150, 420, 9.0)])
    for distance in reach[reach * scale >= 0.99] * scale if scale < 1 else reach:
        shift = np.float32([[1, 0, -east * distance], [0, 1, -south * distance]])
        moved = cv2.warpAffine(heights, shift, (columns, square_rows), borderMode=cv2.BORDER_REPLICATE)
        cv2.max(ridge, moved - np.float32(distance * drop), ridge)
    shadow = blur(np.clip((ridge - heights) / (2.6 * scale), 0, 1), size(1.6))
    openness = (
        sum(np.clip((z - blur(z, size(sigma))) / (9 * sigma**0.72), -1, 1) for sigma in (4, 14, 48, 120)) / 4
    )
    dx, dy = slope(blur(z, size(1.2)), cell)
    steep, north_side = np.hypot(dx, dy), np.clip(dy * 3, -1, 1)
    sun, sky, shadow, openness, steep, north_side = map(from_square, (sun, sky, shadow, openness, steep, north_side))

    cover = cv2.remap(
        layers["cover"],
        ((longitude - 24.8) * 60 - 0.5).astype("f4"),
        ((43 - latitude) * 60 - 0.5).astype("f4"),
        cv2.INTER_CUBIC,
    )
    green = np.clip((cover[..., 1] - cover[..., 0]) * 7 + 0.05, 0, 1)
    pale = np.clip((cover.mean(2) - 0.62) / 0.22, 0, 1)
    relief = blur(np.clip(steep / 0.22, 0, 1), size(6))
    # The texture is tied to the position, so it is the same in the tiles and in the patches.
    step = 1 / scale
    texture_x = ((layers["west"] - WEST) * PATCH_COLOR + (np.arange(left, right) + 0.5) * step).astype(int) % 2048
    texture_y = ((NORTH - layers["north"]) * PATCH_COLOR + (np.arange(top, bottom) + 0.5) * step).astype(int) % 2048
    grain, spots, patches = (layer[texture_y][:, texture_x] for layer in layers["grain"])

    # Forest prefers slopes and their north side, plains stay light.
    forest_belt = np.clip((ground - 150) / 500, 0, 1) * np.clip(1 - (ground - 1700) / 500, 0, 1)
    forest = (
        green * (0.55 + 0.75 * relief)
        + 0.35 * relief * forest_belt * np.clip(green * 1.6 + 0.1, 0, 1)
        + 0.16 * north_side * relief
        + 0.10 * spots * relief
        + 0.05 * patches
    )
    mix = lambda one, other, share: one + (other - one) * share[..., None]
    color = mix(rgb(0.66, 0.545, 0.40), rgb(0.79, 0.70, 0.57), pale)
    color = mix(color, rgb(0.215, 0.245, 0.150), np.clip(forest * 1.12, 0, 1) * 0.86)
    color = mix(color, rgb(0.60, 0.55, 0.49), np.clip((steep - 0.42) / 0.35, 0, 1) * np.clip((ground - 900) / 900, 0, 1) * 0.7)
    color = mix(color, rgb(0.93, 0.93, 0.95), np.clip((ground - 2750 + spots * 90 + north_side * 160) / 420, 0, 1))
    color *= (1 + 0.045 * grain + 0.035 * spots + 0.03 * patches)[..., None]
    color *= rgb(1.30, 1.12, 0.86) * (sun * (1 - shadow * 0.92))[..., None] * 1.42 + rgb(0.30, 0.36, 0.48) * (
        0.36 + 0.5 * sky
    )[..., None]
    color *= (0.86 + 0.42 * openness)[..., None]
    # Neighbouring countries: the same relief in grey.
    grey = color.mean(2, keepdims=True) * rgb(0.24, 0.25, 0.285)
    color = grey + (color - grey) * country[..., None]

    # Water: lighter near the shore, darker with distance or depth.
    from_shore = np.array(layers["from_shore"][area])
    depth = np.minimum(read_sea_floor(longitude, latitude), -2).astype("f4")
    deep = np.clip(-depth / 2300, 0, 1) ** 0.6
    floor = to_square(blur(depth, size(9)))
    floor_light = from_square(
        0.5 * light(floor, cell, 5, SUN, 40) + 0.5 * light(blur(floor, size(30)), cell, 9, SUN, 40)
    )
    near_shore = np.exp(-from_shore / 420)
    sea_color = mix(rgb(0.040, 0.190, 0.245), rgb(0.008, 0.045, 0.095), deep) * (0.45 + 0.86 * floor_light)[..., None]
    sea_color += rgb(0.05, 0.20, 0.21) * (near_shore * 0.42 + np.exp(-from_shore / 4200) * 0.16)[..., None]
    calm = np.exp(-from_shore / 2600)
    lake_color = mix(rgb(0.014, 0.085, 0.135), rgb(0.040, 0.190, 0.245), calm)
    lake_color += rgb(0.05, 0.20, 0.21) * (near_shore * 0.2)[..., None]
    lake_color = mix(lake_color, rgb(0.80, 0.765, 0.72) * (1 + 0.05 * patches + 0.03 * spots)[..., None], salt * 0.94)
    lake_color *= (0.42 + 0.58 * country)[..., None]
    color = mix(color, lake_color, lake)
    color = mix(color, sea_color * (1 + 0.02 * spots + 0.015 * grain)[..., None], sea)
    color = np.clip(color, 0, 1) ** (1 / 1.12)
    inner = np.s_[y0 - top : y1 - top, x0 - left : x1 - left]
    return (color[inner][..., ::-1] * 255 + 0.5).astype("u1")


def make_layers(folders, density, west, east, south, north, water, shared):
    width, height = round((east - west) * density), round((north - south) * density)
    elevation = read_elevation(folders, density, west, north, width, height)
    sea = find_sea(elevation, density)
    lakes = draw_water(water, elevation, density, west, north)
    lakes[sea > 0] = 0
    wet = ((sea > 0) | (lakes > 0)).astype("u1")
    from_shore = cv2.distanceTransform(wet, cv2.DIST_L2, 5) * np.float32(METRES * SQUASH / density)
    elevation[sea > 0] = 0
    return {
        "density": density,
        "west": west,
        "north": north,
        "ground": elevation,
        "sea": sea,
        "water": lakes,
        "from_shore": from_shore,
        "country": read_country(density, west, north, width, height),
        **shared,
    }


def draw(layers, block=1500):
    height, width = layers["ground"].shape
    picture = np.zeros((height, width, 3), "u1")
    read_sea_floor(np.zeros((1, 1), "f4"), np.zeros((1, 1), "f4"))  # loaded once, shared by the threads

    def run(corner):
        x0, y0 = corner
        x1, y1 = min(x0 + block, width), min(y0 + block, height)
        picture[y0:y1, x0:x1] = draw_block(layers, x0, y0, x1, y1)

    cv2.setNumThreads(1)
    with ThreadPoolExecutor(min(os.cpu_count(), 4)) as pool:
        list(pool.map(run, [(x, y) for y in range(0, height, block) for x in range(0, width, block)]))
    cv2.setNumThreads(-1)
    return picture


# --- Output ----------------------------------------------------------------------------------------------------------


def mesh_heights(layers, west, east, south, north, density):
    """Heights at the corners of the mesh. The sea floor is flattened in the same way as in src/scene/map.js."""
    columns, rows = round((east - west) * density), round((north - south) * density)
    longitude, latitude = np.meshgrid(np.linspace(west, east, columns + 1), np.linspace(north, south, rows + 1))
    x = (longitude - layers["west"]) * layers["density"] - 0.5
    y = (layers["north"] - latitude) * layers["density"] - 0.5
    margin = 24
    left, top = max(int(x.min()) - margin, 0), max(int(y.min()) - margin, 0)
    area = np.s_[top : int(y.max()) + margin, left : int(x.max()) + margin]
    ground = blur(layers["ground"][area], 0.25 * layers["density"] / density)
    sea = layers["sea"][area].astype("f4")
    x = np.clip(x - left, 0, ground.shape[1] - 1).astype("f4")
    y = np.clip(y - top, 0, ground.shape[0] - 1).astype("f4")
    sample = lambda image: cv2.remap(image, x, y, cv2.INTER_LINEAR)
    floor = np.maximum(np.minimum(read_sea_floor(longitude, latitude), -20), -2600) * 0.35
    return np.where(sample(sea) > 0.5, floor, np.maximum(sample(ground), 2))


def write_heights(path, heights):
    """24 bit in the three colours, read back as value / 8 - 5000. Whole metres keep the files small."""
    value = (np.round(heights + 5000) * 8).astype("i4")
    image = np.dstack([value & 255, (value >> 8) & 255, value >> 16]).astype("u1")
    cv2.imwrite(str(path), image, [cv2.IMWRITE_PNG_COMPRESSION, 9])


def write_color(path, picture, quality):
    cv2.imwrite(str(path), picture, [cv2.IMWRITE_WEBP_QUALITY, quality])


def write_base(layers, picture):
    """The coarse map: colour, height and mask of the whole extent."""
    write_color(OUT / "base" / "color.webp", cv2.resize(picture, (3600, 1314), interpolation=cv2.INTER_AREA), 80)
    size = (1500, 548)
    longitude, latitude = np.meshgrid(np.linspace(WEST, EAST, size[0]), np.linspace(NORTH, SOUTH, size[1]))
    shrink = lambda image: cv2.resize(image.astype("f4"), size, interpolation=cv2.INTER_AREA)
    sea = shrink(layers["sea"])
    floor = np.minimum(read_sea_floor(longitude, latitude), -15)
    land = np.maximum(shrink(layers["ground"]) / np.maximum(1 - sea, 0.05), 6)
    value = np.round(np.where(sea > 0.5, floor, land) + 5000).astype("u2")
    image = np.dstack([np.zeros_like(value), value & 255, value >> 8]).astype("u1")
    cv2.imwrite(str(OUT / "base" / "height.png"), image, [cv2.IMWRITE_PNG_COMPRESSION, 9])
    # Red is the hazard and stays as build-hazard.mjs wrote it.
    mask = cv2.imread(str(OUT / "base" / "mask.png"))
    dry = 1 - shrink((layers["sea"] > 0) | (layers["water"] == 1))
    mask[..., 1] = np.round(dry * 255)
    mask[..., 0] = np.round(shrink((layers["country"] > 0) & (layers["sea"] == 0)) * 255)
    cv2.imwrite(str(OUT / "base" / "mask.png"), mask, [cv2.IMWRITE_PNG_COMPRESSION, 9])


def write_tiles(layers, picture):
    """Tiles that touch Türkiye. The list goes to tiles.json."""
    folder = OUT / "tiles"
    folder.mkdir(exist_ok=True)
    for old in folder.glob("*"):
        old.unlink()
    near = cv2.dilate(
        cv2.resize(((layers["country"] > 0) & (layers["sea"] == 0)).astype("u1"), (3000, 1095), interpolation=cv2.INTER_AREA),
        np.ones((9, 9), "u1"),
    )
    names = []
    for row in range(TILE_ROWS):
        for column in range(TILE_COLUMNS):
            west, north = TILE_WEST + column * TILE_WIDTH, TILE_NORTH - row * TILE_HEIGHT
            x, y = round((west - WEST) * TILE_COLOR), round((NORTH - north) * TILE_COLOR)
            width, height = round(TILE_WIDTH * TILE_COLOR), round(TILE_HEIGHT * TILE_COLOR)
            if not near[y // 8 : (y + height) // 8, x // 8 : (x + width) // 8].any():
                continue
            name = f"{column}-{row}"
            names.append(name)
            write_color(folder / f"{name}_color.webp", picture[y : y + height, x : x + width], 74)
            heights = mesh_heights(layers, west, west + TILE_WIDTH, north - TILE_HEIGHT, north, TILE_MESH)
            write_heights(folder / f"{name}_height.png", heights)
    print(len(names), "tiles:", " ".join(names))


def tile_heights(longitude, latitude):
    """Reads the finished tiles. All patch corners lie on their grid, so both meshes meet exactly."""
    result = np.full(longitude.shape, np.nan)
    for path in (OUT / "tiles").glob("*_height.png"):
        column, row = map(int, path.stem.split("_")[0].split("-"))
        image = cv2.imread(str(path)).astype("f8")
        heights = ((image[..., 2] * 65536 + image[..., 1] * 256 + image[..., 0]) / 8 - 5000).astype("f4")
        x = (longitude - TILE_WEST - column * TILE_WIDTH) * TILE_MESH
        y = (TILE_NORTH - row * TILE_HEIGHT - latitude) * TILE_MESH
        rows, columns = heights.shape
        inside = (x > -1e-6) & (x < columns - 1 + 1e-6) & (y > -1e-6) & (y < rows - 1 + 1e-6)
        if inside.any():
            sampled = cv2.remap(heights, x.astype("f4"), y.astype("f4"), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
            result[inside] = sampled[inside]
    return result


def write_patches(country_picture, water, shared):
    """30 m close-ups. Colour and height fade into the country-wide tiles at the edge."""
    for name, ((west, east, south, north), members) in REGIONS.items():
        layers = make_layers(["glo90", "glo30"], PATCH_COLOR, west, east, south, north, water, shared)
        picture = draw(layers)
        height, width = picture.shape[:2]
        x, y = round((west - WEST) * TILE_COLOR), round((NORTH - north) * TILE_COLOR)
        around = country_picture[y : y + height // 2, x : x + width // 2]
        around = cv2.resize(around, (width, height), interpolation=cv2.INTER_CUBIC)
        # Distance to the edge of all patches of the region together, a region can have an inner corner.
        boxes = {}
        covered = np.zeros((height + 2, width + 2), "u1")
        for member in members:
            left, right, bottom, top = PATCHES[member]
            x0, x1 = round((left - west) * PATCH_COLOR), round((right - west) * PATCH_COLOR)
            y0, y1 = round((north - top) * PATCH_COLOR), round((north - bottom) * PATCH_COLOR)
            boxes[member] = (x0, x1, y0, y1)
            covered[y0 + 1 : y1 + 1, x0 + 1 : x1 + 1] = 1
        distance = cv2.distanceTransform(covered, cv2.DIST_L2, 5)[1:-1, 1:-1]
        share = smooth((distance - 1) / (0.03 * PATCH_COLOR)).astype("f4")
        picture = np.round(around + (picture.astype("f4") - around) * share[..., None]).astype("u1")
        for member in members:
            x0, x1, y0, y1 = boxes[member]
            left, right, bottom, top = PATCHES[member]
            write_color(OUT / "terrain" / f"{member}_color.webp", picture[y0:y1, x0:x1], 82)
            fine = mesh_heights(layers, left, right, bottom, top, PATCH_MESH)
            rows, columns = fine.shape
            longitude, latitude = np.meshgrid(np.linspace(left, right, columns), np.linspace(top, bottom, rows))
            step = PATCH_COLOR // PATCH_MESH
            corner = lambda axis, start, size: np.clip(start + np.arange(axis) * step, 0, size - 1)
            weight = share[corner(rows, y0, height)][:, corner(columns, x0, width)]
            # The far side of an edge belongs to the neighbour, look at both sides of the corner.
            before = share[np.maximum(corner(rows, y0, height) - 1, 0)][:, np.maximum(corner(columns, x0, width) - 1, 0)]
            weight = np.minimum(weight, before)
            coarse = tile_heights(longitude, latitude)
            write_heights(OUT / "terrain" / f"{member}_height.png", coarse + (fine - coarse) * weight)
        print(name, flush=True)


def preview(water, shared):
    folder = CACHE / "preview"
    folder.mkdir(exist_ok=True)
    for name, extent in {
        "van": (42, 44.6, 38, 39.6),
        "marmara": (27, 30.6, 40, 41.5),
        "taurus": (30.2, 32.4, 36.6, 38.4),
    }.items():
        cv2.imwrite(str(folder / f"{name}.png"), draw(make_layers(["glo90"], TILE_COLOR, *extent, water, shared), 1000))


def main():
    water = read_water()
    shared = {"cover": read_land_cover(), "grain": make_grain()}
    if sys.argv[1:] == ["preview"]:
        return preview(water, shared)
    if sys.argv[1:] == ["patches"]:  # after a complete run
        return write_patches(np.load(CACHE / "picture.npy", mmap_mode="r"), water, shared)
    layers = make_layers(["glo90"], TILE_COLOR, WEST, EAST, SOUTH, NORTH, water, shared)
    picture = draw(layers)
    np.save(CACHE / "picture.npy", picture)
    write_base(layers, picture)
    write_tiles(layers, picture)
    del layers
    write_patches(picture, water, shared)


if __name__ == "__main__":
    main()
