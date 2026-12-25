/**
 * Publication structure for FAA Holdover Time Guidelines Winter 2026-2027,
 * Original Issue, August 11, 2026.
 *
 * This catalog records table numbers, titles, and source pages only.
 * It does not contain holdover time values, LOUT values, or Table 57
 * visibility classifications. Those operational values must arrive in the
 * separately verified dataset.
 */

export const PUBLICATION = {
  title: "FAA Holdover Time Guidelines Winter 2026-2027",
  season: "2026-2027",
  revision: "Original Issue",
  issueDate: "2026-08-11",
  sourceUrl:
    "https://www.faa.gov/other_visit/aviation_industry/airline_operators/airline_safety/deicing",
  documentFile: "FAA-2026-27_Holdover_Tables.pdf",
} as const;

export interface CatalogTable {
  tableNumber: string;
  title: string;
  sourcePage: string;
  adjusted: boolean;
  fluidType: "I" | "IV" | "frost" | "supplemental";
}

export const CATALOG_TABLES: CatalogTable[] = [
  {
    tableNumber: "1",
    title:
      "Active Frost Holdover Times for SAE Type I, Type II, Type III, and Type IV Fluids",
    sourcePage: "10",
    adjusted: false,
    fluidType: "frost",
  },
  {
    tableNumber: "2",
    title:
      "Holdover Times for SAE Type I Fluid on Critical Aircraft Surfaces Composed Predominantly of Aluminum",
    sourcePage: "12",
    adjusted: false,
    fluidType: "I",
  },
  {
    tableNumber: "3",
    title:
      "Holdover Times for SAE Type I Fluid on Critical Aircraft Surfaces Composed Predominantly of Composites",
    sourcePage: "13",
    adjusted: false,
    fluidType: "I",
  },
  {
    tableNumber: "20",
    title: "Generic Holdover Times for SAE Type IV Fluids",
    sourcePage: "33",
    adjusted: false,
    fluidType: "IV",
  },
  {
    tableNumber: "57",
    title: "Snowfall Intensities as a Function of Prevailing Visibility",
    sourcePage: "74",
    adjusted: false,
    fluidType: "supplemental",
  },
  {
    tableNumber: "58",
    title:
      "Type I Fluids Tested for Anti-Icing Performance and Aerodynamic Acceptance",
    sourcePage: "75",
    adjusted: false,
    fluidType: "supplemental",
  },
  {
    tableNumber: "61",
    title:
      "Type IV Fluids Tested for Anti-Icing Performance and Aerodynamic Acceptance",
    sourcePage: "82",
    adjusted: false,
    fluidType: "supplemental",
  },
  {
    tableNumber: "ADJ-1",
    title:
      "Adjusted Active Frost Holdover Times for SAE Type I, Type II, Type III, and Type IV Fluids",
    sourcePage: "A-5",
    adjusted: true,
    fluidType: "frost",
  },
  {
    tableNumber: "ADJ-2",
    title:
      "Adjusted Holdover Times for SAE Type I Fluid on Critical Aircraft Surfaces Composed Predominantly of Aluminum",
    sourcePage: "A-7",
    adjusted: true,
    fluidType: "I",
  },
  {
    tableNumber: "ADJ-3",
    title:
      "Adjusted Holdover Times for SAE Type I Fluid on Critical Aircraft Surfaces Composed Predominantly of Composites",
    sourcePage: "A-8",
    adjusted: true,
    fluidType: "I",
  },
  {
    tableNumber: "ADJ-20",
    title: "Adjusted Generic Holdover Times for SAE Type IV Fluids",
    sourcePage: "A-28",
    adjusted: true,
    fluidType: "IV",
  },
];

/** Type IV brand tables listed in the Winter 2026-2027 table of contents. Names only. */
export const TYPE_IV_PRODUCT_CATALOG: Array<{
  manufacturer: string;
  product: string;
  tableNumber: string;
  adjustedTableNumber: string;
  sourcePage: string;
  adjustedSourcePage: string;
}> = [
  { manufacturer: "ABAX", product: "ECOWING AD-49", tableNumber: "21", adjustedTableNumber: "ADJ-21", sourcePage: "34", adjustedSourcePage: "A-29" },
  { manufacturer: "AFLRUS LLC", product: "Green Flo Type 4", tableNumber: "22", adjustedTableNumber: "ADJ-22", sourcePage: "35", adjustedSourcePage: "A-30" },
  { manufacturer: "ALAB International", product: "PROFLIGHT EG4", tableNumber: "23", adjustedTableNumber: "ADJ-23", sourcePage: "36", adjustedSourcePage: "A-31" },
  { manufacturer: "ALAB International", product: "PROFLIGHT PG4", tableNumber: "24", adjustedTableNumber: "ADJ-24", sourcePage: "37", adjustedSourcePage: "A-32" },
  { manufacturer: "AllClear", product: "Clear IV Flight", tableNumber: "25", adjustedTableNumber: "ADJ-25", sourcePage: "38", adjustedSourcePage: "A-33" },
  { manufacturer: "AllClear", product: "ClearWing EG", tableNumber: "26", adjustedTableNumber: "ADJ-26", sourcePage: "39", adjustedSourcePage: "A-34" },
  { manufacturer: "ASGlobal", product: "4Flite EG", tableNumber: "27", adjustedTableNumber: "ADJ-27", sourcePage: "40", adjustedSourcePage: "A-35" },
  { manufacturer: "ASGlobal", product: "4Flite PG", tableNumber: "28", adjustedTableNumber: "ADJ-28", sourcePage: "41", adjustedSourcePage: "A-36" },
  { manufacturer: "AVIAFLUID", product: "AVIAFlight PG", tableNumber: "29", adjustedTableNumber: "ADJ-29", sourcePage: "42", adjustedSourcePage: "A-37" },
  { manufacturer: "CHEMCO", product: "ChemR EG IV", tableNumber: "30", adjustedTableNumber: "ADJ-30", sourcePage: "43", adjustedSourcePage: "A-38" },
  { manufacturer: "CHEMCO", product: "ChemR Nordik IV", tableNumber: "31", adjustedTableNumber: "ADJ-31", sourcePage: "44", adjustedSourcePage: "A-39" },
  { manufacturer: "Chongqing Joba Chemical", product: "FW-IV", tableNumber: "32", adjustedTableNumber: "ADJ-32", sourcePage: "45", adjustedSourcePage: "A-40" },
  { manufacturer: "Clariant", product: "Safewing MP IV LAUNCH", tableNumber: "33", adjustedTableNumber: "ADJ-33", sourcePage: "46", adjustedSourcePage: "A-41" },
  { manufacturer: "Clariant", product: "Safewing MP IV LAUNCH PLUS", tableNumber: "34", adjustedTableNumber: "ADJ-34", sourcePage: "47", adjustedSourcePage: "A-42" },
  { manufacturer: "Cryotech", product: "Polar Guard Advance", tableNumber: "35", adjustedTableNumber: "ADJ-35", sourcePage: "48", adjustedSourcePage: "A-43" },
  { manufacturer: "Cryotech", product: "Polar Guard Xtend", tableNumber: "36", adjustedTableNumber: "ADJ-36", sourcePage: "49", adjustedSourcePage: "A-44" },
  { manufacturer: "Dow Inc.", product: "UCAR Endurance EG106 ADF/AAF", tableNumber: "37", adjustedTableNumber: "ADJ-37", sourcePage: "50", adjustedSourcePage: "A-45" },
  { manufacturer: "Dow Inc.", product: "UCAR FLIGHTGUARD AD-49", tableNumber: "38", adjustedTableNumber: "ADJ-38", sourcePage: "51", adjustedSourcePage: "A-46" },
  { manufacturer: "ESSPO CHEMICALS D.O.O", product: "Nordwing PG4", tableNumber: "39", adjustedTableNumber: "ADJ-39", sourcePage: "52", adjustedSourcePage: "A-47" },
  { manufacturer: "Inland Technologies", product: "ECO-SHIELD", tableNumber: "40", adjustedTableNumber: "ADJ-40", sourcePage: "53", adjustedSourcePage: "A-48" },
  { manufacturer: "JSC RCP", product: "Nordix Defrost ECO 4", tableNumber: "41", adjustedTableNumber: "ADJ-41", sourcePage: "54", adjustedSourcePage: "A-49" },
  { manufacturer: "JSC RCP", product: "Nordix Defrost NORTH 4", tableNumber: "42", adjustedTableNumber: "ADJ-42", sourcePage: "55", adjustedSourcePage: "A-50" },
  { manufacturer: "Kilfrost", product: "ABC-S Plus", tableNumber: "43", adjustedTableNumber: "ADJ-43", sourcePage: "56", adjustedSourcePage: "A-51" },
  { manufacturer: "LNT Solutions", product: "P450", tableNumber: "44", adjustedTableNumber: "ADJ-44", sourcePage: "57", adjustedSourcePage: "A-52" },
  { manufacturer: "MAX TECH LLC", product: "MTL 4-EG", tableNumber: "45", adjustedTableNumber: "ADJ-45", sourcePage: "58", adjustedSourcePage: "A-53" },
  { manufacturer: "MAX TECH LLC", product: "MTL 4-PG", tableNumber: "46", adjustedTableNumber: "ADJ-46", sourcePage: "59", adjustedSourcePage: "A-54" },
  { manufacturer: "MKS DevO Chemicals", product: "COREICEPHOB TYPE-IV PG", tableNumber: "47", adjustedTableNumber: "ADJ-47", sourcePage: "60", adjustedSourcePage: "A-55" },
  { manufacturer: "Newave Aerochemical", product: "FCY 9311", tableNumber: "48", adjustedTableNumber: "ADJ-48", sourcePage: "61", adjustedSourcePage: "A-56" },
  { manufacturer: "Newave Aerochemical", product: "FCY-EGIV", tableNumber: "49", adjustedTableNumber: "ADJ-49", sourcePage: "62", adjustedSourcePage: "A-57" },
  { manufacturer: "Newave Aerochemical", product: "FCY-EGIV PLUS", tableNumber: "50", adjustedTableNumber: "ADJ-50", sourcePage: "63", adjustedSourcePage: "A-58" },
  { manufacturer: "Shaanxi Cleanway", product: "Cleansurface IV", tableNumber: "51", adjustedTableNumber: "ADJ-51", sourcePage: "64", adjustedSourcePage: "A-59" },
  { manufacturer: "Xinjiang Zhongtian Liyang Aviation", product: "Clearice-IV", tableNumber: "52", adjustedTableNumber: "ADJ-52", sourcePage: "65", adjustedSourcePage: "A-60" },
];

export function findCatalogTable(tableNumber: string): CatalogTable | undefined {
  const known = CATALOG_TABLES.find((table) => table.tableNumber === tableNumber);
  if (known) return known;
  const product = TYPE_IV_PRODUCT_CATALOG.find(
    (item) =>
      item.tableNumber === tableNumber || item.adjustedTableNumber === tableNumber,
  );
  if (!product) return undefined;
  const adjusted = product.adjustedTableNumber === tableNumber;
  return {
    tableNumber,
    title: adjusted
      ? `Adjusted Type IV Holdover Times for ${product.manufacturer} ${product.product}`
      : `Type IV Holdover Times for ${product.manufacturer} ${product.product}`,
    sourcePage: adjusted ? product.adjustedSourcePage : product.sourcePage,
    adjusted,
    fluidType: "IV",
  };
}

export const STRUCTURAL_FOOTNOTES = {
  typeI: [
    "Use only a fluid and dilution listed in FAA Table 58. Apply every listed fluid restriction.",
    "Select the Type I fluid/water mixture so the freezing point is at least 10 °C (18 °F) below outside air temperature.",
    "Respect the lowest operational use temperature (LOUT).",
    "Freezing mist is confirmed by observation. It is never reported by METAR.",
    "Snowfall intensity for holdover determination comes from FAA Table 57, not from the METAR intensity code alone. Runway visual range is not permitted for that visibility.",
    "Heavy snow, ice pellets, moderate and heavy freezing rain, small hail, and hail have no holdover time guidelines in the Type I tables.",
  ],
  typeIv: [
    "Use only a fluid and dilution listed in FAA Table 61. Apply every listed fluid restriction.",
    "Respect the lowest operational use temperature (LOUT).",
    "When the specific Type IV product cannot be positively identified, the generic Type IV table is the table identified by the Thrive Winter Operations Manual for that case.",
    "Allowance time tables are published by the FAA and are not an authorized alternative to Thrive procedures.",
    "Snowfall intensity for holdover determination comes from FAA Table 57. Runway visual range is not permitted for that visibility.",
  ],
  adjusted:
    "Appendix A tables apply when flaps/slats are deployed prior to de/anti-icing. Adjusted values must be read from the published adjusted table. They must not be recomputed from standard times.",
  frost: [
    "Active frost holdover times are used only for active frost.",
    "For longer frost events, use the holdover time for the coldest outside air temperature that occurred between fluid application and takeoff, once verified frost tables are loaded.",
  ],
} as const;

export const STANDARD_CAUTIONS = [
  "The responsibility for the application of these data remains with the user.",
  "The time of protection will be shortened in heavy weather conditions, heavy precipitation rates, or high moisture content.",
  "High wind velocity, jet blast, or blowing snow may reduce holdover time below the lowest time stated in the range.",
  "Holdover time may be reduced when aircraft skin temperature is lower than outside air temperature.",
  "Fluids used during ground de/anti-icing do not provide in-flight icing protection.",
  "Holdover tables are for departure planning and are used with pretakeoff check procedures.",
];
