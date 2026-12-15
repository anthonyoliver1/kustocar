import { asc, eq } from 'drizzle-orm';

import { db } from '../client';
import { reminders, vehicles, type NewReminder, type ReminderStatus } from '../schema';

export function remindersQuery() {
  return db.select().from(reminders).orderBy(asc(reminders.dueDate), asc(reminders.id));
}

export function reminderQuery(id: number) {
  return db.select().from(reminders).where(eq(reminders.id, id));
}

export function vehicleRemindersQuery(vehicleId: number) {
  return db
    .select()
    .from(reminders)
    .where(eq(reminders.vehicleId, vehicleId))
    .orderBy(asc(reminders.dueDate), asc(reminders.id));
}

export function createReminder(data: NewReminder): number {
  const { id } = db.insert(reminders).values(data).returning({ id: reminders.id }).get();
  return id;
}

export function updateReminder(id: number, data: Partial<NewReminder>) {
  db.update(reminders).set(data).where(eq(reminders.id, id)).run();
}

/**
 * "Marcar como pago": sai da lista em aberto, vai para "Pagos recentemente" e perde os avisos
 * (a sincronização cancela as notificações). paidAt: o dia, 'yyyy-MM-dd'.
 */
export function markReminderPaid(id: number, paidAt: string) {
  db.update(reminders)
    .set({ status: 'pago', paidAt, notificationId: null })
    .where(eq(reminders.id, id))
    .run();
}

/** "Desfazer" e "Reabrir": volta a ficar em aberto, com a mesma data e o mesmo km. */
export function reopenReminder(id: number, status: Exclude<ReminderStatus, 'pago'> = 'pendente') {
  db.update(reminders).set({ status, paidAt: null }).where(eq(reminders.id, id)).run();
}

/** "Adiar": nova data de vencimento; o km, se houver, continua valendo. */
export function postponeReminder(id: number, dueDate: string) {
  db.update(reminders).set({ status: 'adiado', dueDate }).where(eq(reminders.id, id)).run();
}

/** Lembretes com o nome do veículo e se ele tem lembretes ligados, para agendar as notificações. */
export function notificationRemindersQuery() {
  return db
    .select({
      id: reminders.id,
      title: reminders.title,
      dueDate: reminders.dueDate,
      status: reminders.status,
      nickname: vehicles.nickname,
      brand: vehicles.brand,
      model: vehicles.model,
      remindersEnabled: vehicles.remindersEnabled,
    })
    .from(reminders)
    .innerJoin(vehicles, eq(reminders.vehicleId, vehicles.id));
}

/** Lembretes do veículo com o odômetro dele e o que os avisos por km precisam. */
export function kmRemindersQuery(vehicleId: number) {
  return db
    .select({
      id: reminders.id,
      title: reminders.title,
      status: reminders.status,
      dueOdometerKm: reminders.dueOdometerKm,
      odometerKm: vehicles.odometerKm,
      nickname: vehicles.nickname,
      brand: vehicles.brand,
      model: vehicles.model,
      remindersEnabled: vehicles.remindersEnabled,
    })
    .from(reminders)
    .innerJoin(vehicles, eq(reminders.vehicleId, vehicles.id))
    .where(eq(reminders.vehicleId, vehicleId));
}

/** Grava a chave das notificações agendadas; os demais lembretes ficam sem. */
export function setNotificationKeys(keys: ReadonlyMap<number, string>) {
  db.transaction((tx) => {
    tx.update(reminders).set({ notificationId: null }).run();
    for (const [id, key] of keys) {
      tx.update(reminders).set({ notificationId: key }).where(eq(reminders.id, id)).run();
    }
  });
}
