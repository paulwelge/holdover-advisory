export interface TimerSnapshot {
  applicationStartUtc: string;
  nowUtc: string;
  elapsedSeconds: number;
  lowerBoundaryUtc: string | null;
  upperBoundaryUtc: string | null;
  remainingToLowerSeconds: number | null;
  remainingToUpperSeconds: number | null;
  holdoverAvailable: boolean;
}

export function parseUtc(value: string): Date | null {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date;
}

export function formatUtc(date: Date): string {
  return date.toISOString().replace(".000Z", "Z");
}

export function addMinutes(start: Date, minutes: number): Date {
  return new Date(start.getTime() + minutes * 60_000);
}

export function computeTimer(input: {
  applicationStartUtc: string;
  nowUtc: string;
  lowerMinutes: number | null;
  upperMinutes: number | null;
}): TimerSnapshot | null {
  const start = parseUtc(input.applicationStartUtc);
  const now = parseUtc(input.nowUtc);
  if (!start || !now) return null;

  const elapsedSeconds = Math.floor((now.getTime() - start.getTime()) / 1000);
  const holdoverAvailable =
    input.lowerMinutes !== null && input.upperMinutes !== null;

  const lowerBoundary = holdoverAvailable
    ? addMinutes(start, input.lowerMinutes as number)
    : null;
  const upperBoundary = holdoverAvailable
    ? addMinutes(start, input.upperMinutes as number)
    : null;

  return {
    applicationStartUtc: formatUtc(start),
    nowUtc: formatUtc(now),
    elapsedSeconds,
    lowerBoundaryUtc: lowerBoundary ? formatUtc(lowerBoundary) : null,
    upperBoundaryUtc: upperBoundary ? formatUtc(upperBoundary) : null,
    remainingToLowerSeconds: lowerBoundary
      ? Math.floor((lowerBoundary.getTime() - now.getTime()) / 1000)
      : null,
    remainingToUpperSeconds: upperBoundary
      ? Math.floor((upperBoundary.getTime() - now.getTime()) / 1000)
      : null,
    holdoverAvailable,
  };
}

export function formatDuration(totalSeconds: number): string {
  const sign = totalSeconds < 0 ? "-" : "";
  const absolute = Math.abs(totalSeconds);
  const hours = Math.floor(absolute / 3600);
  const minutes = Math.floor((absolute % 3600) / 60);
  const seconds = absolute % 60;
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${sign}${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
}

/**
 * The holdover clock is continuous. Intermittent precipitation does not
 * pause, stop, or restart the timer.
 */
export function timerRunsContinuously(): true {
  return true;
}
