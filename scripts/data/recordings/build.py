"""Downloads what seismic stations recorded and stores it for the seismogram of the map.

    pip install -r scripts/data/recordings/requirements.txt
    python3 scripts/data/recordings/build.py

Sources, all under CC BY 4.0 (see DATA_LICENSES.md):
  ESM      processed accelerations of AFAD's strong motion network (TK), one file per station and direction
  GEOFON   raw accelerations of the GFZ network (GE)

ESM names a licence in every file. A file that does not refer to the open licence of its network is an error here:
the recordings of the older earthquakes in Türkiye say "unknown license" and need the permission of AFAD first.

Of the two horizontal directions the one with the larger peak is kept, 50 values per second, in whole steps of
1/32000 of its own peak. The peak in the file is that of the source, before the values were thinned out.
"""

import base64
import io
import json
import urllib.request
import zipfile
from datetime import datetime, timezone
from pathlib import Path

import numpy as np
import obspy
from scipy.signal import butter, resample_poly, sosfiltfilt

ROOT = Path(__file__).resolve().parents[3]
OUT = ROOT / "public" / "data" / "recordings"
DISTRICTS = json.loads((ROOT / "public" / "data" / "districts.json").read_text())

ESM = "https://esm-db.eu/esmws/eventdata/1/query"
GEOFON = "https://geofon.gfz-potsdam.de/fdsnws"
OPEN_LICENCE = "D (network default license)"
RATE = 50  # values per second
SECONDS = 200  # after the start of the earthquake, longer than its animation
GRAVITY = 9.80665

# The first station of each list is the one the map opens with. Only records that ESM rates "best" or "good".
AFAD_EVENTS = {
    "2023a": (
        "INT-20230206_0000008",
        "2708 3123 4616 4617 3137 2704 8004 0118 4408 6304 4404 2103 3801 5807",
    ),
    "2023b": (
        "INT-20230206_0000222",
        "4612 4611 4409 3802 0131 0213 4412 4614 8002 2703 5809 3801 2310 0118",
    ),
}


def download(url):
    with urllib.request.urlopen(url, timeout=180) as response:
        return response.read()


def inside(ring, x, y):
    result = False
    previous_x, previous_y = ring[-2], ring[-1]
    for corner_x, corner_y in zip(ring[::2], ring[1::2]):
        if (corner_y > y) != (previous_y > y):
            crossing = (previous_x - corner_x) * (y - corner_y) / (previous_y - corner_y) + corner_x
            if x < crossing:
                result = not result
        previous_x, previous_y = corner_x, corner_y
    return result


def place_name(lon, lat):
    """The district the station stands in. Most stations have a number and no name."""
    for district in DISTRICTS:
        if any(inside(ring, lon, lat) for ring in district["outline"]):
            return district["name"].removesuffix(" Merkez")
    raise ValueError(f"No district at {lon}, {lat}")


def station(network, code, lon, lat, start, values, rate, peak):
    """start: seconds from the beginning of the earthquake, values: m/s², rate: values per second, peak: m/s²"""
    values = resample_poly(values, RATE, rate) if rate != RATE else values
    first = max(0, round(-start * RATE))
    values = values[first : round((SECONDS - start) * RATE)]
    steps = np.round(values / np.abs(values).max() * 32000).astype("<i2")
    return {
        "network": network,
        "code": code,
        "name": place_name(lon, lat),
        "lon": round(lon, 4),
        "lat": round(lat, 4),
        "start": round(start + first / RATE, 2),
        "peak": round(peak / GRAVITY, 4),
        "values": base64.b64encode(steps.tobytes()).decode(),
    }


def read_afad(event, codes):
    url = f"{ESM}?eventid={event}&network=TK&station={','.join(codes)}&data-type=ACC&processing-type=MP&format=ascii"
    archive = zipfile.ZipFile(io.BytesIO(download(url)))
    stations = {}
    for name in archive.namelist():
        lines = archive.read(name).decode("latin1").splitlines()
        header = dict(line.split(":", 1) for line in lines if ":" in line)
        header = {key: value.strip() for key, value in header.items()}
        if header["STREAM"].endswith("Z"):
            continue
        if header["DATA_LICENSE"] != OPEN_LICENCE:
            raise ValueError(f"{name}: {header['DATA_LICENSE']}")
        code = header["STATION_CODE"]
        peak = abs(float(header["PGA_CM/S^2"])) / 100
        if code in stations and stations[code]["peak"] >= round(peak / GRAVITY, 4):
            continue
        time = datetime.strptime(header["EVENT_DATE_YYYYMMDD"] + header["EVENT_TIME_HHMMSS"], "%Y%m%d%H%M%S")
        first = datetime.strptime(header["DATE_TIME_FIRST_SAMPLE_YYYYMMDD_HHMMSS"], "%Y%m%d_%H%M%S.%f")
        stations[code] = station(
            "TK",
            code,
            float(header["STATION_LONGITUDE_DEGREE"]),
            float(header["STATION_LATITUDE_DEGREE"]),
            (first - time).total_seconds(),
            np.array([float(line) for line in lines[len(header) :] if line]) / 100,
            round(1 / float(header["SAMPLING_INTERVAL_S"])),
            peak,
        )
    return [stations[code] for code in codes]


def read_geofon(code, channels, time):
    """Raw counts of an accelerometer. Its response is flat, so one factor turns them into m/s²."""
    begin = time.timestamp() - 60
    window = f"net=GE&sta={code}&cha={channels}&start={iso(begin)}&end={iso(begin + 60 + SECONDS)}"
    rows = download(f"{GEOFON}/station/1/query?{window}&level=channel&format=text").decode().splitlines()
    channel_info = {row.split("|")[3]: row.split("|") for row in rows[1:]}
    best = None
    for trace in obspy.read(io.BytesIO(download(f"{GEOFON}/dataselect/1/query?{window}"))):
        info = channel_info[trace.stats.channel]
        rate = round(trace.stats.sampling_rate)
        before = trace.data[: rate * 40].mean()
        # The same lower limit as in most files of ESM, against the slow drift of the instrument.
        band = butter(2, 0.05, "highpass", fs=rate, output="sos")
        values = sosfiltfilt(band, (trace.data - before) / float(info[11]))
        peak = np.abs(values).max()
        if best is None or peak / GRAVITY > best["peak"]:
            start = trace.stats.starttime.timestamp - time.timestamp()
            best = station("GE", code, float(info[5]), float(info[4]), start, values, rate, peak)
    return best


def iso(timestamp):
    return datetime.fromtimestamp(timestamp, timezone.utc).strftime("%Y-%m-%dT%H:%M:%S")


def write(quake, stations):
    OUT.mkdir(parents=True, exist_ok=True)
    path = OUT / f"{quake}.json"
    path.write_text(json.dumps({"rate": RATE, "stations": stations}, ensure_ascii=False, separators=(",", ":")) + "\n")
    print(f"{path.relative_to(ROOT)}: {len(stations)} stations, {path.stat().st_size / 1000:.0f} kB")
    for item in stations:
        seconds = len(base64.b64decode(item["values"])) / 2 / RATE
        print(f"  {item['code']} {item['name']}: {item['peak']} g, {item['start']} to {item['start'] + seconds:.0f} s")


if __name__ == "__main__":
    for quake, (event, codes) in AFAD_EVENTS.items():
        write(quake, read_afad(event, codes.split()))
    # 24 January 2020, 17:55:15 UTC (ISC), as in ESM.
    elazig = datetime(2020, 1, 24, 17, 55, 15, tzinfo=timezone.utc)
    write("2020a", [read_geofon("ARPR", "SLE,SLN", elazig)])
