import type { Intensity, PrecipitationKind } from "./types";

export interface MetarSuggestion {
  airportIcao: string;
  airportName: string | null;
  latitude: number | null;
  longitude: number | null;
  rawMetar: string;
  observedAtUtc: string | null;
  oatC: number | null;
  visibilitySm: number | null;
  precipitation: PrecipitationKind | null;
  intensity: Intensity | null;
  lighting: "day" | "night" | null;
  weatherCodes: string[];
  notes: string[];
}

const ICAO_PATTERN = /^[A-Z]{4}$/;

export function normalizeIcao(value: string): string | null {
  const icao = value.trim().toUpperCase();
  return ICAO_PATTERN.test(icao) ? icao : null;
}

export function parseVisibilitySm(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (trimmed.endsWith("+")) {
    const numeric = Number(trimmed.slice(0, -1));
    return Number.isFinite(numeric) ? numeric : null;
  }
  if (trimmed.includes("/")) {
    const parts = trimmed.split(" ");
    let total = 0;
    for (const part of parts) {
      if (part.includes("/")) {
        const [num, den] = part.split("/").map(Number);
        if (!den) return null;
        total += num / den;
      } else {
        const whole = Number(part);
        if (!Number.isFinite(whole)) return null;
        total += whole;
      }
    }
    return total;
  }
  const numeric = Number(trimmed);
  return Number.isFinite(numeric) ? numeric : null;
}

export function suggestFromMetar(input: {
  icaoId?: string;
  rawOb?: string;
  reportTime?: string;
  temp?: number | null;
  visib?: unknown;
  wxString?: string | null;
  name?: string | null;
  lat?: number | null;
  lon?: number | null;
  lighting?: "day" | "night" | null;
}): MetarSuggestion | null {
  const airportIcao = normalizeIcao(input.icaoId ?? "");
  if (!airportIcao || !input.rawOb) return null;

  const weatherCodes = weatherCodesFromReport(input.wxString, input.rawOb);
  const suggestion = suggestPrecipitation(weatherCodes, input.temp ?? null);

  return {
    airportIcao,
    airportName: input.name ?? null,
    latitude: typeof input.lat === "number" ? input.lat : null,
    longitude: typeof input.lon === "number" ? input.lon : null,
    rawMetar: input.rawOb,
    observedAtUtc: observedAtFromMetar(input.rawOb, input.reportTime ?? null),
    oatC: typeof input.temp === "number" ? input.temp : null,
    visibilitySm: parseVisibilitySm(input.visib),
    precipitation: suggestion.precipitation,
    intensity: suggestion.intensity,
    lighting: input.lighting ?? null,
    weatherCodes,
    notes: [
      "METAR values are suggestions only. The crew must confirm the proposed conditions before lookup.",
      "METAR snowfall intensity is not used by itself. Holdover snowfall intensity is established from prevailing visibility using FAA Table 57 after that table is verified.",
      "Runway visual range is not used for holdover visibility.",
      ...suggestion.notes,
    ],
  };
}

export function observedAtFromMetar(rawOb: string, reportTime: string | null): string | null {
  const match = rawOb.match(/\b(\d{2})(\d{2})(\d{2})Z\b/);
  if (!match) return reportTime;
  const anchor = reportTime ? new Date(reportTime) : new Date();
  if (Number.isNaN(anchor.getTime())) return reportTime;
  const observed = new Date(
    Date.UTC(
      anchor.getUTCFullYear(),
      anchor.getUTCMonth(),
      Number(match[1]),
      Number(match[2]),
      Number(match[3]),
    ),
  );
  if (observed.getTime() - anchor.getTime() > 2 * 24 * 60 * 60 * 1000) {
    observed.setUTCMonth(observed.getUTCMonth() - 1);
  }
  return observed.toISOString();
}

export function weatherCodesFromReport(wxString: string | null | undefined, rawOb: string): string[] {
  const fromField = (wxString ?? "")
    .split(/\s+/)
    .map((code) => code.trim())
    .filter(Boolean);
  if (fromField.length > 0) return fromField;

  const body = rawOb.split(/\sRMK\s/)[0] ?? rawOb;
  return body
    .split(/\s+/)
    .map((token) => token.trim())
    .filter((token) =>
      /^(?:\+|-|VC)?(?:MI|PR|BC|DR|BL|SH|TS|FZ)?(?:DZ|RA|SN|SG|IC|PL|GR|GS|UP|BR|FG|FU|VA|DU|SA|HZ|PY|PO|SQ|FC|SS|DS)+$/.test(
        token,
      ),
    );
}

function suggestPrecipitation(
  codes: string[],
  oatC: number | null,
): {
  precipitation: PrecipitationKind | null;
  intensity: Intensity | null;
  notes: string[];
} {
  const notes: string[] = [];
  const joined = codes.join(" ");

  const intensityFrom = (code: string): Intensity | null => {
    if (code.startsWith("+")) return "heavy";
    if (code.startsWith("-")) return "light";
    if (/^[A-Z]/.test(code)) return "moderate";
    return null;
  };

  const find = (token: string) => codes.find((code) => code.includes(token));

  if (find("PL")) {
    return { precipitation: "ice_pellets", intensity: intensityFrom(find("PL") ?? ""), notes };
  }
  if (find("GR")) {
    return { precipitation: "hail", intensity: intensityFrom(find("GR") ?? ""), notes };
  }
  if (find("GS")) {
    notes.push("Snow pellets and small hail are not distinguished by this report. Select the observed condition.");
    return { precipitation: null, intensity: null, notes };
  }
  if (find("FZRA")) {
    const code = find("FZRA") ?? "";
    return { precipitation: "freezing_rain", intensity: intensityFrom(code), notes };
  }
  if (find("FZDZ")) {
    notes.push("Confirm whether freezing drizzle is positively identified.");
    return { precipitation: "freezing_drizzle", intensity: intensityFrom(find("FZDZ") ?? ""), notes };
  }
  if (find("FZFG") || (find("FG") && oatC !== null && oatC <= 0)) {
    notes.push("Freezing fog is confirmed by the crew. METAR FG at or below 0 °C is only a suggestion.");
    return { precipitation: "freezing_fog", intensity: null, notes };
  }
  if (find("SN") && (find("RA") || find("DZ"))) {
    return {
      precipitation: "snow_mixed_with_rain_or_drizzle",
      intensity: intensityFrom(find("SN") ?? ""),
      notes: ["Confirm whether the mixed rain or drizzle is light."],
    };
  }
  if (find("SN")) {
    notes.push("Confirm snow, snow grains, or snow pellets. Intensity for holdover use is not taken from the METAR code.");
    return { precipitation: "snow", intensity: null, notes };
  }
  if (find("SG")) {
    return { precipitation: "snow_grains", intensity: null, notes };
  }
  if (find("IC")) {
    return { precipitation: "ice_crystals", intensity: null, notes };
  }
  if (joined.includes("BR") && oatC !== null && oatC <= 0) {
    notes.push("Freezing mist is never reported by METAR. Confirm by observation.");
  }

  return { precipitation: null, intensity: null, notes };
}
