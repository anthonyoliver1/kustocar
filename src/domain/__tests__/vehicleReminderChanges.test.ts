import { openDueDates, vehicleReminderChanges, type VehicleDueDates } from '../reminders';

type R = Parameters<typeof vehicleReminderChanges>[0]['reminders'][number];

const reminder = (
  id: number,
  kind: R['kind'],
  title: string,
  dueDate: string,
  extra: Partial<R> = {},
): R => ({
  id,
  kind,
  title,
  dueDate,
  installments: null,
  status: 'pendente',
  ...extra,
});

const parcels = [
  reminder(1, 'ipva', 'IPVA 2027 · parcela 1/3', '2027-01-10', {
    installments: 3,
    status: 'pago',
  }),
  reminder(2, 'ipva', 'IPVA 2027 · parcela 2/3', '2027-02-10', { installments: 3 }),
  reminder(3, 'ipva', 'IPVA 2027 · parcela 3/3', '2027-03-10', { installments: 3 }),
];
const none: VehicleDueDates = { ipvaDueDate: null, licensingDueDate: null, policyEndDate: null };

describe('openDueDates', () => {
  it('mostra a próxima parcela em aberto e o licenciamento em aberto', () => {
    expect(
      openDueDates([...parcels, reminder(4, 'licenciamento', 'Licenciamento 2026', '2026-12-01')]),
    ).toEqual({
      ipvaDueDate: '2027-02-10',
      licensingDueDate: '2026-12-01',
    });
  });
});

describe('vehicleReminderChanges', () => {
  it('sem mudança de data, não faz nada', () => {
    const initial = { ...none, ipvaDueDate: '2027-02-10' };
    expect(
      vehicleReminderChanges({
        reminders: parcels,
        initial,
        next: initial,
        ipvaPayment: 'parcelado',
      }),
    ).toEqual({
      updates: [],
      creates: [],
    });
  });

  it('IPVA parcelado: move a próxima parcela e as seguintes, um mês entre elas; a paga não muda', () => {
    const result = vehicleReminderChanges({
      reminders: parcels,
      initial: { ...none, ipvaDueDate: '2027-02-10' },
      next: { ...none, ipvaDueDate: '2027-02-20' },
      ipvaPayment: 'parcelado',
    });
    expect(result.updates).toEqual([
      { id: 2, dueDate: '2027-02-20', title: 'IPVA 2027 · parcela 2/3' },
      { id: 3, dueDate: '2027-03-20', title: 'IPVA 2027 · parcela 3/3' },
    ]);
    expect(result.creates).toEqual([]);
  });

  it('licenciamento em aberto: atualiza a data e o ano do título', () => {
    const result = vehicleReminderChanges({
      reminders: [
        reminder(4, 'licenciamento', 'Licenciamento 2026', '2026-12-01', {
          status: 'adiado',
        }),
      ],
      initial: { ...none, licensingDueDate: '2026-12-01' },
      next: { ...none, licensingDueDate: '2027-01-15' },
      ipvaPayment: 'cota_unica',
    });
    expect(result.updates).toEqual([{ id: 4, dueDate: '2027-01-15', title: 'Licenciamento 2027' }]);
  });

  it('sem vencimento em aberto, cria como no cadastro (inclusive o seguro)', () => {
    const result = vehicleReminderChanges({
      reminders: [],
      initial: none,
      next: {
        ipvaDueDate: '2027-01-10',
        licensingDueDate: null,
        policyEndDate: '2027-05-01',
      },
      ipvaPayment: 'parcelado',
    });
    expect(result.updates).toEqual([]);
    expect(result.creates.map((draft) => [draft.title, draft.dueDate])).toEqual([
      ['IPVA 2027 · parcela 1/3', '2027-01-10'],
      ['IPVA 2027 · parcela 2/3', '2027-02-10'],
      ['IPVA 2027 · parcela 3/3', '2027-03-10'],
      ['Renovação do seguro', '2027-05-01'],
    ]);
  });

  it('seguro em aberto: muda a data com o fim da apólice', () => {
    const result = vehicleReminderChanges({
      reminders: [reminder(5, 'seguro', 'Renovação do seguro', '2027-05-01')],
      initial: { ...none, policyEndDate: '2027-05-01' },
      next: { ...none, policyEndDate: '2027-06-01' },
      ipvaPayment: 'cota_unica',
    });
    expect(result.updates).toEqual([
      { id: 5, dueDate: '2027-06-01', title: 'Renovação do seguro' },
    ]);
  });

  it('campo esvaziado mantém o vencimento', () => {
    const result = vehicleReminderChanges({
      reminders: parcels,
      initial: { ...none, ipvaDueDate: '2027-02-10' },
      next: none,
      ipvaPayment: 'parcelado',
    });
    expect(result).toEqual({ updates: [], creates: [] });
  });
});
