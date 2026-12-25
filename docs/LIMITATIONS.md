# Known limitations and unresolved requirements

- The Thrive website technology stack is not confirmed. No final framework has been selected.
- The earlier Next.js prototype is non-binding and does not meet the current workflow, disclaimer, chart, or scope requirements.
- The verified FAA dataset has not been supplied. No operational holdover values are stored.
- The prototype results screen retrieves the official FAA holdover PDF and can open the selected table page. Cell coordinates are not verified, so the applicable cell is not highlighted. Published holdover minutes stay blank until the verified dataset is loaded.
- The Winter Operations Manual and General Operations Manual have not been supplied for line-by-line review. Company rules are traced only to the project requirements.
- FAA Table 57 values are not loaded. Snowfall intensity cannot yet be derived.
- Fluid acceptance lists and lowest operational use temperatures are not loaded.
- The publication monitor is specified and not implemented.
- Offline chart storage depends on the confirmed host architecture.
- Day/night is proposed from airport coordinates and civil twilight under 14 CFR 1.1, then confirmed by the crew. The FAA holdover tables themselves describe night as darkness and do not print a cutoff.
- SPECI handling, foreign METAR conventions, and stale-report thresholds need host weather-service details.
- Independent operational validation has not occurred.
- The module is not authorized for operational use or production deployment.
