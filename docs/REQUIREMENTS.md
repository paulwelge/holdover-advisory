# Holdover Time Advisory — project requirements

Status: requirements baseline for handoff. Operational use is not authorized.

This document restates the current Thrive Aviation requirements. Where an earlier sandbox prototype differs, this document controls.

## 1. Objective

Develop a self-contained ground deicing and anti-icing Holdover Time advisory module for later integration into the Thrive Aviation crew website.

The module helps a flight crew identify the applicable FAA-published holdover time guideline, inspect the original FAA chart, and optionally track elapsed time after fluid application.

The module is an advisory departure-planning tool. It does not replace company procedures, aircraft limitations, pilot judgment, or the required pretakeoff contamination check.

## 2. Development environment and compatibility

The existing crew website uses Azure, Vercel, a SQL database, and a GitHub repository. The exact programming language, frontend framework, backend framework, and SQL dialect are pending confirmation from the primary Thrive developer.

Until that confirmation:

- Do not treat any sandbox framework as the integration target.
- Keep requirements, schemas, lookup rules, interface design, and test plans language-independent.
- Keep logic, data, and interface components modular.
- Minimize third-party dependencies.
- Do not create a separate authentication system.
- Do not connect to production databases or modify existing infrastructure.
- Do not deploy to production.

An earlier sandbox prototype exists in this repository. It was built before the stack constraint was issued. It is nonoperational, non-binding, and must not be integrated until the primary developer confirms compatibility.

## 3. Authoritative references

FAA:

- Holdover Time Guidelines, Winter 2026–2027, Original Issue, August 11, 2026.
- FAA Aircraft Ground Deicing website: https://www.faa.gov/other_visit/aviation_industry/airline_operators/airline_safety/deicing
- Holdover tables PDF: https://www.faa.gov/other_visit/aviation_industry/airline_operators/airline_safety/deicing/FAA-2026-27_Holdover_Tables.pdf
- The current-season FAA General Information Document and applicable guidance.

Thrive, to be supplied separately:

- Winter Operations Manual, Revision 2, October 27, 2026.
- General Operations Manual, Revision 8, October 23, 2026.
- GOM Section 5.6.1.8, Pretakeoff Contamination Check.
- Operations Specification A041.
- 14 CFR 135.227(b)(1).

All operational logic and data must be traceable to these references. Holdover values must not be populated from memory or unverified generated content.

## 4. Scope

Supported fluids: SAE Type I and SAE Type IV only.

Excluded: Type II, Type III, allowance times, allowance countdowns, and adjusted holdover tables.

Thrive's normal configuration is flaps and slats retracted during deicing and anti-icing, with later configuration according to aircraft and company procedures. The module uses standard FAA tables only.

Do not require aircraft type, tail number, fleet selection, or flap/slat configuration.

## 5. Pilot workflow

1. Enter the departure airport.
2. Retrieve and display the latest METAR or SPECI.
3. Review, confirm, or manually correct weather.
4. Select the final anti-icing fluid and applicable fluid information.
5. Retrieve the applicable FAA holdover time range.
6. Display the original FAA chart, applicable cell, cautions, and footnotes.
7. Optionally enter the final fluid application start time to activate countdown timers.

A holdover lookup must be possible without starting a timer.

## 6. Airport and weather

Collect an ICAO identifier. Retrieve METAR and SPECI through a server-side service using the NOAA Aviation Weather Center Data API:

- Documentation: https://aviationweather.gov/data/api/
- Example: `https://aviationweather.gov/api/data/metar?ids=KTEB&format=json`

Populate, where available: airport identifier and name, raw report, UTC observation time, observation age, outside air temperature in Celsius, prevailing visibility, precipitation type, reported intensity, and day/night derived from airport location and observation time.

Weather rules:

- Display the original report.
- Require pilot confirmation before lookup.
- Allow manual correction of every relevant weather input.
- Distinguish reported conditions from manually entered conditions.
- Never silently override pilot-entered conditions.
- Flag stale, missing, ambiguous, or conflicting weather.
- Do not assume precipitation is absent when weather is unavailable.
- Handle mixed precipitation and foreign METAR conventions.
- Do not treat the reported METAR snowfall intensity as the FAA holdover snowfall intensity.
- Determine FAA snowfall intensity from prevailing visibility, temperature, and day/night, using the verified FAA table.
- When reported and FAA-derived snowfall intensities differ, display both.
- Support full manual entry when connectivity or reports are unavailable.

## 7. Fluid selection

Type I:

- Require the crew to select predominantly aluminum/metallic or composite critical surfaces. Do not assume the material.
- Collect application conditions required by the applicable FAA table.
- Collect product and concentration when needed to evaluate limitations.
- Apply the matching Type I surface-material table.
- Include Type I temperature, freezing-point, and application limitations from verified FAA data.

Type IV:

- Collect manufacturer, specific product, and concentration or dilution.
- Support every verified applicable manufacturer-specific FAA table.
- Provide an explicit "Unknown / Generic Type IV" selection when the product cannot be positively identified.
- Never silently substitute a generic table for an identified fluid.
- Present only concentrations supported by the applicable FAA data.
- Include lowest operational use temperature limitations and fluid cautions.

The module does not establish aircraft-specific fluid approval. The crew remains responsible for manufacturer and company requirements.

## 8. Lookup engine

The engine must be deterministic, transparent, and independently testable. Artificial intelligence must not determine operational holdover values.

The engine must select the table, temperature band, precipitation category and intensity, product, and concentration; return the exact published range; identify footnotes and limitations; return table and cell identifiers; and report when holdover data does not exist.

Prohibited: fabricating, interpolating, extrapolating, guessing incomplete inputs, silently selecting an unrelated table, or treating missing data as an acceptable operating condition.

Until the FAA dataset is independently verified, every result remains a clearly identified nonoperational placeholder.

## 9. Company restrictions

Thrive operates under OpSpec A041 and 14 CFR 135.227(b)(1), and does not have an approved deicing program under 14 CFR 135.227(b)(3).

Prohibited departure conditions: heavy snow, ice pellets, small hail, heavy ice pellets, moderate or heavy freezing rain, and hail.

When a prohibited condition is confirmed, display a prominent company restriction. Do not provide an operational countdown or imply that departure is permissible.

Freezing drizzle and freezing fog: display the company caution to avoid departure. If departing, remind the crew of the required exterior tactile inspection of the wing leading edges and any suspect critical surface.

Also:

- Preserve the pretakeoff contamination check regardless of remaining holdover time.
- Do not present allowance times as an authorized alternative.
- Require reassessment when conditions change.
- Respect fluid limitations.
- Distinguish Thrive-prohibited conditions from cases where no FAA holdover time exists.
- Distinguish snow pellets from small hail when reporting is ambiguous.

Company restrictions are maintained separately from FAA data.

## 10. Results

Display airport, weather, fluid type and product, concentration where applicable, published holdover range, FAA season and revision, table number, source page, row and column, footnotes and cautions, and any Thrive restriction.

Do not display "Safe to depart," "Cleared for takeoff," "Takeoff authorized," or "Aircraft protected until" a specified time. Do not use green status indicators that imply operational clearance.

## 11. Original FAA chart viewer

Every successful lookup must display the actual FAA-published chart, not a recreated or generated approximation.

The viewer must render the original PDF page, highlight the applicable cell without obscuring published values, preserve headings, notes, and footnotes, support zoom and expand, provide the complete FAA publication, show season, revision, table number, and page, and identify the data entry that produced the result.

If the chart or cell cannot be reliably identified, flag the lookup as incomplete.

Make the original charts available offline where the confirmed crew-website architecture allows it.

## 12. Timer

The pilot may enter the UTC start of the final anti-icing application. For a one-step procedure this is the start of the application. For a two-step procedure this is the start of the final anti-icing step.

Display start time UTC, elapsed time, lower and upper boundaries in UTC, and separate countdowns to each boundary.

The timer must preserve the start timestamp across navigation and refresh, calculate elapsed time from that timestamp, continue while the application is in the background, never pause for intermittent precipitation, never automatically extend, restart, or reset because weather changed, require an explicit new timestamp for a new treatment, and flag changed conditions for reassessment.

Timer alerts are advisory only. The holdover timer is not the cockpit clock used for Thrive's five-minute pretakeoff contamination check.

## 13. Mandatory disclaimers

Disclaimers are permanent and cannot be removed by user preference. They must be readable and not hidden only behind menus, tooltips, or icons.

Persistent designation:

> ADVISORY USE ONLY — DEPARTURE PLANNING

Primary disclaimer, before lookup and beside results:

> This application and the FAA Holdover Time Guidelines are provided for advisory and departure planning purposes only. Neither the application nor the published holdover times authorize takeoff or eliminate the requirement to conduct a pretakeoff contamination check within five minutes prior to takeoff, when required by Thrive Aviation procedures and OpSpec A041.

Beside countdown timers:

> An unexpired holdover time does not eliminate the required pretakeoff contamination check.

Beside or below the original FAA chart:

> The current FAA-published Holdover Time Guidelines are the authoritative source for holdover time data. In the event of any discrepancy between this application and the published FAA tables, the FAA tables shall take precedence. Discontinue reliance on the application and report the discrepancy. All applicable company procedures, chart notes, aircraft limitations and restrictions remain in effect.

Timer disclaimer:

> Remaining within a published holdover time does not establish that an aircraft is free of contamination or suitable for takeoff.

Configuration disclaimer:

> This application references standard FAA holdover time tables for operations with flaps and slats retracted during treatment and subsequently configured in accordance with applicable aircraft and company procedures. Operations requiring adjusted holdover time tables are outside the scope of this tool.

## 14. FAA dataset

The master dataset is platform-independent structured JSON, designed for later SQL integration.

Each dataset includes winter season, publication date, revision identifier, official source URL, source document checksum, table identifiers, fluid types and products, concentrations, temperature bands, precipitation categories, published holdover values, original footnotes, limitations, PDF page references, table cell identifiers and coordinates, validation status, and revision history.

Annual updates must not require rewriting the lookup engine. Unverified datasets must not be activated for operational use.

## 15. Interface

Professional, understated aviation interface consistent with the Thrive website. Prioritize iPad and iPhone use, large touch targets, minimal entry, high-contrast type, dark and light mode, prominent UTC timestamps, readable warnings, conditional fields, and direct access to the FAA chart.

Avoid dashboards, decorative graphics, fleet selection, and unrelated features.

## 16. Testing

Automated tests and independent operational validation are separate activities. Coverage requirements are in `docs/VALIDATION_STRATEGY.md`.

The module is not ready for operational deployment until the dataset, lookup engine, and company rules have been independently reviewed.

## 17. Handoff

Deliver module source, entry points, lookup engine, verified FAA JSON dataset, original FAA reference documents, Thrive operational ruleset, automated tests, integration instructions, dependency requirements, migration or import scripts if applicable, weather API documentation, annual update procedure, operational validation checklist, and known limitations.

The module must require minimal refactoring to integrate into the confirmed Thrive website.

## 18. FAA publication monitoring

The application must discover and prepare annual FAA Holdover Time Guidelines and interim revisions from the official FAA Aircraft Ground Deicing website. The season and filename must not be permanently hardcoded.

A scheduled backend service, after the stack is confirmed, must check for new publications, identify the latest winter season, download the official Word and PDF holdover documents and the General Information Document, record dates, revisions, URLs, and checksums, extract supported Type I and Type IV tables into a candidate dataset, identify changes, generate a comparison report, run integrity and regression tests, notify administrators, and require independent validation and administrative approval before activation.

The original FAA PDF remains the chart shown to pilots. Previous dataset versions and administrative rollback must be retained.

If a newer publication is detected and not yet validated, notify users that the active dataset has been superseded and suspend affected operational lookups until validation is complete. Provide direct access to the new FAA publication.

If extraction fails or the FAA format changes, do not activate incomplete or unverified data. Provide a manual upload and validation fallback.

Display the active winter season, revision, publication date, and last successful update check.

The update system must never silently replace verified operational data with unverified information.
