import type { ExpenseCategory } from '@/db/schema';

import { emptyExpenseFilter, filterExpenses, groupByMonth } from '../expenseList';

const expense = (
  description: string,
  date: string,
  amountCents: number,
  overrides: Partial<{ vehicleId: number; category: ExpenseCategory; place: string | null }> = {},
) => ({
  description,
  date,
  amountCents,
  vehicleId: 1,
  category: 'outros' as ExpenseCategory,
  place: null,
  ...overrides,
});

const list = [
  expense('Troca de óleo e filtro', '2026-11-18T10:00', 38_900, {
    category: 'manutencao',
    place: 'Oficina do Zé',
  }),
  expense('Abastecimento', '2026-11-12T08:00', 19_840, {
    vehicleId: 2,
    category: 'combustivel',
    place: 'Posto Shell',
  }),
  expense('Estacionamento', '2026-10-21T15:00', 2_500, {
    category: 'estacionamento',
    place: 'Shopping Center Norte',
  }),
  expense('Abastecimento', '2026-09-12T09:00', 25_230, {
    category: 'combustivel',
    place: 'Posto Ipiranga',
  }),
];

describe('filterExpenses', () => {
  it('sem filtro devolve tudo', () => {
    expect(filterExpenses(list, emptyExpenseFilter)).toHaveLength(4);
  });

  it('filtra por veículo e categoria juntos', () => {
    expect(
      filterExpenses(list, {
        ...emptyExpenseFilter,
        vehicleId: 1,
        category: 'combustivel',
      }).map((e) => e.date),
    ).toEqual(['2026-09-12T09:00']);
  });

  it('busca na descrição e no local, sem diferenciar maiúsculas e acentos', () => {
    expect(filterExpenses(list, { ...emptyExpenseFilter, query: 'oleo' })).toHaveLength(1);
    expect(filterExpenses(list, { ...emptyExpenseFilter, query: '  SHELL ' })).toHaveLength(1);
    expect(filterExpenses(list, { ...emptyExpenseFilter, query: 'zé' })).toHaveLength(1);
    expect(filterExpenses(list, { ...emptyExpenseFilter, query: 'pneu' })).toEqual([]);
  });
});

describe('groupByMonth', () => {
  it('agrupa por mês com rótulo e total, na ordem recebida', () => {
    const groups = groupByMonth(list);
    expect(groups.map((g) => [g.label, g.totalCents, g.items.length])).toEqual([
      ['Novembro 2026', 58_740, 2],
      ['Outubro 2026', 2_500, 1],
      ['Setembro 2026', 25_230, 1],
    ]);
  });

  it('lista vazia não tem grupos', () => {
    expect(groupByMonth([])).toEqual([]);
  });
});
