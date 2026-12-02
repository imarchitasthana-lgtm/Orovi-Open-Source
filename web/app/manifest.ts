import type { MetadataRoute } from "next";

import { site } from "@/config/site";

/**
 * Orovi — Progressive Web App manifest.
 *
 * Next.js App Router serves this as `/manifest.webmanifest`.
 *
 * Notes:
 * - `standalone` display makes the app feel like a native dashboard
 *   when installed from the browser.
 * - Orientation `landscape` matches the Lenovo TB-8505F primary use
 *   case (the tablet-first Mission Control layout).
 * - The manifest `id` is distinct from a previous Orovi install
 *   so the browser offers the upgrade cleanly instead of pinning over
 *   the old shell.
 * - Icons currently point to SVG; production builds should swap in
 *   generated PNGs at 192×192, 512×512, and a maskable variant.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "orovi",
    name: site.name,
    short_name: site.shortName,
    description: site.description,
    start_url: "/dashboard",
    display: "standalone",
    orientation: "landscape",
    background_color: "#0a0f1c",
    theme_color: "#0a0f1c",
    scope: "/",
    lang: "en",
    dir: "ltr",
    categories: ["productivity", "lifestyle"],
    icons: [
      // PWA: SVG scales lossless across all densities.
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
      // iOS home-screen + Android adaptive (maskable safe-zone honoured).
      {
        src: "/icon-maskable.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "maskable",
      },
      // Raster fallbacks for installers that prefer PNG.
      { src: "/orovi-icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/orovi-icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      {
        src: "/orovi-icon-maskable-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/orovi-icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
      // Transparent live-area mark for share previews / favicons.
      { src: "/brand-mark.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/brand-mark-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/brand-mark-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
    ],
  };
}
