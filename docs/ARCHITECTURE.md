# Module architecture

Status: language-independent design. The implementation stack is not selected.

## Boundary

The deliverable is a self-contained advisory module for later insertion into the Thrive crew website. This sandbox does not contain that website, its authentication, or its database.

```text
Crew website host
  |-- existing authentication
  |-- existing SQL database
  |-- module entry point
        |-- interface
        |-- weather adapter
        |-- dataset store
        |-- company ruleset
        |-- lookup engine
        |-- chart viewer
        |-- optional timer
        |-- publication monitor (admin)
```

## Components

| Component | Responsibility | Must not do |
| --- | --- | --- |
| Interface | Seven-step pilot workflow, disclaimers, confirmation | Compute holdover values |
| Weather adapter | Retrieve METAR/SPECI server-side, report age and gaps | Silently replace pilot entries |
| Lookup engine | Deterministic table, band, column, product, and cell match | Interpolate, guess, or call a model |
| Company ruleset | Prohibitions and cautions | Alter FAA cell values |
| Dataset store | Load one active verified dataset and retained prior versions | Activate unverified data |
| Chart viewer | Render the original FAA PDF page and highlight one cell | Draw a substitute table |
| Timer | Elapsed time and boundary countdowns from a stored UTC start | Act as the five-minute pretakeoff clock |
| Publication monitor | Discover, download, extract, compare, and queue FAA revisions | Activate a candidate without approval |

## Data separation

- `schema/faa-hot-dataset.schema.json` defines FAA content.
- `schema/thrive-company-ruleset.json` defines company restrictions.
- `schema/placeholder-dataset.json` is an empty nonoperational dataset.

The lookup engine reads both the FAA dataset and the company ruleset. A company prohibition does not rewrite an FAA cell. A missing FAA cell does not become a company authorization.

## Host contracts

These contracts are language-independent.

**Authentication.** The host supplies the signed-in crew identity. The module has no login, password, or account store.

**Weather.** `getLatestReport(icao)` returns the raw METAR or SPECI, station name, observation time, temperature, visibility, weather codes, and retrieval status. The browser does not call the Aviation Weather Center directly.

**Dataset.** `loadActiveDataset()` returns the active dataset and its validation status. `listDatasetVersions()` supports rollback review.

**Persistence.** The host or device store keeps the optional timer start timestamp and the confirmed lookup inputs. Persistence is not a company deicing record.

**Administration.** A separate admin surface reviews candidate FAA datasets, comparison reports, and rollback. Crew users cannot activate a dataset.

## Lookup result states

- `incomplete` — required confirmed input, chart, or cell is missing.
- `company_prohibited` — Thrive restriction applies. No operational countdown.
- `company_caution` — freezing drizzle or freezing fog caution, with tactile-inspection reminder.
- `no_faa_holdover` — confirmed conditions have no published FAA holdover time.
- `dataset_unverified` — placeholder. No holdover value.
- `dataset_superseded` — a newer FAA publication is awaiting validation. Affected lookups are suspended.
- `matched` — exact published cell, chart, and footnotes. Still advisory only.

`matched` remains unavailable while the dataset is unverified.

## Chart and offline design

The chart viewer opens the stored original PDF, goes to the recorded page, and highlights the recorded cell coordinates. If page or coordinates are missing, the result is `incomplete`.

Offline chart access depends on the confirmed host architecture. The design assumes the verified PDF and dataset can be stored with the module or host and read without a live FAA download during lookup.

## Publication monitor

The monitor is specified in `docs/FAA_UPDATE_MONITORING.md`. It prepares candidate datasets only. Activation requires independent validation and administrative approval.

## Prototype note

The repository also contains an earlier Next.js prototype under `src/`. That prototype is not the selected architecture. It includes flap/slat inputs and lacks the mandatory chart viewer and several required disclaimers. It must not be handed off as the integration module.

## SQL direction

After the SQL dialect is confirmed, the host can store dataset versions, source-document checksums, validation records, and activation history. Lookup remains a read of one validated dataset version. No production migration is applied from this sandbox.
