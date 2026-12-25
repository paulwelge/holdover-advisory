"use client";

import { useEffect, useRef, useState } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { Button } from "@/components/ui/button";
import {
  FAA_DEICING_PAGE_URL,
  FAA_HOLDOVER_PDF_URL,
} from "../data/faa-chart-pages";
import { readChartCell } from "../domain/chart-highlight";
import { parsePublishedHoldover, type ChartHoldoverRange } from "../domain/chart-range";
import type { ColumnKey, FluidType, SurfaceMaterial, TypeIvConcentration } from "../domain/types";
import { openFaaPublication } from "./faa-publication-client";

export function FaaChartViewer({
  pdfPage,
  pageLabel,
  tableNumber,
  oatC,
  columnKey,
  fluidType,
  concentration,
  surfaceMaterial,
  onChartRange,
}: {
  pdfPage: number | null;
  pageLabel: string;
  tableNumber: string | null;
  oatC: number | null;
  columnKey: ColumnKey | null;
  fluidType: FluidType | null;
  concentration: TypeIvConcentration | null;
  surfaceMaterial: SurfaceMaterial | null;
  onChartRange?: (range: ChartHoldoverRange | null) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);
  const documentRef = useRef<PDFDocumentProxy | null>(null);
  const [frameWidth, setFrameWidth] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [expanded, setExpanded] = useState(false);
  const [status, setStatus] = useState<"idle" | "loading" | "ready" | "error">(
    pdfPage ? "loading" : "idle",
  );
  const [error, setError] = useState<string | null>(null);
  const [highlight, setHighlight] = useState<{ left: number; top: number; width: number; height: number } | null>(null);

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    const updateWidth = () => setFrameWidth(frame.clientWidth);
    updateWidth();
    const observer = new ResizeObserver(updateWidth);
    observer.observe(frame);
    return () => observer.disconnect();
  }, [expanded, pdfPage]);

  useEffect(() => {
    let cancelled = false;
    let renderTask: { cancel: () => void; promise: Promise<void> } | null = null;

    async function renderChart() {
      if (!pdfPage) {
        setStatus("idle");
        setError(null);
        return;
      }

      setStatus("loading");
      setError(null);
      onChartRange?.(null);

      try {
        if (!documentRef.current) {
          documentRef.current = await openFaaPublication();
        }
        const pdf = documentRef.current;
        if (pdfPage > pdf.numPages) {
          throw new Error("The applicable FAA chart page is outside the retrieved publication.");
        }
        const page = await pdf.getPage(pdfPage);
        const baseViewport = page.getViewport({ scale: 1 });
        const fitScale = frameWidth > 0 ? frameWidth / baseViewport.width : 1;
        const readableScale = frameWidth > 0 && frameWidth < 600 ? 1040 / baseViewport.width : fitScale;
        const scale = Math.max(fitScale, readableScale) * zoom;
        const viewport = page.getViewport({ scale });
        const canvas = canvasRef.current;
        if (!canvas || cancelled) return;
        const outputScale = window.devicePixelRatio || 1;
        canvas.width = Math.floor(viewport.width * outputScale);
        canvas.height = Math.floor(viewport.height * outputScale);
        canvas.style.width = `${viewport.width}px`;
        canvas.style.height = `${viewport.height}px`;
        renderTask = page.render({
          canvas,
          viewport,
          transform: outputScale === 1 ? undefined : [outputScale, 0, 0, outputScale, 0, 0],
        });
        await renderTask.promise;
        const content = await page.getTextContent();
        const items = content.items.flatMap((item) => {
          if (!("str" in item) || !item.str.trim()) return [];
          return [{
            str: item.str.trim(),
            x: item.transform[4],
            y: item.transform[5],
            width: item.width,
          }];
        });
        const cell =
          oatC === null
            ? null
            : readChartCell(items, {
                oatC,
                columnKey,
                fluidType,
                concentration,
                surfaceMaterial,
                tableNumber,
              });
        if (!cancelled) {
          if (cell) {
            const start = viewport.convertToViewportPoint(cell.box.x, cell.box.y);
            const end = viewport.convertToViewportPoint(
              cell.box.x + cell.box.width,
              cell.box.y + cell.box.height,
            );
            const nextHighlight = {
              left: Math.min(start[0], end[0]),
              top: Math.min(start[1], end[1]),
              width: Math.abs(end[0] - start[0]),
              height: Math.abs(end[1] - start[1]),
            };
            setHighlight(nextHighlight);
            const frame = frameRef.current;
            if (frame) {
              frame.scrollTo({
                left: Math.max(0, nextHighlight.left - frame.clientWidth / 2 + nextHighlight.width / 2),
                top: Math.max(0, nextHighlight.top - frame.clientHeight / 3),
              });
            }
            onChartRange?.(parsePublishedHoldover(cell.publishedText));
          } else {
            setHighlight(null);
            onChartRange?.(null);
          }
          setStatus("ready");
        }
      } catch (cause) {
        if (cancelled) return;
        const message = cause instanceof Error ? cause.message : "The FAA chart could not be displayed.";
        if (message.toLowerCase().includes("cancel")) return;
        setStatus("error");
        setError(message);
      }
    }

    void renderChart();
    return () => {
      cancelled = true;
      renderTask?.cancel();
    };
  }, [pdfPage, zoom, expanded, frameWidth, oatC, columnKey, fluidType, concentration, surfaceMaterial, tableNumber, onChartRange]);

  return (
    <div
      className={
        expanded
          ? "fixed inset-0 z-40 flex flex-col gap-3 overflow-hidden bg-[#161616] p-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-2xl sm:inset-3 sm:rounded-2xl sm:border sm:border-white/10 sm:p-4"
          : "grid gap-3"
      }
    >
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          className="h-11"
          onClick={() => setZoom(1)}
          disabled={!pdfPage}
        >
          Readable size
        </Button>
        <Button
          type="button"
          variant="outline"
          className="h-11"
          onClick={() => setZoom((value) => Math.max(0.45, Number((value - 0.2).toFixed(1))))}
          disabled={!pdfPage}
        >
          Zoom out
        </Button>
        <Button
          type="button"
          variant="outline"
          className="h-11"
          onClick={() => setZoom((value) => Math.min(2.4, Number((value + 0.2).toFixed(1))))}
          disabled={!pdfPage}
        >
          Zoom in
        </Button>
        <Button
          type="button"
          variant="outline"
          className="h-11"
          onClick={() => setExpanded((value) => !value)}
          disabled={!pdfPage}
        >
          {expanded ? "Close chart" : "Expand chart"}
        </Button>
        <a
          className="inline-flex h-11 items-center rounded-lg border border-white/15 px-3 text-sm"
          href="/api/holdover/faa-publication"
          target="_blank"
          rel="noreferrer"
        >
          Open full FAA publication
        </a>
      </div>
      <p className="text-xs text-zinc-400">
        Original FAA PDF retrieved from the FAA website.
        {tableNumber ? ` Table ${tableNumber}.` : ""} Printed page {pageLabel}.
        {pdfPage ? ` Publication page ${pdfPage}.` : ""}
      </p>
      {status === "loading" ? (
        <p className="text-sm text-zinc-400">Loading the original FAA chart.</p>
      ) : null}
      {status === "idle" ? (
        <p className="rounded-lg border border-dashed border-white/15 p-4 text-sm text-zinc-400">
          Complete the weather and fluid inputs to open the applicable FAA chart page.
        </p>
      ) : null}
      {error ? (
        <p className="text-sm text-amber-200">
          {error}{" "}
          <a className="underline" href={FAA_HOLDOVER_PDF_URL} target="_blank" rel="noreferrer">
            Open the FAA PDF
          </a>{" "}
          or the{" "}
          <a className="underline" href={FAA_DEICING_PAGE_URL} target="_blank" rel="noreferrer">
            FAA deicing page
          </a>
          .
        </p>
      ) : null}
      <div
        ref={frameRef}
        className={
          pdfPage
            ? expanded
              ? "relative min-h-0 flex-1 overflow-auto border border-white/10 bg-white"
              : "relative max-h-[78dvh] overflow-auto border border-white/10 bg-white"
            : "hidden"
        }
      >
        <canvas ref={canvasRef} className="block" aria-label="Original FAA holdover chart page" />
        {highlight ? (
          <div
            className="pointer-events-none absolute border-2 border-amber-400 shadow-[0_0_0_1px_#111]"
            style={{
              left: highlight.left,
              top: highlight.top,
              width: highlight.width,
              height: highlight.height,
            }}
          />
        ) : null}
      </div>
      <p className="text-sm leading-6 text-zinc-400">
        {highlight
          ? "The amber box marks the FAA cell for the confirmed temperature and column. Scroll the chart sideways if needed, and confirm the printed value."
          : "The applicable cell is not boxed until the temperature row and FAA column are both identified."}
      </p>
      {expanded ? null : (
        <p className="text-sm leading-6 text-zinc-200">
          The current FAA-published Holdover Time Guidelines are the authoritative source for holdover
          time data. In the event of any discrepancy between this application and the published FAA
          tables, the FAA tables shall take precedence. Discontinue reliance on the application and
          report the discrepancy. All applicable company procedures, chart notes, aircraft limitations
          and restrictions remain in effect.
        </p>
      )}
    </div>
  );
}
