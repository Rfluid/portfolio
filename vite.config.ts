import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import sharedFiles from "./vite-plugin-shared-files";

// User site (rfluid.github.io) is served from the root, so base is "/".
// Two pages: the homepage and the shared-files browser at /files/.
export default defineConfig({
  plugins: [react(), tailwindcss(), sharedFiles()],
  define: {
    __BUILD_DATE__: JSON.stringify(new Date().toISOString().slice(0, 10)),
  },
  build: {
    rollupOptions: {
      input: {
        main: fileURLToPath(new URL("index.html", import.meta.url)),
        files: fileURLToPath(new URL("files/index.html", import.meta.url)),
      },
    },
  },
});
