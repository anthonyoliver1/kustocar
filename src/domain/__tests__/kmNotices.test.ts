import { kmNotices, type KmReminder } from '../kmNotices';

const reminder = (overrides: Partial<KmReminder> = {}): KmReminder => ({
  id: 1,
  title: 'Troca de óleo',
  status: 'pendente',
  dueOdometerKm: 45000,
  odometerKm: 40000,
  vehicleName: 'Polo',
  remindersEnabled: true,
  ...overrides,
});

/** Avisos quando o odômetro vai de `from` a `to`. */
const notices = (from: number, to: number, overrides: Partial<KmReminder> = {}) =>
  kmNotices(
    [reminder({ ...overrides, odometerKm: from })],
    [reminder({ ...overrides, odometerKm: to })],
  );

describe('kmNotices', () => {
  it('avisa ao chegar a 500 km do limite', () => {
    expect(notices(44000, 44499)).toEqual([]);
    expect(notices(44000, 44500)).toEqual([
      {
        identifier: 'reminder-1-km-near',
        reminderId: 1,
        title: 'Troca de óleo · Polo',
        body: 'Faltam 500 km para o limite de 45.000 km.',
      },
    ]);
  });

  it('avisa ao atingir ou passar do limite', () => {
    expect(notices(44800, 45000)[0]).toMatchObject({
      identifier: 'reminder-1-km-due',
      body: 'Chegou ao limite de 45.000 km.',
    });
    expect(notices(44800, 45120)[0].body).toBe('Passou 120 km do limite de 45.000 km.');
  });

  it('não repete o aviso nos registros seguintes', () => {
    expect(notices(44500, 44700)).toEqual([]);
    expect(notices(45000, 45500)).toEqual([]);
    expect(notices(44700, 44700)).toEqual([]);
  });

  it('passando pelos dois pontos de uma vez, só avisa do limite', () => {
    expect(notices(44000, 45010).map((notice) => notice.identifier)).toEqual(['reminder-1-km-due']);
  });

  it('corrigir o odômetro para menos não avisa, e voltar a subir avisa de novo', () => {
    expect(notices(45100, 44000)).toEqual([]);
    expect(notices(44000, 44600)).toHaveLength(1);
  });

  it('ignora pagos, sem km e veículos com lembretes desligados; adiado continua valendo', () => {
    expect(notices(44000, 45000, { status: 'pago' })).toEqual([]);
    expect(notices(44000, 45000, { dueOdometerKm: null })).toEqual([]);
    expect(notices(44000, 45000, { remindersEnabled: false })).toEqual([]);
    expect(notices(44000, 45000, { status: 'adiado' })).toHaveLength(1);
  });

  it('um lembrete criado no mesmo salvamento não avisa', () => {
    const created = reminder({ id: 2, dueOdometerKm: 44800, odometerKm: 44600 });
    expect(
      kmNotices([reminder({ odometerKm: 44000 })], [reminder({ odometerKm: 44600 }), created]),
    ).toMatchObject([{ reminderId: 1 }]);
  });

  it('avisa de cada lembrete que cruzou o ponto dele', () => {
    const list = (odometerKm: number) => [
      reminder({ id: 1, odometerKm }),
      reminder({ id: 2, odometerKm, dueOdometerKm: 44600, title: 'Pneus' }),
      reminder({ id: 3, odometerKm, dueOdometerKm: 60000 }),
    ];
    expect(kmNotices(list(44000), list(44600)).map((notice) => notice.identifier)).toEqual([
      'reminder-1-km-near',
      'reminder-2-km-due',
    ]);
  });
});
