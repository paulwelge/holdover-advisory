import type { CompanyFinding, WeatherObservation } from "./types";

const MANUAL = "Thrive Aviation Winter Operations Manual, Revision 2";

export function evaluateCompanyRestrictions(
  weather: WeatherObservation,
): CompanyFinding[] {
  const findings: CompanyFinding[] = [];
  const precipitation = weather.precipitation;
  const intensity = weather.intensity;

  if (!precipitation) return findings;

  if (
    (precipitation === "snow" ||
      precipitation === "snow_grains" ||
      precipitation === "snow_pellets") &&
    intensity === "heavy"
  ) {
    findings.push({
      id: "heavy-snow",
      severity: "prohibited",
      title: "Takeoff in heavy snow is prohibited",
      detail:
        "Thrive company procedures prohibit takeoff in heavy snow. A holdover time, if one were published, would not authorize departure.",
      manualReference: MANUAL,
    });
  }

  if (precipitation === "ice_pellets" || precipitation === "small_hail") {
    findings.push({
      id: "ice-pellets-or-small-hail",
      severity: "prohibited",
      title: "Departure in ice pellets or small hail is prohibited",
      detail:
        "Thrive company procedures prohibit departure in ice pellets or small hail. FAA allowance times are not an authorized alternative.",
      manualReference: MANUAL,
    });
  }

  if (precipitation === "hail") {
    findings.push({
      id: "hail",
      severity: "prohibited",
      title: "Takeoff in hail is prohibited",
      detail:
        "Thrive company procedures prohibit takeoff in hail. This advisory does not authorize departure.",
      manualReference: MANUAL,
    });
  }

  if (
    precipitation === "freezing_rain" &&
    (intensity === "moderate" || intensity === "heavy")
  ) {
    findings.push({
      id: "moderate-or-heavy-freezing-rain",
      severity: "prohibited",
      title: "Takeoff in moderate or heavy freezing rain is prohibited",
      detail:
        "Thrive company procedures prohibit takeoff in moderate or heavy freezing rain.",
      manualReference: MANUAL,
    });
  }

  if (precipitation === "ice_pellets" && intensity === "heavy") {
    findings.push({
      id: "heavy-ice-pellets",
      severity: "prohibited",
      title: "Takeoff in heavy ice pellets is prohibited",
      detail:
        "Thrive company procedures prohibit takeoff in heavy ice pellets.",
      manualReference: MANUAL,
    });
  }

  if (precipitation === "freezing_drizzle" || precipitation === "freezing_fog" || precipitation === "freezing_mist") {
    findings.push({
      id: "freezing-drizzle-or-fog",
      severity: "caution",
      title: "Avoid departure in freezing drizzle or freezing fog",
      detail:
        "Crews should avoid departure in freezing drizzle or freezing fog. If departing, the prescribed exterior tactile inspection is required. The pretakeoff contamination check remains required.",
      manualReference: MANUAL,
    });
  }

  return findings;
}

export function hasProhibition(findings: CompanyFinding[]): boolean {
  return findings.some((finding) => finding.severity === "prohibited");
}
