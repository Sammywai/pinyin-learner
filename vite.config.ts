import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// base './' keeps the build artifact relocatable (GitHub Pages fallback).
export default defineConfig({
  base: "./",
  plugins: [react(), tailwindcss()],
});
