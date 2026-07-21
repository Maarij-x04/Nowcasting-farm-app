"use client";

import { useState } from "react";
import { MapContainer, TileLayer, LayersControl, ZoomControl } from "react-leaflet";
import FarmLayer from "./FarmLayer";
import WeatherOverlay from "./WeatherOverlay";
import useWaybackReleases, { waybackTileUrl } from "../lib/useWaybackReleases";

const { BaseLayer } = LayersControl;

// Punjab, Pakistan — centred roughly on the farm dataset (Lahore / Multan belt)
const CENTER = [31.4, 72.6];
const ZOOM = 8;

export default function MapView({ activeWeatherEntry, weatherOpacity, onFarmCount }) {
  const waybackReleases = useWaybackReleases();
  const [waybackRelease, setWaybackRelease] = useState(null);

  const effectiveRelease =
    waybackRelease || (waybackReleases[0] && waybackReleases[0].releaseNum);

  return (
    <MapContainer
      center={CENTER}
      zoom={ZOOM}
      zoomControl={false}
      style={{ height: "100%", width: "100%" }}
    >
      <ZoomControl position="bottomright" />

      <LayersControl position="topright">
        <BaseLayer checked name="OpenStreetMap">
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution="&copy; OpenStreetMap contributors"
          />
        </BaseLayer>

        <BaseLayer name="Esri Satellite (current)">
          <TileLayer
            url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
            attribution="Tiles &copy; Esri"
            maxZoom={19}
          />
        </BaseLayer>

        <BaseLayer name="Esri Wayback (historical archive imagery)">
          {effectiveRelease ? (
            <TileLayer
              url={waybackTileUrl(effectiveRelease)}
              attribution="Esri Wayback Imagery"
              maxZoom={19}
            />
          ) : (
            <TileLayer url="" />
          )}
        </BaseLayer>

        <BaseLayer name="OpenTopoMap">
          <TileLayer
            url="https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png"
            attribution="&copy; OpenTopoMap contributors"
          />
        </BaseLayer>

        <BaseLayer name="CartoDB Positron (light)">
          <TileLayer
            url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
            attribution="&copy; CARTO"
          />
        </BaseLayer>
      </LayersControl>

      <FarmLayer onFeatureCount={onFarmCount} />
      <WeatherOverlay entry={activeWeatherEntry} opacity={weatherOpacity} />

      {waybackReleases.length > 0 && (
        <WaybackYearPicker
          releases={waybackReleases}
          value={effectiveRelease}
          onChange={setWaybackRelease}
        />
      )}
    </MapContainer>
  );
}

// A small floating control (rendered outside Leaflet's own control system for
// simplicity) letting the user step through archived imagery vintages when
// the "Esri Wayback" base layer is active.
function WaybackYearPicker({ releases, value, onChange }) {
  return (
    <div
      style={{
        position: "absolute",
        top: 10,
        left: 10,
        zIndex: 1000,
        background: "rgba(16,24,38,0.9)",
        border: "1px solid #2c3c54",
        borderRadius: 8,
        padding: "6px 10px",
      }}
    >
      <label style={{ fontSize: 11, color: "#9db3cf", display: "block", marginBottom: 4 }}>
        Historical imagery vintage
      </label>
      <select
        value={value || ""}
        onChange={(e) => onChange(e.target.value)}
        style={{ fontSize: 12, maxWidth: 240 }}
      >
        {releases.map((r) => (
          <option key={r.releaseNum} value={r.releaseNum}>
            {r.title}
          </option>
        ))}
      </select>
    </div>
  );
}
