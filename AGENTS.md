# Thrive Holdover Time Advisory — agent requirements

These requirements apply to every change in this repository. They override convenience, prototype momentum, and inferred framework choices.

## Safety

- This module is advisory departure planning only. It does not authorize takeoff.
- Do not display or imply: safe to depart, cleared for takeoff, takeoff authorized, or aircraft protected until a stated time.
- Do not use green status indicators that imply operational clearance.
- The pretakeoff contamination check remains required regardless of remaining holdover time.
- The holdover timer is not the clock for Thrive's five-minute pretakeoff contamination check.
- Thrive operates under OpSpec A041 and 14 CFR 135.227(b)(1), and does not have an approved deicing program under 14 CFR 135.227(b)(3).
- Keep the module marked development-only until the FAA dataset, lookup engine, and company rules have been independently validated.

## Data integrity

- Do not populate operational holdover times, Table 57 classifications, LOUT values, or footnotes from memory or unverified generated content.
- Do not fabricate, interpolate, extrapolate, or guess holdover values.
- Do not treat missing weather, fluid, chart, or dataset content as an acceptable operating condition.
- Until a dataset is independently verified, show clearly identified nonoperational placeholder states.
- The original FAA PDF is the authoritative chart. Do not substitute a recreated or generated table.
- Company restrictions live in a separate ruleset from FAA data.

## Scope

- Support SAE Type I and Type IV only.
- Use standard FAA holdover tables only.
- Do not require aircraft type, tail number, fleet, or flap/slat configuration.
- Adjusted holdover tables are out of scope.
- Do not implement allowance times or allowance countdowns.
- Do not create a separate authentication system.
- Do not connect to production databases, modify Thrive infrastructure, or deploy to production.

## Compatibility

- The Thrive crew website language, frontend framework, backend framework, and SQL dialect are pending confirmation.
- Do not select or commit the project to a final framework until that confirmation is recorded.
- The existing Next.js files are an earlier non-binding sandbox prototype. Do not extend them as the integration target.
- Keep schemas, lookup specifications, company rules, and interface contracts language-independent until the stack is confirmed.
- Minimize third-party dependencies.

## Weather and lookup

- Require pilot confirmation before lookup.
- Never silently override pilot-entered weather.
- Do not assume precipitation is absent when weather is unavailable.
- Do not treat METAR snowfall intensity as the FAA holdover snowfall intensity.
- Never silently substitute generic Type IV for an identified product.
- Do not assume critical surface material.
- A lookup must work without starting a timer.
- Weather changes require reassessment and must not extend, restart, or reset the timer.

## FAA updates

- Discover publications from https://www.faa.gov/other_visit/aviation_industry/airline_operators/airline_safety/deicing
- Do not hardcode the application permanently to one season or filename.
- Never silently replace verified data with unverified data.
- If extraction fails or the publication format changes, do not activate the candidate dataset.

## Required reading before implementation

- `docs/REQUIREMENTS.md`
- `docs/ARCHITECTURE.md`
- `docs/LOOKUP_SPECIFICATION.md`
- `docs/WORKFLOW_AND_INTERFACE.md`
- `docs/VALIDATION_STRATEGY.md`
- `schema/faa-hot-dataset.schema.json`
- `schema/thrive-company-ruleset.json`

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
