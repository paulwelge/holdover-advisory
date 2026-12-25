import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { readChartCell, type ChartTextItem } from "../domain/chart-highlight";
import { parsePublishedHoldover } from "../domain/chart-range";
import { deriveSnowfallIntensity } from "../domain/snowfall-intensity";
import { parseTable57Rows } from "../domain/table-57-from-pdf";

const pdfPath = "/tmp/faa-hot/FAA-2026-27_Holdover_Tables.pdf";

async function pageItems(pageNumber: number): Promise<ChartTextItem[]> {
  const data = new Uint8Array(readFileSync(pdfPath));
  const pdf = await getDocument({ data }).promise;
  const page = await pdf.getPage(pageNumber);
  const content = await page.getTextContent();
  return content.items.flatMap((item) => {
    if (!("str" in item) || !item.str.trim()) return [];
    return [{
      str: item.str.trim(),
      x: item.transform[4],
      y: item.transform[5],
      width: item.width,
    }];
  });
}

describe("published holdover text", () => {
  it("reads a printed range and a single frost time", () => {
    expect(parsePublishedHoldover("0:06 - 0:10")).toMatchObject({
      lowerMinutes: 6,
      upperMinutes: 10,
      display: "0:06 – 0:10",
    });
    expect(parsePublishedHoldover("0:45")).toMatchObject({
      lowerMinutes: 45,
      upperMinutes: 45,
      display: "0:45",
    });
  });
});

describe.skipIf(!existsSync(pdfPath))("FAA chart range", () => {
  it("reads the printed Type I freezing-fog cell for the confirmed temperature", async () => {
    const items = await pageItems(12);
    const cell = readChartCell(items, {
      oatC: -12.2,
      columnKey: "freezing_fog",
      fluidType: "I",
      concentration: null,
      surfaceMaterial: "aluminum",
      tableNumber: "2",
    });
    expect(cell?.publishedText).toMatch(/^\d:\d\d\s*-\s*\d:\d\d$/);
    const printed = items.find(
      (item) => item.str === cell?.publishedText && Math.abs(item.x - ((cell?.box.x ?? 0) + 6)) < 1,
    );
    expect(printed?.str).toBe(cell?.publishedText);
  });

  it("reads Table 57 intensity words from the FAA page", async () => {
    const items = await pageItems(74);
    const rows = parseTable57Rows(items);
    expect(rows).not.toBeNull();
    const oneMileRow = items.filter((item) => Math.abs(item.y - 402) <= 3);
    const nightCold = oneMileRow
      .filter((item) => item.x > 520 && item.x < 620)
      .map((item) => item.str)
      .find((text) => text === "Moderate" || text === "Light" || text === "Heavy" || text === "Very Light");
    const derived = deriveSnowfallIntensity(
      { tableNumber: "57", sourcePage: "74", rows: rows ?? [] },
      1,
      -6,
      "night",
    );
    expect(nightCold).toBe("Moderate");
    expect(derived).toBe("moderate");
  });
});
