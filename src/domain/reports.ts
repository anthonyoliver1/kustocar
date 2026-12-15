import { addDays, format, parse, startOfMonth, subMonths } from 'date-fns';

import type { ExpenseCategory } from '@/db/schema';

import { totalsByGroup, type CategoryGroup } from './categories';
import { costPerKmCents } from './costs';
import { formatMonthName, formatMonthShort } from './format';
import { isInPeriod, kmInPeriod, percentChange, type Period } from './period';

export const reportPeriods = [3, 6, 12] as const;
export type ReportMonths = (typeof reportPeriods)[number];

type ReportExpense = {
  date: string;
  amountCents: number;
  category: ExpenseCategory;
  odometerKm: number | null;
};

export type MonthTotal = { key: string; label: string; cents: number };

/** Os N meses do relatório, terminando no mês atual (incompleto, até hoje). */
export function reportPeriod(today: Date, months: ReportMonths): Period {
  return {
    start: format(subMonths(startOfMonth(today), months - 1), 'yyyy-MM-dd'),
    end: format(addDays(today, 1), 'yyyy-MM-dd'),
  };
}

/**
 * Relatório do veículo no período: total, média mensal (total ÷ N, contando o mês atual),
 * total de cada mês para as barras, grupos de categoria com % e km rodados com custo por km.
 */
export function buildReport(expenses: readonly ReportExpense[], today: Date, months: ReportMonths) {
  const period = reportPeriod(today, months);
  const inPeriod = expenses.filter((expense) => isInPeriod(expense.date, period));
  const totalCents = inPeriod.reduce((sum, expense) => sum + expense.amountCents, 0);

  const monthly: MonthTotal[] = Array.from({ length: months }, (_, index) => {
    const month = subMonths(startOfMonth(today), months - 1 - index);
    const key = format(month, 'yyyy-MM');
    return {
      key,
      label: formatMonthShort(month),
      cents: inPeriod
        .filter((expense) => expense.date.startsWith(key))
        .reduce((sum, expense) => sum + expense.amountCents, 0),
    };
  });

  const groups = totalsByGroup(inPeriod)
    .filter((item) => item.cents > 0)
    .sort((a, b) => b.cents - a.cents)
    .map((item) => ({ ...item, share: item.cents / totalCents }));

  const km = kmInPeriod(expenses, period);

  return {
    totalCents,
    averageCents: Math.round(totalCents / months),
    monthly,
    groups,
    km,
    costPerKmCents: costPerKmCents(totalCents, km),
  };
}

export type MonthComparison = {
  /** Mês escolhido por extenso ("novembro", ou "novembro de 2025" fora do ano de hoje). */
  label: string;
  /** Mês escolhido abreviado ("nov."). */
  shortLabel: string;
  /** Mês anterior abreviado ("out."). */
  previousLabel: string;
  cents: number;
  previousCents: number;
  /** Variação percentual sobre o mês anterior; sem gasto no anterior, não calcula. */
  change: number | null;
  /** O mês escolhido é o atual, ainda em andamento. */
  ongoing: boolean;
  /** Grupos com gasto em algum dos dois meses, do maior para o menor no mês escolhido. */
  groups: { group: CategoryGroup; cents: number; previousCents: number }[];
};

/**
 * Gastos de um mês ('yyyy-MM') ao lado dos do mês anterior, no total e por grupo de categoria.
 * Compara meses inteiros; o mês atual entra até hoje, como nas barras.
 */
export function compareMonth(
  expenses: readonly ReportExpense[],
  monthKey: string,
  today: Date,
): MonthComparison {
  const month = parse(monthKey, 'yyyy-MM', today);
  const previous = subMonths(month, 1);
  const previousKey = format(previous, 'yyyy-MM');
  // Mesmo corte das barras: despesas lançadas com data depois de hoje ficam de fora.
  const end = format(addDays(today, 1), 'yyyy-MM-dd');
  const upToToday = expenses.filter((expense) => expense.date < end);
  const inMonth = upToToday.filter((expense) => expense.date.startsWith(monthKey));
  const inPrevious = upToToday.filter((expense) => expense.date.startsWith(previousKey));
  const cents = inMonth.reduce((sum, expense) => sum + expense.amountCents, 0);
  const previousCents = inPrevious.reduce((sum, expense) => sum + expense.amountCents, 0);
  const previousByGroup = totalsByGroup(inPrevious);
  const year = month.getFullYear();

  return {
    label:
      year === today.getFullYear()
        ? formatMonthName(month)
        : `${formatMonthName(month)} de ${year}`,
    shortLabel: formatMonthShort(month),
    previousLabel: formatMonthShort(previous),
    cents,
    previousCents,
    change: percentChange(cents, previousCents),
    ongoing: monthKey === format(today, 'yyyy-MM'),
    groups: totalsByGroup(inMonth)
      .map((item, index) => ({ ...item, previousCents: previousByGroup[index].cents }))
      .filter((item) => item.cents > 0 || item.previousCents > 0)
      .sort((a, b) => b.cents - a.cents || b.previousCents - a.previousCents),
  };
}
