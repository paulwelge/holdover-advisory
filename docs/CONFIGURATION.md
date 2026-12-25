# Configuration requirements

These settings are host-independent. Concrete environment names wait for stack confirmation.

| Item | Required behavior |
| --- | --- |
| Active dataset | One dataset version, with validation status visible to the crew |
| FAA source page | `https://www.faa.gov/other_visit/aviation_industry/airline_operators/airline_safety/deicing` |
| Weather endpoint | Aviation Weather Center METAR API, called by the server-side weather service |
| Stale-report threshold | To be confirmed with the primary developer |
| Timer persistence | Stores the UTC start timestamp across navigation and refresh |
| Update check display | Last successful FAA publication check time |
| Operational authorization | Remains false in this baseline |

No production credentials belong in the module. The host supplies any credential a future weather or notification service needs.
