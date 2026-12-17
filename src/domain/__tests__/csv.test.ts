import type { Vehicle } from '@/db/schema';

import { csvExpenses, expensesCsv, type CsvExpense } from '../csv';

const vehicle = {
  id: 1,
  brand: 'Volkswagen',
  model: 'Polo',
  nickname: null,
  plate: 'RIO2A23',
} as Vehicle;

const expense = (overrides: Partial<CsvExpense>): CsvExpense => ({
  vehicleId: 1,
  date: '2026-11-02T08:30',
  category: 'manutencao',
  description: 'Troca de óleo',
  amountCents: 123_456,
  odometerKm: 35_000,
  place: null,
  paymentMethod: 'pix',
  notes: null,
  fueling: null,
  ...overrides,
});

const lines = (csv: string) =>
  csv
    .replace(/^\uFEFF/, '')
    .trimEnd()
    .split('\r\n');

describe('expensesCsv', () => {
  it('começa com BOM, usa ";" e quebra de linha CRLF', () => {
    const csv = expensesCsv([], [vehicle]);
    expect(csv.startsWith('\uFEFFData;Veículo;Placa;Categoria;')).toBe(true);
    expect(csv.endsWith('\r\n')).toBe(true);
  });

  it('despesa comum com vírgula decimal e data dd/MM/yyyy HH:mm', () => {
    expect(lines(expensesCsv([expense({})], [vehicle]))[1]).toBe(
      '02/11/2026 08:30;Volkswagen Polo;RIO2A23;Manutenção;Troca de óleo;1234,56;35000;;Pix;;;;;;',
    );
  });

  it('abastecimento com duas linhas de combustível e desconto', () => {
    const row = lines(
      expensesCsv(
        [
          expense({
            category: 'combustivel',
            description: 'Abastecimento',
            amountCents: 25_000,
            fueling: {
              fullTank: true,
              discountCents: 500,
              lines: [
                {
                  fuelType: 'gasolina_comum',
                  quantity: 30.456,
                  pricePerUnitMilli: 6_299,
                },
                { fuelType: 'etanol', quantity: 10, pricePerUnitMilli: 4_390 },
              ],
            },
          }),
        ],
        [vehicle],
      ),
    )[1].split(';');
    expect(row.slice(9)).toEqual([
      'Gasolina comum + Etanol',
      '30,46 + 10',
      '6,299 + 4,390',
      'Sim',
      '5,00',
      '',
    ]);
  });

  it('põe entre aspas campos com ";", aspas ou quebra de linha', () => {
    const row = lines(
      expensesCsv([expense({ description: 'Pneu "aro 15"; dianteiro', notes: 'a\nb' })], [vehicle]),
    )[1];
    expect(row).toContain(';"Pneu ""aro 15""; dianteiro";');
    expect(row.endsWith(';"a\nb"')).toBe(true);
  });

  it('ordena por data', () => {
    const csv = expensesCsv(
      [
        expense({ description: 'B', date: '2026-11-10T10:00' }),
        expense({ description: 'A', date: '2026-10-01T10:00' }),
      ],
      [vehicle],
    );
    expect(
      lines(csv)
        .slice(1)
        .map((row) => row.split(';')[4]),
    ).toEqual(['A', 'B']);
  });
});

describe('csvExpenses', () => {
  it('liga cada despesa ao seu abastecimento e às linhas dele', () => {
    const base = {
      place: null,
      paymentMethod: null,
      notes: null,
      receiptUri: null,
      recurrence: null,
      recurrenceGeneratedUntil: null,
      recurringFromId: null,
      createdAt: '',
    };
    const result = csvExpenses({
      vehicles: [],
      expenses: [
        {
          ...base,
          id: 1,
          vehicleId: 1,
          category: 'combustivel',
          description: 'A',
          amountCents: 1,
          date: '',
          odometerKm: null,
        },
        {
          ...base,
          id: 2,
          vehicleId: 1,
          category: 'lavagem',
          description: 'B',
          amountCents: 1,
          date: '',
          odometerKm: null,
        },
      ],
      expenseItems: [],
      fuelings: [
        { id: 9, expenseId: 1, fullTank: true, discountCents: 0, latitude: null, longitude: null },
      ],
      fuelingLines: [
        { id: 1, fuelingId: 9, fuelType: 'etanol', quantity: 10, pricePerUnitMilli: 4_390 },
        { id: 2, fuelingId: 8, fuelType: 'gnv', quantity: 5, pricePerUnitMilli: 4_000 },
      ],
      reminders: [],
    });
    expect(result[0].fueling?.lines.map((line) => line.fuelType)).toEqual(['etanol']);
    expect(result[1].fueling).toBeNull();
  });
});
