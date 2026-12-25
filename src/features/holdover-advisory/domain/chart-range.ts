export interface ChartHoldoverRange {
  publishedText: string;
  lowerMinutes: number;
  upperMinutes: number;
  display: string;
}

const RANGE_PATTERN = /^(\d+):(\d\d)(?:\s*-\s*(\d+):(\d\d))?$/;

export function parsePublishedHoldover(publishedText: string): ChartHoldoverRange | null {
  const match = publishedText.trim().match(RANGE_PATTERN);
  if (!match) return null;

  const lowerMinutes = Number(match[1]) * 60 + Number(match[2]);
  const upperMinutes = match[3] ? Number(match[3]) * 60 + Number(match[4]) : lowerMinutes;
  if (upperMinutes < lowerMinutes) return null;

  const display =
    lowerMinutes === upperMinutes
      ? formatClock(lowerMinutes)
      : `${formatClock(lowerMinutes)} – ${formatClock(upperMinutes)}`;

  return {
    publishedText: publishedText.trim(),
    lowerMinutes,
    upperMinutes,
    display,
  };
}

function formatClock(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${hours}:${String(minutes).padStart(2, "0")}`;
}
