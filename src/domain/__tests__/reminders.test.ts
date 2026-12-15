import {
  daysUntil,
  nextReminderChoice,
  nextReminderFor,
  reminderDueText,
  upcomingReminders,
  vehicleReminders,
  vehicleStatus,
} from '../reminders';

const today = new Date(2026, 10, 26);

const reminder = (
  overrides: Partial<{
    title: string;
    status: 'pendente' | 'pago' | 'adiado';
    dueDate: string | null;
    dueOdometerKm: number | null;
  }>,
) => ({
  title: 'Lembrete',
  status: 'pendente' as const,
  dueDate: null,
  dueOdometerKm: null,
  ...overrides,
});

describe('upcomingReminders', () => {
  it('ordena por data, ignora pagos e põe os só por km depois', () => {
    const list = [
      reminder({ title: 'km', dueOdometerKm: 40000 }),
      reminder({ title: 'jan', dueDate: '2027-01-05' }),
      reminder({ title: 'pago', dueDate: '2026-11-30', status: 'pago' }),
      reminder({ title: 'dez', dueDate: '2026-12-06', status: 'adiado' }),
    ];
    expect(upcomingReminders(list, 3).map((r) => r.title)).toEqual(['dez', 'jan', 'km']);
  });

  it('respeita o limite', () => {
    const list = [reminder({ dueDate: '2026-12-01' }), reminder({ dueDate: '2026-12-02' })];
    expect(upcomingReminders(list, 1)).toHaveLength(1);
  });
});

describe('daysUntil', () => {
  it('conta dias de calendário, negativo quando já passou', () => {
    expect(daysUntil('2026-12-06', today)).toBe(10);
    expect(daysUntil('2026-11-21', today)).toBe(-5);
  });
});

describe('vehicleStatus', () => {
  it('atrasado por data', () => {
    expect(
      vehicleStatus([reminder({ title: 'Licenciamento', dueDate: '2026-11-21' })], 18000, today),
    ).toEqual({
      kind: 'overdue',
      title: 'Licenciamento',
    });
  });

  it('atrasado por km', () => {
    expect(
      vehicleStatus([reminder({ title: 'Revisão', dueOdometerKm: 40000 })], 40100, today).kind,
    ).toBe('overdue');
  });

  it('vencendo em até 60 dias', () => {
    expect(
      vehicleStatus([reminder({ title: 'IPVA', dueDate: '2026-12-06' })], 30000, today),
    ).toEqual({
      kind: 'soon',
      title: 'IPVA',
      days: 10,
    });
  });

  it('em dia quando nada vence em 60 dias', () => {
    const list = [reminder({ dueDate: '2027-03-01' }), reminder({ dueOdometerKm: 50000 })];
    expect(vehicleStatus(list, 30000, today)).toEqual({ kind: 'ok' });
  });
});

describe('"Lembrar da próxima"', () => {
  const base = {
    category: 'manutencao' as const,
    date: '2026-11-18T10:00',
    remindBy: null,
    remindDate: null,
    remindKm: 10000,
  };

  it('sugere data e km na manutenção, e só a data nas demais', () => {
    expect(nextReminderChoice(base)).toEqual({ dueDate: '2027-11-18', kmAhead: 10000 });
    expect(nextReminderChoice({ ...base, category: 'seguro' })).toEqual({
      dueDate: '2027-11-18',
      kmAhead: null,
    });
  });

  it('usa o que a pessoa escolheu', () => {
    expect(nextReminderChoice({ ...base, remindBy: 'date', remindDate: '2027-02-01' })).toEqual({
      dueDate: '2027-02-01',
      kmAhead: null,
    });
    expect(nextReminderChoice({ ...base, remindBy: 'km', remindKm: 5000 })).toEqual({
      dueDate: null,
      kmAhead: 5000,
    });
    expect(
      nextReminderChoice({ ...base, category: 'lavagem', remindBy: 'both', remindKm: 500 }),
    ).toEqual({
      dueDate: '2027-11-18',
      kmAhead: 500,
    });
  });

  it('conta os km a partir do odômetro da despesa ou, sem ele, do veículo', () => {
    const expense = {
      category: 'manutencao' as const,
      description: 'Troca de óleo',
      odometerKm: 48102,
    };
    const choice = { dueDate: '2027-11-18', kmAhead: 10000 };
    expect(nextReminderFor(expense, choice, 50000)).toEqual({
      kind: 'revisao',
      title: 'Troca de óleo',
      dueDate: '2027-11-18',
      dueOdometerKm: 58102,
    });
    expect(nextReminderFor({ ...expense, odometerKm: null }, choice, 50000).dueOdometerKm).toBe(
      60000,
    );
  });

  it('só por data ou só por km', () => {
    const expense = { category: 'lavagem' as const, description: 'Lavagem', odometerKm: null };
    expect(nextReminderFor(expense, { dueDate: '2027-01-10', kmAhead: null }, 50000)).toMatchObject(
      {
        kind: 'outro',
        dueDate: '2027-01-10',
        dueOdometerKm: null,
      },
    );
    expect(nextReminderFor(expense, { dueDate: null, kmAhead: 500 }, 50000)).toMatchObject({
      dueDate: null,
      dueOdometerKm: 50500,
    });
  });
});

describe('vehicleReminders', () => {
  it('IPVA parcelado vira 3 parcelas mensais, mais licenciamento e seguro', () => {
    expect(
      vehicleReminders({
        ipvaPayment: 'parcelado',
        ipvaDueDate: '2027-01-20',
        licensingDueDate: '2027-07-15',
        policyEndDate: '2027-03-14',
      }),
    ).toEqual([
      {
        kind: 'ipva',
        title: 'IPVA 2027 · parcela 1/3',
        dueDate: '2027-01-20',
        installments: 3,
      },
      {
        kind: 'ipva',
        title: 'IPVA 2027 · parcela 2/3',
        dueDate: '2027-02-20',
        installments: 3,
      },
      {
        kind: 'ipva',
        title: 'IPVA 2027 · parcela 3/3',
        dueDate: '2027-03-20',
        installments: 3,
      },
      { kind: 'licenciamento', title: 'Licenciamento 2027', dueDate: '2027-07-15' },
      { kind: 'seguro', title: 'Renovação do seguro', dueDate: '2027-03-14' },
    ]);
  });

  it('cota única vira um lembrete; sem datas, nenhum', () => {
    expect(
      vehicleReminders({
        ipvaPayment: 'cota_unica',
        ipvaDueDate: '2027-01-20',
        licensingDueDate: null,
        policyEndDate: null,
      }),
    ).toEqual([{ kind: 'ipva', title: 'IPVA 2027', dueDate: '2027-01-20' }]);
    expect(
      vehicleReminders({
        ipvaPayment: 'parcelado',
        ipvaDueDate: null,
        licensingDueDate: null,
        policyEndDate: null,
      }),
    ).toEqual([]);
  });
});

describe('reminderDueText', () => {
  it('data e km, só data, só km', () => {
    expect(reminderDueText({ dueDate: '2027-11-18', dueOdometerKm: 58102 })).toBe(
      'Aos 58.102 km ou em 18/11/2027, o que vier primeiro',
    );
    expect(reminderDueText({ dueDate: '2027-11-18', dueOdometerKm: null })).toBe('Em 18/11/2027');
    expect(reminderDueText({ dueDate: null, dueOdometerKm: 40000 })).toBe('Aos 40.000 km');
  });
});
