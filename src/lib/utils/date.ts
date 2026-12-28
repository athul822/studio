const IST_TIME_ZONE = "Asia/Kolkata";

/**
 * Formats a Date as YYYY-MM-DD using the local calendar date.
 */
export function formatLocalDate(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Formats a Date as YYYY-MM using the local calendar month.
 */
export function formatLocalMonth(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

/**
 * Parses a YYYY-MM-DD calendar date string into a local Date without UTC shift.
 */
export function parseLocalDate(dateStr: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(dateStr.trim());
  if (!match) {
    return new Date(dateStr);
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  return new Date(year, month - 1, day);
}

/**
 * Returns [startDate, endDate) in YYYY-MM-DD for a YYYY-MM month string.
 */
export function getMonthDateRange(monthYear: string): { startDate: string; endDate: string } {
  const [yearStr, monthStr] = monthYear.split("-");
  const year = Number(yearStr);
  const month = Number(monthStr);
  const startDate = `${yearStr}-${monthStr.padStart(2, "0")}-01`;
  const nextYear = month === 12 ? year + 1 : year;
  const nextMonth = month === 12 ? 1 : month + 1;
  const endDate = `${nextYear}-${String(nextMonth).padStart(2, "0")}-01`;
  return { startDate, endDate };
}

/**
 * Formats a Date or epoch ms as YYYY-MM-DD in the given IANA timezone (defaults to Asia/Kolkata).
 */
export function formatDateInTimeZone(
  input: Date | number = new Date(),
  timeZone: string = IST_TIME_ZONE
): string {
  const date = typeof input === "number" ? new Date(input) : input;
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const year = parts.find((p) => p.type === "year")?.value;
  const month = parts.find((p) => p.type === "month")?.value;
  const day = parts.find((p) => p.type === "day")?.value;
  return `${year}-${month}-${day}`;
}

/**
 * Returns start-of-yesterday and end-of-today epoch milliseconds in Asia/Kolkata.
 */
export function getISTSyncRange(now: Date = new Date()): {
  startTimeMillis: number;
  endTimeMillis: number;
} {
  const todayIST = formatDateInTimeZone(now, IST_TIME_ZONE);
  const todayEndMs = Date.parse(`${todayIST}T23:59:59.999+05:30`);
  const todayStartMs = Date.parse(`${todayIST}T00:00:00.000+05:30`);
  const yesterdayStartMs = todayStartMs - 24 * 60 * 60 * 1000;
  return {
    startTimeMillis: yesterdayStartMs,
    endTimeMillis: todayEndMs,
  };
}
