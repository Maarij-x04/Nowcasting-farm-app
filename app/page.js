"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import WeatherPanel from "../components/WeatherPanel";
import { loadManifest } from "../lib/weatherConfig";

// react-leaflet touches `window`, so the map must never render on the server.
const MapView = dynamic(() => import("../components/MapView"), {
  ssr: false,
  loading: () => (
    <div style={{ padding: 24, color: "#9db3cf" }}>Loading map…</div>
  ),
});

export default function Page() {
  const [model, setModel] = useState("gfs");
  const [parameter, setParameter] = useState("t2m");
  const [forecastHour, setForecastHour] = useState(0);
  const [showWeather, setShowWeather] = useState(true);
  const [weatherOpacity, setWeatherOpacity] = useState(0.7);
  const [farmCount, setFarmCount] = useState(null);
  const [manifest, setManifest] = useState(null);
  const [manifestStatus, setManifestStatus] = useState("Loading weather manifest…");

  useEffect(() => {
    loadManifest()
      .then((m) => {
        setManifest(m);
        setManifestStatus(`Manifest loaded: ${m.layers?.length ?? 0} overlay(s).`);
      })
      .catch((e) => {
        setManifest(null);
        setManifestStatus(
          "No weather manifest found. Run scripts/generate_demo_overlays.py (demo data) or scripts/convert_weather_data.py (real GFS/WRF data) to populate public/weather/."
        );
      });
  }, []);

  const activeEntry = useMemo(() => {
    if (!manifest || !showWeather) return null;
    return (
      manifest.layers.find(
        (l) =>
          l.model === model &&
          l.parameter === parameter &&
          l.forecastHour === forecastHour
      ) || null
    );
  }, [manifest, model, parameter, forecastHour, showWeather]);

  return (
    <div id="app-shell">
      <WeatherPanel
        model={model}
        setModel={setModel}
        parameter={parameter}
        setParameter={setParameter}
        forecastHour={forecastHour}
        setForecastHour={setForecastHour}
        showWeather={showWeather}
        setShowWeather={setShowWeather}
        weatherOpacity={weatherOpacity}
        setWeatherOpacity={setWeatherOpacity}
        activeEntry={activeEntry}
        farmCount={farmCount}
        manifestStatus={manifestStatus}
      />
      <div className="map-wrap">
        <MapView
          activeWeatherEntry={activeEntry}
          weatherOpacity={weatherOpacity}
          onFarmCount={setFarmCount}
        />
        {!activeEntry && showWeather && (
          <div className="status-banner">
            No overlay image for this model / parameter / forecast-hour
            combination yet. Generate demo data with{" "}
            <code>python scripts/generate_demo_overlays.py</code>, or point{" "}
            <code>scripts/convert_weather_data.py</code> at real GFS/WRF
            output.
          </div>
        )}
      </div>
    </div>
  );
}
