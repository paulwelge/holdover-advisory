import type { HoldoverDataset } from "../data/schema";
import type { Intensity, Lighting, LookupRequest } from "./types";

const TABLE_57_PRECIPITATION = new Set([
  "snow",
  "snow_grains",
  "snow_pellets",
  "snow_mixed_with_freezing_fog",
  "snow_mixed_with_rain_or_drizzle",
]);

export function precipitationUsesTable57(precipitation: LookupRequest["weather"]["precipitation"]): boolean {
  return precipitation !== null && TABLE_57_PRECIPITATION.has(precipitation);
}

export function deriveSnowfallIntensity(
  table: HoldoverDataset["snowfallIntensityTable"],
  visibilitySm: number | null,
  oatC: number | null,
  lighting: Lighting | null,
): Intensity | null {
  if (!table || visibilitySm === null || oatC === null || !lighting) return null;
  const row = table.rows.find((item) => {
    const aboveMin =
      item.visibilitySmMinExclusive === null || visibilitySm > item.visibilitySmMinExclusive;
    const withinMax =
      item.visibilitySmMaxInclusive === null || visibilitySm <= item.visibilitySmMaxInclusive;
    return aboveMin && withinMax;
  });
  if (!row) return null;
  const cold = oatC <= -1;
  if (lighting === "day") return cold ? row.dayAtOrBelowMinus1C : row.dayAboveMinus1C;
  return cold ? row.nightAtOrBelowMinus1C : row.nightAboveMinus1C;
}

export function applyVerifiedSnowfallIntensity(
  request: LookupRequest,
  dataset: HoldoverDataset,
): LookupRequest {
  if (!precipitationUsesTable57(request.weather.precipitation)) return request;

  const derived = deriveSnowfallIntensity(
    dataset.snowfallIntensityTable,
    request.weather.visibilitySm,
    request.weather.oatC,
    request.weather.lighting,
  );

  const snowMixedIntensity =
    request.weather.precipitation === "snow_mixed_with_rain_or_drizzle"
      ? derived === "moderate"
        ? "moderate"
        : derived === "very_light" || derived === "light"
          ? "very_light_or_light"
          : request.weather.snowMixedIntensity
      : request.weather.snowMixedIntensity;

  return {
    ...request,
    weather: {
      ...request.weather,
      intensity: derived,
      snowMixedIntensity:
        derived === "heavy" ? request.weather.snowMixedIntensity : snowMixedIntensity,
    },
  };
}
