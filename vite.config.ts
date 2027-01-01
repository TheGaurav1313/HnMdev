import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon.png", "apple-touch-icon.png"],
      workbox: { globPatterns: ["**/*.{js,css,html,woff2}"], navigateFallback: "/index.html" },
      manifest: {
        id: "/",
        name: "HnM, MDI Gurgaon",
        short_name: "HnM",
        description: "Mess menu, food shops, contacts and hostel rules.",
        start_url: "/",
        display: "standalone",
        background_color: "#14172b",
        theme_color: "#14172b",
        icons: [
          { src: "/logo-192.png", sizes: "192x192", type: "image/png" },
          { src: "/logo-512.png", sizes: "512x512", type: "image/png" },
          { src: "/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
    }),
  ],
});
