/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Weather raster tiles / overlay images produced by scripts/convert_weather.py
  // are written to public/weather/<model>/<date>/<run>/<param>/{z}/{x}/{y}.png
  // and served statically by Next.js — no custom image loader needed.
};

module.exports = nextConfig;
