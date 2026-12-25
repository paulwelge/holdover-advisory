# Integration instructions

Integration starts after the primary developer confirms the crew website stack. See `docs/DEVELOPER_INFORMATION_REQUEST.md`.

## What will be handed off

- Language-independent requirements and specifications in `docs/`
- FAA dataset schema and placeholder dataset in `schema/`
- Company ruleset, separate from FAA data
- Module contracts for authentication, weather, dataset storage, timer persistence, and administration

Source code for the confirmed stack is a later deliverable. The current `src/` prototype is not the handoff module.

## Host responsibilities

- Provide the existing crew authentication session.
- Provide a server-side METAR/SPECI service.
- Store versioned FAA datasets, source PDFs, checksums, and activation history in the confirmed SQL dialect.
- Mount the module without adding a second login.
- Keep production deployment under the primary developer's control.

## Data activation

An unverified or superseded dataset cannot support an operational lookup. Activation requires independent validation and administrative approval. Rollback selects a previously verified version.
