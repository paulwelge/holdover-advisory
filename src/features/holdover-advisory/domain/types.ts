export type FluidType = "I" | "IV";

export type SurfaceMaterial = "aluminum" | "composite";

export type TypeIvConcentration = "100/0" | "75/25" | "50/50";

export type Lighting = "day" | "night";

export type FlapSlatConfiguration =
  | "retracted_until_near_departure"
  | "deployed_prior_to_anti_icing";

export type PrecipitationKind =
  | "active_frost"
  | "freezing_fog"
  | "freezing_mist"
  | "ice_crystals"
  | "snow"
  | "snow_grains"
  | "snow_pellets"
  | "snow_mixed_with_freezing_fog"
  | "freezing_drizzle"
  | "freezing_rain"
  | "snow_mixed_with_rain_or_drizzle"
  | "rain_on_cold_soaked_wing"
  | "ice_pellets"
  | "small_hail"
  | "hail";

export type Intensity = "very_light" | "light" | "moderate" | "heavy";

export type ColumnKey =
  | "active_frost"
  | "freezing_fog"
  | "snow_mixed_with_freezing_fog"
  | "very_light_snow"
  | "light_snow"
  | "moderate_snow"
  | "snow_combined"
  | "freezing_drizzle"
  | "light_freezing_rain"
  | "moderate_snow_mixed_with_rain"
  | "rain_on_cold_soaked_wing"
  | "other";

export type DatasetVerificationStatus =
  | "unverified_placeholder"
  | "test_fixture"
  | "verified";

export type LookupStatus =
  | "incomplete"
  | "company_prohibited"
  | "no_holdover_guidelines"
  | "fluid_limitation"
  | "dataset_not_verified"
  | "cell_missing"
  | "matched";

export interface WeatherObservation {
  source: "metar" | "manual";
  airportIcao: string;
  observedAtUtc: string | null;
  rawMetar: string | null;
  oatC: number | null;
  visibilitySm: number | null;
  precipitation: PrecipitationKind | null;
  intensity: Intensity | null;
  lighting: Lighting | null;
  freezingDrizzlePositivelyIdentified: boolean | null;
  snowMixedIntensity: "very_light_or_light" | "moderate" | null;
  mixedPrecipIsLightRainOrDrizzle: boolean | null;
}

export interface FluidSelection {
  fluidType: FluidType | null;
  manufacturer: string;
  product: string;
  productPositivelyIdentified: boolean | null;
  typeIvConcentration: TypeIvConcentration | null;
  typeIMixture: string;
  typeIFreezePointC: number | null;
  surfaceMaterial: SurfaceMaterial | null;
}

export interface LookupRequest {
  weather: WeatherObservation;
  fluid: FluidSelection;
  flapSlatConfiguration: FlapSlatConfiguration | null;
  applicationStartUtc: string | null;
}

export interface CompanyFinding {
  id: string;
  severity: "prohibited" | "caution";
  title: string;
  detail: string;
  manualReference: string;
}

export interface HoldoverBounds {
  lowerMinutes: number;
  upperMinutes: number;
  display: string;
}

export interface ChartReference {
  status: "chart_not_supplied" | "chart_available";
  assetPath: string | null;
  pageLabel: string;
  cellRowKey: string | null;
  cellColumnKey: string | null;
}

export interface Traceability {
  publicationTitle: string;
  season: string;
  revision: string;
  issueDate: string;
  tableNumber: string;
  tableTitle: string;
  sourcePage: string;
  footnotes: string[];
  cautions: string[];
  limitations: string[];
  chart: ChartReference;
}

export interface LookupResult {
  status: LookupStatus;
  developmentOnly: true;
  operationalUseAuthorized: false;
  summary: string;
  companyFindings: CompanyFinding[];
  missingInputs: string[];
  selectedTableNumber: string | null;
  columnKey: ColumnKey | null;
  holdover: HoldoverBounds | null;
  traceability: Traceability | null;
  allowanceTimesPresented: false;
  pretakeoffContaminationCheckRequired: true;
}
