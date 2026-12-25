# Dependency requirements

The integration dependency list will be written after the Thrive stack is confirmed.

## Required external sources

- FAA Aircraft Ground Deicing website and the official holdover publications
- NOAA Aviation Weather Center Data API for METAR and SPECI

## Design constraints

- The lookup engine must not depend on a user-interface framework.
- The FAA dataset and company ruleset must remain readable JSON.
- Third-party libraries should be limited to what the confirmed host already uses, plus any library required to render the original FAA PDF.
- The earlier sandbox prototype uses Next.js, React, and related UI packages. Those packages are not approved integration dependencies.

## Not included

- A separate authentication library
- A production database connection
- An allowance-time calculator
