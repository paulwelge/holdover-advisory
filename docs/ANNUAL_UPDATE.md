# Annual FAA data update procedure

The monitoring design is in `docs/FAA_UPDATE_MONITORING.md`.

1. Discover the publication on the official FAA Aircraft Ground Deicing website.
2. Download the Word and PDF holdover documents and the General Information Document.
3. Record season, revision, publication date, URLs, and checksums.
4. Extract a candidate dataset. Do not calculate adjusted times. Adjusted tables are outside this module's scope.
5. Compare the candidate with the active dataset.
6. Run automated integrity and regression tests.
7. Have an independent reviewer check the candidate against the FAA publication.
8. Require administrative approval before activation.
9. Retain the previous verified version for rollback.
10. If extraction fails, use the manual upload path and do not activate partial data.

Until the stack is confirmed, this procedure is the review workflow. It is not an automated production job.
