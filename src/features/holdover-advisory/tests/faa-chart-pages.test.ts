import { describe, expect, it } from "vitest";
import { FAA_CHART_PDF_PAGE, FAA_HOLDOVER_PDF_URL, pdfPageForTable } from "../data/faa-chart-pages";

describe("FAA chart page map", () => {
  it("points only at the official Winter 2026-2027 publication", () => {
    expect(FAA_HOLDOVER_PDF_URL).toBe(
      "https://www.faa.gov/other_visit/aviation_industry/airline_operators/airline_safety/deicing/FAA-2026-27_Holdover_Tables.pdf",
    );
  });

  it("maps standard and adjusted table headings to the PDF pages that contain them", () => {
    expect(pdfPageForTable("1")).toBe(10);
    expect(pdfPageForTable("2")).toBe(12);
    expect(pdfPageForTable("3")).toBe(13);
    expect(pdfPageForTable("20")).toBe(33);
    expect(pdfPageForTable("43")).toBe(56);
    expect(pdfPageForTable("ADJ-2")).toBe(98);
    expect(pdfPageForTable("ADJ-20")).toBe(119);
    expect(pdfPageForTable(null)).toBeNull();
    expect(Object.keys(FAA_CHART_PDF_PAGE)).toHaveLength(73);
  });
});
