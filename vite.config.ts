import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
export default defineConfig({
  plugins: [react()],
  base: process.env.VITE_BASE_PATH ?? "/Closer/",
  build: { target: "es2022", sourcemap: true },
  test: {
    environment: "jsdom",
    setupFiles: "./src/testSetup.ts",
    include: ["src/**/*.test.{ts,tsx}"],
  },
});
