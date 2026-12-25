import {
  STANDARD_CAUTIONS,
  STRUCTURAL_FOOTNOTES,
  findCatalogTable,
} from "../data/publication-catalog";
import type { HoldoverDataset, TemperatureBand } from "../data/schema";
import { datasetMaySupplyHoldoverValues } from "../data/validate-dataset";
import { decideColumn } from "./condition-column";
import { applyVerifiedSnowfallIntensity, precipitationUsesTable57 } from "./snowfall-intensity";
import {
  evaluateCompanyRestrictions,
  hasProhibition,
} from "./company-restrictions";
import { selectTable } from "./table-selection";
import type {
  HoldoverBounds,
  LookupRequest,
  LookupResult,
  Traceability,
} from "./types";

export interface LookupOptions {
  allowTestFixture?: boolean;
}

const LIMITATIONS = [
  "This module is advisory only.",
  "Thrive Aviation operates under OpSpec A041 and 14 CFR 135.227(b)(1). Thrive does not have an approved deicing program under 14 CFR 135.227(b)(3).",
  "The pretakeoff contamination check remains applicable regardless of any remaining holdover time.",
  "FAA allowance times are not presented and are not an authorized alternative to Thrive procedures.",
  "Aircraft-specific fluid approval remains the responsibility of the crew under the AFM and company procedures.",
  "The holdover timer is not stopped or restarted for intermittent precipitation.",
];

export function lookupHoldover(
  request: LookupRequest,
  dataset: HoldoverDataset,
  options: LookupOptions = {},
): LookupResult {
  const effectiveRequest = applyVerifiedSnowfallIntensity(request, dataset);
  const companyFindings = evaluateCompanyRestrictions(effectiveRequest.weather);
  const column = decideColumn(effectiveRequest);
  const table = selectTable(effectiveRequest, column.columnKey);
  const snowfallPending =
    precipitationUsesTable57(effectiveRequest.weather.precipitation) &&
    effectiveRequest.weather.intensity === null &&
    !datasetMaySupplyHoldoverValues(dataset, options.allowTestFixture === true);
  const missingInputs = unique([
    ...requiredBaseInputs(effectiveRequest),
    ...column.missingInputs.filter(
      (item) => !(snowfallPending && item === "FAA Table 57 snowfall intensity"),
    ),
    ...table.missingInputs,
  ]);

  const traceability = buildTraceability(
    dataset,
    table.tableNumber,
    column.columnKey,
    [...column.mappingNotes, ...table.notes],
  );

  if (hasProhibition(companyFindings)) {
    return result({
      status: "company_prohibited",
      summary:
        "Thrive company procedures prohibit this departure. This advisory does not authorize takeoff.",
      companyFindings,
      missingInputs,
      selectedTableNumber: table.tableNumber,
      columnKey: column.columnKey,
      holdover: null,
      traceability,
    });
  }

  if (missingInputs.length > 0) {
    return result({
      status: "incomplete",
      summary: "Complete the required inputs before a holdover lookup can be traced.",
      companyFindings,
      missingInputs,
      selectedTableNumber: table.tableNumber,
      columnKey: column.columnKey,
      holdover: null,
      traceability,
    });
  }

  const fluidLimitation = evaluateFluidLimitations(effectiveRequest, dataset, options);
  if (fluidLimitation) {
    return result({
      status: "fluid_limitation",
      summary: fluidLimitation,
      companyFindings,
      missingInputs,
      selectedTableNumber: table.tableNumber,
      columnKey: column.columnKey,
      holdover: null,
      traceability,
    });
  }

  if (column.noGuidelinesReason) {
    return result({
      status: "no_holdover_guidelines",
      summary: column.noGuidelinesReason,
      companyFindings,
      missingInputs,
      selectedTableNumber: table.tableNumber,
      columnKey: column.columnKey,
      holdover: null,
      traceability,
    });
  }

  if (!datasetMaySupplyHoldoverValues(dataset, options.allowTestFixture === true)) {
    return result({
      status: "dataset_not_verified",
      summary:
        "NONOPERATIONAL PLACEHOLDER. The verified FAA holdover dataset has not been supplied. No holdover time is displayed.",
      companyFindings,
      missingInputs,
      selectedTableNumber: table.tableNumber,
      columnKey: column.columnKey,
      holdover: null,
      traceability,
    });
  }

  const band = matchTemperatureBand(
    dataset.temperatureBandsByTable[table.tableNumber ?? ""] ?? [],
    effectiveRequest.weather.oatC,
  );
  if (!band) {
    return result({
      status: "cell_missing",
      summary:
        "Outside air temperature does not fall in a published temperature band for the selected table. No value is interpolated.",
      companyFindings,
      missingInputs,
      selectedTableNumber: table.tableNumber,
      columnKey: column.columnKey,
      holdover: null,
      traceability,
    });
  }

  const concentration =
    effectiveRequest.fluid.fluidType === "IV" ? effectiveRequest.fluid.typeIvConcentration : "type_i";
  const cell = dataset.cells.find(
    (item) =>
      item.tableNumber === table.tableNumber &&
      item.rowKey === band.id &&
      item.columnKey === column.columnKey &&
      item.concentration === concentration &&
      (effectiveRequest.fluid.fluidType === "I" && column.columnKey === "active_frost"
        ? item.surfaceMaterial === effectiveRequest.fluid.surfaceMaterial
        : true),
  );

  const traced = buildTraceability(
    dataset,
    table.tableNumber,
    column.columnKey,
    [...column.mappingNotes, ...table.notes],
    band.id,
  );

  if (!cell) {
    return result({
      status: "cell_missing",
      summary:
        "The selected table has no published cell for these conditions. No value is estimated.",
      companyFindings,
      missingInputs,
      selectedTableNumber: table.tableNumber,
      columnKey: column.columnKey,
      holdover: null,
      traceability: traced,
    });
  }

  if (
    cell.noGuidelines ||
    cell.lowerMinutes === null ||
    cell.upperMinutes === null
  ) {
    return result({
      status: "no_holdover_guidelines",
      summary: cell.publishedText || "No holdover time guidelines exist for this cell.",
      companyFindings,
      missingInputs,
      selectedTableNumber: table.tableNumber,
      columnKey: column.columnKey,
      holdover: null,
      traceability: traced,
    });
  }

  if (
    (column.columnKey === "moderate_snow_mixed_with_rain" ||
      column.columnKey === "rain_on_cold_soaked_wing") &&
    request.weather.oatC !== null &&
    request.weather.oatC <= 0
  ) {
    return result({
      status: "no_holdover_guidelines",
      summary:
        "No holdover time guidelines exist for this condition at 0 °C (32 °F) and below.",
      companyFindings,
      missingInputs,
      selectedTableNumber: table.tableNumber,
      columnKey: column.columnKey,
      holdover: null,
      traceability: traced,
    });
  }

  const holdover: HoldoverBounds = {
    lowerMinutes: cell.lowerMinutes,
    upperMinutes: cell.upperMinutes,
    display: cell.publishedText,
  };

  return result({
    status: "matched",
    summary:
      dataset.verificationStatus === "test_fixture"
        ? "TEST FIXTURE ONLY. These values are not FAA holdover times."
        : "Published FAA holdover range located. This remains an advisory. The pretakeoff contamination check is still required.",
    companyFindings,
    missingInputs,
    selectedTableNumber: table.tableNumber,
    columnKey: column.columnKey,
    holdover,
    traceability: traced,
  });
}

function requiredBaseInputs(request: LookupRequest): string[] {
  const missing: string[] = [];
  if (!/^[A-Z]{4}$/.test(request.weather.airportIcao.trim().toUpperCase())) {
    missing.push("Departure airport ICAO identifier");
  }
  if (request.weather.oatC === null || Number.isNaN(request.weather.oatC)) {
    missing.push("Outside air temperature");
  }
  if (!request.weather.precipitation) missing.push("Precipitation type");
  if (request.fluid.fluidType === "IV" && !request.fluid.typeIvConcentration) {
    missing.push("Type IV fluid concentration");
  }
  if (request.fluid.fluidType === "I") {
    if (!request.fluid.manufacturer.trim()) missing.push("Type I fluid manufacturer");
    if (!request.fluid.product.trim()) missing.push("Type I fluid product");
    if (!request.fluid.typeIMixture.trim()) missing.push("Type I fluid concentration");
    if (request.fluid.typeIFreezePointC === null) {
      missing.push("Type I mixture freeze point");
    }
  }
  if (
    request.fluid.fluidType === "IV" &&
    request.fluid.productPositivelyIdentified === true
  ) {
    if (!request.fluid.manufacturer.trim()) missing.push("Type IV fluid manufacturer");
    if (!request.fluid.product.trim()) missing.push("Type IV fluid product");
  }
  return missing;
}

function evaluateFluidLimitations(
  request: LookupRequest,
  dataset: HoldoverDataset,
  options: LookupOptions,
): string | null {
  if (
    request.fluid.fluidType === "I" &&
    request.fluid.typeIFreezePointC !== null &&
    request.weather.oatC !== null &&
    request.fluid.typeIFreezePointC > request.weather.oatC - 10
  ) {
    return "The Type I mixture freeze point must be at least 10 °C (18 °F) below outside air temperature.";
  }

  if (
    request.fluid.fluidType === "IV" &&
    request.fluid.typeIvConcentration === "50/50" &&
    request.weather.precipitation === "rain_on_cold_soaked_wing"
  ) {
    return "The 50/50 dilution of Type IV is not used for the anti-icing step when frost or ice on the lower wing indicates a cold-soaked wing.";
  }

  if (!datasetMaySupplyHoldoverValues(dataset, options.allowTestFixture === true)) {
    return null;
  }

  if (request.fluid.fluidType === "IV" && request.fluid.productPositivelyIdentified) {
    const fluid = dataset.fluids.find(
      (item) =>
        item.fluidType === "IV" &&
        item.product.toLowerCase() === request.fluid.product.trim().toLowerCase() &&
        item.manufacturer.toLowerCase() === request.fluid.manufacturer.trim().toLowerCase(),
    );
    if (!fluid || !fluid.listedInAcceptanceTable) {
      return "The selected Type IV fluid is not listed in the verified acceptance table. No holdover time is issued.";
    }
    if (
      fluid.lowestOperationalUseTemperatureC !== null &&
      request.weather.oatC !== null &&
      request.weather.oatC < fluid.lowestOperationalUseTemperatureC
    ) {
      return "Outside air temperature is below the fluid lowest operational use temperature.";
    }
  }

  return null;
}

function matchTemperatureBand(
  bands: TemperatureBand[],
  oatC: number | null,
): TemperatureBand | null {
  if (oatC === null) return null;
  const matches = bands.filter((band) => {
    const aboveMin =
      band.minC === null ||
      (band.minInclusive ? oatC >= band.minC : oatC > band.minC);
    const belowMax =
      band.maxC === null ||
      (band.maxInclusive ? oatC <= band.maxC : oatC < band.maxC);
    return aboveMin && belowMax;
  });
  if (matches.length !== 1) return null;
  return matches[0];
}

function buildTraceability(
  dataset: HoldoverDataset,
  tableNumber: string | null,
  columnKey: string | null,
  extraNotes: string[],
  rowKey: string | null = null,
): Traceability | null {
  if (!tableNumber) return null;
  const catalog = findCatalogTable(tableNumber);
  const datasetFootnotes = dataset.footnotes
    .filter((note) => note.tableNumber === tableNumber)
    .map((note) => `${note.noteNumber}. ${note.text}`);
  const structural: string[] =
    catalog?.fluidType === "I"
      ? [...STRUCTURAL_FOOTNOTES.typeI]
      : catalog?.fluidType === "frost"
        ? [...STRUCTURAL_FOOTNOTES.frost]
        : [...STRUCTURAL_FOOTNOTES.typeIv];
  if (catalog?.adjusted) structural.push(STRUCTURAL_FOOTNOTES.adjusted);

  const chart = dataset.charts.find((item) => item.tableNumber === tableNumber);

  return {
    publicationTitle: dataset.publicationTitle,
    season: dataset.season,
    revision: dataset.revision,
    issueDate: dataset.issueDate,
    tableNumber,
    tableTitle: catalog?.title ?? "Table title pending verified dataset",
    sourcePage: catalog?.sourcePage ?? "page pending",
    footnotes: datasetFootnotes.length > 0 ? datasetFootnotes : structural,
    cautions: dataset.cautionsByTable[tableNumber] ?? STANDARD_CAUTIONS,
    limitations: [...LIMITATIONS, ...extraNotes],
    chart: {
      status: chart ? "chart_available" : "chart_not_supplied",
      assetPath: chart?.assetPath ?? null,
      pageLabel: chart?.pageLabel ?? catalog?.sourcePage ?? "page pending",
      cellRowKey: rowKey,
      cellColumnKey: columnKey,
    },
  };
}

function result(
  partial: Omit<
    LookupResult,
    | "developmentOnly"
    | "operationalUseAuthorized"
    | "allowanceTimesPresented"
    | "pretakeoffContaminationCheckRequired"
  >,
): LookupResult {
  return {
    ...partial,
    developmentOnly: true,
    operationalUseAuthorized: false,
    allowanceTimesPresented: false,
    pretakeoffContaminationCheckRequired: true,
  };
}

function unique(values: string[]): string[] {
  return [...new Set(values)];
}
