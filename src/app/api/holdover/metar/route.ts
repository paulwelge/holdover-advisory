import { proposeLighting } from "@/features/holdover-advisory/domain/day-night";
import { normalizeIcao, suggestFromMetar } from "@/features/holdover-advisory/domain/metar";

const METAR_ENDPOINT = "https://aviationweather.gov/api/data/metar";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const icao = normalizeIcao(url.searchParams.get("icao") ?? "");
  if (!icao) {
    return Response.json(
      { error: "Enter a four-letter ICAO airport identifier." },
      { status: 400 },
    );
  }

  const upstream = new URL(METAR_ENDPOINT);
  upstream.searchParams.set("ids", icao);
  upstream.searchParams.set("format", "json");

  let response: Response | null = null;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      response = await fetch(upstream, {
        method: "GET",
        headers: {
          Accept: "application/json",
          "User-Agent": "ThriveHoldoverAdvisory/development",
        },
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
      });
      if (response.ok) break;
    } catch {
      response = null;
    }
  }

  if (!response) {
    return Response.json(
      {
        error:
          "The weather service could not be reached. Enter the weather manually.",
      },
      { status: 502 },
    );
  }

  if (!response.ok) {
    return Response.json(
      { error: "The weather service did not return a METAR. Enter the weather manually." },
      { status: 502 },
    );
  }

  const payload = (await response.json()) as Array<{
    icaoId?: string;
    rawOb?: string;
    reportTime?: string;
    temp?: number | null;
    visib?: unknown;
    wxString?: string | null;
    name?: string | null;
    lat?: number | null;
    lon?: number | null;
  }>;

  const observation = Array.isArray(payload) ? payload[0] : null;
  const suggestion = observation ? suggestFromMetar(observation) : null;
  if (
    suggestion &&
    observation &&
    typeof observation.lat === "number" &&
    typeof observation.lon === "number" &&
    suggestion.observedAtUtc
  ) {
    suggestion.lighting = proposeLighting(
      observation.lat,
      observation.lon,
      suggestion.observedAtUtc,
    );
  }
  if (!suggestion) {
    return Response.json(
      { error: `No METAR was returned for ${icao}. Enter the weather manually.` },
      { status: 404 },
    );
  }

  return Response.json(suggestion);
}
