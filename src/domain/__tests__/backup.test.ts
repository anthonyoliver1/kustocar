import {
  buildBackup,
  imageName,
  isBase64,
  parseBackup,
  restoredData,
  withoutMissingRecurrenceSource,
  type BackupData,
} from '../backup';

const data: BackupData = {
  vehicles: [
    {
      id: 1,
      type: 'carro',
      brand: 'Volkswagen',
      model: 'Polo',
      yearManufacture: 2022,
      yearModel: 2023,
      plate: 'RIO2A23',
      nickname: 'Polo',
      photoUri: 'file:///data/Documents/images/polo.jpg',
      powertrain: 'combustao',
      fuelsAccepted: ['gasolina_comum', 'etanol'],
      tankCapacityL: 52,
      batteryCapacityKwh: null,
      odometerKm: 35_520,
      renavam: null,
      ipvaPayment: 'parcelado',
      insurer: null,
      policyEndDate: null,
      remindersEnabled: true,
      createdAt: '2026-08-01 10:00:00',
    },
  ],
  expenses: [
    {
      id: 7,
      vehicleId: 1,
      category: 'manutencao',
      description: 'Troca de óleo',
      amountCents: 30_000,
      date: '2026-10-10T09:00',
      odometerKm: 34_000,
      place: null,
      paymentMethod: 'pix',
      notes: null,
      receiptUri: 'file:///data/Documents/images/nota.jpg',
      recurrence: null,
      recurrenceGeneratedUntil: null,
      recurringFromId: null,
      createdAt: '2026-10-10 09:00:00',
    },
  ],
  expenseItems: [{ id: 1, expenseId: 7, description: 'Óleo', amountCents: 30_000 }],
  fuelings: [],
  fuelingLines: [],
  reminders: [
    {
      id: 3,
      vehicleId: 1,
      kind: 'revisao',
      title: 'Troca de óleo',
      dueDate: '2027-10-10',
      dueOdometerKm: 44_000,
      amountCents: null,
      installments: null,
      status: 'pendente',
      paidAt: null,
      expenseId: 7,
      notificationId: 'reminder-3',
    },
  ],
};

const now = new Date('2026-11-26T12:00:00Z');

describe('imageName', () => {
  it('pega o nome do arquivo e recusa nomes perigosos', () => {
    expect(imageName('file:///a/images/abc-1.jpg')).toBe('abc-1.jpg');
    expect(imageName(null)).toBeNull();
    expect(imageName('file:///a/images/..')).toBeNull();
    expect(imageName('file:///a/images/')).toBeNull();
  });
});

describe('parseBackup', () => {
  it('lê de volta um backup gerado pelo app', () => {
    const backup = buildBackup(data, { 'polo.jpg': 'AAAA' }, now);
    expect(parseBackup(JSON.stringify(backup))).toEqual(backup);
  });

  it('recusa JSON inválido, outro formato, outra versão e campos errados', () => {
    const backup = buildBackup(data, {}, now);
    expect(parseBackup('{')).toBeNull();
    expect(parseBackup(JSON.stringify({ ...backup, format: 'outro' }))).toBeNull();
    expect(parseBackup(JSON.stringify({ ...backup, version: 2 }))).toBeNull();
    expect(
      parseBackup(
        JSON.stringify({ ...backup, vehicles: [{ ...data.vehicles[0], type: 'barco' }] }),
      ),
    ).toBeNull();
  });

  it('backup de antes da motorização vira combustão, sem bateria', () => {
    const backup = buildBackup(data, {}, new Date('2026-11-20T12:00:00Z'));
    const { powertrain: _p, batteryCapacityKwh: _b, ...oldVehicle } = backup.vehicles[0]!;
    const parsed = parseBackup(JSON.stringify({ ...backup, vehicles: [oldVehicle] }));
    expect(parsed?.vehicles[0]).toMatchObject({
      powertrain: 'combustao',
      batteryCapacityKwh: null,
    });
  });

  it('recusa nomes de imagem com pastas', () => {
    const backup = buildBackup(data, { '../fora.jpg': 'AAAA' }, now);
    expect(parseBackup(JSON.stringify(backup))).toBeNull();
  });

  it('aceita backup feito antes da data de pagamento existir', () => {
    const backup = buildBackup(data, {}, now);
    const { paidAt: _paidAt, ...oldReminder } = backup.reminders[0];
    const parsed = parseBackup(JSON.stringify({ ...backup, reminders: [oldReminder] }));
    expect(parsed?.reminders[0].paidAt).toBeNull();
  });

  it('recusa imagem que não é base64, para não restaurar foto quebrada', () => {
    const backup = buildBackup(data, { 'polo.jpg': '@@@ isto nao e base64 @@@' }, now);
    expect(parseBackup(JSON.stringify(backup))).toBeNull();
  });
});

describe('isBase64', () => {
  it('aceita base64 com e sem "=" no fim, e o vazio (arquivo de 0 bytes)', () => {
    expect(isBase64('iVBORw0KGgo=')).toBe(true);
    expect(isBase64('QUJD')).toBe(true);
    expect(isBase64('QQ==')).toBe(true);
    expect(isBase64('a+b/')).toBe(true);
    expect(isBase64('')).toBe(true);
  });

  it('recusa tamanho fora de bloco, caractere estranho e "=" no meio', () => {
    expect(isBase64('QUJ')).toBe(false);
    expect(isBase64('QU@D')).toBe(false);
    expect(isBase64('QU JD')).toBe(false);
    expect(isBase64('QU-_')).toBe(false);
    expect(isBase64('Q=JD')).toBe(false);
    expect(isBase64('Q===')).toBe(false);
  });

  it('é rápido com uma foto de vários megabytes', () => {
    const big = 'QUJD'.repeat(2_000_000); // 8 MB de texto
    const start = Date.now();
    expect(isBase64(big)).toBe(true);
    expect(Date.now() - start).toBeLessThan(1000);
  });
});

describe('restoredData', () => {
  it('aponta as fotos para a pasta do app e zera as notificações', () => {
    const backup = buildBackup(data, { 'polo.jpg': 'AAAA' }, now);
    const restored = restoredData(backup, (name) => `file:///novo/images/${name}`);
    expect(restored.vehicles[0].photoUri).toBe('file:///novo/images/polo.jpg');
    // A nota não veio no backup.
    expect(restored.expenses[0].receiptUri).toBeNull();
    expect(restored.reminders[0].notificationId).toBeNull();
    expect(restored.expenseItems).toEqual(data.expenseItems);
  });

  it('não confunde nomes de imagem com propriedades de objeto', () => {
    const backup = buildBackup(
      {
        ...data,
        vehicles: [{ ...data.vehicles[0], photoUri: 'file:///x/images/constructor' }],
      },
      {},
      now,
    );
    expect(restoredData(backup, (name) => name).vehicles[0].photoUri).toBeNull();
  });

  it('desfaz o vínculo de cópias recorrentes cuja original não veio no backup', () => {
    const original = data.expenses[0];
    const backup = buildBackup(
      {
        ...data,
        expenses: [
          { ...original, recurrence: 'mensal' },
          // Cópia da original que está no backup: o vínculo fica.
          { ...original, id: 8, recurringFromId: 7 },
          // Cópia de uma original de outro veículo, não exportada.
          { ...original, id: 9, recurringFromId: 42 },
        ],
      },
      {},
      now,
    );
    const restored = restoredData(backup, (name) => name);
    expect(restored.expenses.map((expense) => expense.recurringFromId)).toEqual([null, 7, null]);
  });
});

describe('withoutMissingRecurrenceSource', () => {
  it('mantém a lista como está quando todas as originais estão nela', () => {
    const rows = [
      { id: 1, recurringFromId: null },
      { id: 2, recurringFromId: 1 },
    ];
    expect(withoutMissingRecurrenceSource(rows)).toEqual(rows);
  });
});
