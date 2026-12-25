import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { locateChartCell, type ChartTextItem } from "../domain/chart-highlight";

async function pageItems(pageNumber: number): Promise<ChartTextItem[]> {
  const data = new Uint8Array(readFileSync("/tmp/faa-hot/FAA-2026-27_Holdover_Tables.pdf"));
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

const pdfPath = "/tmp/faa-hot/FAA-2026-27_Holdover_Tables.pdf";

describe.skipIf(!existsSync(pdfPath))("FAA chart cell highlight", () => {
  it("boxes the Type I light-snow cell for the matching temperature row", async () => {
    const box = locateChartCell(await pageItems(12), {
      oatC: -5,
      columnKey: "light_snow",
      fluidType: "I",
      concentration: null,
      surfaceMaterial: "aluminum",
      tableNumber: "2",
    });
    expect(box).not.toBeNull();
    expect(box?.x).toBeGreaterThan(300);
    expect(box?.x).toBeLessThan(380);
  });

  it("boxes the Type IV concentration row without reading the time into the lookup", async () => {
    const box = locateChartCell(await pageItems(33), {
      oatC: -4,
      columnKey: "freezing_fog",
      fluidType: "IV",
      concentration: "75/25",
      surfaceMaterial: null,
      tableNumber: "20",
    });
    expect(box).not.toBeNull();
    expect(box?.x).toBeGreaterThan(180);
    expect(box?.x).toBeLessThan(250);
  });

  it("does not box a snow cell when the FAA column is unknown", async () => {
    const box = locateChartCell(await pageItems(12), {
      oatC: -5,
      columnKey: null,
      fluidType: "I",
      concentration: null,
      surfaceMaterial: "aluminum",
      tableNumber: "2",
    });
    expect(box).toBeNull();
  });
});
