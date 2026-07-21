// Central definition of the weather sources and parameters the UI exposes.
// Real tile/overlay images + a manifest.json describing them are produced by
// scripts/convert_weather_data.py (real GFS/WRF GRIB2 or NetCDF input) or, for
// local demoing without data access, by scripts/generate_demo_overlays.py.

export const MODELS = {
  gfs: {
    key: "gfs",
    label: "GFS (Global, 0.25°)",
    description: "NOAA Global Forecast System, 0.25° resolution, 6-hourly cycles.",
  },
  wrf_d1: {
    key: "wrf_d1",
    label: "WRF Domain 1 (9 km)",
    description: "Regional WRF outer nest, ~9 km grid spacing.",
  },
  wrf_d2: {
    key: "wrf_d2",
    label: "WRF Domain 2 (3 km)",
    description: "WRF inner nest over Punjab, ~3 km grid spacing.",
  },
};

export const PARAMETERS = {
  t_surface: {
    key: "t_surface",
    label: "Surface Temperature",
    unit: "°C",
    kind: "scalar",
    colorScale: ["#2166ac", "#67a9cf", "#f7f7f7", "#fdbf6f", "#e31a1c"],
    range: [10, 45],
  },
  t2m: {
    key: "t2m",
    label: "2 m Temperature",
    unit: "°C",
    kind: "scalar",
    colorScale: ["#2166ac", "#67a9cf", "#f7f7f7", "#fdbf6f", "#e31a1c"],
    range: [10, 45],
  },
  wind_surface: {
    key: "wind_surface",
    label: "Surface Wind",
    unit: "m/s",
    kind: "vector",
    colorScale: ["#f7fbff", "#6baed6", "#08306b"],
    range: [0, 20],
  },
  wind2m: {
    key: "wind2m",
    label: "2 m Wind",
    unit: "m/s",
    kind: "vector",
    colorScale: ["#f7fbff", "#6baed6", "#08306b"],
    range: [0, 20],
  },
  cloud_cover: {
    key: "cloud_cover",
    label: "Cloud Cover",
    unit: "%",
    kind: "scalar",
    colorScale: ["#0b1220", "#5b6b82", "#c8d3e0", "#ffffff"],
    range: [0, 100],
  },
};

export const FORECAST_HOURS = [0, 6, 12, 18, 24, 36, 48];

export async function loadManifest() {
  const res = await fetch("/weather/manifest.json", { cache: "no-store" });
  if (!res.ok) {
    throw new Error("weather manifest not found — run scripts/generate_demo_overlays.py or convert_weather_data.py");
  }
  return res.json();
}
