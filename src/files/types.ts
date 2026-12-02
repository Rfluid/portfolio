/** Shape of the `virtual:shared-files` tree (see vite-plugin-shared-files.ts). */

export interface SharedFile {
  type: "file";
  name: string;
  /** Relative to public/shared, "/"-separated. */
  path: string;
  size: number;
}

export interface SharedDir {
  type: "dir";
  name: string;
  /** "" for the root. */
  path: string;
  children: SharedNode[];
}

export type SharedNode = SharedFile | SharedDir;
