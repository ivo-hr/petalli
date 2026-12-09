import { describe, expect, it } from 'vitest';
import { fromDayNumber } from '../../domain/dates';
import { daysInMonth, monthsBetween, monthsLabel, rowDates, shiftMonth, startOfWeek, weekRows, weekdayOrder } from './month';

describe('continuous calendar helpers', () => {
  it('finds the start of the week for Monday and Sunday starts', () => {
    // 1 Nov 2026 is a Sunday.
    expect(startOfWeek('2026-11-01', 1)).toBe('2026-10-26');
    expect(startOfWeek('2026-11-01', 0)).toBe('2026-11-01');
    expect(startOfWeek('2026-11-04', 0)).toBe('2026-11-01');
  });

  it('lays out whole, contiguous weeks across months', () => {
    const { first, count } = weekRows('2026-10-30', '2026-11-10', 1);
    expect(fromDayNumber(first)).toBe('2026-10-26');
    expect(count).toBe(3);
    // The row with the end of October runs straight into November: no blanks.
    expect(rowDates(first)).toEqual([
      '2026-10-26', '2026-10-27', '2026-10-28', '2026-10-29', '2026-10-30', '2026-10-31', '2026-11-01',
    ]);
  });

  it('names the months in view', () => {
    expect(monthsBetween('2026-10-26', '2026-12-06')).toEqual([
      { year: 2026, month: 10 },
      { year: 2026, month: 11 },
      { year: 2026, month: 12 },
    ]);
    expect(monthsLabel([{ year: 2027, month: 1 }], 'en-GB')).toBe('January 2027');
    expect(monthsLabel([{ year: 2027, month: 1 }, { year: 2027, month: 2 }], 'en-GB')).toBe('Jan / Feb 2027');
    expect(monthsLabel([{ year: 2026, month: 12 }, { year: 2027, month: 1 }], 'en-GB')).toBe('Dec 2026 / Jan 2027');
    expect(monthsLabel([{ year: 2027, month: 1 }], 'es-ES')).toMatch(/^Enero/);
  });

  it('handles leap years and month shifts', () => {
    expect(daysInMonth({ year: 2028, month: 2 })).toBe(29);
    expect(shiftMonth({ year: 2026, month: 12 }, 1)).toEqual({ year: 2027, month: 1 });
    expect(shiftMonth({ year: 2026, month: 1 }, -1)).toEqual({ year: 2025, month: 12 });
  });

  it('orders weekdays', () => {
    expect(weekdayOrder(1)).toEqual([1, 2, 3, 4, 5, 6, 0]);
  });
});
