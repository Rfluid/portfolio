import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

const MAX_PAGES = 50;

/**
 * Renders a PDF to canvases with pdf.js, so previews work everywhere —
 * including mobile browsers that won't show PDFs inline in an iframe.
 * pdf.js is loaded on demand, only when a PDF is opened.
 */
export default function PdfView({ url }: { url: string }) {
  const { t } = useTranslation();
  const host = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [pages, setPages] = useState({ shown: 0, total: 0 });

  useEffect(() => {
    let cancelled = false;
    const el = host.current;
    if (!el) return;
    el.replaceChildren();
    setState("loading");
    let task: { destroy(): Promise<void> } | null = null;

    (async () => {
      try {
        const [pdfjs, worker] = await Promise.all([
          import("pdfjs-dist"),
          import("pdfjs-dist/build/pdf.worker.min.mjs?url"),
        ]);
        pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
        const loading = pdfjs.getDocument({ url });
        task = loading;
        const doc = await loading.promise;
        if (cancelled) return;

        const total = doc.numPages;
        const shown = Math.min(total, MAX_PAGES);
        setPages({ shown, total });
        setState("ready");

        const dpr = window.devicePixelRatio || 1;
        for (let i = 1; i <= shown; i++) {
          const page = await doc.getPage(i);
          if (cancelled) break;
          const base = page.getViewport({ scale: 1 });
          // Render at the container's width (capped) times the pixel ratio.
          const cssWidth = Math.min(el.clientWidth || base.width, 1000);
          const viewport = page.getViewport({
            scale: (cssWidth / base.width) * dpr,
          });
          const canvas = document.createElement("canvas");
          canvas.width = Math.floor(viewport.width);
          canvas.height = Math.floor(viewport.height);
          canvas.className = "block w-full border border-ink bg-white";
          canvas.setAttribute("aria-label", `${t("files.page")} ${i}`);
          el.appendChild(canvas);
          await page.render({ canvas, viewport }).promise;
        }
      } catch {
        if (!cancelled) setState("error");
      }
    })();

    return () => {
      cancelled = true;
      void task?.destroy();
    };
  }, [url, t]);

  return (
    <div>
      {state === "loading" && (
        <p className="p-3 font-mono text-sm">{t("files.loading")}</p>
      )}
      {state === "error" && (
        <p className="p-3 font-mono text-sm">[!] {t("files.previewError")}</p>
      )}
      <div ref={host} className="flex flex-col gap-3" />
      {state === "ready" && pages.total > pages.shown && (
        <p className="mt-3 font-mono text-xs text-muted">
          {t("files.pdfTruncated", { shown: pages.shown, total: pages.total })}
        </p>
      )}
    </div>
  );
}
