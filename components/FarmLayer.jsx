"use client";

import { useEffect, useState } from "react";
import { GeoJSON } from "react-leaflet";

const COLORS = [
  "#f97316",
  "#22c55e",
  "#38bdf8",
  "#a78bfa",
  "#f472b6",
  "#facc15",
  "#34d399",
];

function colorForDate(dateStr) {
  if (!dateStr) return "#f97316";
  const day = new Date(dateStr).getUTCDate();
  return COLORS[day % COLORS.length];
}

export default function FarmLayer({ onFeatureCount }) {
  const [data, setData] = useState(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/data/farms.geojson")
      .then((r) => r.json())
      .then((geojson) => {
        if (cancelled) return;
        setData(geojson);
        if (onFeatureCount) onFeatureCount(geojson.features?.length ?? 0);
      })
      .catch((e) => console.error("Failed to load farms.geojson", e));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!data) return null;

  return (
    <GeoJSON
      data={data}
      style={(feature) => ({
        color: colorForDate(feature.properties?.date),
        weight: 1.5,
        fillOpacity: 0.25,
      })}
      onEachFeature={(feature, layer) => {
        const { id, date } = feature.properties || {};
        const pretty = date ? new Date(date).toDateString() : "unknown";
        layer.bindPopup(
          `<strong>Farm #${id}</strong><br/>Survey date: ${pretty}`
        );
      }}
    />
  );
}
