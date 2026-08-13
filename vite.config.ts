import { defineConfig, Plugin } from "vite";
import react from "@vitejs/plugin-react";

/**
 * Vite always tags the entry script as `type="module" crossorigin`, which
 * UXP's HTML engine does not support: it ignores the tag and the panel renders
 * empty. The bundle is already a self-contained IIFE, so it is served as a
 * classic script instead. Build-only, so the dev server keeps using ESM.
 *
 * `type="module"` is replaced with `defer`, not simply dropped: module scripts
 * are deferred automatically, and a bare classic script in <head> would execute
 * before <div id="root"> is parsed, so mounting fails with React error #299.
 */
function uxpClassicScript(): Plugin {
  return {
    name: "uxp-classic-script",
    apply: "build",
    transformIndexHtml(html) {
      return html
        .replace(/\s+type="module"/g, " defer")
        .replace(/\s+crossorigin/g, "");
    },
  };
}

export default defineConfig({
  plugins: [react(), uxpClassicScript()],
  // UXP loads the panel from a plugin folder, not a web server. Absolute asset
  // paths ("/assets/...") resolve against the filesystem root there and simply
  // fail, leaving a blank panel, so emit relative paths instead.
  base: "./",
  build: {
    outDir: "dist",
    emptyOutDir: true,
    target: "es2020",
    rollupOptions: {
      output: {
        // UXP's HTML engine does not support <script type="module">. A single
        // IIFE bundle makes Vite emit a plain classic script tag.
        format: "iife",
        inlineDynamicImports: true,
        entryFileNames: "assets/[name]-[hash].js",
        assetFileNames: "assets/[name]-[hash][extname]",
      },
    },
  },
  server: {
    port: 3000,
  },
});
