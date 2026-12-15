import { router } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import {
  kmRemindersQuery,
  notificationRemindersQuery,
  reminderQuery,
  setNotificationKeys,
} from '@/db/repositories/reminders';
import { kmNotices, type KmNotice } from '@/domain/kmNotices';
import { vehicleName } from '@/domain/labels';
import { notificationKey, notificationPlan } from '@/domain/notificationPlan';
import { useSettingsStore } from '@/store/useSettingsStore';

const CHANNEL_ID = 'vencimentos';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

/** Pede permissão só quando há aviso para agendar. No Android 13+ o pedido só aparece depois de criar o canal. */
async function ensurePermission(): Promise<boolean> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Vencimentos',
      importance: AndroidImportance.DEFAULT,
    });
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted || !current.canAskAgain) return current.granted;
  return (await Notifications.requestPermissionsAsync()).granted;
}

async function sync() {
  const rows = notificationRemindersQuery().all();
  const plan = notificationPlan(
    rows.map((row) => ({ ...row, vehicleName: vehicleName(row) })),
    useSettingsStore.getState().notificationTime,
    new Date(),
  );

  // O app só agenda avisos de vencimento, então recomeçar do zero mantém tudo em dia.
  await Notifications.cancelAllScheduledNotificationsAsync();
  const keys = new Map<number, string>();
  if (plan.length > 0 && (await ensurePermission())) {
    for (const item of plan) {
      await Notifications.scheduleNotificationAsync({
        identifier: item.identifier,
        content: {
          title: item.title,
          body: item.body,
          data: { reminderId: item.reminderId },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: item.date,
          channelId: CHANNEL_ID,
        },
      });
      keys.set(item.reminderId, notificationKey(item.reminderId));
    }
  }
  setNotificationKeys(keys);
}

async function presentKmNotices(notices: readonly KmNotice[]) {
  if (!(await ensurePermission())) return;
  for (const notice of notices) {
    await Notifications.scheduleNotificationAsync({
      identifier: notice.identifier,
      content: {
        title: notice.title,
        body: notice.body,
        data: { reminderId: notice.reminderId },
      },
      // Só com o canal, o aviso sai na hora.
      trigger: { channelId: CHANNEL_ID },
    });
  }
}

let queue = Promise.resolve();

/** Uma tarefa por vez: a sincronização cancela os agendados e não pode rodar junto com outro envio. */
function enqueue(task: () => Promise<void>): Promise<void> {
  queue = queue.then(task).catch((error: unknown) => {
    console.warn('Não foi possível atualizar os avisos de vencimento.', error);
  });
  return queue;
}

/**
 * Reagenda os avisos de todos os vencimentos (7 dias e 1 dia antes, no horário de Ajustes).
 * Chamar depois de qualquer mudança em lembretes, veículos ou no horário. As chamadas rodam em fila.
 */
export function syncReminderNotifications(): Promise<void> {
  return enqueue(sync);
}

/**
 * Salva algo que pode mudar o odômetro do veículo (despesa, abastecimento, recarga ou o próprio
 * veículo) e avisa dos lembretes por km que chegaram perto do limite ou ao limite.
 */
export function saveWithKmNotices(vehicleId: number, save: () => void) {
  const before = readKmReminders(vehicleId);
  save();
  const notices = kmNotices(before, readKmReminders(vehicleId));
  if (notices.length > 0) void enqueue(() => presentKmNotices(notices));
}

function readKmReminders(vehicleId: number) {
  return kmRemindersQuery(vehicleId)
    .all()
    .map((row) => ({ ...row, vehicleName: vehicleName(row) }));
}

/**
 * Toque num aviso de vencimento: abre Vencimentos filtrada no veículo do lembrete (ou sem filtro,
 * se o lembrete não existe mais). `openedAt` muda a cada toque, para a tela refazer o filtro mesmo
 * quando o veículo é o mesmo do toque anterior.
 */
function openFromNotification(response: Notifications.NotificationResponse) {
  if (response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;
  const reminderId = response.notification.request.content.data?.reminderId;
  const reminder = typeof reminderId === 'number' ? reminderQuery(reminderId).get() : undefined;
  const openedAt = String(Date.now());
  router.navigate({
    pathname: '/due-dates',
    params: reminder ? { vehicleId: String(reminder.vehicleId), openedAt } : { openedAt },
  });
  Notifications.clearLastNotificationResponse();
}

/**
 * Trata os toques nos avisos no layout raiz: o que abriu o app (lido ao montar) e os seguintes.
 * `ready`: banco migrado e navegação montada.
 */
export function useReminderNotificationTaps(ready: boolean) {
  useEffect(() => {
    if (!ready) return;
    const last = Notifications.getLastNotificationResponse();
    if (last) openFromNotification(last);
    const subscription =
      Notifications.addNotificationResponseReceivedListener(openFromNotification);
    return () => subscription.remove();
  }, [ready]);
}
