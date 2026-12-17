import type { Expense, Vehicle } from '@/db/schema';

import {
  duplicateExpenseValues,
  emptyExpenseForm,
  expenseFormSchema,
  expenseToFormValues,
  typedItemsTotalCents,
  type ExpenseFormInput,
} from '../expenseForm';
import { vehicleFormSchema, vehicleToFormValues, type VehicleFormInput } from '../vehicleForm';

const vehicle: VehicleFormInput = {
  photoUri: null,
  type: 'carro',
  brand: ' Honda ',
  model: 'Civic EXL',
  yearManufacture: '2019',
  yearModel: '2020',
  plate: 'rst4e56',
  nickname: '',
  powertrain: 'combustao',
  fuelsAccepted: ['gasolina_comum', 'etanol'],
  tankCapacityL: '47,5',
  batteryCapacityKwh: '',
  odometerKm: '48.320',
  renavam: '',
  ipvaPayment: 'parcelado',
  insurer: '',
  policyEndDate: null,
  remindersEnabled: true,
  ipvaDueDate: null,
  licensingDueDate: null,
};

const errorsOf = (result: { success: boolean; error?: { issues: { path: PropertyKey[] }[] } }) =>
  result.error?.issues.map((issue) => issue.path.join('.')) ?? [];

describe('vehicleFormSchema', () => {
  it('normaliza placa, números e textos opcionais', () => {
    const parsed = vehicleFormSchema.parse(vehicle);
    expect(parsed).toMatchObject({
      brand: 'Honda',
      plate: 'RST4E56',
      nickname: null,
      yearManufacture: 2019,
      yearModel: 2020,
      tankCapacityL: 47.5,
      odometerKm: 48320,
      renavam: null,
    });
  });

  it('aceita placa antiga', () => {
    expect(vehicleFormSchema.safeParse({ ...vehicle, plate: 'abc1234' }).success).toBe(true);
  });

  it('rejeita placa, RENAVAM e combustíveis inválidos', () => {
    const result = vehicleFormSchema.safeParse({
      ...vehicle,
      plate: 'AB1234',
      renavam: '123',
      fuelsAccepted: [],
    });
    expect(errorsOf(result)).toEqual(expect.arrayContaining(['plate', 'renavam', 'fuelsAccepted']));
  });

  it('ano do modelo é o de fabricação ou o seguinte', () => {
    expect(errorsOf(vehicleFormSchema.safeParse({ ...vehicle, yearModel: '2022' }))).toContain(
      'yearModel',
    );
    expect(errorsOf(vehicleFormSchema.safeParse({ ...vehicle, yearModel: '2018' }))).toContain(
      'yearModel',
    );
  });

  it('exige tanque e odômetro', () => {
    const result = vehicleFormSchema.safeParse({
      ...vehicle,
      tankCapacityL: '',
      odometerKm: '',
    });
    expect(errorsOf(result)).toEqual(expect.arrayContaining(['tankCapacityL', 'odometerKm']));
  });

  it('elétrico: exige bateria e dispensa combustível e tanque', () => {
    const electric = {
      ...vehicle,
      powertrain: 'eletrico' as const,
      fuelsAccepted: [],
      tankCapacityL: '',
    };
    expect(errorsOf(vehicleFormSchema.safeParse(electric))).toEqual(['batteryCapacityKwh']);
    expect(vehicleFormSchema.parse({ ...electric, batteryCapacityKwh: '60,5' })).toMatchObject({
      fuelsAccepted: [],
      tankCapacityL: 0,
      batteryCapacityKwh: 60.5,
    });
  });

  it('plug-in: bateria opcional; híbrido comum não guarda bateria', () => {
    expect(vehicleFormSchema.parse({ ...vehicle, powertrain: 'hibrido_plugin' })).toMatchObject({
      tankCapacityL: 47.5,
      batteryCapacityKwh: null,
    });
    expect(
      errorsOf(
        vehicleFormSchema.safeParse({
          ...vehicle,
          powertrain: 'hibrido_plugin',
          batteryCapacityKwh: '0',
        }),
      ),
    ).toEqual(['batteryCapacityKwh']);
    expect(
      vehicleFormSchema.parse({
        ...vehicle,
        powertrain: 'hibrido',
        batteryCapacityKwh: '18',
      }),
    ).toMatchObject({
      batteryCapacityKwh: null,
    });
  });
});

describe('expenseFormSchema', () => {
  const expense: ExpenseFormInput = {
    vehicleId: 1,
    amountCents: 38900,
    category: 'manutencao',
    description: 'Troca de óleo',
    date: '2026-11-18T10:00',
    odometerKm: '48.102',
    place: '  ',
    remindNext: true,
    remindBy: null,
    remindDate: null,
    remindKm: '10.000',
    recurrence: null,
    receiptUri: null,
    items: [],
  };

  it('converte odômetro e limpa o local vazio', () => {
    expect(expenseFormSchema.parse(expense)).toMatchObject({ odometerKm: 48102, place: null });
  });

  it('odômetro é opcional', () => {
    expect(expenseFormSchema.parse({ ...expense, odometerKm: '' }).odometerKm).toBeNull();
  });

  it('exige valor e descrição', () => {
    const result = expenseFormSchema.safeParse({
      ...expense,
      amountCents: 0,
      description: ' ',
    });
    expect(errorsOf(result)).toEqual(expect.arrayContaining(['amountCents', 'description']));
  });

  it('sem itens, guarda o valor digitado e nenhum item', () => {
    expect(expenseFormSchema.parse(expense)).toMatchObject({ amountCents: 38900, items: [] });
  });

  it('com itens, o valor é a soma deles', () => {
    const result = expenseFormSchema.parse({
      ...expense,
      amountCents: 0,
      items: [
        { description: ' Filtro de óleo ', amount: '45,90' },
        { description: 'Mão de obra', amount: '120' },
      ],
    });
    expect(result.amountCents).toBe(16590);
    expect(result.items).toEqual([
      { description: 'Filtro de óleo', amountCents: 4590 },
      { description: 'Mão de obra', amountCents: 12000 },
    ]);
  });

  it('com itens, o valor digitado antes é ignorado', () => {
    const result = expenseFormSchema.parse({
      ...expense,
      items: [{ description: 'Óleo', amount: '100,00' }],
    });
    expect(result.amountCents).toBe(10000);
  });

  it('exige descrição e valor em cada item, junto com os outros erros', () => {
    const result = expenseFormSchema.safeParse({
      ...expense,
      description: ' ',
      items: [{ description: ' ', amount: '0' }],
    });
    expect(errorsOf(result)).toEqual(
      expect.arrayContaining(['description', 'items.0.description', 'items.0.amount']),
    );
  });
});

describe('itens da despesa', () => {
  it('typedItemsTotalCents soma o que já é válido e ignora o resto', () => {
    expect(
      typedItemsTotalCents([
        { description: 'A', amount: '10,50' },
        { description: 'B', amount: '' },
        { description: 'C', amount: 'abc' },
      ]),
    ).toBe(1050);
  });

  it('expenseToFormValues preenche os itens no formato do campo', () => {
    const values = expenseToFormValues(
      {
        id: 1,
        vehicleId: 1,
        category: 'manutencao',
        description: 'Revisão',
        amountCents: 16590,
        date: '2026-11-18T10:00',
        odometerKm: null,
        place: null,
        paymentMethod: null,
        notes: null,
        receiptUri: null,
        recurrence: null,
        recurrenceGeneratedUntil: null,
        recurringFromId: null,
        createdAt: '2026-11-18 10:00:00',
      },
      [
        { id: 1, expenseId: 1, description: 'Filtro', amountCents: 4590 },
        { id: 2, expenseId: 1, description: 'Mão de obra', amountCents: 12000 },
      ],
    );
    expect(values.items).toEqual([
      { description: 'Filtro', amount: '45,90' },
      { description: 'Mão de obra', amount: '120,00' },
    ]);
  });
});

describe('"Lembrar da próxima" no formulário', () => {
  const values: ExpenseFormInput = {
    ...emptyExpenseForm(1),
    amountCents: 5000,
    description: 'Troca de óleo',
    date: '2026-11-18T10:00',
    remindNext: true,
  };

  it('desligado, não cria lembrete nem valida as opções', () => {
    const off = { ...values, remindNext: false, remindKm: '', remindDate: '2020-01-01' };
    expect(expenseFormSchema.parse(off).nextReminder).toBeNull();
  });

  it('ligado, começa com as sugestões', () => {
    expect(expenseFormSchema.parse(values).nextReminder).toEqual({
      dueDate: '2027-11-18',
      kmAhead: 10000,
    });
  });

  it('exige uma data depois da despesa, se for lembrar pela data', () => {
    const sameDay = { ...values, remindDate: '2026-11-18' };
    expect(errorsOf(expenseFormSchema.safeParse(sameDay))).toEqual(['remindDate']);
    expect(expenseFormSchema.safeParse({ ...sameDay, remindBy: 'km' }).success).toBe(true);
    expect(expenseFormSchema.safeParse({ ...values, remindDate: '2026-11-19' }).success).toBe(true);
  });

  it('exige os km, se for lembrar por km', () => {
    expect(
      errorsOf(expenseFormSchema.safeParse({ ...values, remindBy: 'km', remindKm: '' })),
    ).toEqual(['remindKm']);
    expect(
      errorsOf(expenseFormSchema.safeParse({ ...values, remindBy: 'both', remindKm: '0' })),
    ).toEqual(['remindKm']);
    expect(expenseFormSchema.safeParse({ ...values, remindBy: 'date', remindKm: '' }).success).toBe(
      true,
    );
  });
});

describe('odômetro nos formulários', () => {
  it('o veículo abre com ponto de milhar, inclusive zero km, e salva o mesmo número', () => {
    const saved = {
      fuelsAccepted: [],
      tankCapacityL: 47,
      batteryCapacityKwh: null,
    } as unknown as Vehicle;
    expect(vehicleToFormValues({ ...saved, odometerKm: 48320 }).odometerKm).toBe('48.320');
    expect(vehicleToFormValues({ ...saved, odometerKm: 0 }).odometerKm).toBe('0');
    expect(vehicleFormSchema.parse({ ...vehicle, odometerKm: '48.320' }).odometerKm).toBe(48320);
    expect(vehicleFormSchema.parse({ ...vehicle, odometerKm: '0' }).odometerKm).toBe(0);
  });

  it('a despesa abre com ponto de milhar, ou vazia sem odômetro', () => {
    expect(expenseToFormValues({ odometerKm: 30420 } as Expense).odometerKm).toBe('30.420');
    expect(expenseToFormValues({ odometerKm: null } as Expense).odometerKm).toBe('');
  });
});

describe('veículo da despesa', () => {
  const original: Expense = {
    id: 7,
    vehicleId: 1,
    category: 'recarga',
    description: 'Recarga no shopping',
    amountCents: 4590,
    date: '2026-10-01T08:00',
    odometerKm: 30420,
    place: 'Shopping',
    paymentMethod: 'credito',
    notes: null,
    receiptUri: 'recibo.jpg',
    recurrence: null,
    recurrenceGeneratedUntil: null,
    recurringFromId: null,
    createdAt: '2026-10-01 08:00:00',
  };
  const items = [{ id: 1, expenseId: 7, description: 'Energia', amountCents: 4590 }];
  const now = '2026-11-28T17:30';

  it('a despesa nova começa no veículo informado e o mantém ao salvar', () => {
    const values = { ...emptyExpenseForm(2), amountCents: 1000, description: 'Lavagem' };
    expect(expenseFormSchema.parse(values).vehicleId).toBe(2);
  });

  it('duplicar usa o veículo e a data informados, sem o odômetro da original', () => {
    const values = duplicateExpenseValues(original, items, { id: 2, powertrain: 'eletrico' }, now);
    expect(values).toMatchObject({
      vehicleId: 2,
      category: 'recarga',
      description: 'Recarga no shopping',
      date: now,
      odometerKm: '',
      place: 'Shopping',
      receiptUri: 'recibo.jpg',
      remindNext: false,
      items: [{ description: 'Energia', amount: '45,90' }],
    });
  });

  it('duplicar troca para Outros a categoria que o veículo não usa', () => {
    expect(
      duplicateExpenseValues(original, items, { id: 3, powertrain: 'combustao' }, now).category,
    ).toBe('outros');
  });
});
