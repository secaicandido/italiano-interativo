import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    fs: { allow: [".."] },
  },
  build: {
    // videos are symlinked into public/videos; never copy them into dist
    copyPublicDir: false,
  },
});
