import type { LookupRequest } from "./types";

export function weatherFingerprint(request: LookupRequest): string {
  const weather = request.weather;
  return JSON.stringify({
    airportIcao: weather.airportIcao.trim().toUpperCase(),
    oatC: weather.oatC === null ? null : Number(weather.oatC),
    visibilitySm: weather.visibilitySm === null ? null : Number(weather.visibilitySm),
    precipitation: weather.precipitation,
    intensity: weather.intensity,
    lighting: weather.lighting,
    freezingDrizzlePositivelyIdentified: weather.freezingDrizzlePositivelyIdentified,
    snowMixedIntensity: weather.snowMixedIntensity,
    mixedPrecipIsLightRainOrDrizzle: weather.mixedPrecipIsLightRainOrDrizzle,
    rawMetar: weather.rawMetar,
  });
}

export function weatherRequiresReassessment(
  previousFingerprint: string | null,
  currentFingerprint: string,
  timerRunning: boolean,
): boolean {
  if (!timerRunning || !previousFingerprint) return false;
  return previousFingerprint !== currentFingerprint;
}
