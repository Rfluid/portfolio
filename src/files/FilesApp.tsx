import {
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useTranslation } from "react-i18next";
import tree from "virtual:shared-files";
import Footer from "../components/Footer";
import LanguageToggle from "../components/LanguageToggle";
import ThemeToggle from "../components/ThemeToggle";
import { useTheme } from "../hooks/useTheme";
import FilePreview from "./FilePreview";
import FileTree from "./FileTree";
import type { SharedDir, SharedNode } from "./types";

/** Location lives in the hash, e.g. /files/#/documents/report.pdf */
function pathFromHash(): string {
  try {
    return decodeURIComponent(
      window.location.hash.replace(/^#\/?/, ""),
    ).replace(/\/+$/, "");
  } catch {
    return "";
  }
}

function hashFor(path: string): string {
  return "#/" + path.split("/").map(encodeURIComponent).join("/");
}

function find(dir: SharedDir, path: string): SharedNode | null {
  if (!path) return dir;
  let node: SharedNode = dir;
  for (const part of path.split("/")) {
    if (node.type !== "dir") return null;
    const next: SharedNode | undefined = node.children.find(
      (c) => c.name === part,
    );
    if (!next) return null;
    node = next;
  }
  return node;
}

/** Every ancestor folder of `path`, plus `path` itself. */
function lineage(path: string): string[] {
  const parts = path ? path.split("/") : [];
  return parts.map((_, i) => parts.slice(0, i + 1).join("/"));
}

function countFiles(dir: SharedDir): number {
  return dir.children.reduce(
    (n, c) => n + (c.type === "dir" ? countFiles(c) : 1),
    0,
  );
}

export default function FilesApp() {
  const { t } = useTranslation();
  const { theme, toggleTheme } = useTheme();
  const [path, setPath] = useState(pathFromHash);
  const [expanded, setExpanded] = useState(() => new Set(lineage(path)));
  const previewRef = useRef<HTMLDivElement>(null);

  const node = useMemo(() => find(tree, path), [path]);
  const total = useMemo(() => countFiles(tree), []);

  useEffect(() => {
    const onHash = () => {
      const p = pathFromHash();
      setPath(p);
      setExpanded((prev) => new Set([...prev, ...lineage(p)]));
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  useEffect(() => {
    document.title = `${path ? path.split("/").pop() + " — " : ""}${t("files.title")} — Ruy Vieira`;
  }, [path, t]);

  const select = useCallback((n: SharedNode) => {
    window.location.hash = n.path ? hashFor(n.path) : "/";
    if (n.type === "dir") setExpanded((prev) => new Set([...prev, n.path]));
    // On narrow screens the preview sits below the tree — bring it into view.
    if (window.matchMedia("(max-width: 767px)").matches) {
      requestAnimationFrame(() =>
        previewRef.current?.scrollIntoView({ behavior: "smooth" }),
      );
    }
  }, []);

  const toggle = useCallback((p: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(p)) next.delete(p);
      else next.add(p);
      return next;
    });
  }, []);

  const crumbs = lineage(path);

  return (
    <div className="mx-auto max-w-6xl border-ink bg-paper transition-colors duration-400 sm:my-8 sm:border sm:shadow-[6px_6px_0_var(--ink)]">
      <div className="flex items-center justify-between gap-3 bg-ink px-3 py-1.5 text-paper">
        <a
          href="/"
          className="truncate font-mono text-xs font-bold tracking-wide"
        >
          ~rfluid/files/
        </a>
        <div className="flex shrink-0 items-center gap-2">
          <LanguageToggle />
          <ThemeToggle theme={theme} onToggle={toggleTheme} />
        </div>
      </div>

      <nav className="border-b border-ink px-3 py-2 text-[13px]">
        <a href="/" className="link">
          &laquo; {t("files.backHome")}
        </a>
      </nav>

      <main className="px-4 py-10 sm:px-8">
        <h1 className="font-serif text-3xl font-bold sm:text-4xl">
          {t("files.title")}
        </h1>
        <hr className="rule-double mt-3" />
        <p className="mt-3 font-serif text-lg text-muted italic">
          {t("files.subtitle")}
        </p>

        {/* Breadcrumb */}
        <p className="mt-6 font-mono text-[12px] break-all">
          <button type="button" className="link" onClick={() => select(tree)}>
            shared
          </button>
          {crumbs.map((c) => (
            <Fragment key={c}>
              {" / "}
              <a href={hashFor(c)} className="link">
                {c.split("/").pop()}
              </a>
            </Fragment>
          ))}
        </p>

        <div className="mt-4 grid gap-6 md:grid-cols-[18rem_1fr]">
          <aside className="self-start border border-ink md:sticky md:top-4">
            <div className="flex items-center justify-between bg-ink px-2.5 py-1 font-mono text-xs text-paper">
              <span className="font-bold">{t("files.tree")}</span>
              <span>{t("files.count", { count: total })}</span>
            </div>
            <div className="max-h-[70vh] overflow-auto py-1">
              {tree.children.length ? (
                <FileTree
                  dir={tree}
                  selected={path}
                  expanded={expanded}
                  onSelect={select}
                  onToggle={toggle}
                />
              ) : (
                <p className="p-3 font-mono text-sm">{t("files.empty")}</p>
              )}
            </div>
          </aside>

          <section ref={previewRef} className="min-w-0 scroll-mt-4">
            {node ? (
              <FilePreview node={node} onSelect={select} />
            ) : (
              <p className="border border-dashed border-ink p-4 font-mono text-sm">
                [!] {t("files.notFound")}{" "}
                <button
                  type="button"
                  className="link"
                  onClick={() => select(tree)}
                >
                  {t("files.root")}
                </button>
              </p>
            )}
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
