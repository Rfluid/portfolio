/// <reference types="vite/client" />

/** ISO date (YYYY-MM-DD) injected at build time by vite.config.ts. */
declare const __BUILD_DATE__: string;

/** Tree of everything under public/shared, built by vite-plugin-shared-files. */
declare module "virtual:shared-files" {
  import type { SharedDir } from "./files/types";
  const tree: SharedDir;
  export default tree;
}
