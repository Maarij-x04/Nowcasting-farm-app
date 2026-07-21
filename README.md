# Now-Cast Farm App

A Next.js dashboard that overlays numerical weather model output (GFS/WRF) and
farm boundary data on an interactive map, with satellite, streets, and Esri
Wayback historical imagery base layers.

## Features

- Interactive map (Leaflet) with multiple base layers: streets, satellite,
  and Esri Wayback historical/archive imagery (date-selectable)
- Weather parameter overlays:surface temp, 2m temp, wind, cloud cover
- Farm boundary polygons rendered from GeoJSON with popups
- Python scripts to convert raw weather model output into JSON the app consumes

## Tech Stack

- **Framework:** Next.js (App Router)
- **UI:** React, JavaScript
- **Mapping:** Leaflet
- **Data processing:** Python (see `scripts/requirements.txt` for exact libraries)


## Project Structure

```
nowcasting-farm-app/
├── app/
│   ├── globals.css          # Global styles
│   ├── layout.js             # Root layout
│   └── page.js                # Main dashboard page
│
├── components/
│   ├── FarmLayer.jsx          # Renders farm boundary GeoJSON
│   ├── MapView.jsx            # Map container, composes layers
│   ├── WeatherOverlay.jsx     # Renders weather grid data on the map
│   └── WeatherPanel.jsx       # UI controls for model/parameter selection
│
├── lib/
│   ├── useWaybackReleases.js  # Hook for Esri Wayback imagery releases
│   └── weatherConfig.js       # Shared model/parameter configuration
│
├── public/
│   ├── data/
│   │   └── farms.geojson      # Farm boundary data
│   └── weather/
│       └── manifest.json      # Index of available weather layers
│
├── scripts/
│   ├── convert_weather_data.py     # Converts raw weather model output to JSON
│   ├── generate_demo_overlays.py   # Generates sample/demo overlay data
│   └── requirements.txt            # Python dependencies
│
├── .gitattributes
├── .gitignore
├── next.config.js
├── package.json
└── package-lock.json
```
## Setup

### 1. Install Node dependencies

```bash
npm install
```

### 2. Convert weather data (Python)

```bash
cd scripts
pip install -r requirements.txt
python convert_weather_data.py [add your actual CLI args here]
cd ..
```

This updates `public/weather/manifest.json` and the corresponding JSON layer
files the app reads.

### 3. (Optional) Generate demo overlays

```bash
python scripts/generate_demo_overlays.py
```

Useful for trying out the UI without real weather model files on hand.
### 4. Run the app

```bash
npm run dev
```

Open http://localhost:3000.

## License

MIT
