# Operational validation checklist

Complete this checklist only during independent review. Automated tests do not complete it.

## References

- [ ] FAA Holdover Time Guidelines season and revision match the candidate dataset.
- [ ] FAA General Information Document guidance used by the lookup has been reviewed.
- [ ] Winter Operations Manual Revision 2 and GOM Section 5.6.1.8 have been reviewed against the company ruleset.

## Dataset and charts

- [ ] Every supported Type I and Type IV cell matches the FAA publication.
- [ ] Table 57 intensity rows match the FAA publication.
- [ ] Fluid lists, concentrations, and LOUT values match the FAA publication.
- [ ] Each successful review lookup opens the original PDF page and highlights the correct cell.
- [ ] No value was interpolated or taken from memory.

## Company and interface

- [ ] Each prohibited departure condition shows a company restriction and no operational countdown.
- [ ] Freezing drizzle and freezing fog show the avoid-departure caution and tactile-inspection reminder.
- [ ] Snow pellets and small hail are distinguished when reporting is ambiguous.
- [ ] Mandatory disclaimers appear in the required locations.
- [ ] No clearance language or green clearance indicator appears.
- [ ] A lookup can be completed without starting a timer.
- [ ] The timer is not presented as the five-minute pretakeoff contamination check clock.

## Release gate

- [ ] Dataset, lookup engine, and company rules have each been independently reviewed.
- [ ] The module remains unauthorized for operational deployment.
