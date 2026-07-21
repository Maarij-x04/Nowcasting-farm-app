"use client";

import { MODELS, PARAMETERS, loadManifest } from "../lib/weatherConfig";
import { useEffect, useState } from "react";

export default function WeatherPanel({
  model,
  setModel,
  parameter,
  setParameter,
  forecastHour,
  setForecastHour,
  showWeather,
  setShowWeather,
  weatherOpacity,
  setWeatherOpacity,
  activeEntry,
  farmCount,
  manifestStatus,
}) {
  return (
    <div className="sidebar">
      <h1>Farm Nowcasting Viewer</h1>
      <div className="subtitle">
        {farmCount != null ? `${farmCount} farm boundaries loaded` : "Loading farms…"}
      </div>

      <div className="section">
        <h2>Weather layer</h2>
        <div className="field">
          <label>
            <input
              type="checkbox"
              checked={showWeather}
              onChange={(e) => setShowWeather(e.target.checked)}
              style={{ marginRight: 6 }}
            />
            Show weather overlay
          </label>
        </div>

        <div className="field">
          <label>Model</label>
          <div className="chip-row">
            {Object.values(MODELS).map((m) => (
              <button
                key={m.key}
                className={`chip ${model === m.key ? "active" : ""}`}
                onClick={() => setModel(m.key)}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <div className="field">
          <label>Parameter</label>
          <div className="chip-row">
            {Object.values(PARAMETERS).map((p) => (
              <button
                key={p.key}
                className={`chip ${parameter === p.key ? "active" : ""}`}
                onClick={() => setParameter(p.key)}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div className="field">
          <label>Forecast hour: +{forecastHour}h</label>
          <input
            type="range"
            min={0}
            max={48}
            step={6}
            value={forecastHour}
            onChange={(e) => setForecastHour(Number(e.target.value))}
          />
        </div>

        <div className="field">
          <label>Overlay opacity</label>
          <div className="opacity-row">
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={weatherOpacity}
              onChange={(e) => setWeatherOpacity(Number(e.target.value))}
            />
            <span style={{ fontSize: 11, color: "#9db3cf" }}>
              {Math.round(weatherOpacity * 100)}%
            </span>
          </div>
        </div>

        {activeEntry && (
          <Legend parameterKey={parameter} entry={activeEntry} />
        )}

        <div style={{ fontSize: 11, color: "#7fa8e0", marginTop: 8 }}>
          {manifestStatus}
        </div>
      </div>

      <div className="section">
        <h2>Base maps</h2>
        <p style={{ fontSize: 12, color: "#9db3cf" }}>
          Use the layer switcher (top-right of the map) to pick OpenStreetMap,
          Esri Satellite, Esri Wayback historical archive imagery, OpenTopoMap,
          or CartoDB Positron.
        </p>
      </div>

      <div className="section" style={{ borderBottom: "none" }}>
        <h2>Data pipeline</h2>
        <p style={{ fontSize: 12, color: "#9db3cf" }}>
          GFS / WRF-D1 / WRF-D2 GRIB2/NetCDF output is converted to PNG map
          overlays + <code>manifest.json</code> by{" "}
          <code>scripts/convert_weather_data.py</code>. Run{" "}
          <code>scripts/generate_demo_overlays.py</code> for a sample dataset.
        </p>
      </div>
    </div>
  );
}

function Legend({ parameterKey, entry }) {
  const p = PARAMETERS[parameterKey];
  if (!p) return null;
  const gradient = `linear-gradient(to right, ${p.colorScale.join(",")})`;
  return (
    <div className="legend">
      <div className="legend-bar" style={{ background: gradient }} />
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <span>{p.range[0]}{p.unit}</span>
        <span>{p.label}</span>
        <span>{p.range[1]}{p.unit}</span>
      </div>
    </div>
  );
}
