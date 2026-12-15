import {
  MAX_SCHEDULED,
  notificationKey,
  notificationPlan,
  type NotificationReminder,
} from '../notificationPlan';

const now = new Date(2026, 10, 26, 10, 0);

const reminder = (overrides: Partial<NotificationReminder>): NotificationReminder => ({
  id: 1,
  title: 'IPVA 2027',
  dueDate: '2026-12-20',
  status: 'pendente',
  vehicleName: 'Honda Civic',
  remindersEnabled: true,
  ...overrides,
});

describe('notificationPlan', () => {
  it('agenda 7 dias e 1 dia antes, no horário escolhido', () => {
    const plan = notificationPlan([reminder({})], '09:30', now);
    expect(plan.map((item) => [item.identifier, item.date])).toEqual([
      ['reminder-1-7d', new Date(2026, 11, 13, 9, 30)],
      ['reminder-1-1d', new Date(2026, 11, 19, 9, 30)],
    ]);
    expect(plan[0].title).toBe('IPVA 2027 · Honda Civic');
    expect(plan[0].body).toBe('Vence em 7 dias, 20/12/2026.');
    expect(plan[1].body).toBe('Vence amanhã, 20/12/2026.');
  });

  it('pula avisos que já passaram', () => {
    // Vence em 3 dias: o de 7 dias já passou; hoje às 9h também já passou.
    expect(
      notificationPlan([reminder({ dueDate: '2026-11-29' })], '09:00', now).map(
        (item) => item.identifier,
      ),
    ).toEqual(['reminder-1-1d']);
    expect(notificationPlan([reminder({ dueDate: '2026-11-27' })], '09:00', now)).toEqual([]);
    expect(notificationPlan([reminder({ dueDate: '2026-11-27' })], '18:00', now)).toHaveLength(1);
  });

  it('ignora pagos, sem data e veículos com lembretes desligados', () => {
    const list = [
      reminder({ id: 1, status: 'pago' }),
      reminder({ id: 2, dueDate: null }),
      reminder({ id: 3, remindersEnabled: false }),
      reminder({ id: 4, status: 'adiado' }),
    ];
    expect(new Set(notificationPlan(list, '09:00', now).map((item) => item.reminderId))).toEqual(
      new Set([4]),
    );
  });

  it('fica nos mais próximos até o limite do iOS', () => {
    const list = Array.from({ length: 40 }, (_, i) =>
      reminder({ id: i + 1, dueDate: `2027-${String((i % 12) + 1).padStart(2, '0')}-15` }),
    );
    const plan = notificationPlan(list, '09:00', now);
    expect(plan).toHaveLength(MAX_SCHEDULED);
    expect(plan.every((item, i) => i === 0 || plan[i - 1].date <= item.date)).toBe(true);
  });

  it('chave do lembrete', () => {
    expect(notificationKey(12)).toBe('reminder-12');
  });
});
