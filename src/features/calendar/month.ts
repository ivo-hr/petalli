import { addDays, fromDayNumber, toDayNumber, weekday, type IsoDate } from '../../domain/dates';
import type { WeekStartDay } from '../../domain/weekStart';

export interface YearMonth {
  year: number;
  /** 1–12 */
  month: number;
}

export function yearMonthOf(date: IsoDate): YearMonth {
  return { year: Number(date.slice(0, 4)), month: Number(date.slice(5, 7)) };
}

export function shiftMonth({ year, month }: YearMonth, delta: number): YearMonth {
  const idx = year * 12 + (month - 1) + delta;
  return { year: Math.floor(idx / 12), month: (idx % 12) + 1 };
}

export function firstOfMonth({ year, month }: YearMonth): IsoDate {
  return `${year}-${String(month).padStart(2, '0')}-01`;
}

export function daysInMonth({ year, month }: YearMonth): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** The first day of the week (in display order) that contains `date`. */
export function startOfWeek(date: IsoDate, weekStart: WeekStartDay): IsoDate {
  return addDays(date, -((weekday(date) - weekStart + 7) % 7));
}

/**
 * The continuous calendar: whole weeks from the week holding `from` to the
 * week holding `to`, as day numbers of each row's first day.
 */
export function weekRows(from: IsoDate, to: IsoDate, weekStart: WeekStartDay): { first: number; count: number } {
  const first = toDayNumber(startOfWeek(from, weekStart));
  const last = toDayNumber(startOfWeek(to, weekStart));
  return { first, count: (last - first) / 7 + 1 };
}

/** The seven dates of the row starting on day number `rowStart`. */
export function rowDates(rowStart: number): IsoDate[] {
  return Array.from({ length: 7 }, (_, i) => fromDayNumber(rowStart + i));
}

/** Months with at least one day between `from` and `to` (inclusive), in order. */
export function monthsBetween(from: IsoDate, to: IsoDate): YearMonth[] {
  const out: YearMonth[] = [];
  let ym = yearMonthOf(from);
  const end = yearMonthOf(to);
  while (ym.year * 12 + ym.month <= end.year * 12 + end.month) {
    out.push(ym);
    ym = shiftMonth(ym, 1);
  }
  return out;
}

const cap = (s: string) => s.charAt(0).toLocaleUpperCase() + s.slice(1);

/**
 * Header for the months in view: "January 2027" for one, "Jan / Feb 2027"
 * for several in the same year, "Dec 2026 / Jan 2027" across a new year.
 */
export function monthsLabel(months: YearMonth[], intlLocale: string): string {
  const date = (ym: YearMonth) => new Date(ym.year, ym.month - 1, 15);
  if (months.length <= 1) {
    const ym = months[0] ?? { year: 1970, month: 1 };
    return cap(new Intl.DateTimeFormat(intlLocale, { month: 'long', year: 'numeric' }).format(date(ym)));
  }
  const short = new Intl.DateTimeFormat(intlLocale, { month: 'short' });
  const sameYear = months.every((m) => m.year === months[0]!.year);
  if (sameYear) return `${months.map((m) => cap(short.format(date(m)))).join(' / ')} ${months[0]!.year}`;
  return months.map((m) => `${cap(short.format(date(m)))} ${m.year}`).join(' / ');
}

/** Weekday indexes (0 = Sunday) in display order. */
export function weekdayOrder(weekStart: WeekStartDay): number[] {
  return Array.from({ length: 7 }, (_, i) => (i + weekStart) % 7);
}
