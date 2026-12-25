import { DATASET_SCHEMA_VERSION, type HoldoverDataset } from "../data/schema";

/**
 * Synthetic fixture for automated tests only.
 * Values are labeled FIXTURE and are not FAA holdover times.
 */
export const TEST_FIXTURE_DATASET: HoldoverDataset = {
  schemaVersion: DATASET_SCHEMA_VERSION,
  datasetId: "test-fixture-not-for-operations",
  publicationTitle: "TEST FIXTURE — not an FAA publication",
  season: "2026-2027",
  revision: "Test fixture",
  issueDate: "2026-08-11",
  sourceUrl: "https://example.invalid/fixture",
  verificationStatus: "test_fixture",
  operationalUseAuthorized: false,
  verification: {
    reviewer: "automated-test",
    reviewedAt: "2026-12-24T00:00:00Z",
    sourceDocumentSha256: "fixture",
  },
  temperatureBandsByTable: {
    "2": [
      {
        id: "warm",
        label: "fixture warm band",
        minC: -3,
        maxC: null,
        minInclusive: true,
        maxInclusive: true,
      },
      {
        id: "cold",
        label: "fixture cold band",
        minC: null,
        maxC: -3,
        minInclusive: true,
        maxInclusive: false,
      },
    ],
  },
  cells: [
    {
      tableNumber: "2",
      rowKey: "warm",
      columnKey: "light_snow",
      concentration: "type_i",
      surfaceMaterial: "aluminum",
      lowerMinutes: 11,
      upperMinutes: 22,
      publishedText: "FIXTURE 0:11 - 0:22",
      noGuidelines: false,
    },
  ],
  fluids: [],
  footnotes: [
    {
      tableNumber: "2",
      noteNumber: "1",
      text: "Fixture footnote for traceability tests.",
    },
  ],
  cautionsByTable: {
    "2": ["Fixture caution."],
  },
  charts: [],
  snowfallIntensityTable: {
    tableNumber: "57",
    sourcePage: "fixture",
    rows: [
      {
        visibilitySmMinExclusive: null,
        visibilitySmMaxInclusive: 0.25,
        dayAtOrBelowMinus1C: "heavy",
        dayAboveMinus1C: "heavy",
        nightAtOrBelowMinus1C: "heavy",
        nightAboveMinus1C: "heavy",
      },
      {
        visibilitySmMinExclusive: 0.25,
        visibilitySmMaxInclusive: 10,
        dayAtOrBelowMinus1C: "light",
        dayAboveMinus1C: "light",
        nightAtOrBelowMinus1C: "light",
        nightAboveMinus1C: "light",
      },
    ],
  },
};
