import type { ColumnKey, FluidType, SurfaceMaterial, TypeIvConcentration } from "./types";

export interface ChartTextItem {
  str: string;
  x: number;
  y: number;
  width: number;
}

export interface ChartCellBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ChartCellReading {
  box: ChartCellBox;
  publishedText: string;
}

const PRECIPITATION_COLUMNS: ColumnKey[] = [
  "freezing_fog",
  "snow_mixed_with_freezing_fog",
  "very_light_snow",
  "light_snow",
  "moderate_snow",
  "freezing_drizzle",
  "light_freezing_rain",
  "moderate_snow_mixed_with_rain",
  "rain_on_cold_soaked_wing",
];

const TIME_PATTERN = /^\d:\d\d(?:\s*-\s*\d:\d\d)?$/;

export function locateChartCell(
  items: ChartTextItem[],
  input: {
    oatC: number;
    columnKey: ColumnKey | null;
    fluidType: FluidType | null;
    concentration: TypeIvConcentration | null;
    surfaceMaterial: SurfaceMaterial | null;
    tableNumber: string | null;
  },
): ChartCellBox | null {
  return readChartCell(items, input)?.box ?? null;
}

export function readChartCell(
  items: ChartTextItem[],
  input: {
    oatC: number;
    columnKey: ColumnKey | null;
    fluidType: FluidType | null;
    concentration: TypeIvConcentration | null;
    surfaceMaterial: SurfaceMaterial | null;
    tableNumber: string | null;
  },
): ChartCellReading | null {
  if (!input.columnKey || input.oatC === null || !input.tableNumber) return null;
  if (input.tableNumber === "1") return locateFrostCell(items, input);
  if (input.columnKey === "other" || input.columnKey === "active_frost") return null;

  const columnIndex = PRECIPITATION_COLUMNS.indexOf(input.columnKey);
  if (columnIndex < 0) return null;

  const bands = temperatureBands(items);
  const bandIndex = bands.findIndex((band) => bandContains(band.label, input.oatC));
  if (bandIndex < 0) return null;
  const band = bands[bandIndex];
  const lowerY = bands[bandIndex + 1]?.y ?? band.y - 80;
  const rowTimes = timeItems(items).filter((item) => item.y <= band.y + 12 && item.y > lowerY + 8);

  let selected = rowTimes;
  if (input.fluidType === "IV") {
    if (!input.concentration) return null;
    const concentrations = items.filter(
      (item) =>
        item.str === input.concentration &&
        item.y <= band.y + 16 &&
        item.y > lowerY + 8,
    );
    if (concentrations.length !== 1) return null;
    selected = rowTimes.filter((item) => Math.abs(item.y - concentrations[0].y) <= 4);
  }

  const ordered = uniqueRows(selected);
  const cell = ordered[columnIndex];
  if (!cell) return null;
  return { box: boxAround(cell), publishedText: cell.str };
}

function locateFrostCell(
  items: ChartTextItem[],
  input: {
    oatC: number;
    fluidType: FluidType | null;
    concentration: TypeIvConcentration | null;
    surfaceMaterial: SurfaceMaterial | null;
  },
): ChartCellReading | null {
  const bands = temperatureBands(items).filter((band) => band.x < 200);
  const bandIndex = bands.findIndex((band) => bandContains(band.label, input.oatC));
  if (bandIndex < 0) return null;
  const band = bands[bandIndex];
  const lowerY = bands[bandIndex + 1]?.y ?? 0;
  const times = timeItems(items).filter((item) => item.y <= band.y + 8 && item.y > lowerY);

  if (input.fluidType === "I") {
    if (!input.surfaceMaterial) return null;
    const columnTimes = times.filter((item) => item.x < 340).sort((a, b) => a.x - b.x);
    const cell = input.surfaceMaterial === "aluminum" ? columnTimes[0] : columnTimes[1];
    return cell ? { box: boxAround(cell), publishedText: cell.str } : null;
  }

  if (input.fluidType !== "IV" || !input.concentration) return null;
  const concentration = items.find(
    (item) => item.str === input.concentration && item.y <= band.y + 16 && item.y > lowerY,
  );
  if (!concentration) return null;
  const cell = times
    .filter((item) => item.x > 640 && Math.abs(item.y - concentration.y) <= 4)
    .sort((a, b) => b.x - a.x)[0];
  return cell ? { box: boxAround(cell), publishedText: cell.str } : null;
}

function temperatureBands(items: ChartTextItem[]): Array<ChartTextItem & { label: string }> {
  return items
    .filter((item) => /°C/.test(item.str) && /(above|below)/.test(item.str))
    .map((item) => ({ ...item, label: item.str }))
    .sort((a, b) => b.y - a.y);
}

function bandContains(label: string, oatC: number): boolean {
  const above = label.match(/(-?\d+(?:\.\d+)?)\s*°C and above/);
  if (above) return oatC >= Number(above[1]);
  const range = label.match(/below\s*(-?\d+(?:\.\d+)?)\s*to\s*(-?\d+(?:\.\d+)?)/);
  if (range) return oatC < Number(range[1]) && oatC >= Number(range[2]);
  const below = label.match(/below\s*(-?\d+(?:\.\d+)?)\s*°C/);
  if (below) return oatC < Number(below[1]);
  return false;
}

function timeItems(items: ChartTextItem[]): ChartTextItem[] {
  return items.filter((item) => TIME_PATTERN.test(item.str));
}

function uniqueRows(items: ChartTextItem[]): ChartTextItem[] {
  return [...items].sort((a, b) => a.x - b.x);
}

function boxAround(item: ChartTextItem): ChartCellBox {
  return {
    x: item.x - 6,
    y: item.y - 5,
    width: Math.max(item.width, 36) + 12,
    height: 16,
  };
}
