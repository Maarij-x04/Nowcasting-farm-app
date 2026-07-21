#!/usr/bin/env python3
"""
generate_demo_overlays.py

No GFS/WRF data link was included with the assignment brief, so this script
fabricates smooth, plausible-looking raster fields (temperature gradients,
wind-speed noise, cloud blobs) for every model x parameter x forecast-hour
combination the UI expects, and writes them out in exactly the format
scripts/convert_weather_data.py would produce from real model output:

    public/weather/<model>/<parameter>/f<HHH>.png
    public/weather/manifest.json

This lets the Next.js app run and be demonstrated end-to-end today. Swap in
convert_weather_data.py (pointed at real GFS/WRF-D1/WRF-D2 files) to replace
this synthetic data with the real thing — the app code does not change.
"""

import json
import os

import numpy as np
from PIL import Image

OUT_DIR = os.path.join(os.path.dirname(__file__), "..", "public", "weather")

# Roughly covers the farm dataset extent (two clusters: Lahore area ~31.5N/74.5E
# and Multan/DG Khan belt ~30.9N/71E), padded out to a single bounding box.
DOMAIN = {"south": 29.3, "west": 69.5, "north": 32.6, "east": 75.8}
BOUNDS = [[DOMAIN["south"], DOMAIN["west"]], [DOMAIN["north"], DOMAIN["east"]]]

MODELS = ["gfs", "wrf_d1", "wrf_d2"]
PARAMETERS = ["t_surface", "t2m", "wind_surface", "wind2m", "cloud_cover"]
FORECAST_HOURS = [0, 6, 12, 18, 24, 36, 48]

GRID = {"gfs": 60, "wrf_d1": 100, "wrf_d2": 160}  # pixel resolution per model

COLOR_SCALES = {
    "t_surface": [(33, 102, 172), (103, 169, 207), (247, 247, 247), (253, 191, 111), (227, 26, 28)],
    "t2m": [(33, 102, 172), (103, 169, 207), (247, 247, 247), (253, 191, 111), (227, 26, 28)],
    "wind_surface": [(247, 251, 255), (107, 174, 214), (8, 48, 107)],
    "wind2m": [(247, 251, 255), (107, 174, 214), (8, 48, 107)],
    "cloud_cover": [(11, 18, 32), (91, 107, 130), (200, 211, 224), (255, 255, 255)],
}


def ramp(colors, t):
    """t in [0,1] -> RGB tuple, linearly interpolated across `colors`."""
    t = np.clip(t, 0, 1)
    n = len(colors) - 1
    seg = np.clip((t * n).astype(int), 0, n - 1)
    local_t = t * n - seg
    colors = np.array(colors)
    c0 = colors[seg]
    c1 = colors[seg + 1]
    return (c0 + (c1 - c0) * local_t[..., None]).astype(np.uint8)


def smooth_noise(size, seed, scale=4):
    rng = np.random.default_rng(seed)
    small = rng.random((max(2, size // scale), max(2, size // scale)))
    img = Image.fromarray((small * 255).astype(np.uint8)).resize(
        (size, size), Image.BICUBIC
    )
    return np.asarray(img) / 255.0


def make_field(model, param, fhr, size):
    seed = hash((model, param, fhr)) % (2**32)
    base = smooth_noise(size, seed, scale=6)

    # add a mild spatial gradient (west hotter/drier than east foothills, say)
    x = np.linspace(0, 1, size)
    y = np.linspace(0, 1, size)
    xx, yy = np.meshgrid(x, y)
    gradient = 0.5 * xx + 0.3 * (1 - yy)

    field = 0.6 * base + 0.4 * gradient

    # forecast hour drift: gentle diurnal-looking oscillation
    diurnal = 0.05 * np.sin((fhr / 24.0) * 2 * np.pi)
    field = np.clip(field + diurnal, 0, 1)
    return field


def main():
    manifest = {
        "generated_by": "generate_demo_overlays.py (SYNTHETIC DEMO DATA — not real GFS/WRF output)",
        "domain": DOMAIN,
        "models": MODELS,
        "parameters": PARAMETERS,
        "forecastHours": FORECAST_HOURS,
        "layers": [],
    }

    for model in MODELS:
        size = GRID[model]
        for param in PARAMETERS:
            out_dir = os.path.join(OUT_DIR, model, param)
            os.makedirs(out_dir, exist_ok=True)
            for fhr in FORECAST_HOURS:
                field = make_field(model, param, fhr, size)
                rgb = ramp(COLOR_SCALES[param], field)
                alpha = np.full((size, size, 1), 200, dtype=np.uint8)
                rgba = np.concatenate([rgb, alpha], axis=-1)
                img = Image.fromarray(rgba, mode="RGBA")

                fname = f"f{fhr:03d}.png"
                out_path = os.path.join(out_dir, fname)
                img.save(out_path)

                manifest["layers"].append(
                    {
                        "model": model,
                        "parameter": param,
                        "forecastHour": fhr,
                        "image": f"/weather/{model}/{param}/{fname}",
                        "bounds": BOUNDS,
                    }
                )

    os.makedirs(OUT_DIR, exist_ok=True)
    with open(os.path.join(OUT_DIR, "manifest.json"), "w") as f:
        json.dump(manifest, f, indent=2)

    print(f"Wrote {len(manifest['layers'])} demo overlay(s) to {OUT_DIR}")


if __name__ == "__main__":
    main()
