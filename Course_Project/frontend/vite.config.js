import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// The proxy passes /api and /media requests from React (port 5173)
// to Django (port 8000), so the browser sees only one website.
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/api": "http://127.0.0.1:8000",
      "/media": "http://127.0.0.1:8000",
    },
  },
});
