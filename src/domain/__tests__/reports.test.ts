import type { ExpenseCategory } from '@/db/schema';

import { buildReport, compareMonth, reportPeriod } from '../reports';

const today = new Date(2026, 10, 26);

const expense = (
  date: string,
  amountCents: number,
  category: ExpenseCategory = 'combustivel',
  odometerKm: number | null = null,
) => ({
  date,
  amountCents,
  category,
  odometerKm,
});

describe('reportPeriod', () => {
  it('termina hoje e começa no dia 1 de N−1 meses atrás', () => {
    expect(reportPeriod(today, 3)).toEqual({ start: '2026-09-01', end: '2026-11-27' });
    expect(reportPeriod(today, 12)).toEqual({ start: '2025-12-01', end: '2026-11-27' });
  });
});

describe('buildReport', () => {
  const expenses = [
    expense('2026-08-20T10:00', 99_999, 'combustivel', 9_000), // antes do período de 3 meses
    expense('2026-09-05T10:00', 20_000, 'combustivel', 10_000),
    expense('2026-10-10T09:00', 30_000, 'manutencao'),
    expense('2026-11-02T08:00', 25_000, 'combustivel', 11_200),
    expense('2026-11-15T12:00', 15_000, 'ipva'),
    expense('2026-11-20T12:00', 10_000, 'pedagio'),
    expense('2026-11-30T12:00', 50_000, 'seguro'), // depois de hoje
  ];

  it('total, média mensal e barras do mês atual incluído', () => {
    const report = buildReport(expenses, today, 3);
    expect(report.totalCents).toBe(100_000);
    expect(report.averageCents).toBe(33_333);
    expect(report.monthly).toEqual([
      { key: '2026-09', label: 'set.', cents: 20_000 },
      { key: '2026-10', label: 'out.', cents: 30_000 },
      { key: '2026-11', label: 'nov.', cents: 50_000 },
    ]);
  });

  it('grupos com valor, do maior para o menor, com a fatia do total', () => {
    expect(buildReport(expenses, today, 3).groups).toEqual([
      { group: 'fuel', cents: 45_000, share: 0.45 },
      { group: 'maintenance', cents: 30_000, share: 0.3 },
      { group: 'taxes', cents: 25_000, share: 0.25 },
    ]);
  });

  it('km rodados e custo por km usam o odômetro antes e dentro do período', () => {
    const report = buildReport(expenses, today, 3);
    expect(report.km).toBe(2_200);
    expect(report.costPerKmCents).toBeCloseTo(100_000 / 2_200);
  });

  it('sem odômetro antes do período não calcula km nem custo por km', () => {
    const report = buildReport(expenses, today, 12);
    expect(report.km).toBeNull();
    expect(report.costPerKmCents).toBeNull();
    expect(report.monthly).toHaveLength(12);
  });

  it('sem despesas', () => {
    const report = buildReport([], today, 6);
    expect(report.totalCents).toBe(0);
    expect(report.averageCents).toBe(0);
    expect(report.groups).toEqual([]);
  });
});

describe('compareMonth', () => {
  const expenses = [
    expense('2026-09-05T10:00', 20_000, 'combustivel'),
    expense('2026-10-03T10:00', 18_000, 'combustivel'),
    expense('2026-10-10T09:00', 30_000, 'manutencao'),
    expense('2026-11-02T08:00', 25_000, 'combustivel'),
    expense('2026-11-15T12:00', 15_000, 'ipva'),
  ];

  it('mês escolhido ao lado do anterior, no total e por grupo', () => {
    expect(compareMonth(expenses, '2026-10', today)).toEqual({
      label: 'outubro',
      shortLabel: 'out.',
      previousLabel: 'set.',
      cents: 48_000,
      previousCents: 20_000,
      change: 140,
      ongoing: false,
      groups: [
        { group: 'maintenance', cents: 30_000, previousCents: 0 },
        { group: 'fuel', cents: 18_000, previousCents: 20_000 },
      ],
    });
  });

  it('mês atual fica em andamento e mostra grupos que só tiveram gasto no anterior', () => {
    const comparison = compareMonth(expenses, '2026-11', today);
    expect(comparison.ongoing).toBe(true);
    expect(comparison.change).toBeCloseTo(((40_000 - 48_000) / 48_000) * 100);
    expect(comparison.groups).toEqual([
      { group: 'fuel', cents: 25_000, previousCents: 18_000 },
      { group: 'taxes', cents: 15_000, previousCents: 0 },
      { group: 'maintenance', cents: 0, previousCents: 30_000 },
    ]);
  });

  it('deixa de fora despesas depois de hoje, como a barra do mês', () => {
    const withFuture = [...expenses, expense('2026-11-30T12:00', 50_000, 'seguro')];
    const comparison = compareMonth(withFuture, '2026-11', today);
    expect(comparison.cents).toBe(40_000);
    expect(comparison.cents).toBe(buildReport(withFuture, today, 3).monthly.at(-1)?.cents);
    expect(comparison.groups.map((item) => item.group)).not.toContain('insurance');
  });

  it('sem gasto no mês anterior não calcula a variação; outro ano entra no nome', () => {
    const comparison = compareMonth([expense('2026-01-10T10:00', 5_000)], '2026-01', today);
    expect(comparison.change).toBeNull();
    expect(comparison.previousLabel).toBe('dez.');
    expect(compareMonth([], '2025-12', today).label).toBe('dezembro de 2025');
  });
});
