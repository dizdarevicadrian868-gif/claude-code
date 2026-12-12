import { CUP } from "@/config/cup";

/**
 * Time-zone-aware calendar helpers for the cup. Days are calendar dates ("YYYY-MM-DD") in
 * the cup's time zone; instants are UTC Dates. A day is never "+24 hours": the Sunday when
 * summer time ends has 25 hours and the one when it starts has 23.
 */

const fmt = new Map<string, Intl.DateTimeFormat>();
function parts(instant: Date, tz: string) {
  let f = fmt.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat("en-CA", {
      timeZone: tz,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    });
    fmt.set(tz, f);
  }
  const o: Record<string, number> = {};
  for (const p of f.formatToParts(instant)) if (p.type !== "literal") o[p.type] = Number(p.value);
  return o as { year: number; month: number; day: number; hour: number; minute: number; second: number };
}

/** The offset of the zone from UTC at that instant, in ms (Oslo: +1 h in winter, +2 h in summer). */
function offsetMs(instant: Date, tz: string) {
  const p = parts(instant, tz);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return asUtc - Math.floor(instant.getTime() / 1000) * 1000;
}

/** The calendar date of an instant in the zone. */
export function localDate(instant: Date, tz: string = CUP.timeZone): string {
  const p = parts(instant, tz);
  return `${p.year}-${String(p.month).padStart(2, "0")}-${String(p.day).padStart(2, "0")}`;
}

/** Calendar arithmetic on a "YYYY-MM-DD" date. */
export function addDays(date: string, n: number): string {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

/** 0 = Monday … 6 = Sunday. */
export function weekday(date: string): number {
  const [y, m, d] = date.split("-").map(Number);
  return (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7;
}

/** The instant the given date starts (00:00) in the zone. */
export function startOfDay(date: string, tz: string = CUP.timeZone): Date {
  const [y, m, d] = date.split("-").map(Number);
  const guess = Date.UTC(y, m - 1, d);
  let t = guess - offsetMs(new Date(guess), tz);
  // Correct once more in case the offset differs at the real instant (DST days).
  t = guess - offsetMs(new Date(t), tz);
  return new Date(t);
}

/** The Monday of the cup week that contains this instant. */
export function weekStartOf(now: Date, tz: string = CUP.timeZone): string {
  const today = localDate(now, tz);
  return addDays(today, -weekday(today));
}

/** ISO-8601 week number of a date, for "Champion of week N". */
export function isoWeek(date: string): number {
  const [y, m, d] = date.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d));
  const day = (t.getUTCDay() + 6) % 7;
  t.setUTCDate(t.getUTCDate() - day + 3); // the Thursday of this week decides the year
  const firstThursday = new Date(Date.UTC(t.getUTCFullYear(), 0, 4));
  return 1 + Math.round(((t.getTime() - firstThursday.getTime()) / 86_400_000 - 3 + ((firstThursday.getUTCDay() + 6) % 7)) / 7);
}
