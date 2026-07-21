#!/usr/bin/env python3
"""
convert_weather_data.py

Converts raw GFS / WRF-D1 / WRF-D2 model output (GRIB2 or NetCDF) into PNG
raster overlays plus a manifest.json that the Next.js app
(lib/weatherConfig.js -> loadManifest) reads at runtime.

WHY THIS SCRIPT EXISTS
-----------------------
Next.js cannot natively read GRIB2/NetCDF, and rendering millions of grid
points as vectors in the browser is slow. The standard approach (also used by
platforms like nowcasting.pk) is to pre-render each parameter/forecast-hour
as a small, geographically-bounded PNG on the server, and let the browser
just position it as a Leaflet ImageOverlay — cheap for the client, and it
works with time sliders exactly like Google-Earth-style historical layers.

INPUT THIS SCRIPT EXPECTS
--------------------------
This script was written against the *shape* of typical GFS/WRF output, but
was NOT run against real files because no data link/credentials were
provided with the assignment brief. Point --input-dir at a directory
containing:
    gfs_*.grib2                (NOAA GFS 0.25deg, pressure/surface fields)
    wrfout_d01_*.nc            (WRF ARW domain 1, ~9 km)
    wrfout_d02_*.nc            (WRF ARW domain 2, ~3 km, nested)

and adjust FIELD_MAP below to match the exact variable names in your files
(these vary by WPS/WRF post-processor config — check with `ncdump -h` or
`grib_ls` first).

USAGE
-----
    pip install xarray cfgrib netCDF4 numpy matplotlib pillow --break-system-packages
    python scripts/convert_weather_data.py \
        --input-dir /path/to/model/output \
        --out-dir ../public/weather \
        --domain 29.0 69.0 33.5 76.0        # south west north east

OUTPUT
------
    public/weather/<model>/<parameter>/f<HHH>.png
    public/weather/manifest.json
"""

import argparse
import glob
import json
import os
import sys

import numpy as np

try:
    import xarray as xr
except ImportError:
    xr = None

try:
    import matplotlib

    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    import matplotlib.cm as cm
except ImportError:
    plt = None


# Maps our internal parameter keys -> the variable name(s) to look for in the
# source files, per model. Adjust to match your actual GFS/WRF output.
FIELD_MAP = {
    "gfs": {
        "t_surface": ["t", "tsfc"],       # surface temperature (K)
        "t2m": ["t2m", "TMP_2maboveground"],
        "wind_surface": [("u10", "v10")],
        "wind2m": [("u10", "v10")],
        "cloud_cover": ["tcc", "TCDC_entireatmosphere"],
    },
    "wrf_d1": {
        "t_surface": ["TSK"],
        "t2m": ["T2"],
        "wind_surface": [("U10", "V10")],
        "wind2m": [("U10", "V10")],
        "cloud_cover": ["CLDFRA"],
    },
    "wrf_d2": {
        "t_surface": ["TSK"],
        "t2m": ["T2"],
        "wind_surface": [("U10", "V10")],
        "wind2m": [("U10", "V10")],
        "cloud_cover": ["CLDFRA"],
    },
}

PARAM_RANGES = {
    "t_surface": (10, 45, "coolwarm"),
    "t2m": (10, 45, "coolwarm"),
    "wind_surface": (0, 20, "Blues"),
    "wind2m": (0, 20, "Blues"),
    "cloud_cover": (0, 100, "Greys_r"),
}


def kelvin_to_celsius(arr):
    return arr - 273.15


def find_input_files(input_dir, model):
    if model == "gfs":
        return sorted(glob.glob(os.path.join(input_dir, "gfs_*.grib*")))
    if model == "wrf_d1":
        return sorted(glob.glob(os.path.join(input_dir, "wrfout_d01_*")))
    if model == "wrf_d2":
        return sorted(glob.glob(os.path.join(input_dir, "wrfout_d02_*")))
    return []


def open_dataset(path):
    if path.endswith(".nc"):
        return xr.open_dataset(path)
    # GRIB2 (GFS). cfgrib backend required.
    return xr.open_dataset(path, engine="cfgrib")


def extract_field(ds, candidates):
    """candidates: list where each item is either a var name (scalar) or a
    (u, v) tuple (vector). Returns (kind, data) where kind is 'scalar' or
    'vector' and data is an ndarray (scalar) or (u, v) tuple of ndarrays."""
    for c in candidates:
        if isinstance(c, tuple):
            u_name, v_name = c
            if u_name in ds.variables and v_name in ds.variables:
                u = ds[u_name].values
                v = ds[v_name].values
                return "vector", (u, v)
        elif c in ds.variables:
            return "scalar", ds[c].values
    return None, None


def render_scalar_png(data, vmin, vmax, cmap_name, out_path):
    if plt is None:
        raise RuntimeError("matplotlib is required — pip install matplotlib")
    fig = plt.figure(figsize=(data.shape[1] / 100, data.shape[0] / 100), dpi=100)
    ax = fig.add_axes([0, 0, 1, 1])
    ax.axis("off")
    ax.imshow(
        np.flipud(data),
        cmap=cm.get_cmap(cmap_name),
        vmin=vmin,
        vmax=vmax,
        aspect="auto",
    )
    fig.savefig(out_path, transparent=True)
    plt.close(fig)


def render_vector_png(u, v, vmax, out_path):
    """Renders wind speed as a color field with sparse arrow glyphs overlaid."""
    if plt is None:
        raise RuntimeError("matplotlib is required — pip install matplotlib")
    speed = np.sqrt(u**2 + v**2)
    fig = plt.figure(figsize=(u.shape[1] / 100, u.shape[0] / 100), dpi=100)
    ax = fig.add_axes([0, 0, 1, 1])
    ax.axis("off")
    ax.imshow(np.flipud(speed), cmap=cm.get_cmap("Blues"), vmin=0, vmax=vmax, aspect="auto")
    step = max(1, u.shape[0] // 20)
    y, x = np.mgrid[0 : u.shape[0] : step, 0 : u.shape[1] : step]
    ax.quiver(
        x,
        u.shape[0] - 1 - y,
        u[::step, ::step],
        -v[::step, ::step],
        color="black",
        scale=vmax * 25,
        width=0.002,
    )
    fig.savefig(out_path, transparent=True)
    plt.close(fig)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--input-dir", required=True)
    ap.add_argument("--out-dir", default="../public/weather")
    ap.add_argument(
        "--domain",
        nargs=4,
        type=float,
        default=[29.0, 69.0, 33.5, 76.0],
        metavar=("SOUTH", "WEST", "NORTH", "EAST"),
        help="Bounding box written into manifest.json for ImageOverlay placement.",
    )
    args = ap.parse_args()

    if xr is None:
        print("xarray not installed — pip install xarray cfgrib netCDF4 --break-system-packages")
        sys.exit(1)

    south, west, north, east = args.domain
    bounds = [[south, west], [north, east]]

    manifest = {"models": {}, "parameters": {}, "layers": []}

    for model in FIELD_MAP:
        files = find_input_files(args.input_dir, model)
        if not files:
            print(f"[warn] no input files found for {model} in {args.input_dir}")
            continue

        for path in files:
            ds = open_dataset(path)
            # Forecast hour is expected to be discoverable from the filename
            # or a `forecast_hour` variable — adjust to your naming scheme.
            fhr = 0
            base = os.path.basename(path)
            for token in base.replace(".", "_").split("_"):
                if token.isdigit() and len(token) in (2, 3):
                    fhr = int(token)
                    break

            for param, candidates in FIELD_MAP[model].items():
                kind, data = extract_field(ds, candidates)
                if data is None:
                    continue

                out_dir = os.path.join(args.out_dir, model, param)
                os.makedirs(out_dir, exist_ok=True)
                out_path = os.path.join(out_dir, f"f{fhr:03d}.png")

                vmin, vmax, cmap_name = PARAM_RANGES[param]

                if kind == "scalar":
                    arr = data
                    if param in ("t_surface", "t2m") and np.nanmean(arr) > 100:
                        arr = kelvin_to_celsius(arr)
                    render_scalar_png(arr, vmin, vmax, cmap_name, out_path)
                elif kind == "vector":
                    u, v = data
                    render_vector_png(u, v, vmax, out_path)

                manifest["layers"].append(
                    {
                        "model": model,
                        "parameter": param,
                        "forecastHour": fhr,
                        "image": f"/weather/{model}/{param}/f{fhr:03d}.png",
                        "bounds": bounds,
                    }
                )
            ds.close()

    manifest_path = os.path.join(args.out_dir, "manifest.json")
    os.makedirs(args.out_dir, exist_ok=True)
    with open(manifest_path, "w") as f:
        json.dump(manifest, f, indent=2)

    print(f"Wrote {len(manifest['layers'])} layer(s) to {manifest_path}")


if __name__ == "__main__":
    main()
