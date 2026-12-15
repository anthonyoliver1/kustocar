import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale/pt-BR';

import type { Expense, ExpenseCategory } from '@/db/schema';

export type ExpenseFilter = {
  /** null = todos os veículos. */
  vehicleId: number | null;
  /** null = todas as categorias. */
  category: ExpenseCategory | null;
  /** Busca na descrição e no local. */
  query: string;
};

export const emptyExpenseFilter: ExpenseFilter = { vehicleId: null, category: null, query: '' };

/** Minúsculas e sem acento, para "oleo" achar "Óleo". */
function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
}

type ListExpense = Pick<Expense, 'vehicleId' | 'category' | 'description' | 'place'>;

export function filterExpenses<T extends ListExpense>(
  expenses: readonly T[],
  filter: ExpenseFilter,
): T[] {
  const query = normalize(filter.query.trim());
  return expenses.filter(
    (expense) =>
      (filter.vehicleId === null || expense.vehicleId === filter.vehicleId) &&
      (filter.category === null || expense.category === filter.category) &&
      (query === '' || normalize(`${expense.description} ${expense.place ?? ''}`).includes(query)),
  );
}

export type MonthGroup<T> = { key: string; label: string; totalCents: number; items: T[] };

/** Agrupa por mês ("Novembro 2026"), mantendo a ordem da lista recebida. */
export function groupByMonth<T extends Pick<Expense, 'date' | 'amountCents'>>(
  expenses: readonly T[],
): MonthGroup<T>[] {
  const groups: MonthGroup<T>[] = [];
  for (const expense of expenses) {
    const key = expense.date.slice(0, 7);
    let group = groups.find((item) => item.key === key);
    if (!group) {
      const label = format(parseISO(expense.date), 'MMMM yyyy', { locale: ptBR });
      group = {
        key,
        label: label.charAt(0).toUpperCase() + label.slice(1),
        totalCents: 0,
        items: [],
      };
      groups.push(group);
    }
    group.items.push(expense);
    group.totalCents += expense.amountCents;
  }
  return groups;
}
