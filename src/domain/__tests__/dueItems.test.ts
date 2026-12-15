import {
  dueGroupOf,
  dueItems,
  dueStatusText,
  dueWhenText,
  paidWhenText,
  recentlyPaid,
  type DueReminder,
} from '../dueItems';

const today = new Date(2026, 10, 26);
const odometers = new Map([
  [1, 31_905],
  [2, 12_000],
]);

let nextId = 1;
const reminder = (overrides: Partial<DueReminder>): DueReminder => ({
  id: nextId++,
  vehicleId: 1,
  kind: 'outro',
  title: 'Lembrete',
  dueDate: null,
  dueOdometerKm: null,
  amountCents: null,
  installments: null,
  status: 'pendente',
  ...overrides,
});

const ipva = (n: number, dueDate: string, overrides: Partial<DueReminder> = {}) =>
  reminder({
    kind: 'ipva',
    title: `IPVA 2027 · parcela ${n}/3`,
    dueDate,
    installments: 3,
    amountCents: 41_230,
    ...overrides,
  });

describe('dueGroupOf', () => {
  it('atrasado quando a data passou ou o km foi atingido', () => {
    expect(dueGroupOf({ dueDate: '2026-11-25', dueOdometerKm: null }, 0, today)).toBe('overdue');
    expect(dueGroupOf({ dueDate: null, dueOdometerKm: 30_000 }, 31_905, today)).toBe('overdue');
    expect(dueGroupOf({ dueDate: '2027-06-01', dueOdometerKm: 30_000 }, 30_000, today)).toBe(
      'overdue',
    );
  });

  it('próximos 60 dias inclui hoje e o 60º dia', () => {
    expect(dueGroupOf({ dueDate: '2026-11-26', dueOdometerKm: null }, 0, today)).toBe('soon');
    expect(dueGroupOf({ dueDate: '2027-01-25', dueOdometerKm: null }, 0, today)).toBe('soon');
    expect(dueGroupOf({ dueDate: '2027-01-26', dueOdometerKm: null }, 0, today)).toBe('later');
  });

  it('só por km ainda não atingido fica em mais adiante', () => {
    expect(dueGroupOf({ dueDate: null, dueOdometerKm: 40_000 }, 31_905, today)).toBe('later');
  });
});

describe('dueItems', () => {
  it('ordena por grupo, data e depois km, sem os pagos', () => {
    const list = [
      reminder({ title: 'Seguro', dueDate: '2027-03-14' }),
      reminder({ title: 'Pago', dueDate: '2026-12-01', status: 'pago' }),
      reminder({ title: 'Óleo por km', dueOdometerKm: 35_000 }),
      reminder({ title: 'Revisão', dueOdometerKm: 30_000 }),
      reminder({ title: 'Licenciamento', dueDate: '2026-12-20' }),
      reminder({ title: 'Adiado', dueDate: '2026-12-05', status: 'adiado' }),
    ];
    const items = dueItems(list, odometers, today);
    expect(items.map((item) => [item.title, item.group])).toEqual([
      ['Revisão', 'overdue'],
      ['Adiado', 'soon'],
      ['Licenciamento', 'soon'],
      ['Seguro', 'later'],
      ['Óleo por km', 'later'],
    ]);
  });

  it('junta as parcelas do IPVA num card, na primeira parcela em aberto', () => {
    const list = [
      ipva(2, '2027-02-20'),
      ipva(1, '2027-01-20', { status: 'pago' }),
      ipva(3, '2027-03-20'),
      ipva(1, '2027-01-20', { vehicleId: 2 }),
    ];
    const items = dueItems(list, odometers, today);
    expect(items).toHaveLength(2);
    const civic = items.find((item) => item.vehicleId === 1)!;
    expect(civic.title).toBe('IPVA 2027 · 3 parcelas');
    expect(civic.installments?.map((parcel) => parcel.dueDate)).toEqual([
      '2027-01-20',
      '2027-02-20',
      '2027-03-20',
    ]);
    expect(civic.current.dueDate).toBe('2027-02-20');
    expect(civic.amountCents).toBe(123_690);
    expect(civic.group).toBe('later');
  });

  it('IPVA com todas as parcelas pagas some', () => {
    const list = [1, 2, 3].map((n) => ipva(n, `2027-0${n}-20`, { status: 'pago' }));
    expect(dueItems(list, odometers, today)).toEqual([]);
  });

  it('sem valor em alguma parcela, o total fica vazio', () => {
    const list = [ipva(1, '2027-01-20'), ipva(2, '2027-02-20', { amountCents: null })];
    expect(dueItems(list, odometers, today)[0].amountCents).toBeNull();
  });
});

describe('dueWhenText e dueStatusText', () => {
  const single = (overrides: Partial<DueReminder>, odometerKm = 31_905) => {
    const item = dueItems([reminder(overrides)], new Map([[1, odometerKm]]), today)[0];
    return [dueWhenText(item, odometerKm, today), dueStatusText(item, odometerKm, today)];
  };

  it('por km', () => {
    expect(single({ dueOdometerKm: 30_000 })).toEqual(['passou 1.905 km', 'Atrasado']);
    expect(single({ dueOdometerKm: 31_905 })).toEqual(['chegou aos 31.905 km', 'Atrasado']);
    expect(single({ dueOdometerKm: 32_705 })).toEqual([
      'aos 32.705 km · faltam 800 km',
      'faltam 800 km',
    ]);
  });

  it('por data', () => {
    expect(single({ dueDate: '2026-11-20' })).toEqual(['venceu 20/11', 'Atrasado']);
    expect(single({ dueDate: '2026-11-26' })).toEqual(['vence 26/11', 'Hoje']);
    expect(single({ dueDate: '2026-11-27' })).toEqual(['vence 27/11', '1 dia']);
    expect(single({ dueDate: '2027-01-15' })).toEqual(['vence 15/01/2027', '50 dias']);
  });

  it('data e km juntos', () => {
    expect(single({ dueDate: '2027-01-15', dueOdometerKm: 40_000 })).toEqual([
      'vence 15/01/2027 ou aos 40.000 km',
      '50 dias',
    ]);
  });

  it('IPVA parcelado indica a parcela atual', () => {
    const items = dueItems(
      [ipva(1, '2027-01-20', { status: 'pago' }), ipva(2, '2027-02-20')],
      odometers,
      today,
    );
    expect(dueWhenText(items[0], 31_905, today)).toBe('2ª vence 20/02/2027');
  });
});

describe('recentlyPaid', () => {
  const paid = (id: number, paidAt: string | null, dueDate: string | null = null) => ({
    id,
    status: 'pago' as const,
    paidAt,
    dueDate,
  });

  it('pagos nos últimos 90 dias, do mais recente ao mais antigo', () => {
    const list = [
      paid(1, '2026-10-01'),
      paid(2, '2026-11-20'),
      paid(3, '2026-08-28'), // 90 dias antes: ainda entra
      paid(4, '2026-08-27'), // 91 dias antes: fica de fora
    ];
    expect(recentlyPaid(list, today).map((reminder) => reminder.id)).toEqual([2, 1, 3]);
  });

  it('ignora os em aberto', () => {
    const list = [{ id: 1, status: 'pendente' as const, paidAt: null, dueDate: '2026-11-20' }];
    expect(recentlyPaid(list, today)).toEqual([]);
  });

  it('pagos antes da data de pagamento existir usam o vencimento; só por km ficam de fora', () => {
    const list = [paid(1, null, '2026-11-10'), paid(2, null, '2026-01-10'), paid(3, null, null)];
    expect(recentlyPaid(list, today).map((reminder) => reminder.id)).toEqual([1]);
  });
});

describe('paidWhenText', () => {
  it('dia do pagamento, ou o vencimento nos antigos', () => {
    expect(paidWhenText({ paidAt: '2026-11-20', dueDate: '2026-12-01' }, today)).toBe(
      'pago em 20/11',
    );
    expect(paidWhenText({ paidAt: null, dueDate: '2025-12-01' }, today)).toBe(
      'vencimento 01/12/2025',
    );
    expect(paidWhenText({ paidAt: null, dueDate: null }, today)).toBe('pago');
  });
});
