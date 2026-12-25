import type { SnowfallIntensityRow } from "../data/schema";
import type { ChartTextItem } from "./chart-highlight";

const INTENSITY_WORDS: Record<string, SnowfallIntensityRow["dayAtOrBelowMinus1C"]> = {
  Heavy: "heavy",
  Moderate: "moderate",
  Light: "light",
  "Very Light": "very_light",
};

export function parseTable57Rows(items: ChartTextItem[]): SnowfallIntensityRow[] | null {
  const rows = groupRows(items);
  const parsed: SnowfallIntensityRow[] = [];

  for (const row of rows) {
    const intensities = row
      .filter((item) => INTENSITY_WORDS[item.str])
      .sort((a, b) => a.x - b.x)
      .map((item) => INTENSITY_WORDS[item.str]);
    if (intensities.length !== 4) continue;

    const visibilityText = row
      .filter((item) => item.x < 180)
      .sort((a, b) => a.x - b.x)
      .map((item) => item.str)
      .join(" ");
    const bounds = parseVisibilityBounds(visibilityText);
    if (!bounds) return null;

    parsed.push({
      visibilitySmMinExclusive: bounds.minExclusive,
      visibilitySmMaxInclusive: bounds.maxInclusive,
      dayAtOrBelowMinus1C: intensities[0],
      dayAboveMinus1C: intensities[1],
      nightAtOrBelowMinus1C: intensities[2],
      nightAboveMinus1C: intensities[3],
    });
  }

  return parsed.length >= 8 ? parsed : null;
}

function groupRows(items: ChartTextItem[]): ChartTextItem[][] {
  const rows: ChartTextItem[][] = [];
  const sorted = [...items].sort((a, b) => b.y - a.y || a.x - b.x);
  for (const item of sorted) {
    const row = rows.find((candidate) => Math.abs(candidate[0].y - item.y) <= 3);
    if (row) row.push(item);
    else rows.push([item]);
  }
  return rows;
}

function parseVisibilityBounds(text: string): { minExclusive: number | null; maxInclusive: number | null } | null {
  const normalized = text.replace(/\s+/g, " ").trim();
  const closedMax = normalized.match(/\(≤\s*([^)]+)\)/);
  if (closedMax && normalized.includes("≤")) {
    const maxInclusive = parseStatuteMiles(closedMax[1]);
    return maxInclusive === null ? null : { minExclusive: null, maxInclusive };
  }

  const openRange = normalized.match(/\(>\s*([^)]+?)\s+to\s+≤\s*([^)]+)\)/);
  if (openRange) {
    const minExclusive = parseStatuteMiles(openRange[1]);
    const maxInclusive = parseStatuteMiles(openRange[2]);
    if (minExclusive === null || maxInclusive === null) return null;
    return { minExclusive, maxInclusive };
  }

  const openMin = normalized.match(/\(>\s*([^)]+)\)/);
  if (openMin && normalized.includes("≥")) {
    const minExclusive = parseStatuteMiles(openMin[1]);
    return minExclusive === null ? null : { minExclusive, maxInclusive: null };
  }

  return null;
}

function parseStatuteMiles(value: string): number | null {
  const cleaned = value
    .replace(/[()]/g, "")
    .replaceAll("¼", " 1/4")
    .replaceAll("½", " 1/2")
    .replaceAll("¾", " 3/4")
    .replace(/\s+/g, " ")
    .trim();
  const mixed = cleaned.match(/^(\d+)\s+(\d+)\s*\/\s*(\d+)$/);
  if (mixed) return Number(mixed[1]) + Number(mixed[2]) / Number(mixed[3]);
  const fraction = cleaned.match(/^(\d+)\s*\/\s*(\d+)$/);
  if (fraction) return Number(fraction[1]) / Number(fraction[2]);
  const whole = cleaned.match(/^(\d+(?:\.\d+)?)$/);
  if (whole) return Number(whole[1]);
  return null;
}
