/**
 * Menghitung periode minggu ISO-8601 dalam zona waktu WIB (UTC+7), format YYYY-Www.
 */
export function getCurrentWibWeeklyPeriod(referenceDate: Date = new Date()): string {
  const wibOffsetMs = 7 * 60 * 60 * 1000;
  const wibDate = new Date(referenceDate.getTime() + wibOffsetMs);

  const target = new Date(Date.UTC(wibDate.getUTCFullYear(), wibDate.getUTCMonth(), wibDate.getUTCDate()));
  const dayNr = (target.getUTCDay() + 6) % 7;
  target.setUTCDate(target.getUTCDate() - dayNr + 3);
  const firstThursday = target.valueOf();
  target.setUTCMonth(0, 1);
  if (target.getUTCDay() !== 4) {
    target.setUTCMonth(0, 1 + ((4 - target.getUTCDay() + 7) % 7));
  }
  const weekNumber = 1 + Math.ceil((firstThursday - target.valueOf()) / 604800000);
  const isoYear = new Date(firstThursday).getUTCFullYear();
  return `${isoYear}-W${String(weekNumber).padStart(2, '0')}`;
}
