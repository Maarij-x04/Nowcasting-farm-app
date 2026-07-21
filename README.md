# Farm Nowcasting Viewer (Next.js)

A Next.js + Leaflet application that displays farm boundaries on an
interactive map with multiple switchable base layers (including Esri
Wayback historical/archive satellite imagery, the closest keyless
equivalent to Google Earth's imagery-history slider) and toggleable
GFS / WRF-D1 / WRF-D2 weather overlays for:

- Surface Temperature
- 2 m Temperature
- Surface Wind
- 2 m Wind
- Cloud Cover

## Quick start

```bash
npm install
python3 scripts/generate_demo_overlays.py   # writes sample weather PNGs + manifest.json
npm run dev
```

Open http://localhost:3000. The farm polygons load from
`public/data/farms.geojson` (the 120-feature dataset supplied with the
assignment). The base-layer switcher is in the top-right of the map; when
"Esri Wayback (historical archive imagery)" is selected, a vintage picker
appears top-left.

## Important note on the weather data

The assignment brief says GFS / WRF-D1 / WRF-D2 data would be provided via a
link, but no link, credentials, or sample files were included with the task
text made available to this project. Rather than block on that, the app was
built against a **documented, swappable data contract**:

1. `scripts/convert_weather_data.py` is written to ingest real GFS GRIB2 and
   WRF-D1/D2 `wrfout_*.nc` files, extract the five required fields, and
   render each (model, parameter, forecast hour) combination to a PNG plus
   an entry in `public/weather/manifest.json`.
2. Because the variable names inside WRF/GFS output depend on your specific
   WPS/post-processing configuration, `FIELD_MAP` at the top of that script
   is a small lookup table you edit to match your files (verify names first
   with `ncdump -h wrfout_d02_*.nc` or `grib_ls gfs_*.grib2`).
3. Until real files are supplied, `scripts/generate_demo_overlays.py`
   fabricates plausible-looking rasters in the exact same manifest format,
   so the front end is fully wired and demoable today. **Swapping in real
   data requires no changes to the Next.js code** — only re-running the
   conversion script with `--input-dir` pointed at the real GFS/WRF output.

Once the actual data link is shared, run:

```bash
pip install -r scripts/requirements.txt --break-system-packages
python3 scripts/convert_weather_data.py --input-dir /path/to/model/output \
  --out-dir public/weather --domain 29.0 69.0 33.5 76.0
```

## Architecture

```
app/
  layout.js         root layout, loads Leaflet CSS
  page.js            client page: owns UI state, loads weather manifest
  globals.css
components/
  MapView.jsx        Leaflet map: base layers + farm layer + weather overlay
  FarmLayer.jsx       fetches /data/farms.geojson, colors/pops up each farm
  WeatherOverlay.jsx  renders the active PNG as a Leaflet ImageOverlay
  WeatherPanel.jsx    sidebar: model/parameter/forecast-hour/opacity controls
lib/
  weatherConfig.js    model & parameter registry, manifest loader
  useWaybackReleases.js  fetches Esri Wayback's public release catalog
public/
  data/farms.geojson  the 120 farm polygons supplied with the assignment
  weather/            generated PNG overlays + manifest.json (git-ignored
                       contents; regenerate with the scripts above)
scripts/
  convert_weather_data.py     real GFS/WRF-D1/WRF-D2 -> PNG + manifest
  generate_demo_overlays.py   synthetic stand-in data (works today)
  requirements.txt
```

## Why PNG overlays instead of raw grid data in the browser?

GFS is ~0.25° global and WRF nests can be 3–9 km over a regional domain —
streaming raw grids to the client and contouring them in JS is slow and
heavy. Pre-rendering each parameter/forecast-hour to a small georeferenced
PNG on the server (as `convert_weather_data.py` does) keeps the client fast,
matches how most nowcasting/weather-map products actually work, and reuses
Leaflet's `ImageOverlay` — the same mechanism used for the farm-boundary
GeoJSON's bounding logic, so the codebase stays small.

## Known limitations / next steps

- Wind is currently rendered as a color + arrow-glyph raster (see
  `render_vector_png` in `convert_weather_data.py`); a true animated
  particle/streamline layer (e.g. via `leaflet-velocity`) would be a
  reasonable upgrade once real U/V data is available.
- The Esri Wayback layer offers dated *satellite* archive imagery; it does
  not provide historical *weather* data — GFS/WRF forecast history would
  need to be archived separately (the conversion script already writes one
  manifest entry per run/forecast-hour, so extending it to also key by
  init-date is a small change).
- No server-side caching/tiling was added for the weather PNGs since only
  demo-scale data exists right now; for production-scale real data, tiling
  the overlays (rather than one PNG per whole domain) would scale better at
  high zoom.
