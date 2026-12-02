import type { SharedDir, SharedNode } from "./types";
import { formatSize, tagOf } from "./fileKinds";

interface Props {
  dir: SharedDir;
  depth?: number;
  selected: string;
  expanded: Set<string>;
  onSelect: (node: SharedNode) => void;
  onToggle: (path: string) => void;
}

/** Recursive folder tree with ASCII guides: [+] / [-] folders, [EXT] files. */
export default function FileTree({
  dir,
  depth = 0,
  selected,
  expanded,
  onSelect,
  onToggle,
}: Props) {
  return (
    <ul role={depth === 0 ? "tree" : "group"} className="font-mono text-[13px]">
      {dir.children.map((node) => {
        const isDir = node.type === "dir";
        const open = isDir && expanded.has(node.path);
        const active = node.path === selected;
        return (
          <li
            key={node.path}
            role="treeitem"
            aria-expanded={isDir ? open : undefined}
            aria-selected={active}
          >
            <div
              className={`flex items-center ${active ? "bg-ink text-paper" : "hover:bg-[var(--tile)]"}`}
              style={{ paddingLeft: `${depth * 1.1 + 0.25}rem` }}
            >
              {isDir ? (
                <button
                  type="button"
                  onClick={() => onToggle(node.path)}
                  className="shrink-0 px-1 py-1"
                  aria-label={node.name}
                >
                  {open ? "[-]" : "[+]"}
                </button>
              ) : (
                <span className="shrink-0 px-1 py-1 text-transparent select-none">
                  [·]
                </span>
              )}
              <button
                type="button"
                onClick={() => onSelect(node)}
                className="flex min-w-0 flex-1 items-baseline gap-2 py-1 pr-2 text-left"
              >
                <span className="truncate">
                  {node.name}
                  {isDir && "/"}
                </span>
                <span
                  className={`ml-auto shrink-0 text-[11px] ${active ? "" : "text-muted"}`}
                >
                  {isDir
                    ? `(${node.children.length})`
                    : `${tagOf(node.name)} · ${formatSize(node.size)}`}
                </span>
              </button>
            </div>
            {open && (
              <FileTree
                dir={node}
                depth={depth + 1}
                selected={selected}
                expanded={expanded}
                onSelect={onSelect}
                onToggle={onToggle}
              />
            )}
          </li>
        );
      })}
    </ul>
  );
}
