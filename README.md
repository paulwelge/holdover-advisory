# Thrive Aviation Holdover Time Advisory

Requirements and design baseline for a self-contained holdover time advisory module. The module is intended for later integration into the Thrive Aviation crew website.

**ADVISORY USE ONLY — DEPARTURE PLANNING**

**DEVELOPMENT ONLY — NONOPERATIONAL.** No verified FAA holdover dataset is loaded. This repository is not authorized for flight operations or production deployment.

## Current phase

The crew website technology stack is pending confirmation. This phase records language-independent requirements, schemas, lookup rules, interface design, and the validation strategy.

An earlier Next.js prototype remains in `src/`. It is not the selected implementation and does not satisfy the current requirements. Its results screen shows the holdover range as a placeholder until verified minutes are loaded, and it opens the applicable page of the official FAA holdover PDF.

## Start here

- [Requirements](docs/REQUIREMENTS.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Pilot workflow and interface](docs/WORKFLOW_AND_INTERFACE.md)
- [Lookup specification](docs/LOOKUP_SPECIFICATION.md)
- [Validation strategy](docs/VALIDATION_STRATEGY.md)
- [FAA update monitoring](docs/FAA_UPDATE_MONITORING.md)
- [Information required from the primary developer](docs/DEVELOPER_INFORMATION_REQUEST.md)
- [Limitations](docs/LIMITATIONS.md)
- [FAA dataset schema](schema/faa-hot-dataset.schema.json)
- [Company ruleset](schema/thrive-company-ruleset.json)

## Safety constraints

- Do not populate holdover values from memory or unverified generated content.
- Do not interpolate or extrapolate FAA table values.
- Do not deploy to production.
- Do not treat the sandbox prototype as the integration target until the primary developer confirms the stack.
