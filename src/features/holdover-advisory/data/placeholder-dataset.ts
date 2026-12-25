import { DATASET_SCHEMA_VERSION, type HoldoverDataset } from "./schema";
import { PUBLICATION } from "./publication-catalog";

/**
 * Nonoperational placeholder. Cells, LOUT values, temperature bands, charts,
 * and Table 57 rows are intentionally empty until the verified FAA dataset
 * is supplied and independently checked.
 */
export const PLACEHOLDER_DATASET: HoldoverDataset = {
  schemaVersion: DATASET_SCHEMA_VERSION,
  datasetId: "faa-hot-2026-2027-placeholder",
  publicationTitle: PUBLICATION.title,
  season: PUBLICATION.season,
  revision: PUBLICATION.revision,
  issueDate: PUBLICATION.issueDate,
  sourceUrl: PUBLICATION.sourceUrl,
  verificationStatus: "unverified_placeholder",
  operationalUseAuthorized: false,
  verification: {
    reviewer: null,
    reviewedAt: null,
    sourceDocumentSha256: null,
  },
  temperatureBandsByTable: {},
  cells: [],
  fluids: [],
  footnotes: [],
  cautionsByTable: {},
  charts: [],
  snowfallIntensityTable: null,
};
