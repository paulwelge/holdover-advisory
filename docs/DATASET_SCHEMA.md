# FAA dataset schema

The normative schema is `schema/faa-hot-dataset.schema.json`, version 2.0.0.

The master dataset is JSON so it can be reviewed without the crew website stack and later imported into the confirmed SQL database.

## Publication identity

Each dataset records winter season, publication date, revision identifier, official FAA source URL, source documents, and SHA-256 checksums.

## Lookup content

A verified dataset contains standard Type I and Type IV tables only. Each table records temperature bands, precipitation columns, cells, footnotes, cautions, limitations, PDF page references, and cell coordinates for chart highlighting.

Adjusted tables are out of scope and are not stored as selectable tables.

## Fluid content

Fluid records identify Type I or Type IV products, supported concentrations, the FAA acceptance table, listing status, lowest operational use temperature, and limitations.

## Snowfall intensity

Verified Table 57 rows are stored with the dataset. The lookup engine reads those rows. It does not embed intensity thresholds in application code.

## Validation status

Allowed statuses: `unverified_placeholder`, `candidate`, `verified`, `superseded`, `rolled_back`.

`operationalUseAuthorized` is false in this schema. A verified status still requires the separate operational review before any future authorization decision.

`schema/placeholder-dataset.json` contains no tables, fluids, or holdover values.
