"""Shared settings of the terrain pipeline. See README.md in this folder."""

from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
CACHE = ROOT / ".cache" / "terrain"
OUT = ROOT / "public" / "data"

# Extent of the whole map, the same as BOUNDS in src/geo.js.
WEST, EAST, SOUTH, NORTH = 25.2, 45.2, 35.3, 42.6

# Country-wide tiles, the same as in src/scene/tiles.js.
TILE_WEST, TILE_NORTH, TILE_WIDTH, TILE_HEIGHT = 25.45, 42.25, 1.625, 1.3
TILE_COLUMNS, TILE_ROWS = 12, 5
TILE_COLOR, TILE_MESH = 1200, 200  # samples per degree

# Close-up regions, the same as PATCHES in src/scene/height.js: west, east, south, north.
PATCHES = {
    "marmara": (28, 29, 40.4, 41.6),
    "bosphorus": (29, 30, 41, 41.6),
    "izmit": (29, 31.7, 40.4, 41),
    "maras": (36, 38, 37, 38),
    "hatay": (35.7, 37, 36, 37),
    "erzincan": (38.9, 40.6, 39.605, 40.1),
    "elazig": (38.1, 39.9, 38, 38.9),
    "van": (43, 44, 38.2, 39.3),
    "izmir": (26.2, 27.9, 37.5, 38.7),
}
PATCH_COLOR, PATCH_MESH = 2400, 400

# Patches that touch are drawn as one picture.
REGIONS = {
    "marmara": ((28, 31.7, 40.4, 41.6), ("marmara", "bosphorus", "izmit")),
    "maras": ((35.7, 38, 36, 38), ("maras", "hatay")),
    "erzincan": ((38.9, 40.6, 39.605, 40.1), ("erzincan",)),
    "elazig": ((38.1, 39.9, 38, 38.9), ("elazig",)),
    "van": ((43, 44, 38.2, 39.3), ("van",)),
    "izmir": ((26.2, 27.9, 37.5, 38.7), ("izmir",)),
}
