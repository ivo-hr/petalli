import { useLiveQuery } from 'dexie-react-hooks';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { addDays, compareIso, formatDate, fromDayNumber, toDayNumber, toLocalDate, type IsoDate } from '../../domain/dates';
import { pastCycleDays, type CalendarDay } from '../../domain/engine';
import { moodTint } from '../../domain/moodTint';
import type { PhaseKey, Preferences } from '../../domain/types';
import { repo } from '../../db/repositories';
import { resolveWeekStart } from '../../domain/weekStart';
import type { CycleData } from '../../hooks/data';
import { useI18n } from '../../i18n/i18n';
import { Legend } from '../../components/Legend';
import { GhostButton, GlassCard } from '../../components/ui';
import { DayOverlays, useDaySelection } from '../day/DayOverlays';
import { Flower, petalPaint } from '../flower/Flower';
import {
  daysInMonth,
  firstOfMonth,
  monthsBetween,
  monthsLabel,
  rowDates,
  shiftMonth,
  startOfWeek,
  weekRows,
  weekdayOrder,
  yearMonthOf,
  type YearMonth,
} from './month';
import { rangeDates, useGridGestures } from './useGridGestures';

interface Props {
  data: CycleData;
  prefs: Preferences;
  today: IsoDate;
}

/** Height of one week row (px); the window shows VISIBLE_ROWS of them. */
const ROW_H = 60;
const VISIBLE_ROWS = 6;
/** Rows rendered above and below the window. */
const BUFFER_ROWS = 12;
/** A month is named in the header once it has this many days in view. */
const HEADER_MIN_DAYS = 7;

export function CalendarScreen({ data, prefs, today }: Props) {
  const { t, intlLocale, locale } = useI18n();
  const selection = useDaySelection();
  const weekStart = resolveWeekStart(prefs.weekStart, locale);

  // The calendar runs continuously from two years before the earliest record to a year ahead.
  const earliest = useMemo(() => {
    let min = today;
    for (const l of data.input.logs) if (compareIso(l.date, min) < 0) min = l.date;
    for (const e of data.input.events) if (compareIso(e.date, min) < 0) min = e.date;
    return min;
  }, [data.input.logs, data.input.events, today]);
  const { first, count } = useMemo(() => {
    const from = firstOfMonth(shiftMonth(yearMonthOf(earliest), -24));
    const lastYm = shiftMonth(yearMonthOf(today), 12);
    const to = `${firstOfMonth(lastYm).slice(0, 8)}${String(daysInMonth(lastYm)).padStart(2, '0')}`;
    return weekRows(from, to, weekStart);
  }, [earliest, today, weekStart]);
  const rowOf = useCallback(
    (date: IsoDate) => (toDayNumber(startOfWeek(date, weekStart)) - first) / 7,
    [first, weekStart],
  );
  const maxTop = Math.max(0, count - VISIBLE_ROWS);
  const clampRow = useCallback((r: number) => Math.min(maxTop, Math.max(0, r)), [maxTop]);

  // First day (day number) of the top row in view; today's week starts second.
  const [topDay, setTopDay] = useState(() => toDayNumber(startOfWeek(today, weekStart)) - 7);
  const topRow = clampRow(Math.round((topDay - first) / 7));
  const topDayRef = useRef(topDay);
  topDayRef.current = first + topRow * 7;

  const gridRef = useRef<HTMLDivElement>(null);
  // Keep the same week at the top when the range grows (and place it on first render).
  useLayoutEffect(() => {
    const el = gridRef.current;
    if (el) el.scrollTop = ((topDayRef.current - first) / 7) * ROW_H;
  }, [first]);

  const scrollToRow = useCallback(
    (row: number, smooth = true) => {
      const r = clampRow(row);
      const el = gridRef.current;
      if (!el) return;
      const top = r * ROW_H;
      const reduce = document.documentElement.dataset.motion === 'reduce';
      if (typeof el.scrollTo === 'function') el.scrollTo({ top, behavior: smooth && !reduce ? 'smooth' : 'auto' });
      else el.scrollTop = top;
      // Without layout (tests) no scroll events arrive: move the window directly.
      if (el.clientHeight === 0) setTopDay(first + r * 7);
    },
    [clampRow, first],
  );
  const showDate = useCallback(
    (date: IsoDate) => {
      const r = rowOf(date);
      if (r < topRow || r > topRow + VISIBLE_ROWS - 1) scrollToRow(r - 1);
    },
    [rowOf, topRow, scrollToRow],
  );

  const onScroll = () => {
    const el = gridRef.current;
    if (!el) return;
    const day = first + clampRow(Math.round(el.scrollTop / ROW_H)) * 7;
    if (day !== topDayRef.current) setTopDay(day);
  };

  const range = useGridGestures(gridRef, {
    today,
    onSelect: (dates) => (dates.length === 1 ? selection.edit(dates[0]!) : selection.editMany(dates)),
  });
  const inRange = useMemo(() => new Set(range ? rangeDates(range, today) : []), [range, today]);
  // Swiping through days in the day card can cross into another month: follow it.
  const showDateRef = useRef(showDate);
  showDateRef.current = showDate;
  useEffect(() => {
    if (selection.selected) showDateRef.current(selection.selected);
  }, [selection.selected]);

  const loggedDates = useMemo(() => new Set(data.input.logs.map((l) => l.date)), [data.input.logs]);
  const customs = useLiveQuery(() => repo.db.customSymptoms.toArray(), []);
  // Days with a mood logged take a very soft tint of that mood's colour (blended if several).
  const tints = useMemo(() => {
    const byId = new Map((customs ?? []).map((c) => [c.id, c]));
    const out = new Map<IsoDate, string>();
    for (const l of data.input.logs) {
      const tint = moodTint(l, byId);
      if (tint) out.set(l.date, tint);
    }
    return out;
  }, [data.input.logs, customs]);
  const past = useMemo(() => pastCycleDays(data.calendar, data.model), [data]);

  // Header: the months with a fair share of days in view ("Jan / Feb 2027").
  const viewFrom = fromDayNumber(first + topRow * 7);
  const viewTo = addDays(viewFrom, VISIBLE_ROWS * 7 - 1);
  const months = monthsBetween(viewFrom, viewTo).filter((ym) => {
    const a = Math.max(toDayNumber(firstOfMonth(ym)), toDayNumber(viewFrom));
    const b = Math.min(toDayNumber(firstOfMonth(ym)) + daysInMonth(ym) - 1, toDayNumber(viewTo));
    return b - a + 1 >= HEADER_MIN_DAYS;
  });
  const monthLabel = monthsLabel(months, intlLocale);

  // The arrows go to the first week of the previous / next month.
  const currentMonth: YearMonth = yearMonthOf(addDays(viewFrom, 6));
  const goMonth = (dir: 1 | -1) => {
    const ownStart = rowOf(firstOfMonth(currentMonth));
    const target = dir === 1 || ownStart >= topRow ? shiftMonth(currentMonth, dir) : currentMonth;
    scrollToRow(rowOf(firstOfMonth(target)));
  };

  const weekdayNames = weekdayOrder(weekStart).map((wd) =>
    // 2026-11-01 is a Sunday; add wd days to get a sample date for that weekday.
    new Intl.DateTimeFormat(intlLocale, { weekday: 'narrow' }).format(new Date(2026, 10, 1 + wd, 12)),
  );
  const todayRow = rowOf(today);
  const todayInView = todayRow >= topRow && todayRow <= topRow + VISIBLE_ROWS - 1;
  const shortMonth = new Intl.DateTimeFormat(intlLocale, { month: 'short' });

  const renderFrom = Math.max(0, topRow - BUFFER_ROWS);
  const renderTo = Math.min(count, topRow + VISIBLE_ROWS + BUFFER_ROWS);

  return (
    <div className="flex flex-col gap-4">
      <GlassCard className="p-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <GhostButton onClick={() => goMonth(-1)} aria-label={t('calendar.prevMonth')} className="px-3">
            ‹
          </GhostButton>
          <h2 className="text-lg font-extrabold first-letter:uppercase" aria-live="polite" data-testid="calendar-title">
            {monthLabel}
          </h2>
          <GhostButton onClick={() => goMonth(1)} aria-label={t('calendar.nextMonth')} className="px-3">
            ›
          </GhostButton>
        </div>

        <div className="grid grid-cols-7 gap-1 px-1 text-center" aria-hidden="true">
          {weekdayNames.map((n, i) => (
            <div key={i} className="pb-1 text-xs font-bold uppercase text-ink-soft">
              {n}
            </div>
          ))}
        </div>
        <div
          ref={gridRef}
          onScroll={onScroll}
          aria-describedby="grid-hint"
          data-testid="month-grid"
          data-tour="calendar-grid"
          style={{ height: VISIBLE_ROWS * ROW_H }}
          className="isolate snap-y snap-mandatory overflow-y-auto overflow-x-hidden px-1 select-none [-webkit-touch-callout:none] [overflow-anchor:none] [scrollbar-width:none] [touch-action:pan-y] [&::-webkit-scrollbar]:hidden"
        >
          <p id="grid-hint" className="sr-only">
            {t('calendar.gridHint')}
          </p>
          <div style={{ height: renderFrom * ROW_H }} aria-hidden="true" />
          {Array.from({ length: renderTo - renderFrom }, (_, k) => {
            const rowStart = first + (renderFrom + k) * 7;
            const dates = rowDates(rowStart);
            return (
              <div
                key={rowStart}
                className="grid snap-start grid-cols-7 gap-1 text-center"
                style={{ height: ROW_H }}
                data-week={dates[0]}
              >
                {dates.map((date, i) => {
                  const banded = inRange.has(date);
                  const prev = dates[i - 1];
                  const next = dates[i + 1];
                  return (
                    <DayCell
                      key={date}
                      date={date}
                      info={data.calendar.get(date)}
                      logged={loggedDates.has(date)}
                      tint={tints.get(date)}
                      colors={prefs.phaseColors}
                      selected={selection.selected === date}
                      monthStart={date.endsWith('-01') ? shortMonth.format(toLocalDate(date)) : undefined}
                      band={
                        banded
                          ? { start: !prev || !inRange.has(prev), end: !next || !inRange.has(next) }
                          : undefined
                      }
                      onSelect={() => selection.peek(date)}
                    />
                  );
                })}
              </div>
            );
          })}
          <div style={{ height: (count - renderTo) * ROW_H }} aria-hidden="true" />
        </div>

        <div className="mt-3 flex h-10 items-center justify-center">
          {!todayInView && (
            <GhostButton onClick={() => scrollToRow(todayRow - 1)} className="text-sm">
              {t('calendar.today')}
            </GhostButton>
          )}
        </div>
      </GlassCard>

      <Legend colors={prefs.phaseColors} showForecast showEvidence={[...data.calendar.values()].some((d) => d.evidence)} />

      <section aria-labelledby="garden-title" data-tour={past.length ? 'garden' : undefined}>
        <h2 id="garden-title" className="mb-2 px-1 text-lg font-extrabold">
          {t('calendar.garden')}
        </h2>
        {past.length === 0 ? (
          <GlassCard className="text-sm text-ink-soft" data-tour="garden-empty">
            {t('calendar.gardenEmpty')}
          </GlassCard>
        ) : (
          <ul className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2">
            {past.map((c) => {
              const start = formatDate(c.start, intlLocale, { day: 'numeric', month: 'short' });
              return (
                <li key={c.start} className="snap-start">
                  <button
                    type="button"
                    onClick={() => {
                      scrollToRow(rowOf(c.start) - 1);
                      selection.peek(c.start);
                    }}
                    aria-label={t('calendar.showCycle', { date: start, days: c.length })}
                    className="glass flex w-28 flex-col items-center gap-1 p-2 text-center transition active:scale-[0.97]"
                  >
                    <Flower
                      days={c.days}
                      colors={prefs.phaseColors}
                      interactive={false}
                      loggedDates={loggedDates}
                      className="size-24"
                    />
                    <span className="text-sm font-extrabold">{t('calendar.cycleLength', { days: c.length })}</span>
                    <span className="text-xs text-ink-soft">{start}</span>
                    {c.excluded && (
                      <span className="text-[10px] leading-tight text-ink-soft">{t('calendar.unusual')}</span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <DayOverlays selection={selection} data={data} today={today} colors={prefs.phaseColors} />
    </div>
  );
}

function DayCell({
  date,
  info,
  logged,
  tint,
  colors,
  selected,
  monthStart,
  band,
  onSelect,
}: {
  date: IsoDate;
  info?: CalendarDay;
  logged: boolean;
  /** Soft mood colour for the day, if a mood was logged. */
  tint?: string;
  colors: Record<PhaseKey, string>;
  selected: boolean;
  /** On the 1st: the month's short name, shown small beside a "|" marking where the month begins. */
  monthStart?: string;
  /** Part of a multi-day selection: a highlighter band, rounded where it starts and ends in each row. */
  band?: { start: boolean; end: boolean };
  onSelect: () => void;
}) {
  const { t, intlLocale } = useI18n();
  const day = toLocalDate(date).getDate();
  const label = [
    formatDate(date, intlLocale, { weekday: 'long', day: 'numeric', month: 'long' }),
    info && t(`phase.${info.phase}`),
    info && (info.forecast > 0 ? t('peek.forecast') : t(`source.${info.source}`)),
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <div className="relative" data-date={date} data-in-range={band ? true : undefined}>
      {band && (
        <span
          aria-hidden="true"
          data-testid="range-band"
          className={`absolute inset-y-1 -z-10 bg-leaf/30 ${band.start ? 'left-0 rounded-l-full' : '-left-0.5'} ${
            band.end ? 'right-0 rounded-r-full' : '-right-0.5'
          }`}
        />
      )}
      {monthStart && (
        <>
          <span
            aria-hidden="true"
            data-testid="month-start"
            className="absolute inset-y-1 -left-[3px] z-10 w-0.5 rounded-full bg-leaf-deep/60"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-[3px] top-[1px] z-10 text-[8px] font-extrabold uppercase leading-none tracking-wide text-leaf-deep"
          >
            {monthStart.replace('.', '')}
          </span>
        </>
      )}
      <button
        type="button"
        onClick={onSelect}
        aria-label={label}
        aria-pressed={selected}
        aria-current={info?.isToday ? 'date' : undefined}
        data-phase={info?.phase}
        data-forecast={info?.forecast}
        data-mood-tint={tint}
        className={`relative isolate flex w-full flex-col items-center rounded-2xl py-1.5 transition ${
          selected ? 'bg-white shadow-sm' : 'hover:bg-white/60'
        }`}
      >
        {tint && (
          <span
            className="absolute inset-0 -z-10 rounded-2xl"
            style={{ background: `color-mix(in srgb, ${tint} var(--mood-tint, 18%), transparent)` }}
            aria-hidden="true"
          />
        )}
        <span
          className={`flex size-7 items-center justify-center rounded-full text-sm font-bold ${
            info?.isToday ? 'ring-2 ring-leaf-deep' : ''
          } ${info?.isFuture ? 'text-ink-soft' : ''}`}
        >
          {day}
        </span>
        <PetalMarker info={info} colors={colors} logged={logged} />
        {logged && (
          <span className="absolute right-1.5 top-1.5 size-1.5 rounded-full bg-ink-soft" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}

/** A small puffy petal with a rounded top, matching the flower. */
const MARKER_PATH = 'M 6 15 C 2.6 12.4 1 9.2 1 6.2 A 5 5 0 0 1 11 6.2 C 11 9.2 9.4 12.4 6 15 Z';

function PetalMarker({
  info,
  colors,
  logged,
}: {
  info?: CalendarDay;
  colors: Record<PhaseKey, string>;
  logged: boolean;
}) {
  if (!info) return <span className="h-4" aria-hidden="true" />;
  const paint = petalPaint(colors[info.phase], info.source === 'estimated', logged);
  const opacity = info.forecast > 0 ? Math.max(0.35, 0.85 - 0.18 * info.forecast) : 1;
  return (
    <svg viewBox="0 0 12 16" className="h-4 w-3" aria-hidden="true" style={{ opacity }}>
      <path
        d={MARKER_PATH}
        fill={paint.fill}
        fillOpacity={paint.filled ? 1 : 0.5}
        stroke={paint.stroke}
        strokeWidth={paint.dotted ? 1.2 : 1}
        strokeDasharray={paint.dotted ? '0 2.3' : undefined}
        strokeLinecap="round"
        data-filled={paint.filled}
      />
      {paint.filled && <ellipse cx={4.6} cy={5.2} rx={1.3} ry={2} fill="white" opacity={0.55} />}
      {info.evidence && (
        <path d="M 0 -5 C 0.6 -1.2 1.2 -0.6 5 0 C 1.2 0.6 0.6 1.2 0 5 C -0.6 1.2 -1.2 0.6 -5 0 C -1.2 -0.6 -0.6 -1.2 0 -5 Z" transform="translate(6 8) scale(0.7)" fill="white" stroke="#e0a400" strokeWidth={0.5} />
      )}
    </svg>
  );
}
