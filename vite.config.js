import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// In development the API server (server/index.js) runs on :3001 and Vite
// forwards /api and /media to it. In production the API server also serves
// the built app, so there is one origin and no proxy.
const API = process.env.API_URL || "http://localhost:3001";

export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: 5188,
    strictPort: true,
    proxy: {
      "/api": { target: API, changeOrigin: true },
      "/media": { target: API, changeOrigin: true },
    },
  },
});
