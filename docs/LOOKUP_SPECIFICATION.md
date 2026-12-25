# Lookup logic specification

Status: deterministic specification. No operational holdover values are included.

## Inputs

A lookup may start only after the pilot confirms:

- airport ICAO
- outside air temperature
- precipitation category, including an explicit "no precipitation reported" only when the pilot confirmed that condition
- prevailing visibility and day/night when the category requires FAA snowfall intensity
- fluid type
- Type I surface material, or Type IV product identity and concentration

Missing confirmation returns `incomplete`. The engine does not infer the missing value.

## Order of evaluation

1. Reject unverified or superseded datasets for operational display. Return `dataset_unverified` or `dataset_superseded`.
2. Evaluate the company ruleset against confirmed conditions.
3. If a Thrive prohibition matches, return `company_prohibited`. Do not start or continue an operational countdown.
4. Map confirmed weather to one FAA precipitation column using the verified dataset notes. If mapping is ambiguous, return `incomplete`.
5. For snow categories, determine intensity from verified Table 57 using visibility, temperature, and day/night. Do not use the METAR intensity code as the holdover intensity.
6. Select the standard table:
   - active frost: the standard frost table for the fluid and, for Type I, the confirmed surface material
   - Type I: the standard aluminum/metallic table or the standard composite table
   - Type IV with a positively identified product: that product's standard table
   - Type IV with explicit unknown product: the standard generic Type IV table
7. Select exactly one temperature band. If the temperature matches zero bands or more than one band, return `incomplete`. Do not interpolate.
8. Select the concentration supported by that table. If the concentration is absent, return `incomplete`.
9. Read the single published cell. If the cell is absent, return `incomplete`. If the cell states that no guidelines exist, return `no_faa_holdover`.
10. Attach footnotes, cautions, limitations, page, row, column, and cell coordinates.
11. If chart page or cell coordinates are missing, return `incomplete`.

Adjusted tables are never selected.

## Company rules versus FAA results

A Thrive prohibition is reported even when the FAA tables also contain no holdover time. The result must say that the restriction is a company rule.

A freezing-drizzle or freezing-fog caution does not by itself invent a holdover time. The FAA lookup may still proceed if the dataset and inputs support it, and the caution remains visible.

## Snow pellets and small hail

If the weather report or pilot entry does not distinguish snow pellets from small hail, the engine returns `incomplete` and asks for a determination. Snow pellets follow the snow-pellet holdover category after Table 57 intensity is established. Small hail is a Thrive prohibited condition and an FAA no-holdover category.

## Fluid limits

When verified fluid data is loaded:

- Type I mixture freeze point must satisfy the FAA buffer stated in the verified table notes.
- Outside air temperature must not be below the fluid lowest operational use temperature.
- Only listed concentrations are accepted.

Until that fluid data is verified, the result remains nonoperational and must say that fluid limits have not been evaluated.

## Output identity

Every result records:

- dataset identifier, season, revision, and checksum
- company ruleset identifier
- confirmed inputs
- table identifier and FAA table number
- row band identifier and column identifier
- cell identifier
- PDF page and cell coordinates, when the result is otherwise complete

## Timer relationship

Lookup does not require a timer. If a timer is running and confirmed conditions change, the lookup result is marked for reassessment. The stored start timestamp is unchanged.
