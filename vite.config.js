import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { identifyPlugin } from "./server/identify.js";

export default defineConfig(({ mode }) => {
  // Load every variable from .env (not only VITE_*). The key stays on the
  // dev server; it is never bundled into client code.
  const env = loadEnv(mode, process.cwd(), "");
  return {
    plugins: [react(), identifyPlugin({ apiKey: env.ANTHROPIC_API_KEY })],
    server: { host: true, port: 5173 },
    preview: { host: true, port: 4173 },
  };
});
