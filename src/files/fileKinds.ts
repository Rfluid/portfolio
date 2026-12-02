/** How a file is previewed, decided by its extension. */
export type FileKind =
  | "pdf"
  | "image"
  | "video"
  | "audio"
  | "markdown"
  | "csv"
  | "json"
  | "text"
  | "none";

const EXT: Record<string, FileKind> = {
  pdf: "pdf",
  png: "image",
  jpg: "image",
  jpeg: "image",
  gif: "image",
  webp: "image",
  avif: "image",
  svg: "image",
  bmp: "image",
  ico: "image",
  mp4: "video",
  webm: "video",
  ogv: "video",
  mov: "video",
  mp3: "audio",
  wav: "audio",
  ogg: "audio",
  oga: "audio",
  flac: "audio",
  m4a: "audio",
  md: "markdown",
  markdown: "markdown",
  csv: "csv",
  tsv: "csv",
  json: "json",
  geojson: "json",
};

const TEXT = new Set(
  (
    "txt log ini cfg conf toml yaml yml xml html htm css scss js mjs cjs ts tsx jsx " +
    "rs go py rb java kt c h cpp hpp cs swift sh bash zsh fish ps1 sql graphql " +
    "proto lua php r dockerfile makefile env gitignore sol nix tex bib srt vtt"
  ).split(" "),
);

export function extOf(name: string): string {
  const dot = name.lastIndexOf(".");
  return dot > 0 ? name.slice(dot + 1).toLowerCase() : name.toLowerCase();
}

export function kindOf(name: string): FileKind {
  const ext = extOf(name);
  return EXT[ext] ?? (TEXT.has(ext) ? "text" : "none");
}

/** Short tag shown in the tree, e.g. [PDF]. */
export function tagOf(name: string): string {
  const ext = extOf(name);
  return ext && ext !== name.toLowerCase() ? ext.toUpperCase() : "FILE";
}

export function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB"];
  let n = bytes / 1024;
  let i = 0;
  while (n >= 1024 && i < units.length - 1) {
    n /= 1024;
    i++;
  }
  return `${n.toFixed(n < 10 ? 1 : 0)} ${units[i]}`;
}

/** Public URL of a shared file, each segment encoded. */
export function urlOf(path: string): string {
  return "/shared/" + path.split("/").map(encodeURIComponent).join("/");
}
