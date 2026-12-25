import type { Lighting } from "./types";

/**
 * Proposed day/night for crew confirmation.
 * Night follows 14 CFR 1.1: the time between the end of evening civil twilight
 * and the beginning of morning civil twilight, when the sun is more than 6 degrees
 * below the horizon. The FAA holdover tables use Day and Night columns and do not
 * print a separate cutoff. The crew confirms or corrects the proposal.
 */
export function proposeLighting(
  latitude: number,
  longitude: number,
  atUtc: string,
): Lighting | null {
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  const when = new Date(atUtc);
  if (Number.isNaN(when.getTime())) return null;
  const altitude = solarAltitudeDegrees(latitude, longitude, when);
  if (altitude === null) return null;
  return altitude < -6 ? "night" : "day";
}

function solarAltitudeDegrees(latitude: number, longitude: number, when: Date): number | null {
  const rad = Math.PI / 180;
  const julian = when.getTime() / 86400000 + 2440587.5;
  const n = julian - 2451545.0;
  const meanLongitude = modulo(280.46 + 0.9856474 * n, 360);
  const meanAnomaly = modulo(357.528 + 0.9856003 * n, 360);
  const eclipticLongitude =
    meanLongitude + 1.915 * Math.sin(meanAnomaly * rad) + 0.02 * Math.sin(2 * meanAnomaly * rad);
  const obliquity = 23.439 - 0.0000004 * n;
  const rightAscension =
    Math.atan2(
      Math.cos(obliquity * rad) * Math.sin(eclipticLongitude * rad),
      Math.cos(eclipticLongitude * rad),
    ) / rad;
  const declination =
    Math.asin(Math.sin(obliquity * rad) * Math.sin(eclipticLongitude * rad)) / rad;
  const gmst = modulo(18.697374558 + 24.06570982441908 * n, 24);
  const localSidereal = modulo(gmst + longitude / 15, 24);
  let hourAngle = localSidereal * 15 - rightAscension;
  hourAngle = modulo(hourAngle + 180, 360) - 180;
  const sinAltitude =
    Math.sin(latitude * rad) * Math.sin(declination * rad) +
    Math.cos(latitude * rad) * Math.cos(declination * rad) * Math.cos(hourAngle * rad);
  if (sinAltitude < -1 || sinAltitude > 1) return null;
  return Math.asin(sinAltitude) / rad;
}

function modulo(value: number, base: number): number {
  return ((value % base) + base) % base;
}
