# Holdover advisory module

Self-contained feature directory for the Thrive holdover advisory.

- `domain/` — lookup engine, company restrictions, timer
- `data/` — schema, catalog, placeholder dataset
- `adapters/` — weather, authentication, database, and persistence contracts
- `ui/` — pilot-facing module
- `tests/` — deterministic tests

The presentation layer calls `lookupHoldover`. The engine does not render UI and does not fetch weather.
