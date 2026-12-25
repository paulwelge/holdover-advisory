import type {
  ColumnKey,
  DatasetVerificationStatus,
  FluidType,
  SurfaceMaterial,
  TypeIvConcentration,
} from "../domain/types";

export const DATASET_SCHEMA_VERSION = "1.0.0";

export interface TemperatureBand {
  id: string;
  label: string;
  /** Inclusive lower bound in °C. Null means unbounded below. */
  minC: number | null;
  /** Inclusive upper bound in °C. Null means unbounded above. */
  maxC: number | null;
  minInclusive: boolean;
  maxInclusive: boolean;
}

export interface HoldoverCell {
  tableNumber: string;
  rowKey: string;
  columnKey: ColumnKey;
  concentration: TypeIvConcentration | "type_i" | null;
  surfaceMaterial: SurfaceMaterial | null;
  /** Published lower bound in minutes. Null when the FAA cell has no guideline. */
  lowerMinutes: number | null;
  /** Published upper bound in minutes. Equal to lowerMinutes for a single published time. */
  upperMinutes: number | null;
  publishedText: string;
  noGuidelines: boolean;
}

export interface FluidRecord {
  fluidType: FluidType;
  manufacturer: string;
  product: string;
  tableNumber: string;
  adjustedTableNumber: string;
  listedInAcceptanceTable: boolean;
  acceptanceTableNumber: "58" | "61";
  lowestOperationalUseTemperatureC: number | null;
  concentrations: Array<TypeIvConcentration | "type_i_mixture">;
  restrictions: string[];
}

export interface FootnoteRecord {
  tableNumber: string;
  noteNumber: string;
  text: string;
}

export interface ChartRecord {
  tableNumber: string;
  pageLabel: string;
  assetPath: string;
}

export interface SnowfallIntensityRow {
  visibilitySmMinExclusive: number | null;
  visibilitySmMaxInclusive: number | null;
  dayAtOrBelowMinus1C: "heavy" | "moderate" | "light" | "very_light";
  dayAboveMinus1C: "heavy" | "moderate" | "light" | "very_light";
  nightAtOrBelowMinus1C: "heavy" | "moderate" | "light" | "very_light";
  nightAboveMinus1C: "heavy" | "moderate" | "light" | "very_light";
}

export interface HoldoverDataset {
  schemaVersion: string;
  datasetId: string;
  publicationTitle: string;
  season: string;
  revision: string;
  issueDate: string;
  sourceUrl: string;
  verificationStatus: DatasetVerificationStatus;
  operationalUseAuthorized: false;
  verification: {
    reviewer: string | null;
    reviewedAt: string | null;
    sourceDocumentSha256: string | null;
  };
  temperatureBandsByTable: Record<string, TemperatureBand[]>;
  cells: HoldoverCell[];
  fluids: FluidRecord[];
  footnotes: FootnoteRecord[];
  cautionsByTable: Record<string, string[]>;
  charts: ChartRecord[];
  snowfallIntensityTable: {
    tableNumber: "57";
    sourcePage: string;
    rows: SnowfallIntensityRow[];
  } | null;
}

export interface DatasetValidationIssue {
  path: string;
  message: string;
}
