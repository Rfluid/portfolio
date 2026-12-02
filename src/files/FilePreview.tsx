import { lazy, Suspense, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import type { SharedDir, SharedFile, SharedNode } from "./types";
import { formatSize, kindOf, tagOf, urlOf } from "./fileKinds";

const PdfView = lazy(() => import("./PdfView"));

const MAX_TEXT_BYTES = 2 * 1024 * 1024;
const MAX_CSV_ROWS = 500;

/** Minimal RFC 4180-ish parser: quoted fields, escaped quotes, CRLF. */
function parseCsv(text: string, sep: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === sep) {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
      if (rows.length > MAX_CSV_ROWS) break;
    } else field += c;
  }
  if (field || row.length) rows.push([...row, field]);
  return rows;
}

function useText(url: string, enabled: boolean) {
  const [text, setText] = useState<string | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    setText(null);
    setError(false);
    fetch(url)
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.text();
      })
      .then((txt) => !cancelled && setText(txt))
      .catch(() => !cancelled && setError(true));
    return () => {
      cancelled = true;
    };
  }, [url, enabled]);
  return { text, error };
}

function Body({ file }: { file: SharedFile }) {
  const { t } = useTranslation();
  const url = urlOf(file.path);
  const kind = kindOf(file.name);
  const textual =
    kind === "text" || kind === "markdown" || kind === "csv" || kind === "json";
  const tooBig = textual && file.size > MAX_TEXT_BYTES;
  const { text, error } = useText(url, textual && !tooBig);

  const notice = (msg: string) => (
    <p className="border border-dashed border-ink p-4 text-center font-mono text-sm">
      {msg}
    </p>
  );

  if (tooBig) return notice(t("files.tooLarge"));

  switch (kind) {
    case "pdf":
      return (
        <Suspense fallback={notice(t("files.loading"))}>
          <PdfView url={url} />
        </Suspense>
      );
    case "image":
      return (
        <div className="flex justify-center border border-ink bg-[var(--tile)] p-3">
          <img
            src={url}
            alt={file.name}
            className="max-h-[75vh] max-w-full object-contain"
          />
        </div>
      );
    case "video":
      return <video src={url} controls className="w-full border border-ink" />;
    case "audio":
      return <audio src={url} controls className="w-full" />;
    case "none":
      return notice(t("files.noPreview"));
  }

  if (error) return notice(t("files.previewError"));
  if (text === null) return notice(t("files.loading"));

  if (kind === "csv") {
    const rows = parseCsv(text, file.name.endsWith(".tsv") ? "\t" : ",");
    const [head, ...body] = rows;
    return (
      <div className="overflow-x-auto">
        <table className="w-full border-collapse border border-ink text-left font-mono text-[12px]">
          {head && (
            <thead className="bg-ink text-paper">
              <tr>
                {head.map((h, i) => (
                  <th key={i} className="px-2 py-1 whitespace-nowrap">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
          )}
          <tbody>
            {body.slice(0, MAX_CSV_ROWS).map((r, i) => (
              <tr key={i} className="border-t border-ink even:bg-[var(--tile)]">
                {r.map((c, j) => (
                  <td key={j} className="px-2 py-1 align-top">
                    {c}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  let shown = text;
  if (kind === "json") {
    try {
      shown = JSON.stringify(JSON.parse(text), null, 2);
    } catch {
      /* show as-is */
    }
  }

  return (
    <pre
      className={`sunken max-h-[75vh] overflow-auto bg-paper p-3 font-mono text-[12.5px] leading-relaxed ${kind === "markdown" ? "whitespace-pre-wrap" : ""}`}
    >
      {shown}
    </pre>
  );
}

function FolderListing({
  dir,
  onSelect,
}: {
  dir: SharedDir;
  onSelect: (n: SharedNode) => void;
}) {
  const { t } = useTranslation();
  if (!dir.children.length)
    return <p className="font-mono text-sm">{t("files.empty")}</p>;
  return (
    <table className="w-full border-collapse border border-ink text-left text-[12px]">
      <thead className="bg-ink text-paper">
        <tr>
          <th className="px-2 py-1">{t("files.colName")}</th>
          <th className="px-2 py-1">{t("files.colType")}</th>
          <th className="px-2 py-1 text-right">{t("files.colSize")}</th>
        </tr>
      </thead>
      <tbody>
        {dir.children.map((n) => (
          <tr
            key={n.path}
            className="border-t border-ink even:bg-[var(--tile)] hover:bg-ink hover:text-paper"
          >
            <td className="px-2 py-1.5 font-mono">
              <button
                type="button"
                onClick={() => onSelect(n)}
                className="text-left underline underline-offset-2"
              >
                {n.name}
                {n.type === "dir" && "/"}
              </button>
            </td>
            <td className="px-2 py-1.5 font-mono">
              {n.type === "dir" ? t("files.folder") : tagOf(n.name)}
            </td>
            <td className="px-2 py-1.5 text-right font-mono whitespace-nowrap">
              {n.type === "dir"
                ? t("files.items", { count: n.children.length })
                : formatSize(n.size)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default function FilePreview({
  node,
  onSelect,
}: {
  node: SharedNode;
  onSelect: (n: SharedNode) => void;
}) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard unavailable */
    }
  };

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-serif text-2xl font-bold break-words">
            {node.path === "" ? t("files.root") : node.name}
            {node.type === "dir" && node.path !== "" && "/"}
          </h2>
          <p className="mt-1 font-mono text-[11px] text-muted">
            {node.type === "dir"
              ? `${t("files.folder")} · ${t("files.items", { count: node.children.length })}`
              : `${tagOf(node.name)} · ${formatSize(node.size)}`}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {node.type === "file" && (
            <>
              <a href={urlOf(node.path)} download={node.name} className="btn">
                ↓ {t("files.download")}
              </a>
              <a
                href={urlOf(node.path)}
                target="_blank"
                rel="noopener noreferrer"
                className="btn"
              >
                {t("files.openRaw")}
              </a>
            </>
          )}
          <button type="button" onClick={copyLink} className="btn">
            {copied ? t("files.copied") : t("files.copyLink")}
          </button>
        </div>
      </div>

      {node.type === "dir" ? (
        <FolderListing dir={node} onSelect={onSelect} />
      ) : (
        <Body key={node.path} file={node} />
      )}
    </div>
  );
}
