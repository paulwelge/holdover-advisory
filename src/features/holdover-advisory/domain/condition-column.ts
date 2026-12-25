import type { ColumnKey, LookupRequest } from "./types";

export interface ColumnDecision {
  columnKey: ColumnKey | null;
  noGuidelinesReason: string | null;
  missingInputs: string[];
  mappingNotes: string[];
}

const SNOW_KINDS = new Set(["snow", "snow_grains", "snow_pellets"]);

export function decideColumn(request: LookupRequest): ColumnDecision {
  const weather = request.weather;
  const missingInputs: string[] = [];
  const mappingNotes: string[] = [];

  if (!weather.precipitation) {
    missingInputs.push("Precipitation type");
    return { columnKey: null, noGuidelinesReason: null, missingInputs, mappingNotes };
  }

  const precipitation = weather.precipitation;

  if (precipitation === "active_frost") {
    return {
      columnKey: "active_frost",
      noGuidelinesReason: null,
      missingInputs,
      mappingNotes: ["Active frost uses the active frost holdover table."],
    };
  }

  if (
    precipitation === "ice_pellets" ||
    precipitation === "small_hail" ||
    precipitation === "hail"
  ) {
    return {
      columnKey: "other",
      noGuidelinesReason:
        "FAA holdover tables place ice pellets, small hail, and hail in the Other column, where no holdover time guidelines exist.",
      missingInputs,
      mappingNotes,
    };
  }

  if (precipitation === "freezing_rain") {
    if (!weather.intensity) missingInputs.push("Freezing rain intensity");
    if (weather.intensity === "moderate" || weather.intensity === "heavy") {
      return {
        columnKey: "other",
        noGuidelinesReason:
          "Moderate and heavy freezing rain have no holdover time guidelines.",
        missingInputs,
        mappingNotes,
      };
    }
    if (weather.intensity === "light" || weather.intensity === "very_light") {
      return {
        columnKey: "light_freezing_rain",
        noGuidelinesReason: null,
        missingInputs,
        mappingNotes,
      };
    }
    return { columnKey: null, noGuidelinesReason: null, missingInputs, mappingNotes };
  }

  if (precipitation === "freezing_drizzle") {
    if (weather.freezingDrizzlePositivelyIdentified === false) {
      mappingNotes.push(
        "Freezing drizzle was not positively identified. The light freezing rain column is the mapped column.",
      );
      return {
        columnKey: "light_freezing_rain",
        noGuidelinesReason: null,
        missingInputs,
        mappingNotes,
      };
    }
    if (weather.freezingDrizzlePositivelyIdentified === null) {
      missingInputs.push("Whether freezing drizzle is positively identified");
    }
    return {
      columnKey: "freezing_drizzle",
      noGuidelinesReason: null,
      missingInputs,
      mappingNotes: [
        "The freezing drizzle column covers light, moderate, and heavy freezing drizzle when positively identified.",
      ],
    };
  }

  if (precipitation === "freezing_fog" || precipitation === "freezing_mist" || precipitation === "ice_crystals") {
    mappingNotes.push(
      "Freezing fog, freezing mist, and ice crystals map to the freezing fog column. Ice crystals mixed with freezing fog or freezing mist also use that column.",
    );
    return {
      columnKey: "freezing_fog",
      noGuidelinesReason: null,
      missingInputs,
      mappingNotes,
    };
  }

  if (precipitation === "snow_mixed_with_freezing_fog") {
    return {
      columnKey: "snow_mixed_with_freezing_fog",
      noGuidelinesReason: null,
      missingInputs: requireSnowVisibility(weather, missingInputs),
      mappingNotes: [
        "Snow mixed with freezing fog uses its own column. Snowfall intensity is established from prevailing visibility with FAA Table 57.",
      ],
    };
  }

  if (SNOW_KINDS.has(precipitation)) {
    const snowMissing = requireSnowVisibility(weather, missingInputs);
    if (!weather.intensity) snowMissing.push("FAA Table 57 snowfall intensity");
    if (weather.intensity === "heavy") {
      return {
        columnKey: "other",
        noGuidelinesReason:
          "No holdover time guidelines exist when snowfall intensity is heavy.",
        missingInputs: snowMissing,
        mappingNotes,
      };
    }
    if (weather.intensity === "very_light") {
      return { columnKey: "very_light_snow", noGuidelinesReason: null, missingInputs: snowMissing, mappingNotes };
    }
    if (weather.intensity === "light") {
      return { columnKey: "light_snow", noGuidelinesReason: null, missingInputs: snowMissing, mappingNotes };
    }
    if (weather.intensity === "moderate") {
      return { columnKey: "moderate_snow", noGuidelinesReason: null, missingInputs: snowMissing, mappingNotes };
    }
    return { columnKey: null, noGuidelinesReason: null, missingInputs: snowMissing, mappingNotes };
  }

  if (precipitation === "snow_mixed_with_rain_or_drizzle") {
    if (!weather.snowMixedIntensity) missingInputs.push("Snow mixed with rain intensity");
    if (weather.mixedPrecipIsLightRainOrDrizzle === null) {
      missingInputs.push("Whether the mixed rain or drizzle is light");
    }
    if (
      weather.snowMixedIntensity === "very_light_or_light" &&
      weather.mixedPrecipIsLightRainOrDrizzle === true
    ) {
      mappingNotes.push(
        "Very light or light snow mixed with light rain or drizzle maps to the light freezing rain column.",
      );
      return {
        columnKey: "light_freezing_rain",
        noGuidelinesReason: null,
        missingInputs,
        mappingNotes,
      };
    }
    if (weather.snowMixedIntensity === "moderate") {
      return {
        columnKey: "moderate_snow_mixed_with_rain",
        noGuidelinesReason: null,
        missingInputs,
        mappingNotes: [
          "Moderate snow mixed with rain uses the moderate snow mixed with rain column. No guidelines exist at 0 °C and below.",
        ],
      };
    }
    return { columnKey: null, noGuidelinesReason: null, missingInputs, mappingNotes };
  }

  if (precipitation === "rain_on_cold_soaked_wing") {
    return {
      columnKey: "rain_on_cold_soaked_wing",
      noGuidelinesReason: null,
      missingInputs,
      mappingNotes: [
        "Rain on a cold-soaked wing has no holdover time guidelines at 0 °C and below.",
      ],
    };
  }

  return { columnKey: null, noGuidelinesReason: null, missingInputs, mappingNotes };
}

function requireSnowVisibility(
  weather: LookupRequest["weather"],
  missingInputs: string[],
): string[] {
  const missing = [...missingInputs];
  if (weather.visibilitySm === null) missing.push("Prevailing visibility");
  if (!weather.lighting) missing.push("Day or night conditions");
  if (weather.oatC === null) missing.push("Outside air temperature");
  return missing;
}
