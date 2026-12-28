import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";
import { VitePWA } from "vite-plugin-pwa";
import { mcpPlugin } from "@lovable.dev/mcp-js/stacks/supabase/vite";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
    hmr: {
      overlay: false,
    },
  },
  plugins: [
    react(),
    mcpPlugin(),
    mode === "development" && componentTagger(),
    VitePWA({
      registerType: "autoUpdate",
      injectRegister: null,
      filename: "sw.js",
      devOptions: { enabled: false },
      includeAssets: ["favicon.ico", "robots.txt", "placeholder.svg", "offline.html"],
      manifest: false,
      workbox: {
        // Bundle chính đã ~2.1MB, vượt mặc định 2MiB của Workbox → build fail.
        // Nâng lên 4MiB để precache được; bundle tăng thêm vẫn an toàn.
        // (31/10/2026: kiến thức Lomi chạy trên máy làm bundle chính vượt 4MiB → nâng lên 6MiB, không thì build Lovable fail)
        // (22/11/2026: bộ cấp cứu + tìm chỗ + cách dùng thuốc nam làm bundle chính ~6.1MiB → build Lovable fail từ 21/11, ilomi.live kẹt bản cũ → nâng lên 10MiB)
        maximumFileSizeToCacheInBytes: 10 * 1024 * 1024,
        // CỐ Ý KHÔNG precache "html": nếu precache index.html thì precacheAndRoute()
        // sẽ đăng ký 1 route match "/" (directoryIndex mặc định) TRƯỚC mọi runtimeCaching,
        // khiến navigation bị phục vụ cache-first từ snapshot HTML lúc build và không bao
        // giờ thấy bản mới. Để HTML luôn đi qua NetworkFirst bên dưới, và offline rơi về
        // /offline.html (đã có trong includeAssets nên vẫn được precache).
        navigateFallback: null,
        globPatterns: ["**/*.{js,css,ico,png,svg,webp,woff2}"],
        // 60 sticker (~17MB) KHÔNG precache lúc cài SW (tốn data 4G lần đầu mở app) —
        // vẫn được cache khi dùng qua runtimeCaching "lmld-images" bên dưới.
        globIgnores: ["**/stickers/**"],
        importScripts: ["/push-sw.js"],
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
        runtimeCaching: [
          {
            urlPattern: ({ request, url, sameOrigin }) => sameOrigin && request.mode === "navigate" && !url.pathname.startsWith("/~oauth"),
            handler: "NetworkFirst",
            options: { cacheName: "lmld-pages", networkTimeoutSeconds: 3, cacheableResponse: { statuses: [200] } },
          },
          {
            urlPattern: ({ url, sameOrigin }) => sameOrigin && /^\/assets\/.+-[a-zA-Z0-9_-]+\.(?:js|css|woff2?)$/.test(url.pathname),
            handler: "CacheFirst",
            options: {
              cacheName: "lmld-static",
              expiration: { maxEntries: 120, maxAgeSeconds: 60 * 60 * 24 * 30 },
            },
          },
          {
            urlPattern: ({ url, sameOrigin }) =>
              sameOrigin && /\.(?:png|jpg|jpeg|svg|webp|ico|gif)$/.test(url.pathname),
            handler: "StaleWhileRevalidate",
            options: {
              cacheName: "lmld-images",
              expiration: { maxEntries: 200, maxAgeSeconds: 60 * 60 * 24 * 30 },
            },
          },
          {
            urlPattern: ({ url }) =>
              url.hostname === "images.unsplash.com" ||
              url.hostname === "i.pravatar.cc" ||
              url.hostname.endsWith(".giphy.com"),
            handler: "StaleWhileRevalidate",
            options: {
              cacheName: "lmld-images-remote",
              expiration: { maxEntries: 300, maxAgeSeconds: 60 * 60 * 24 * 14 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            urlPattern: ({ url }) => url.origin === "https://fonts.gstatic.com",
            handler: "CacheFirst",
            options: {
              cacheName: "lmld-google-fonts",
              expiration: { maxEntries: 30, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            urlPattern: ({ url }) => url.origin === "https://fonts.googleapis.com",
            handler: "StaleWhileRevalidate",
            options: { cacheName: "lmld-google-fonts-css" },
          },
        ],
      },
    }),
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
    dedupe: [
      "react",
      "react-dom",
      "react/jsx-runtime",
      "react/jsx-dev-runtime",
      "@tanstack/react-query",
      "@tanstack/query-core",
    ],
  },
}));
