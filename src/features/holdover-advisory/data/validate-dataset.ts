import type { DatasetValidationIssue, HoldoverDataset } from "./schema";
import { DATASET_SCHEMA_VERSION } from "./schema";

const FORBIDDEN_ESTIMATE_MARKERS = [
  "interpolat",
  "estimated",
  "approx",
  "about ",
  "~",
];

export function validateDataset(dataset: HoldoverDataset): DatasetValidationIssue[] {
  const issues: DatasetValidationIssue[] = [];

  if (dataset.schemaVersion !== DATASET_SCHEMA_VERSION) {
    issues.push({
      path: "schemaVersion",
      message: `Expected schema ${DATASET_SCHEMA_VERSION}.`,
    });
  }
  if (dataset.operationalUseAuthorized !== false) {
    issues.push({
      path: "operationalUseAuthorized",
      message: "Operational use must remain false until independent validation is recorded outside this module.",
    });
  }
  if (!dataset.season || !dataset.revision || !dataset.issueDate) {
    issues.push({
      path: "publication",
      message: "Season, revision, and issue date are required.",
    });
  }

  if (dataset.verificationStatus === "verified") {
    if (!dataset.verification.reviewer || !dataset.verification.reviewedAt) {
      issues.push({
        path: "verification",
        message: "A verified dataset must name the reviewer and review time.",
      });
    }
    if (!dataset.verification.sourceDocumentSha256) {
      issues.push({
        path: "verification.sourceDocumentSha256",
        message: "A verified dataset must record the source document hash.",
      });
    }
    if (dataset.cells.length === 0) {
      issues.push({
        path: "cells",
        message: "A verified dataset must contain published cells.",
      });
    }
    if (!dataset.snowfallIntensityTable || dataset.snowfallIntensityTable.rows.length === 0) {
      issues.push({
        path: "snowfallIntensityTable",
        message: "A verified dataset must include FAA Table 57.",
      });
    }
  }

  dataset.cells.forEach((cell, index) => {
    const path = `cells[${index}]`;
    const text = cell.publishedText.toLowerCase();
    if (FORBIDDEN_ESTIMATE_MARKERS.some((marker) => text.includes(marker))) {
      issues.push({
        path,
        message: "Published cell text must not contain estimated or interpolated values.",
      });
    }
    if (cell.noGuidelines) {
      if (cell.lowerMinutes !== null || cell.upperMinutes !== null) {
        issues.push({
          path,
          message: "A no-guideline cell must not carry numeric holdover minutes.",
        });
      }
      return;
    }
    if (cell.lowerMinutes === null || cell.upperMinutes === null) {
      issues.push({
        path,
        message: "A guideline cell must carry both published bounds.",
      });
      return;
    }
    if (cell.lowerMinutes < 0 || cell.upperMinutes < cell.lowerMinutes) {
      issues.push({
        path,
        message: "Published bounds must be non-negative and ordered lower then upper.",
      });
    }
  });

  return issues;
}

export function datasetMaySupplyHoldoverValues(
  dataset: HoldoverDataset,
  allowTestFixture: boolean,
): boolean {
  if (validateDataset(dataset).length > 0) return false;
  if (dataset.verificationStatus === "verified") return true;
  if (dataset.verificationStatus === "test_fixture" && allowTestFixture) return true;
  return false;
}
