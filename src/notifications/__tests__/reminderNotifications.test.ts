import * as Notifications from 'expo-notifications';

import { saveWithKmNotices, syncReminderNotifications } from '../reminderNotifications';

const mockDb = { odometerKm: 44000 };
const mockCalls: string[] = [];

jest.mock('expo-router', () => ({ router: { navigate: jest.fn() } }));
jest.mock('expo-notifications', () => ({
  AndroidImportance: { DEFAULT: 3 },
  SchedulableTriggerInputTypes: { DATE: 'date' },
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn(async () => null),
  getPermissionsAsync: jest.fn(async () => ({ granted: true, canAskAgain: true })),
  requestPermissionsAsync: jest.fn(async () => ({ granted: true })),
  cancelAllScheduledNotificationsAsync: jest.fn(async () => {
    mockCalls.push('cancela');
    await Promise.resolve();
    mockCalls.push('cancelou');
  }),
  scheduleNotificationAsync: jest.fn(async () => {
    mockCalls.push('envia');
    return 'id';
  }),
}));
jest.mock('@/db/repositories/reminders', () => ({
  notificationRemindersQuery: () => ({ all: () => [] }),
  setNotificationKeys: jest.fn(),
  reminderQuery: jest.fn(),
  kmRemindersQuery: () => ({
    all: () => [
      {
        id: 1,
        title: 'Troca de óleo',
        status: 'pendente',
        dueOdometerKm: 45000,
        odometerKm: mockDb.odometerKm,
        nickname: 'Polo',
        brand: 'Volkswagen',
        model: 'Polo',
        remindersEnabled: true,
      },
    ],
  }),
}));

const schedule = jest.mocked(Notifications.scheduleNotificationAsync);
const saveKm = (km: number) =>
  saveWithKmNotices(1, () => {
    mockCalls.push('salva');
    mockDb.odometerKm = km;
  });
/** Espera a fila de avisos terminar. */
const flush = () => syncReminderNotifications();

beforeEach(() => {
  mockDb.odometerKm = 44000;
  mockCalls.length = 0;
  jest.clearAllMocks();
});

describe('saveWithKmNotices', () => {
  it('salva e depois avisa na hora, pelo canal de vencimentos', async () => {
    saveKm(44600);
    await flush();
    expect(mockCalls.slice(0, 2)).toEqual(['salva', 'envia']);
    expect(schedule).toHaveBeenCalledTimes(1);
    expect(schedule).toHaveBeenCalledWith({
      identifier: 'reminder-1-km-near',
      content: {
        title: 'Troca de óleo · Polo',
        body: 'Faltam 400 km para o limite de 45.000 km.',
        data: { reminderId: 1 },
      },
      trigger: { channelId: 'vencimentos' },
    });
  });

  it('sem cruzar nenhum ponto, não avisa nem pede permissão', async () => {
    saveKm(44100);
    await flush();
    expect(schedule).not.toHaveBeenCalled();
    expect(Notifications.getPermissionsAsync).not.toHaveBeenCalled();
  });

  it('sem permissão, salva e não avisa', async () => {
    jest.mocked(Notifications.getPermissionsAsync).mockResolvedValueOnce({
      granted: false,
      canAskAgain: false,
    } as Notifications.NotificationPermissionsStatus);
    saveKm(45000);
    await flush();
    expect(mockDb.odometerKm).toBe(45000);
    expect(schedule).not.toHaveBeenCalled();
  });

  it('espera a sincronização em andamento terminar antes de avisar', async () => {
    void syncReminderNotifications();
    saveKm(45000);
    await flush();
    expect(mockCalls.indexOf('envia')).toBeGreaterThan(mockCalls.indexOf('cancelou'));
  });

  it('se salvar falhar, não avisa', async () => {
    expect(() =>
      saveWithKmNotices(1, () => {
        mockDb.odometerKm = 45000;
        throw new Error('falhou');
      }),
    ).toThrow('falhou');
    await flush();
    expect(schedule).not.toHaveBeenCalled();
  });
});
