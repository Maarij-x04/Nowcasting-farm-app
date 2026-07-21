"use client";

import { useEffect, useState } from "react";

// Esri Wayback: free, keyless archive of World Imagery snapshots (2014→present).
// This is the closest keyless equivalent to "Google Earth historical imagery".
const WAYBACK_CONFIG_URL =
  "https://livingatlas.arcgis.com/wayback/api/v1/waybackconfig.json";

export default function useWaybackReleases() {
  const [releases, setReleases] = useState([]);

  useEffect(() => {
    let cancelled = false;
    fetch(WAYBACK_CONFIG_URL)
      .then((r) => r.json())
      .then((json) => {
        if (cancelled) return;
        const list = Object.entries(json)
          .map(([releaseNum, meta]) => ({
            releaseNum,
            title: meta.itemTitle, // e.g. "World Imagery (Wayback 2023-11-15)"
          }))
          .sort((a, b) => Number(b.releaseNum) - Number(a.releaseNum));
        setReleases(list);
      })
      .catch(() => setReleases([]));
    return () => {
      cancelled = true;
    };
  }, []);

  return releases;
}

export function waybackTileUrl(releaseNum) {
  return `https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/tile/${releaseNum}/{z}/{y}/{x}`;
}
