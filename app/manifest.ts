import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Scent Crown",
    short_name: "Scent Crown",
    description: "Discover perfumes, battle them, and build your collection.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#08080A",
    theme_color: "#08080A",
    categories: ["games", "lifestyle"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Battle", url: "/battle", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Chests", url: "/chests", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Scent quiz", url: "/quiz", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
