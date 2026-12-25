# Validation and testing strategy

Automated software tests and independent operational validation are different controls. Passing automated tests does not authorize operational use.

## Automated software tests

These tests run against fixtures and, later, against a candidate dataset. Fixture values must be labeled as fixtures and must not be shown as FAA holdover times.

Required coverage:

- every supported FAA table cell, once a verified or candidate dataset exists
- Type I metallic and composite table selection
- Type IV generic selection only after the explicit unknown-product choice
- Type IV product-specific selection, with no silent generic fallback
- temperature values on each published band boundary
- supported and unsupported concentrations
- lowest operational use temperature, after verified fluid data exists
- FAA snowfall intensity determination from verified Table 57
- mixed precipitation mapping
- ambiguous snow-pellet versus small-hail reporting
- missing METAR, stale METAR, and SPECI retrieval
- manual weather override without silent replacement
- each Thrive prohibited condition
- freezing drizzle and freezing fog cautions
- required footnotes and cautions on the result
- chart page selection and cell-highlight coordinates
- UTC start, boundary, and elapsed-time calculations
- timer persistence across refresh and background elapsed time
- intermittent precipitation does not pause the timer
- weather change requires reassessment and does not reset the timer
- lookup without a timer
- unverified, missing, and superseded datasets
- offline read of the stored chart and dataset, where the host supports it
- publication-monitor failure leaves the active dataset unchanged
- rollback restores the previous verified dataset version

Prohibited-behavior tests must fail if the engine interpolates, extrapolates, or returns a numeric holdover from an unverified dataset.

## Independent operational validation

A reviewer who did not extract the data compares the candidate dataset and the running lookup against the FAA publication and the Thrive manuals.

The review covers:

- every activated cell text and bound
- table number, page, row, column, and chart highlight
- footnotes, cautions, and fluid limitations
- Table 57 intensity results for representative visibility, temperature, and day/night combinations
- company prohibitions and cautions against the supplied manuals
- disclaimer text and placement
- chart precedence behavior when a deliberate discrepancy is introduced in a review copy

The operational checklist is completed only after that review. The module remains development-only until the dataset, lookup engine, and company rules are independently accepted.

## Current prototype tests

The earlier sandbox prototype has a small automated suite for placeholder behavior. That suite does not satisfy this strategy and does not validate FAA holdover values.
