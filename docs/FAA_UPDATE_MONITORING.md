# FAA publication monitoring and dataset updates

Status: language-independent service specification. The scheduler and storage mechanism wait for stack confirmation.

## Source

Permanent source: https://www.faa.gov/other_visit/aviation_industry/airline_operators/airline_safety/deicing

The monitor discovers the current season, revision, and document links from that page. It does not permanently hardcode a season or filename.

## Scheduled cycle

1. Check the FAA page for holdover-table publications and revisions.
2. Identify the latest applicable winter season.
3. Download the official Word and PDF holdover documents and the General Information Document.
4. Record publication date, revision identifier, source URLs, and SHA-256 checksums.
5. Extract supported Type I and Type IV tables into a candidate dataset conforming to `schema/faa-hot-dataset.schema.json`.
6. Identify changes in holdover values, products, concentrations, temperature bands, limitations, and footnotes.
7. Write a comparison report against the currently active dataset.
8. Run dataset integrity checks and lookup regression tests.
9. Notify designated administrators that a publication is awaiting review.
10. Keep the candidate inactive until independent validation and administrative approval.

## Activation rules

- The original FAA PDF is stored and is the chart shown to pilots.
- Previous dataset versions remain available for administrative rollback.
- If a newer publication is detected and not validated, crew users are told the active dataset has been superseded. Affected operational lookups are suspended. The new FAA publication is linked directly.
- If extraction fails, a required document is missing, or the FAA format changes, the candidate is marked failed and is not activated.
- A manual upload workflow accepts the same documents, checksums them, and follows the same review path.
- The crew interface shows active season, revision, publication date, and the time of the last successful update check.
- Verified data is never silently replaced by unverified data.

## Comparison report

The report lists added, removed, and changed tables, cells, products, concentrations, bands, footnotes, and limitations. A changed cell shows the previous published text and the candidate published text. The report does not rewrite either dataset.

## Manual fallback

An administrator can upload the FAA PDF, Word file, and General Information Document when automatic download or extraction fails. Upload creates a candidate only. It does not activate data.
