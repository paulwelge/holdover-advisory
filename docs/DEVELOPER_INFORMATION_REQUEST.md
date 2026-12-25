# Information required from the primary Thrive developer

Implementation of the crew-facing module should wait for these answers.

## Technology stack

- Programming language or languages used by the crew website
- Frontend framework and version
- Backend framework and version
- SQL dialect and migration tool
- Package manager and supported runtime versions
- How feature modules are mounted in the existing site
- Whether the crew site is rendered on Vercel, Azure, or both, and which side may call external weather services

## Host integration

- Existing authentication mechanism and the crew identity fields the module may read
- Existing design tokens, typography, and dark/light mode behavior
- Whether the module must work offline on the iPad or iPhone, and how the host stores offline assets
- Preferred persistence for the optional timer timestamp
- Logging and audit expectations
- Administrator roles that may approve or roll back an FAA dataset
- Notification channel for a publication awaiting review

## Documents and data

- Winter Operations Manual, Revision 2
- General Operations Manual, Revision 8, including Section 5.6.1.8
- Confirmation of the company restrictions transcribed in `schema/thrive-company-ruleset.json`
- Whether Type I products used by Thrive should be limited to a company list
- Whether degree-specific holdover times are in or out of a later phase
- The independently verified FAA dataset, or authorization to extract a candidate from the official publication for later review

## Acceptance

- Who performs independent operational validation
- Whether the earlier sandbox prototype should be discarded or used only as a behavioral reference
- Non-production environment for integration testing

Until the stack answers are received, further work stays on schemas, specifications, and review of the supplied manuals.
