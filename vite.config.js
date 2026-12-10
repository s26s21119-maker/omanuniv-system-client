import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // Vitest settings: simulate a browser (jsdom) and load the shared test setup file
  test: { environment: "jsdom", setupFiles: "./src/test/setup.js", globals: true }
});
