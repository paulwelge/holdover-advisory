-- Isolated Holdover Time Advisory schema.
-- Apply only in a review environment. Do not alter existing crew website tables.
-- This migration stores dataset content. It does not store crew sessions.

CREATE TABLE IF NOT EXISTS holdover_datasets (
  dataset_id TEXT PRIMARY KEY,
  schema_version TEXT NOT NULL,
  publication_title TEXT NOT NULL,
  season TEXT NOT NULL,
  revision TEXT NOT NULL,
  issue_date DATE NOT NULL,
  source_url TEXT NOT NULL,
  verification_status TEXT NOT NULL,
  operational_use_authorized BOOLEAN NOT NULL DEFAULT FALSE,
  reviewer TEXT,
  reviewed_at TIMESTAMPTZ,
  source_document_sha256 TEXT,
  payload_json TEXT NOT NULL,
  imported_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT holdover_operational_use_locked CHECK (operational_use_authorized = FALSE)
);

CREATE TABLE IF NOT EXISTS holdover_import_audit (
  import_id TEXT PRIMARY KEY,
  dataset_id TEXT NOT NULL,
  imported_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  imported_by TEXT,
  validation_result TEXT NOT NULL,
  FOREIGN KEY (dataset_id) REFERENCES holdover_datasets (dataset_id)
);
