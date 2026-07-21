import "./globals.css";

export const metadata = {
  title: "Farm Nowcasting Viewer",
  description:
    "Farm boundary viewer with GFS / WRF-D1 / WRF-D2 nowcasting layers over Punjab, Pakistan.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link
          rel="stylesheet"
          href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"
          integrity="sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY="
          crossOrigin=""
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
