import fs from "node:fs";
import path from "node:path";
import type { Plugin } from "vite";
import type { SharedDir, SharedNode } from "./src/files/types";

/**
 * Scans `public/shared/**` and exposes it as a tree through the virtual
 * module `virtual:shared-files`. The files themselves are copied verbatim by
 * Vite's public-dir handling and served from `/shared/<path>`.
 *
 * To share something, drop it anywhere under `public/shared/` and push.
 */

const VIRTUAL_ID = "virtual:shared-files";
const RESOLVED_ID = "\0" + VIRTUAL_ID;

function scan(absDir: string, relDir: string): SharedDir {
  const entries = fs.existsSync(absDir)
    ? fs.readdirSync(absDir, { withFileTypes: true })
    : [];
  const children: SharedNode[] = [];

  for (const entry of entries) {
    if (entry.name.startsWith(".")) continue; // .gitkeep, .DS_Store, …
    const abs = path.join(absDir, entry.name);
    const rel = relDir ? `${relDir}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      const dir = scan(abs, rel);
      if (dir.children.length) children.push(dir);
    } else if (entry.isFile()) {
      children.push({
        type: "file",
        name: entry.name,
        path: rel,
        size: fs.statSync(abs).size,
      });
    }
  }

  // Folders first, then natural (numeric-aware) name order.
  children.sort((a, b) =>
    a.type !== b.type
      ? a.type === "dir"
        ? -1
        : 1
      : a.name.localeCompare(b.name, undefined, { numeric: true }),
  );

  return {
    type: "dir",
    name: relDir ? path.basename(relDir) : "",
    path: relDir,
    children,
  };
}

export default function sharedFiles(): Plugin {
  let root = "";

  return {
    name: "shared-files",
    configResolved(config) {
      root = path.join(config.publicDir, "shared");
    },
    resolveId(id) {
      return id === VIRTUAL_ID ? RESOLVED_ID : undefined;
    },
    load(id) {
      if (id !== RESOLVED_ID) return;
      return `export default ${JSON.stringify(scan(root, ""))};`;
    },
    configureServer(server) {
      // Rebuild the tree whenever something under public/shared changes.
      server.watcher.add(root);
      const refresh = (file: string) => {
        if (!file.startsWith(root)) return;
        const mod = server.moduleGraph.getModuleById(RESOLVED_ID);
        if (mod) server.moduleGraph.invalidateModule(mod);
        server.ws.send({ type: "full-reload" });
      };
      server.watcher.on("add", refresh);
      server.watcher.on("unlink", refresh);
      server.watcher.on("addDir", refresh);
      server.watcher.on("unlinkDir", refresh);
    },
  };
}
