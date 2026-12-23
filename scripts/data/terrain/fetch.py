"""Downloads the open data the terrain is made of, about 1.7 GB, into .cache/terrain."""

import io
import sys
import zipfile
from concurrent.futures import ThreadPoolExecutor

import pyarrow as pa
import pyarrow.compute as pc
import pyarrow.parquet as pq
import requests

from common import CACHE, EAST, NORTH, PATCHES, SOUTH, WEST

OVERTURE = "https://overturemaps-us-west-2.s3.amazonaws.com/"
RELEASE = "2026-12-16.0"
ETOPO = "https://www.ngdc.noaa.gov/mgg/global/relief/ETOPO2022/data/15s/15s_surface_elev_gtif/"
NATURAL_EARTH = "https://naturalearth.s3.amazonaws.com/10m_raster/NE2_HR_LC.zip"


def download(url, target, required=True):
    if target.exists():
        return
    target.parent.mkdir(parents=True, exist_ok=True)
    partial = target.with_suffix(".partial")
    with requests.get(url, stream=True, timeout=120) as response:
        if response.status_code == 404 and not required:
            return  # open sea has no elevation tile
        response.raise_for_status()
        with partial.open("wb") as file:
            for chunk in response.iter_content(1 << 20):
                file.write(chunk)
    partial.rename(target)
    print(target.relative_to(CACHE), flush=True)


def elevation_jobs():
    def job(resolution, north, east):
        arcseconds = {30: 10, 90: 30}[resolution]
        name = f"Copernicus_DSM_COG_{arcseconds}_N{north}_00_E0{east}_00_DEM"
        url = f"https://copernicus-dem-{resolution}m.s3.amazonaws.com/{name}/{name}.tif"
        return url, CACHE / f"glo{resolution}" / f"N{north}E0{east}.tif", False

    for north in range(int(SOUTH), int(NORTH) + 1):
        for east in range(int(WEST), int(EAST) + 1):
            yield job(90, north, east)
    close_up = set()
    for west, east, south, north in PATCHES.values():
        for row in range(int(south), int(north - 1e-6) + 1):
            for column in range(int(west), int(east - 1e-6) + 1):
                close_up.add((row, column))
    for row, column in sorted(close_up):
        yield job(30, row, column)
    for name in ("N45E015", "N45E030", "N45E045"):
        yield f"{ETOPO}ETOPO_2022_v1_15s_{name}_surface.tif", CACHE / "etopo" / f"{name}.tif", True


class RemoteFile(io.RawIOBase):
    """Reads parts of a remote file, so that only the rows inside the map are downloaded."""

    def __init__(self, url):
        self.url, self.session, self.position = url, requests.Session(), 0
        self.size = int(self.session.head(url, timeout=60).headers["content-length"])

    def readable(self):
        return True

    def seekable(self):
        return True

    def tell(self):
        return self.position

    def seek(self, offset, whence=0):
        self.position = offset + (0, self.position, self.size)[whence]
        return self.position

    def read(self, count=-1):
        if count < 0:
            count = self.size - self.position
        if not count:
            return b""
        headers = {"Range": f"bytes={self.position}-{self.position + count - 1}"}
        for attempt in range(5):
            try:
                response = self.session.get(self.url, headers=headers, timeout=120)
                response.raise_for_status()
                break
            except requests.RequestException:
                if attempt == 4:
                    raise
        self.position += len(response.content)
        return response.content


def overture(theme, kind, columns, keep, target):
    if target.exists():
        return
    prefix = f"release/{RELEASE}/theme={theme}/type={kind}/"
    listing = requests.get(OVERTURE, params={"list-type": 2, "prefix": prefix}, timeout=60).text
    keys = [part.split("<")[0] for part in listing.split("<Key>")[1:]]
    edges = {"xmax": WEST, "xmin": EAST, "ymax": SOUTH, "ymin": NORTH}

    def read(key):
        file = pq.ParquetFile(pa.PythonFile(RemoteFile(OVERTURE + key)), pre_buffer=True)
        first = file.metadata.row_group(0)
        names = [first.column(i).path_in_schema for i in range(file.metadata.num_columns)]
        tables = []
        for index in range(file.metadata.num_row_groups):
            group = file.metadata.row_group(index)
            box = {side: group.column(names.index(f"bbox.{side}")).statistics for side in edges}
            if (
                box["xmax"].max < WEST
                or box["xmin"].min > EAST
                or box["ymax"].max < SOUTH
                or box["ymin"].min > NORTH
            ):
                continue
            table = file.read_row_group(index, columns=["bbox", "geometry", *columns])
            bbox = table["bbox"].combine_chunks()
            inside = keep(table)
            for side, edge in edges.items():
                compare = pc.greater_equal if side.endswith("max") else pc.less_equal
                inside = pc.and_(inside, compare(bbox.field(side), edge))
            tables.append(table.filter(inside))
        return tables

    with ThreadPoolExecutor(4) as pool:
        tables = [table for result in pool.map(read, keys) for table in result]
    pq.write_table(pa.concat_tables(tables), target)
    print(target.name, sum(map(len, tables)), flush=True)


def main():
    CACHE.mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(8) as pool:
        list(pool.map(lambda job: download(*job), elevation_jobs()))
    archive = CACHE / "NE2_HR_LC.zip"
    if not (CACHE / "NE2_HR_LC.tif").exists():
        download(NATURAL_EARTH, archive)
        with zipfile.ZipFile(archive) as contents:
            (CACHE / "NE2_HR_LC.tif").write_bytes(contents.read("NE2_HR_LC.tif"))
    overture(
        "base",
        "water",
        ["subtype", "class", "names"],
        lambda table: pc.is_in(table["subtype"].combine_chunks(), pa.array(["lake", "reservoir", "water", "river"])),
        CACHE / "water.parquet",
    )
    overture(
        "divisions",
        "division_area",
        ["country", "subtype", "class"],
        lambda table: pc.and_(
            pc.equal(table["country"].combine_chunks(), "TR"),
            pc.equal(table["subtype"].combine_chunks(), "country"),
        ),
        CACHE / "country.parquet",
    )


if __name__ == "__main__":
    sys.exit(main())
