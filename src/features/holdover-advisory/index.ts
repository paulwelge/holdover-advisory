export { lookupHoldover } from "./domain/lookup-engine";
export { computeTimer, formatDuration } from "./domain/timer";
export { evaluateCompanyRestrictions } from "./domain/company-restrictions";
export { PLACEHOLDER_DATASET } from "./data/placeholder-dataset";
export { validateDataset } from "./data/validate-dataset";
export { DATASET_SCHEMA_VERSION } from "./data/schema";
export type { LookupRequest, LookupResult } from "./domain/types";
export type {
  AuthAdapter,
  HoldoverDatasetStore,
  TimerPersistence,
  WeatherService,
} from "./adapters/contracts";
export { HoldoverAdvisoryModule } from "./ui/HoldoverAdvisoryModule";
