# Pilot workflow and interface design

Status: design for iPad and iPhone. Visual tokens will be taken from the Thrive website after the stack and design system are confirmed.

## Persistent frame

Every screen shows:

- `ADVISORY USE ONLY — DEPARTURE PLANNING`
- Active FAA season, revision, publication date, and last successful update check
- Dataset status: unverified, active, or superseded

The primary disclaimer appears before lookup and beside the result. Other mandatory disclaimers appear in the places named in `docs/REQUIREMENTS.md`. None are hidden only behind an icon or menu.

The interface supports dark and light appearance, large touch targets, and UTC timestamps. It does not use green clearance states.

## Step 1 — Airport

One ICAO field. No fleet, tail number, aircraft type, or flap configuration. Entering the airport retrieves the METAR.

## Step 2 — Weather summary

Show a compact summary: airport, raw report, UTC observation time, observation age, temperature, visibility, condition, and proposed day/night.

If retrieval fails, the report is missing, or the observation is stale, flag that state. Do not fill precipitation as "none." Offer correction in the same panel.

## Step 3 — Confirm weather

The crew confirms the proposed conditions. Corrections stay in one review panel and are requested only when a value is missing or ambiguous.

Day/night is proposed from airport coordinates and observation time using civil twilight, then confirmed or corrected by the crew.

For snow, snow grains, or snow pellets, show:

- reported intensity from the weather report, when present
- FAA-derived intensity from verified Table 57, once that table is loaded

If those intensities differ, show both. The lookup uses the FAA-derived intensity after confirmation.

If snow pellets and small hail cannot be distinguished, stop and require a pilot determination. Do not guess.

Lookup stays disabled until the pilot confirms the weather set that will be used.

## Step 4 — Fluid

Type I:

- surface material, chosen by the crew
- product and concentration when needed for limitations
- freezing point and application limits when verified fluid data exists

Type IV:

- manufacturer and product, or the explicit choice `Unknown / Generic Type IV`
- only concentrations supported by the selected table

An identified product never falls through to the generic table.

## Step 5 — Lookup

The crew can request the holdover range without entering a start time. The optional timer stays secondary to the lookup.

The result shows airport, confirmed weather, fluid, concentration, published range or the reason no range is shown, season, revision, table, page, row, column, footnotes, cautions, and any Thrive restriction.

The prototype results screen presents that range as the primary figure, with lower and upper HOT boundaries in UTC. Until the verified dataset is loaded, the range remains a nonoperational placeholder and no invented minutes are shown.

## Step 6 — Chart

The result includes the original FAA PDF page retrieved from the FAA website. The matched cell is highlighted without covering the published value once verified coordinates exist. The crew can zoom, expand, and open the complete publication. A recreated or illustrative table is not used.

The FAA precedence disclaimer sits directly beside or below the chart.

If the page or cell cannot be identified, the lookup is marked incomplete.

## Step 7 — Optional timer

The pilot may enter the UTC start of the final anti-icing application. The timer then shows start time, elapsed time, lower and upper boundary times, and a separate countdown to each boundary.

The timer reminder and timer disclaimer remain visible. A new treatment requires a new start time entered by the pilot. Weather change raises reassessment and does not alter the stored start time.

A prohibited company condition suppresses the operational countdown.

## Conditional fields

Show intensity, mixed-precipitation details, Type I surface material, and Type IV product fields only when the preceding choice requires them.

## States to design explicitly

- weather unavailable
- stale observation
- conflicting reported and derived snowfall intensity
- ambiguous snow pellets versus small hail
- unverified dataset
- superseded dataset, with a link to the new FAA publication
- company prohibition
- no FAA holdover time
- incomplete chart identification
- timer running, timer expired past a boundary, and reassessment required
