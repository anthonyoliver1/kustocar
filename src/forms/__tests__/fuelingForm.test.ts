import type { Expense, Fueling, FuelingLine } from '@/db/schema';

import {
  duplicateFuelingValues,
  fuelingFormSchema,
  fuelingToFormValues,
  fuelLinesFromForm,
  linesForFuels,
  type FuelingFormInput,
} from '../fuelingForm';

const base: FuelingFormInput = {
  vehicleId: 1,
  odometerKm: '48.320',
  mode: 'liters',
  lines: [{ fuelType: 'gasolina_comum', quantity: '41,5', amount: '', price: '5,999' }],
  date: '2026-11-23T18:42',
  place: '',
  paymentMethod: 'pix',
  discount: '',
  fullTank: true,
  notes: '',
  receiptUri: null,
  useLocation: false,
  latitude: null,
  longitude: null,
};

const paths = (result: { error?: { issues: { path: PropertyKey[] }[] } }) =>
  result.error?.issues.map((issue) => issue.path.join('.')) ?? [];

describe('fuelingFormSchema', () => {
  it('aceita um abastecimento válido e converte o odômetro', () => {
    expect(fuelingFormSchema.parse(base).odometerKm).toBe(48320);
  });

  it('exige preço e quantidade (modo litros) ou valor (modo valor pago)', () => {
    const lines = [{ fuelType: 'etanol' as const, quantity: '', amount: '', price: '' }];
    expect(paths(fuelingFormSchema.safeParse({ ...base, lines }))).toEqual([
      'lines.0.price',
      'lines.0.quantity',
    ]);
    expect(paths(fuelingFormSchema.safeParse({ ...base, mode: 'amount', lines }))).toEqual([
      'lines.0.price',
      'lines.0.amount',
    ]);
  });

  it('rejeita desconto inválido', () => {
    expect(paths(fuelingFormSchema.safeParse({ ...base, discount: 'abc' }))).toEqual(['discount']);
  });
});

describe('fuelLinesFromForm', () => {
  it('modo litros usa a quantidade digitada', () => {
    expect(fuelLinesFromForm('liters', base.lines)).toEqual([
      { fuelType: 'gasolina_comum', quantity: 41.5, pricePerUnitMilli: 5999 },
    ]);
  });

  it('modo valor pago calcula os litros', () => {
    const [line] = fuelLinesFromForm('amount', [
      { fuelType: 'etanol', quantity: '', amount: '68,30', price: '4,19' },
    ]);
    expect(line?.quantity).toBeCloseTo(16.3, 1);
  });

  it('ignora linhas incompletas', () => {
    expect(
      fuelLinesFromForm('liters', [{ fuelType: 'etanol', quantity: '10', amount: '', price: '' }]),
    ).toEqual([]);
  });
});

describe('linesForFuels', () => {
  const ethanol = { fuelType: 'etanol' as const, quantity: '40', amount: '', price: '4,19' };
  const gasoline = {
    fuelType: 'gasolina_comum' as const,
    quantity: '10',
    amount: '',
    price: '5,99',
  };

  it('mantém as linhas de combustível aceito', () => {
    expect(linesForFuels([ethanol, gasoline], ['gasolina_comum', 'etanol'])).toEqual([
      ethanol,
      gasoline,
    ]);
  });

  it('deixa em branco a linha de combustível que o veículo não aceita', () => {
    expect(linesForFuels([ethanol, gasoline], ['gasolina_comum'])).toEqual([
      { fuelType: 'gasolina_comum', quantity: '', amount: '', price: '' },
      gasoline,
    ]);
  });
});

describe('fuelingToFormValues', () => {
  it('abre com os centavos, sem arredondar o preço salvo com três casas', () => {
    const saved = {
      date: '2026-10-01T08:00',
      odometerKm: 100,
      notes: null,
      receiptUri: null,
    } as Expense;
    const line = (pricePerUnitMilli: number): FuelingLine => ({
      id: 1,
      fuelingId: 3,
      fuelType: 'gasolina_comum',
      quantity: 40,
      pricePerUnitMilli,
    });
    const values = fuelingToFormValues(
      saved,
      { id: 3, expenseId: 7, fullTank: true, discountCents: 500, latitude: null, longitude: null },
      [line(6200), line(5999)],
    );
    expect(values.discount).toBe('5,00');
    expect(values.lines.map((item) => item.price)).toEqual(['6,20', '5,999']);
    expect(fuelLinesFromForm('liters', values.lines).map((item) => item.pricePerUnitMilli)).toEqual(
      [6200, 5999],
    );
  });
});

describe('duplicateFuelingValues', () => {
  const expense: Expense = {
    id: 7,
    vehicleId: 2,
    category: 'combustivel',
    description: 'Abastecimento',
    amountCents: 24895,
    date: '2026-10-01T08:00',
    odometerKm: 30420,
    place: 'Posto Shell',
    paymentMethod: 'credito',
    notes: null,
    receiptUri: null,
    recurrence: null,
    recurrenceGeneratedUntil: null,
    recurringFromId: null,
    createdAt: '2026-10-01 08:00:00',
  };
  const fueling: Fueling = {
    id: 3,
    expenseId: 7,
    fullTank: true,
    discountCents: 500,
    latitude: null,
    longitude: null,
  };
  const lines: FuelingLine[] = [
    { id: 9, fuelingId: 3, fuelType: 'etanol', quantity: 40, pricePerUnitMilli: 4190 },
  ];

  it('copia linhas, local e pagamento, com a nova data e o odômetro atual do veículo', () => {
    const values = duplicateFuelingValues(
      expense,
      fueling,
      lines,
      { id: 2, odometerKm: 31000 },
      ['gasolina_comum', 'etanol'],
      '2026-11-27T09:30',
    );
    expect(values).toMatchObject({
      vehicleId: 2,
      date: '2026-11-27T09:30',
      odometerKm: '31000',
      place: 'Posto Shell',
      paymentMethod: 'credito',
      fullTank: true,
      lines: [{ fuelType: 'etanol', quantity: '40', price: '4,19' }],
    });
    // O formulário exige odômetro: a cópia nunca é gravada sem ele.
    expect(fuelingFormSchema.parse(values).odometerKm).toBe(31000);
  });

  it('em outro veículo, usa o odômetro dele e pede os dados do combustível que ele não aceita', () => {
    const values = duplicateFuelingValues(
      expense,
      fueling,
      lines,
      { id: 5, odometerKm: 18350 },
      ['gasolina_comum'],
      '2026-11-27T09:30',
    );
    expect(values).toMatchObject({ vehicleId: 5, odometerKm: '18350', place: 'Posto Shell' });
    expect(paths(fuelingFormSchema.safeParse(values))).toEqual([
      'lines.0.price',
      'lines.0.quantity',
    ]);
  });
});
