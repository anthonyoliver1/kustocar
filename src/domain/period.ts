import { addDays, endOfMonth, format, min, setDate, startOfMonth, subMonths } from 'date-fns';

/** Intervalo de datas [start, end) no formato 'yyyy-MM-dd', comparável com as datas guardadas. */
export type Period = { start: string; end: string };

const day = (date: Date) => format(date, 'yyyy-MM-dd');

/** Do dia 1 do mês até hoje (inclusive). */
export function monthToDate(today: Date): Period {
  return { start: day(startOfMonth(today)), end: day(addDays(today, 1)) };
}

/** Mesmo período no mês anterior: do dia 1 até o mesmo dia (ou o último dia do mês, se for menor). */
export function samePeriodPreviousMonth(today: Date): Period {
  const previousMonth = subMonths(startOfMonth(today), 1);
  const sameDay = min([setDate(previousMonth, today.getDate()), endOfMonth(previousMonth)]);
  return { start: day(previousMonth), end: day(addDays(sameDay, 1)) };
}

export function isInPeriod(date: string, period: Period): boolean {
  return date >= period.start && date < period.end;
}

/** Variação percentual do valor atual em relação ao anterior. Sem valor anterior, não calcula. */
export function percentChange(current: number, previous: number): number | null {
  if (previous <= 0) return null;
  return ((current - previous) / previous) * 100;
}

/**
 * Km rodados no período: maior odômetro registrado no período − maior odômetro registrado antes dele.
 * Sem registro antes ou dentro do período, não calcula.
 */
export function kmInPeriod(
  readings: readonly { date: string; odometerKm: number | null }[],
  period: Period,
) {
  let before: number | null = null;
  let within: number | null = null;
  for (const { date, odometerKm } of readings) {
    if (odometerKm === null) continue;
    if (date < period.start) before = Math.max(before ?? odometerKm, odometerKm);
    else if (date < period.end) within = Math.max(within ?? odometerKm, odometerKm);
  }
  if (before === null || within === null) return null;
  return Math.max(within - before, 0);
}
