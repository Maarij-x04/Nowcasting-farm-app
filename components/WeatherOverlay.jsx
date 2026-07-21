"use client";

import { ImageOverlay } from "react-leaflet";

// `entry` is one record from public/weather/manifest.json:
// { model, parameter, forecastHour, image, bounds: [[south,west],[north,east]] }
export default function WeatherOverlay({ entry, opacity = 0.7 }) {
  if (!entry) return null;
  return (
    <ImageOverlay
      url={entry.image}
      bounds={entry.bounds}
      opacity={opacity}
      zIndex={450}
    />
  );
}
